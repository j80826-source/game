// === [模組 3] 地城探索與奔跑 (Dungeon Exploration, Stealth & Run) — 原 script L5964-L7267 ===
/* ============================================================
   9. RPG MAKER-STYLE LARGE MULTI-SCREEN DUNGEON & EXPLORATION
   ============================================================ */
const TILE = 32;
const KILLER_DREAD_RANGE = TILE * 10; // 殺手怪物影響範圍（BGM 漸弱至消失＋老電視雜訊隨距離加劇）
let MW = 45, MH = 33; // 1440 x 1056 px per floor (> 2.25x width, > 2.9x height of 640x360)

function hasDungeonFloor8Unlocked(dgId) {
  const numId = Number(dgId || 0);
  if (!numId || numId > 8) return true; // 次元裂縫等非 1~8 主線地下城不受限
  if (!G) return false;
  const qId = `mq_explore_${numId}`;
  const active = !!(G.quests && G.quests.active && G.quests.active[qId] !== undefined);
  const completed = !!(G.quests && Array.isArray(G.quests.completed) && G.quests.completed.includes(qId));
  const cleared = !!(Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(numId));
  return active || completed || cleared;
}

function getEffectiveDungeonMaxFloors(dungeon) {
  if (!dungeon) return 7;
  if (dungeon.isRift) return dungeon.floors || 3;
  const baseFloors = dungeon.floors || 8;
  if (baseFloors >= 8 && !hasDungeonFloor8Unlocked(dungeon.id)) return 7;
  return baseFloors;
}

function saveDungeonProgress(skipPersist = false) {
  if (!G || !DG || !DG.dungeon) return;
  if (DG.isRift) return; // 次元裂縫不提供中途樓層存檔
  // 若大 Boss 已被擊敗，離開時移除該地下城的快速傳送紀錄，直到下次從頭進入才重新啟用
  if (DG.bossDefeated) {
    clearSavedDungeonRun(skipPersist);
    return;
  }
  G.savedDungeonRun = {
    dungeonId: DG.dungeon.id,
    floor: DG.floor,
    bossChestOpened: !!DG.bossChestOpened,
    bossDefeated: !!DG.bossDefeated,
    midBossDefeated: !!DG.midBossDefeated,
    usedQuestions: Array.from(DG.usedQuestions || []),
    savedAt: Date.now()
  };
  if (!skipPersist) persist();
}

function clearSavedDungeonRun(skipPersist = false) {
  if (!G) return;
  G.savedDungeonRun = null;
  if (!skipPersist) persist();
}

function resumeDungeonRun(d, saved) {
  const maxF = getEffectiveDungeonMaxFloors(d);
  DG = {
    dungeon: d,
    floor: Math.max(1, Math.min(maxF, saved.floor || 1)),
    bossChestOpened: !!saved.bossChestOpened,
    bossDefeated: !!saved.bossDefeated,
    usedQuestions: new Set(saved.usedQuestions || []),
    grid: [],
    explored: [],
    props: [],
    spawn: { x: 4 * TILE, y: 4 * TILE },
    player: { x: 4 * TILE, y: 4 * TILE },
    followerPos: [{ x: 3.2 * TILE, y: 4 * TILE }, { x: 2.5 * TILE, y: 4 * TILE }],
    path: [],
    targetMarker: null,
    camX: 0, camY: 0,
    stairs: { x: -1, y: -1 },
    chests: [],
    gates: [],
    keys: [],
    enemies: [],
    midBossDefeated: !!saved.midBossDefeated,
    isRunning: false
  };
  generateFloor(DG.floor);
  setMode('dungeon');
  showToast(`▶️ 已從存檔接續 ${d.name} 第 ${DG.floor} 層！`);
}

function enterDungeon(dungeon) {
  DG = {
    dungeon,
    floor: 1,
    bossChestOpened: false, // Only resets when re-entering entire dungeon!
    bossDefeated: false,
    usedQuestions: new Set(), // Prevents repeat quiz questions within the same dungeon!
    grid: [],
    explored: [],
    props: [], // Torches, pillars, carpets, floor cracks
    spawn: { x: 4 * TILE, y: 4 * TILE },
    player: { x: 4 * TILE, y: 4 * TILE },
    followerPos: [{ x: 3.2 * TILE, y: 4 * TILE }, { x: 2.5 * TILE, y: 4 * TILE }],
    path: [],
    targetMarker: null,
    camX: 0, camY: 0,
    stairs: { x: -1, y: -1 },
    chests: [],
    gates: [],
    keys: [],
    enemies: [],
    midBossDefeated: false,
    isRunning: false
  };
  if (dungeon && Number(dungeon.id) === 7 && G && typeof ensureStoryState === 'function') {
    const st = ensureStoryState();
    if (!st.enteredD7) {
      st.enteredD7 = true;
      if (typeof persist === 'function') persist();
    }
  }
  generateFloor(1);
  setMode('dungeon');
  showToast(`進入 ${dungeon.name} 第 1 層！探索各房間尋找寶箱與樓梯`);
}

function enterRiftDungeon() {
  if (typeof RIFT_DUNGEON === 'undefined') return;
  DG = {
    dungeon: RIFT_DUNGEON,
    isRift: true,
    riftRevivesLeft: 1,
    floor: 1,
    bossChestOpened: false,
    bossDefeated: false,
    usedQuestions: new Set(),
    grid: [],
    explored: [],
    props: [],
    spawn: { x: 4 * TILE, y: 4 * TILE },
    player: { x: 4 * TILE, y: 4 * TILE },
    followerPos: [{ x: 3.2 * TILE, y: 4 * TILE }, { x: 2.5 * TILE, y: 4 * TILE }],
    path: [],
    targetMarker: null,
    camX: 0, camY: 0,
    stairs: { x: -1, y: -1 },
    chests: [],
    gates: [],
    keys: [],
    enemies: [],
    midBossDefeated: true,
    isRunning: false,
    _kbRunning: false
  };
  generateFloor(1);
  setMode('dungeon');
  showToast('👁️ 已踏入「次元裂縫」第 1 層！（視野受限・禁道具・禁逃跑・限復活 1 次）');
}

function buildRiftCrayonFloorCanvas() {
  const cvs = document.createElement('canvas');
  cvs.width = MW * TILE;
  cvs.height = MH * TILE;
  const rc = cvs.getContext('2d');
  // 混亂蠟筆異空間底紙（深黑紫粗糙底色）
  rc.fillStyle = '#0c0814';
  rc.fillRect(0, 0, cvs.width, cvs.height);

  const floorStrokes = ['#23283d', '#1c3a47', '#3b2436', '#4a3a1c', '#2e1d2f', '#1a2436'];
  const chaosAccents = ['#1d4f8a', '#179b93', '#f2b724', '#e85d26', '#d9d4c7', '#b81f4a'];
  const rng = (s) => {
    const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      const sx = x * TILE, sy = y * TILE;
      const seed = x * 73 + y * 139 + (DG ? DG.floor * 997 : 1);
      if (DG.grid[y][x] === 0) {
        // 混亂蠟筆塗鴉地板
        rc.fillStyle = '#1b1626';
        rc.fillRect(sx, sy, TILE, TILE);
        rc.lineCap = 'round';
        for (let k = 0; k < 5; k++) {
          const s2 = seed + k * 19;
          rc.strokeStyle = floorStrokes[Math.floor(rng(s2) * floorStrokes.length)];
          rc.lineWidth = 2.5 + rng(s2 + 1) * 4.5;
          rc.globalAlpha = 0.42 + rng(s2 + 2) * 0.28;
          rc.beginPath();
          rc.moveTo(sx + rng(s2 + 3) * TILE, sy + rng(s2 + 4) * TILE);
          rc.lineTo(sx + rng(s2 + 5) * TILE, sy + rng(s2 + 6) * TILE);
          rc.stroke();
        }
        // 偶爾出現強烈彩色蠟筆狂亂筆觸（呼應巨眼配色）
        if (rng(seed + 41) < 0.38) {
          rc.strokeStyle = chaosAccents[Math.floor(rng(seed + 42) * chaosAccents.length)];
          rc.lineWidth = 2 + rng(seed + 43) * 3;
          rc.globalAlpha = 0.34;
          rc.beginPath();
          rc.moveTo(sx + 3 + rng(seed + 44) * 14, sy + 3 + rng(seed + 45) * 24);
          rc.lineTo(sx + 14 + rng(seed + 46) * 16, sy + 3 + rng(seed + 47) * 24);
          rc.stroke();
        }
        rc.globalAlpha = 1;
      } else {
        // 混亂蠟筆牆面：粗黑手繪扭曲線＋雜亂斜線排線
        const adjFloor = (y + 1 < MH && DG.grid[y + 1][x] === 0)
          || (y > 0 && DG.grid[y - 1][x] === 0)
          || (x > 0 && DG.grid[y][x - 1] === 0)
          || (x + 1 < MW && DG.grid[y][x + 1] === 0);
        rc.fillStyle = adjFloor ? '#140c1f' : '#08050d';
        rc.fillRect(sx, sy, TILE, TILE);
        if (adjFloor) {
          rc.lineCap = 'round';
          // 雜亂蠟筆斜紋牆壁填充
          for (let k = 0; k < 4; k++) {
            const s2 = seed + k * 23;
            rc.strokeStyle = (k === 3 && rng(s2) < 0.45)
              ? chaosAccents[Math.floor(rng(s2 + 1) * chaosAccents.length)]
              : '#2b1e38';
            rc.lineWidth = 2 + rng(s2 + 2) * 3;
            rc.globalAlpha = k === 3 ? 0.42 : 0.65;
            rc.beginPath();
            rc.moveTo(sx + 2 + rng(s2 + 3) * 10, sy + 2 + k * 7);
            rc.lineTo(sx + TILE - 2 - rng(s2 + 4) * 10, sy + 4 + k * 6 + (rng(s2 + 5) - 0.5) * 8);
            rc.stroke();
          }
          // 粗黑不規則蠟筆外框
          rc.globalAlpha = 0.92;
          rc.strokeStyle = '#040207';
          rc.lineWidth = 3.2;
          rc.beginPath();
          rc.moveTo(sx + 1, sy + 1 + (rng(seed + 71) - 0.5) * 3);
          rc.lineTo(sx + TILE - 1, sy + 1 + (rng(seed + 72) - 0.5) * 3);
          rc.lineTo(sx + TILE - 1 + (rng(seed + 73) - 0.5) * 3, sy + TILE - 1);
          rc.lineTo(sx + 1 + (rng(seed + 74) - 0.5) * 3, sy + TILE - 1);
          rc.closePath();
          rc.stroke();
          rc.globalAlpha = 1;
        }
      }
    }
  }
  return cvs;
}

const KILLER_WARN_MS = 90000;         // 停留 1 分 30 秒預警
const KILLER_IDLE_SPAWN_MS = 120000;  // 停留超過 2 分鐘未進戰鬥必定刷出殺手怪物

function spawnKillerMonsterOnFloor(nearPlayer = false) {
  if (!DG || typeof DP_CALAMITY_ROSTER === 'undefined' || typeof CALAMITY_DUNGEON_ELEM_MAP === 'undefined') return null;
  if (DG.enemies.some(e => e.isCalamity)) return null; // 同層不重複堆疊
  const primaryElem = CALAMITY_DUNGEON_ELEM_MAP[DG.dungeon.id] || 'dark';
  const pool = Object.values(DP_CALAMITY_ROSTER).filter(c => c.element === primaryElem);
  if (!pool.length) return null;
  const calCfg = pool[Math.floor(Math.random() * pool.length)];

  const spawnTx = Math.floor(DG.spawn.x / TILE), spawnTy = Math.floor(DG.spawn.y / TILE);
  const pTx = Math.floor(DG.player.x / TILE), pTy = Math.floor(DG.player.y / TILE);
  const openTiles = [];
  for (let ry = 1; ry < MH - 1; ry++) {
    for (let rx = 1; rx < MW - 1; rx++) {
      if (!DG.grid[ry] || DG.grid[ry][rx] !== 0) continue;
      if (DG.stairs && rx === DG.stairs.x && ry === DG.stairs.y) continue;
      let openN = 0;
      if (DG.grid[ry - 1] && DG.grid[ry - 1][rx] === 0) openN++;
      if (DG.grid[ry + 1] && DG.grid[ry + 1][rx] === 0) openN++;
      if (DG.grid[ry] && DG.grid[ry][rx - 1] === 0) openN++;
      if (DG.grid[ry] && DG.grid[ry][rx + 1] === 0) openN++;
      if (openN < 3) continue; // 避開單一窄道，保留繞路逃離空間
      const distSpawn = Math.hypot(rx - spawnTx, ry - spawnTy);
      const distPlayer = Math.hypot(rx - pTx, ry - pTy);
      openTiles.push({ tx: rx, ty: ry, distSpawn, distPlayer });
    }
  }
  let candidates;
  if (nearPlayer) {
    candidates = openTiles.filter(t => t.distPlayer >= 4 && t.distPlayer <= 8);
    if (!candidates.length) candidates = openTiles.filter(t => t.distPlayer >= 3);
  } else {
    candidates = openTiles.filter(t => t.distSpawn >= 6);
  }
  if (!candidates.length) candidates = openTiles;
  if (!candidates.length) return null;

  const spot = candidates[Math.floor(Math.random() * candidates.length)];
  const floorLv = Math.max(1, DG.dungeon.minLv + (DG.floor - 1));
  let calLv = Math.min(100, floorLv + 5 + Math.floor(Math.random() * 6)); // 高出當層 5~10 等
  // 已通關地下城：若殺手怪物低於玩家超過 5 等，自動上修為剛好低玩家 5 等
  const isClearedDg = !!(G && Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(DG.dungeon.id));
  if (isClearedDg && G && typeof G.level === 'number') {
    const floorCap = Math.max(1, Math.min(100, G.level - 5));
    if (calLv < floorCap) calLv = floorCap;
  }
  const killer = {
    id: 'killer_' + Date.now() + '_' + Math.floor(Math.random() * 999),
    kind: 'calamity',
    dpId: calCfg.id,
    name: calCfg.name,
    lv: calLv,
    isLeader: false,
    isMidBoss: false,
    isBigBoss: false,
    isCalamity: true,
    isKiller: true,
    calamityFamily: calCfg.family,
    calamityElem: calCfg.element,
    x: (spot.tx + 0.5) * TILE,
    y: (spot.ty + 0.5) * TILE,
    homeX: (spot.tx + 0.5) * TILE,
    homeY: (spot.ty + 0.5) * TILE,
    patrolR: TILE * 2.6,
    vx: 0,
    vy: 0,
    chasing: true,               // 生成後立即主動追擊主角
    aggroDelay: nearPlayer ? 36 : 0,
    fleeCooldown: 0,
    tint: calCfg.aura || '#b06ef3',
    pal: null,
    dgId: DG.dungeon.id
  };
  DG.enemies.push(killer);
  if (nearPlayer) {
    DG._killerGlitchStart = performance.now();
    DG._killerGlitchUntil = DG._killerGlitchStart + 2600;
    if (typeof AudioSys !== 'undefined' && typeof AudioSys.playTvStatic === 'function') {
      AudioSys.playTvStatic(1.85, 0.9);
    }
  }
  return killer;
}

function generateFloor(floorNum) {
  DG.floor = floorNum;
  DG.midBossDefeated = false;
  DG.idleFloorMs = 0;
  DG.killerWarned = false;
  DG.killerSpawnedByTimer = false;
  DG._calamityAlertDist = 9999;
  DG._lastKillerStaticMs = 0;
  DG._tentacles = [];
  DG._tentacleSpots = null;
  DG._tentacleSpawnTimer = 140;
  DG._tentacleHitCd = 0;
  DG._tentacleFlash = 0;
  DG._lastDungeonTickMs = performance.now();
  const isFinal = (floorNum === DG.dungeon.floors);
  const isMidBossFloor = (!isFinal && floorNum === 4);
  DG.props = [];

  if (isFinal) {
    // RPG Maker Grand Boss Sanctuary (25x19 tiles = 800x608 px, larger than viewport!)
    MW = 25; MH = 19;
    const grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    const explored = Array.from({ length: MH }, () => Array(MW).fill(false));
    for (let y = 3; y < MH - 2; y++) {
      for (let x = 3; x < MW - 3; x++) {
        grid[y][x] = 0;
      }
    }
    // Ceremonial carpet aisle & twin torch pillars leading to Boss Altar
    for (let y = 4; y < MH - 3; y++) {
      DG.props.push({ type: 'carpet', x: 11, y }, { type: 'carpet', x: 12, y }, { type: 'carpet', x: 13, y });
    }
    for (let y = 5; y <= 13; y += 3) {
      DG.props.push({ type: 'pillar', x: 8, y }, { type: 'pillar', x: 16, y });
      DG.props.push({ type: 'torch', x: 9, y: 2 }, { type: 'torch', x: 15, y: 2 });
    }
    DG.grid = grid;
    DG.explored = explored;
    DG.spawn = { x: 12.5 * TILE, y: (MH - 4) * TILE };
    DG.player = { ...DG.spawn };
    DG.shopNpc = null;
    DG.stairs = { x: -1, y: -1 };
    const bbId = DG.dungeon.bigBossId || 'boss_01_glacial_dragon_hd';
    const bbCfg = DP_BOSS_ALL_ROSTER[bbId];
    DG.enemies = [{
      id: 'big_boss',
      kind: 'boss',
      dpId: bbId,
      name: bbCfg ? bbCfg.name : (DG.dungeon.bigBoss || '地下城守護神'),
      isLeader: false,
      isMidBoss: false,
      isBigBoss: true,
      x: 12.5 * TILE,
      y: 7.4 * TILE,
      vx: 0,
      vy: 0,
      tint: '#ff6e3b',
      pal: null,
      dgId: DG.dungeon.id
    }];
    DG.bossDefeated = false;
    if (DG.isRift) {
      // 次元裂縫 3F：終極守門殺手怪物（不可穿牆，低主角 5 等）＋深處神話寶箱
      const calPool = (typeof DP_CALAMITY_ROSTER !== 'undefined') ? Object.values(DP_CALAMITY_ROSTER) : [];
      const bossCfg = calPool.length ? calPool[Math.floor(Math.random() * calPool.length)] : null;
      const riftLv = Math.max(1, ((G && G.level) || 70) - 5);
      DG.enemies = [{
        id: 'rift_final_guardian',
        kind: 'calamity',
        dpId: bossCfg ? bossCfg.id : null,
        name: bossCfg ? `【裂縫深處】${bossCfg.name}` : '混沌原初之眼',
        lv: riftLv,
        isLeader: false,
        isMidBoss: false,
        isBigBoss: true,
        isCalamity: true,
        isKiller: true,
        noWallClip: true,
        calamityFamily: bossCfg ? bossCfg.family : 'elder',
        calamityElem: bossCfg ? bossCfg.element : 'dark',
        x: 12.5 * TILE,
        y: 8.5 * TILE,
        homeX: 12.5 * TILE,
        homeY: 8.5 * TILE,
        patrolR: TILE * 2.2,
        vx: 0, vy: 0,
        chasing: false,
        aggroDelay: 0,
        fleeCooldown: 0,
        tint: '#ff6ce6',
        pal: null,
        dgId: DG.dungeon.id
      }];
      DG.chests = [{
        id: 'rift_mythic_chest', x: 12.5 * TILE, y: 4.2 * TILE,
        opened: DG.bossChestOpened, rare: true, isRiftMythic: true
      }];
      DG.pots = [];
    } else {
      DG.chests = [{
        id: 'boss_chest', x: 12.5 * TILE, y: 4.2 * TILE,
        opened: DG.bossChestOpened, rare: true
      }];
      DG.pots = [
        { id: 'bpot_0', x: (MW / 2 - 4) * TILE, y: 12 * TILE, broken: false },
        { id: 'bpot_1', x: (MW / 2 + 4) * TILE, y: 12 * TILE, broken: false },
        { id: 'bpot_2', x: (MW / 2 - 4) * TILE, y: 8 * TILE, broken: false },
        { id: 'bpot_3', x: (MW / 2 + 4) * TILE, y: 8 * TILE, broken: false }
      ];
    }
    DG.potParticles = [];
    DG.gates = [];
    DG.keys = [];
  } else {
    // Progressive Depth Complexity: deeper floors are larger, have more rooms, winding branches & detour alcoves!
    const depth = floorNum - 1; // 0 on 1F, 1 on 2F, 2 on 3F...
    MW = Math.min(58, 38 + depth * 4);
    MH = Math.min(44, 28 + depth * 3);
    const targetRooms = Math.min(18, 9 + depth * 2);
    const grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    const explored = Array.from({ length: MH }, () => Array(MW).fill(false));

    // Carve non-overlapping chambers
    const rooms = [];
    for (let attempt = 0; attempt < 150 && rooms.length < targetRooms; attempt++) {
      const rw = 5 + Math.floor(Math.random() * 5);
      const rh = 4 + Math.floor(Math.random() * 4);
      const rx = 2 + Math.floor(Math.random() * (MW - rw - 4));
      const ry = 3 + Math.floor(Math.random() * (MH - rh - 5));
      const overlap = rooms.some(r =>
        rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y
      );
      if (!overlap) {
        const room = { x: rx, y: ry, w: rw, h: rh, cx: Math.floor(rx + rw / 2), cy: Math.floor(ry + rh / 2), deg: 0 };
        rooms.push(room);
        for (let y = ry; y < ry + rh; y++) {
          for (let x = rx; x < rx + rw; x++) grid[y][x] = 0;
        }
        DG.props.push({ type: 'torch', x: rx + 1, y: ry - 1 });
        if (rw >= 7) DG.props.push({ type: 'torch', x: rx + rw - 2, y: ry - 1 });
        if (rw >= 7 && rh >= 6) {
          DG.props.push({ type: 'pillar', x: rx + 1, y: ry + 1 }, { type: 'pillar', x: rx + rw - 2, y: ry + rh - 2 });
        }
      }
    }
    rooms.sort((a, b) => (a.cx + a.cy) - (b.cx + b.cy));

    // Carve main spine + intentional branching dead-end detour wings (so chests require real exploration!)
    const carveCorridor = (r1, r2) => {
      r1.deg++; r2.deg++;
      let cx = r1.cx, cy = r1.cy;
      const horizFirst = Math.random() < 0.5;
      if (horizFirst) {
        while (cx !== r2.cx) {
          grid[cy][cx] = 0; if (cy + 1 < MH - 2) grid[cy + 1][cx] = 0;
          cx += cx < r2.cx ? 1 : -1;
        }
        while (cy !== r2.cy) {
          grid[cy][cx] = 0; if (cx + 1 < MW - 2) grid[cy][cx + 1] = 0;
          cy += cy < r2.cy ? 1 : -1;
        }
      } else {
        while (cy !== r2.cy) {
          grid[cy][cx] = 0; if (cx + 1 < MW - 2) grid[cy][cx + 1] = 0;
          cy += cy < r2.cy ? 1 : -1;
        }
        while (cx !== r2.cx) {
          grid[cy][cx] = 0; if (cy + 1 < MH - 2) grid[cy + 1][cx] = 0;
          cx += cx < r2.cx ? 1 : -1;
        }
      }
    };

    // Main path uses ~60% of rooms; remaining ~40% become dedicated side-branch detour dead-ends!
    const mainCount = Math.max(4, Math.ceil(rooms.length * 0.6));
    const mainRooms = rooms.slice(0, mainCount);
    const detourRooms = rooms.slice(mainCount);
    for (let i = 1; i < mainRooms.length; i++) carveCorridor(mainRooms[i - 1], mainRooms[i]);
    // Connect each detour room as a side-branch off an interior main room (creating true dead-end treasure wings!)
    detourRooms.forEach((dr, idx) => {
      const anchor = mainRooms[1 + (idx % Math.max(1, mainRooms.length - 2))];
      carveCorridor(anchor, dr);
    });
    // On deeper floors (3F+), add 1-2 extra cross-loops to increase maze complexity
    if (depth >= 2 && mainRooms.length > 4) {
      carveCorridor(mainRooms[1], mainRooms[mainRooms.length - 2]);
    }

    for (let y = 2; y < MH - 2; y++) {
      for (let x = 2; x < MW - 2; x++) {
        if (grid[y][x] === 0 && Math.random() < 0.05) DG.props.push({ type: 'decal', x, y });
      }
    }

    DG.grid = grid;
    DG.explored = explored;
    const startRoom = mainRooms[0];
    const endRoom = mainRooms[mainRooms.length - 1];
    DG.spawn = { x: (startRoom.cx + 0.5) * TILE, y: (startRoom.cy + 0.5) * TILE };
    DG.player = { ...DG.spawn };
    DG.followerPos = [{ x: DG.spawn.x - 24, y: DG.spawn.y + 4 }, { x: DG.spawn.x - 44, y: DG.spawn.y + 8 }];
    // Add Moonlighter wooden crates & mossy grass tufts tucked into room corners for rich visual density!
    rooms.forEach(r => {
      if (r !== startRoom && r !== endRoom && Math.random() < 0.75) {
        DG.props.push({ type: 'crate', x: r.x, y: r.y });
      }
      if (Math.random() < 0.8) {
        DG.props.push({ type: 'tuft', x: r.x + r.w - 1, y: r.y + r.h - 1 });
      }
    });
    const blockStairsTo8F = (!DG.isRift && floorNum === 7 && !hasDungeonFloor8Unlocked(DG.dungeon.id));
    DG.stairs = blockStairsTo8F ? { x: -1, y: -1 } : { x: endRoom.cx, y: endRoom.cy };
    if (blockStairsTo8F && typeof showToast === 'function') {
      showToast('🧱 這裡似乎就是這座地下城原本的最深處（7F），沒有往下的樓梯……');
    }

    rooms.forEach((r, ri) => {
      if (r !== startRoom && r !== endRoom) DG.props.push({ type: 'medallion', x: r.cx, y: r.cy });
    });

    // Place adorable Shopkeeper NPC (蜜莉亞) right inside Dungeon 1F entrance room!
    DG.shopNpc = null;
    if (floorNum === 1) {
      const npcX = Math.min(startRoom.x + startRoom.w - 2, startRoom.cx + 2);
      const npcY = Math.max(startRoom.y + 1, startRoom.cy - 1);
      DG.shopNpc = { x: (npcX + 0.5) * TILE, y: (npcY + 0.5) * TILE, cooldown: 0 };
      DG.props.push({ type: 'shopRug', x: npcX, y: npcY });
    }

    // Hide Treasure Chests strictly in DETOUR DEAD-END rooms (or farthest off-route corners)!
    // Includes 1~2 Advanced Locked Chests (高級寶箱: must solve a HARD question, guaranteed weapon shards!)
    DG.chests = [];
    const chestRooms = [...detourRooms, ...mainRooms.slice(1, -1)].sort((a, b) => a.deg - b.deg);
    const normalChestCount = 3 + Math.min(2, Math.floor(depth / 2));
    const advChestCount = Math.min(chestRooms.length, 2);
    const totalChests = Math.min(chestRooms.length, normalChestCount + advChestCount);
    const chestRoomMap = new Map();
    for (let i = 0; i < totalChests; i++) {
      const r = chestRooms[i];
      // Place tucked into far corner of the detour room
      const tx = (i % 2 === 0) ? (r.x + r.w - 2) : (r.x + 1);
      const ty = (i % 2 === 0) ? (r.y + 1) : (r.y + r.h - 2);
      const isAdv = i < advChestCount;
      const chObj = {
        id: 'c_' + i, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE,
        opened: false, rare: false, advanced: isAdv
      };
      DG.chests.push(chObj);
      chestRoomMap.set(r, chObj);
    }

    // Place ~3 Locked Iron Gate mechanisms (鎖上的鐵欄杆) + Guaranteed-Reachable Small Keys (小鑰匙)!
    // Behind gates: either Advanced Chests (高級寶箱) or Stairs to next floor (通往下一層樓梯).
    DG.gates = [];
    DG.keys = [];
    const spawnTx = Math.floor(DG.spawn.x / TILE), spawnTy = Math.floor(DG.spawn.y / TILE);
    const bfsReachable = (sx, sy) => {
      const vis = new Set();
      const q = [[sx, sy]];
      vis.add(sx + ',' + sy);
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      while (q.length) {
        const [cx, cy] = q.shift();
        for (const [dx, dy] of dirs) {
          const nx = cx + dx, ny = cy + dy;
          const k = nx + ',' + ny;
          if (nx >= 0 && nx < MW && ny >= 0 && ny < MH && DG.grid[ny][nx] === 0 && !vis.has(k)) {
            vis.add(k);
            q.push([nx, ny]);
          }
        }
      }
      return vis;
    };
    const findDoorwayForRoom = (r) => {
      const segments = [];
      [ { y: r.y - 1, orient: 'h' }, { y: r.y + r.h, orient: 'h' } ].forEach(({ y, orient }) => {
        if (y < 1 || y >= MH - 1) return;
        let seg = [];
        for (let x = r.x; x < r.x + r.w; x++) {
          if (DG.grid[y][x] === 0) seg.push([x, y]);
          else if (seg.length) { segments.push({ tiles: seg, orient }); seg = []; }
        }
        if (seg.length) segments.push({ tiles: seg, orient });
      });
      [ { x: r.x - 1, orient: 'v' }, { x: r.x + r.w, orient: 'v' } ].forEach(({ x, orient }) => {
        if (x < 1 || x >= MW - 1) return;
        let seg = [];
        for (let y = r.y; y < r.y + r.h; y++) {
          if (DG.grid[y][x] === 0) seg.push([x, y]);
          else if (seg.length) { segments.push({ tiles: seg, orient }); seg = []; }
        }
        if (seg.length) segments.push({ tiles: seg, orient });
      });
      if (!segments.length) return null;
      const allTiles = [];
      const seen = new Set();
      for (const s of segments) {
        for (const t of s.tiles) {
          const k = t[0] + ',' + t[1];
          if (!seen.has(k)) { seen.add(k); allTiles.push(t); }
        }
      }
      if (allTiles.length < 1 || allTiles.length > 6) return null;
      return { tiles: allTiles, orient: segments[0].orient };
    };

    const gateCandidates = [];
    for (let i = 0; i < advChestCount && i < chestRooms.length; i++) {
      if (chestRooms[i] !== startRoom && chestRooms[i] !== endRoom) {
        gateCandidates.push({ room: chestRooms[i], rewardType: 'chest' });
      }
    }
    if (endRoom && endRoom !== startRoom) {
      gateCandidates.push({ room: endRoom, rewardType: 'stairs' });
    }
    for (const r of chestRooms) {
      if (gateCandidates.length >= 3) break;
      if (r !== startRoom && r !== endRoom && !gateCandidates.some(g => g.room === r)) {
        gateCandidates.push({ room: r, rewardType: 'chest' });
      }
    }

    const lockedTargets = [];
    for (let gi = 0; gi < gateCandidates.length && DG.gates.length < 3; gi++) {
      const cand = gateCandidates[gi];
      const door = findDoorwayForRoom(cand.room);
      if (!door) continue;
      door.tiles.forEach(([gx, gy]) => { DG.grid[gy][gx] = 2; });
      const reach = bfsReachable(spawnTx, spawnTy);
      const roomSealed = !reach.has(cand.room.cx + ',' + cand.room.cy);
      const prevKeysOk = DG.keys.every(ky => reach.has(Math.floor(ky.x / TILE) + ',' + Math.floor(ky.y / TILE)));
      if (!roomSealed || !prevKeysOk) {
        door.tiles.forEach(([gx, gy]) => { DG.grid[gy][gx] = 0; });
        continue;
      }
      const keyCandidates = [];
      for (const r of rooms) {
        if (r === cand.room || lockedTargets.includes(r)) continue;
        if (!reach.has(r.cx + ',' + r.cy)) continue;
        for (let py = r.y + 1; py < r.y + r.h - 1; py++) {
          for (let px = r.x + 1; px < r.x + r.w - 1; px++) {
            if (!reach.has(px + ',' + py)) continue;
            if (px === spawnTx && py === spawnTy) continue;
            if (px === DG.stairs.x && py === DG.stairs.y) continue;
            const wx = (px + 0.5) * TILE, wy = (py + 0.5) * TILE;
            if (DG.chests.some(ch => Math.hypot(ch.x - wx, ch.y - wy) < 28)) continue;
            if (DG.shopNpc && Math.hypot(DG.shopNpc.x - wx, DG.shopNpc.y - wy) < 36) continue;
            if (DG.keys.some(ky => Math.hypot(ky.x - wx, ky.y - wy) < 32)) continue;
            keyCandidates.push({ px, py, prefer: r !== startRoom ? 1 : 0 });
          }
        }
      }
      if (!keyCandidates.length) {
        door.tiles.forEach(([gx, gy]) => { DG.grid[gy][gx] = 0; });
        continue;
      }
      const nonStart = keyCandidates.filter(c => c.prefer === 1);
      const pool = nonStart.length ? nonStart : keyCandidates;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (cand.rewardType === 'chest' && chestRoomMap.has(cand.room)) {
        chestRoomMap.get(cand.room).advanced = true;
      }
      const avgX = door.tiles.reduce((s, t) => s + (t[0] + 0.5) * TILE, 0) / door.tiles.length;
      const avgY = door.tiles.reduce((s, t) => s + (t[1] + 0.5) * TILE, 0) / door.tiles.length;
      DG.gates.push({
        id: 'gate_' + DG.gates.length,
        tiles: door.tiles,
        orientation: door.orient,
        opened: false,
        rewardType: cand.rewardType,
        x: avgX,
        y: avgY
      });
      DG.keys.push({
        id: 'key_' + DG.keys.length,
        x: (pick.px + 0.5) * TILE,
        y: (pick.py + 0.5) * TILE,
        collected: false
      });
      lockedTargets.push(cand.room);
    }

    // Spawn Breakable Clay Pots (小陶罐: 6~10 per floor, smash via Interact Button for shards or instant HP heal!)
    DG.pots = [];
    DG.potParticles = [];
    let potIdx = 0;
    rooms.forEach((r, ri) => {
      if (potIdx >= 10) return;
      const tries = (r === startRoom) ? 1 : 2;
      for (let t = 0; t < tries && potIdx < 10; t++) {
        const pxT = (t % 2 === 0) ? (r.x + 1) : (r.x + r.w - 2);
        const pyT = (ri % 2 === 0) ? (r.y + r.h - 2) : (r.y + 1);
        if (pxT === DG.stairs.x && pyT === DG.stairs.y) continue;
        const wx = (pxT + 0.5) * TILE, wy = (pyT + 0.5) * TILE;
        const clashChest = DG.chests.some(ch => Math.hypot(ch.x - wx, ch.y - wy) < 28);
        const clashNpc = DG.shopNpc && Math.hypot(DG.shopNpc.x - wx, DG.shopNpc.y - wy) < 36;
        if (!clashChest && !clashNpc) {
          DG.pots.push({ id: 'pot_' + (potIdx++), x: wx, y: wy, broken: false });
        }
      }
    });

    // Roaming Theme-Matched Moonlighter Monsters per Dungeon (20 Distinct Rosters!)
        DG.enemies = [];
const DUNGEON_MOB_ROSTERS = {
      1: [
        { kind:'slime', dpId:'slime_grass_hd', name:'花芽史萊姆', p1:'#3CA35B', p2:'#A3D95B', p3:'#122A1E', acc:'#F472B6', status:null },
        { kind:'slime', dpId:'slime_water_hd', name:'水冠史萊姆', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#102542', acc:'#D9FAFF', status:null },
        { kind:'slime', dpId:'slime_light_hd', name:'聖光史萊姆王', p1:'#F2C94C', p2:'#FFF2B2', p3:'#4A3516', acc:'#7DD3FC', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_grass_hd', name:'森靈機兵', p1:'#3CA35B', p2:'#A3D95B', p3:'#12231F', acc:'#D4AF37', status:null },
        { kind:'lizard', dpId:'lizardman_grass_hd', name:'叢林蜥蜴人', p1:'#3CA35B', p2:'#A3D95B', p3:'#12231F', acc:'#FFF07C', status:'poison' }
      ],
      2: [
        { kind:'slime', dpId:'slime_grass_hd', name:'花芽史萊姆', p1:'#3CA35B', p2:'#A3D95B', p3:'#122A1E', acc:'#F472B6', status:null },
        { kind:'slime', dpId:'slime_dark_hd',  name:'暗影史萊姆', p1:'#5B3491', p2:'#B5548A', p3:'#1A102E', acc:'#FF5E7E', status:null },
        { kind:'slime', dpId:'slime_grass_hd', name:'巨型花芽史萊姆', p1:'#3CA35B', p2:'#A3D95B', p3:'#122A1E', acc:'#F472B6', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_grass_hd', name:'森靈機兵', p1:'#3CA35B', p2:'#A3D95B', p3:'#12231F', acc:'#D4AF37', status:null },
        { kind:'lizard', dpId:'lizardman_grass_hd', name:'叢林蜥蜴人', p1:'#3CA35B', p2:'#A3D95B', p3:'#12231F', acc:'#FFF07C', status:'poison' }
      ],
      3: [
        { kind:'slime', dpId:'slime_water_hd', name:'水冠史萊姆', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#102542', acc:'#D9FAFF', status:null },
        { kind:'slime', dpId:'slime_electric_hd', name:'雷電史萊姆', p1:'#FACC15', p2:'#FEF08A', p3:'#3B2608', acc:'#38BDF8', status:null },
        { kind:'slime', dpId:'slime_water_hd', name:'深海結晶史萊姆', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#102542', acc:'#D9FAFF', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_water_hd', name:'深潛機兵', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#0F1C3C', acc:'#FFE66D', status:null },
        { kind:'lizard', dpId:'lizardman_water_hd', name:'深海蜥蜴人', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#0F1C3C', acc:'#FFE66D', status:'paralyze' }
      ],
      4: [
        { kind:'slime', dpId:'slime_light_hd', name:'聖光史萊姆', p1:'#F2C94C', p2:'#FFF2B2', p3:'#4A3516', acc:'#7DD3FC', status:null },
        { kind:'slime', dpId:'slime_fire_hd',  name:'熾焰史萊姆', p1:'#C93B2B', p2:'#F28C28', p3:'#2E0D14', acc:'#FFE07D', status:null },
        { kind:'slime', dpId:'slime_light_hd', name:'烈陽聖光史萊姆', p1:'#F2C94C', p2:'#FFF2B2', p3:'#4A3516', acc:'#7DD3FC', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_fire_hd', name:'熔爐機兵', p1:'#C93B2B', p2:'#F28C28', p3:'#1E293B', acc:'#FFE07D', status:null },
        { kind:'lizard', dpId:'lizardman_fire_hd', name:'熔岩蜥蜴人', p1:'#D9462F', p2:'#F4A236', p3:'#2A1014', acc:'#FFF08A', status:'poison' }
      ],
      5: [
        { kind:'slime', dpId:'slime_electric_hd', name:'雷電史萊姆', p1:'#FACC15', p2:'#FEF08A', p3:'#3B2608', acc:'#38BDF8', status:null },
        { kind:'slime', dpId:'slime_fire_hd',     name:'熾焰史萊姆', p1:'#C93B2B', p2:'#F28C28', p3:'#2E0D14', acc:'#FFE07D', status:null },
        { kind:'slime', dpId:'slime_electric_hd', name:'超載雷電史萊姆', p1:'#FACC15', p2:'#FEF08A', p3:'#3B2608', acc:'#38BDF8', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_electric_hd', name:'雷核機兵', p1:'#EAB308', p2:'#38BDF8', p3:'#1E293B', acc:'#FEF08A', status:null },
        { kind:'lizard', dpId:'lizardman_electric_hd', name:'雷霆蜥蜴人', p1:'#EAB308', p2:'#38BDF8', p3:'#34260B', acc:'#FEF08A', status:'paralyze' }
      ],
      6: [
        { kind:'slime', dpId:'slime_water_hd', name:'水冠史萊姆', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#102542', acc:'#D9FAFF', status:null },
        { kind:'slime', dpId:'slime_light_hd', name:'聖光史萊姆', p1:'#F2C94C', p2:'#FFF2B2', p3:'#4A3516', acc:'#7DD3FC', status:null },
        { kind:'slime', dpId:'slime_water_hd', name:'極寒水冠史萊姆', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#102542', acc:'#D9FAFF', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_water_hd', name:'深潛機兵', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#0F1C3C', acc:'#FFE66D', status:null },
        { kind:'lizard', dpId:'lizardman_water_hd', name:'深海蜥蜴人', p1:'#2D7DD2', p2:'#5CE1E6', p3:'#0F1C3C', acc:'#FFE66D', status:'paralyze' }
      ],
      7: [
        { kind:'slime', dpId:'slime_fire_hd',     name:'熾焰史萊姆', p1:'#C93B2B', p2:'#F28C28', p3:'#2E0D14', acc:'#FFE07D', status:null },
        { kind:'slime', dpId:'slime_electric_hd', name:'雷電史萊姆', p1:'#FACC15', p2:'#FEF08A', p3:'#3B2608', acc:'#38BDF8', status:null },
        { kind:'slime', dpId:'slime_fire_hd',     name:'熔核熾焰史萊姆', p1:'#C93B2B', p2:'#F28C28', p3:'#2E0D14', acc:'#FFE07D', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_fire_hd', name:'熔爐機兵', p1:'#C93B2B', p2:'#F28C28', p3:'#1E293B', acc:'#FFE07D', status:null },
        { kind:'lizard', dpId:'lizardman_fire_hd', name:'熔岩蜥蜴人', p1:'#D9462F', p2:'#F4A236', p3:'#2A1014', acc:'#FFF08A', status:'poison' }
      ],
      8: [
        { kind:'slime', dpId:'slime_dark_hd',  name:'暗影史萊姆', p1:'#5B3491', p2:'#B5548A', p3:'#1A102E', acc:'#FF5E7E', status:null },
        { kind:'slime', dpId:'slime_light_hd', name:'聖光史萊姆', p1:'#F2C94C', p2:'#FFF2B2', p3:'#4A3516', acc:'#7DD3FC', status:null },
        { kind:'slime', dpId:'slime_dark_hd',  name:'混沌暗影史萊姆', p1:'#5B3491', p2:'#B5548A', p3:'#1A102E', acc:'#FF5E7E', status:null, isLeader:true },
        { kind:'robot', dpId:'robot_dark_hd', name:'虛空機兵', p1:'#4C3575', p2:'#B5548A', p3:'#150F26', acc:'#FF5E7E', status:null },
        { kind:'lizard', dpId:'lizardman_dark_hd', name:'暗影蜥蜴人', p1:'#4C3575', p2:'#B5548A', p3:'#150F26', acc:'#FF5E7E', status:'confuse' }
      ]
    };
    DG.enemies = [];
    const roster = DUNGEON_MOB_ROSTERS[DG.dungeon.id] || DUNGEON_MOB_ROSTERS[1];
    let eIdx = 0;
    const maxMobs = Math.min(20, 10 + depth * 2);
    rooms.forEach((r, ri) => {
      if (r === startRoom) return;
      const countInRoom = 1 + ((ri + depth) % 2);
      for (let k = 0; k < countInRoom && DG.enemies.length < maxMobs; k++) {
        const tx = r.x + 1 + Math.floor(Math.random() * Math.max(1, r.w - 2));
        const ty = r.y + 1 + Math.floor(Math.random() * Math.max(1, r.h - 2));
        if (tx === DG.stairs.x && ty === DG.stairs.y) continue;
        const pick = roster[eIdx % roster.length];
        DG.enemies.push({
          id: 'e_' + (eIdx++),
          kind: pick.kind,
          dpId: pick.dpId || null,
          name: pick.name,
          lizardStatus: pick.status || null,
          isLeader: !!pick.isLeader,
          isMidBoss: false,
          isBigBoss: false,
          x: (tx + 0.5) * TILE,
          y: (ty + 0.5) * TILE,
          homeX: (tx + 0.5) * TILE,
          homeY: (ty + 0.5) * TILE,
          patrolR: TILE * 2.4,
          vx: (Math.random() < 0.5 ? 1 : -1) * (pick.kind === 'lizard' ? 0.85 : 0.55),
          vy: 0,
          tint: pick.p1,
          pal: { p1: pick.p1, p2: pick.p2, p3: pick.p3, acc: pick.acc },
          dgId: DG.dungeon.id
        });
      }
    });
    if (isMidBossFloor && DG.dungeon.midBossId) {
      const mbId = DG.dungeon.midBossId;
      const mbCfg = DP_BOSS_ALL_ROSTER[mbId];
      DG.enemies.push({
        id: 'mid_boss',
        kind: 'boss',
        dpId: mbId,
        name: mbCfg ? mbCfg.name : (DG.dungeon.midBoss || '中層守護者'),
        isLeader: false,
        isMidBoss: true,
        isBigBoss: false,
        x: (DG.stairs.x + 0.5) * TILE,
        y: (DG.stairs.y + 0.5) * TILE,
        vx: 0,
        vy: 0,
        tint: '#f2b749',
        pal: null,
        dgId: DG.dungeon.id
      });
      DG.midBossDefeated = false;
    } else {
      DG.midBossDefeated = true;
    }
    // 非魔王層（一般樓層）：每層 20% 機率將隨機 1 隻魔物強化為「菁英魔物」
    if (!isFinal && !isMidBossFloor && DG.enemies.length > 0 && Math.random() < 0.20) {
      const normals = DG.enemies.filter(e => !e.isMidBoss && !e.isBigBoss);
      if (normals.length > 0) {
        const picked = normals[Math.floor(Math.random() * normals.length)];
        picked.isElite = true;
        picked.tint = '#ff4d6d';
      }
    }
    // 殺手怪物（isCalamity）：僅於一般樓層（非中/大Boss層）15% 機率隨機出現最多 1 隻
    if (DG.isRift) {
      // 次元裂縫 1F~2F：移除一般怪與藥水商店／陶罐，只生成 2~3 隻不可穿牆的殺手怪物（低主角 5 等）
      DG.miliaShop = null;
      DG.pots = [];
      DG.chests = [];
      DG.enemies = [];
      const calPool = (typeof DP_CALAMITY_ROSTER !== 'undefined') ? Object.values(DP_CALAMITY_ROSTER) : [];
      const riftLv = Math.max(1, ((G && G.level) || 70) - 5);
      const wantCount = floorNum === 1 ? 2 : 3;
      const farRooms = rooms.filter(r => r !== startRoom);
      for (let ri = 0; ri < wantCount && farRooms.length && calPool.length; ri++) {
        const rm = farRooms[Math.min(farRooms.length - 1, Math.floor((ri + 0.5) * farRooms.length / wantCount))];
        const cfg = calPool[Math.floor(Math.random() * calPool.length)];
        const tx = rm.cx, ty = rm.cy;
        DG.enemies.push({
          id: `rift_cal_${floorNum}_${ri}_${Date.now()}`,
          kind: 'calamity',
          dpId: cfg.id,
          name: cfg.name,
          lv: riftLv,
          isLeader: false,
          isMidBoss: false,
          isBigBoss: false,
          isCalamity: true,
          isKiller: true,
          noWallClip: true,
          calamityFamily: cfg.family,
          calamityElem: cfg.element,
          x: (tx + 0.5) * TILE,
          y: (ty + 0.5) * TILE,
          homeX: (tx + 0.5) * TILE,
          homeY: (ty + 0.5) * TILE,
          patrolR: TILE * 3.0,
          vx: 0, vy: 0,
          chasing: false,
          aggroDelay: 0,
          fleeCooldown: 0,
          tint: '#ff6ce6',
          pal: null,
          dgId: DG.dungeon.id
        });
      }
    } else if (!isFinal && !isMidBossFloor && Math.random() < 0.15) {
      spawnKillerMonsterOnFloor(false);
    }
  }
  DG.riftBgCanvas = DG.isRift ? buildRiftCrayonFloorCanvas() : null;
  DG.path = [];
  DG.targetMarker = null;
  const initZ = getDungeonZoom();
  const initVW = 960 / initZ, initVH = 540 / initZ;
  DG.camX = Math.max(0, Math.min(MW * TILE - initVW, DG.player.x - initVW / 2));
  DG.camY = Math.max(0, Math.min(MH * TILE - initVH, DG.player.y - initVH / 2));
  updateDungeonHeader();
  revealAroundPlayer();
  saveDungeonProgress();
  if (!DG.isRift && typeof maybeTriggerDungeonStory === 'function' && DG && DG.dungeon) {
    maybeTriggerDungeonStory(DG.dungeon.id, DG.floor);
  }
}

function updateDungeonHeader() {
  if (!DG) return;
  const maxF = getEffectiveDungeonMaxFloors(DG.dungeon);
  $('dgName').textContent = DG.isRift ? `👁️ ${DG.dungeon.name}` : `#${DG.dungeon.id} ${DG.dungeon.name}`;
  $('dgFloorBadge').textContent = DG.isRift
    ? `${DG.floor}F / ${maxF}F${DG.floor === maxF ? ' (深處守門者)' : ''}｜復活 ${DG.riftRevivesLeft || 0}/1`
    : `${DG.floor}F / ${maxF}F${DG.floor === 8 ? ' (大Boss房)' : (DG.floor === 4 ? ' (中Boss)' : '')}`;
  $('dgThemeBadge').textContent = DG.dungeon.theme;
  $('btnPrevFloor').style.display = (!DG.isRift && DG.floor > 1) ? 'inline-block' : 'none';
  if ($('dgKeyBadge')) $('dgKeyBadge').textContent = `🔑 小鑰匙 ×${(G && G.items && G.items.smallKey) || 0}`;
  updateRunBtnUI();
}

function updateRunBtnUI() {
  const btn = $('btnDgRun');
  if (!btn) return;
  const running = !!(DG && DG.isRunning);
  btn.classList.toggle('running', running);
  btn.textContent = running ? '🏃 奔跑中' : '🚶 走路';
  btn.title = running ? '點擊或按空白鍵切換為走路（降低被怪物察覺機率）' : '點擊或按空白鍵開始奔跑';
}

function toggleDungeonRun(force) {
  if (!DG) return;
  DG._kbRunning = (typeof force === 'boolean') ? force : !DG._kbRunning;
  DG.isRunning = DG._kbRunning;
  updateRunBtnUI();
  AudioSys.sfxClick();
  showToast(DG.isRunning ? '🏃 開始奔跑！（移動加速，但較容易驚動怪物）' : '🚶 恢復走路！（腳步聲減輕，較不容易被怪物察覺）');
}

function revealAroundPlayer() {
  const pxTile = Math.floor(DG.player.x / TILE);
  const pyTile = Math.floor(DG.player.y / TILE);
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const nx = pxTile + dx, ny = pyTile + dy;
      if (nx >= 0 && nx < MW && ny >= 0 && ny < MH) DG.explored[ny][nx] = true;
    }
  }
}

function canWalk(nx, ny) {
  const r = 8;
  const pts = [[nx-r, ny-r], [nx+r, ny-r], [nx-r, ny+r], [nx+r, ny+r]];
  for (const [pxx, pyy] of pts) {
    const tx = Math.floor(pxx / TILE), ty = Math.floor(pyy / TILE);
    if (tx < 0 || tx >= MW || ty < 0 || ty >= MH || DG.grid[ty][tx] !== 0) return false;
  }
  return true;
}

function updateDungeon() {
  if (!DG || BATTLE_TRANSITION.active || $('modalBackdrop').classList.contains('open') || (typeof isStoryDialogueOpen === 'function' && isStoryDialogueOpen())) return;
  // 同層未進戰鬥計時（超過 2 分鐘必定刷出 1 隻該地下城主屬性的殺手怪物；中/大 Boss 層除外）
  const _nowMs = performance.now();
  const _dtMs = Math.min(250, Math.max(0, _nowMs - (DG._lastDungeonTickMs || _nowMs)));
  DG._lastDungeonTickMs = _nowMs;
  const _isBossFloor = (DG.floor === DG.dungeon.floors || DG.floor === 4);
  if (!_isBossFloor && !DG.isRift) {
    DG.idleFloorMs = (DG.idleFloorMs || 0) + _dtMs;
    if (!DG.killerWarned && DG.idleFloorMs >= KILLER_WARN_MS && !DG.enemies.some(e => e.isCalamity)) {
      DG.killerWarned = true;
      if (typeof showToast === 'function') showToast('⚠ 你在此層停留太久，空氣變得異常沉重…');
    }
    if (!DG.killerSpawnedByTimer && DG.idleFloorMs >= KILLER_IDLE_SPAWN_MS) {
      DG.killerSpawnedByTimer = true;
      const spawned = spawnKillerMonsterOnFloor(true);
      if (spawned) {
        if (typeof AudioSys !== 'undefined' && typeof AudioSys.sfxEncounter === 'function') {
          try { AudioSys.sfxEncounter(); } catch {}
        }
        if (typeof showToast === 'function') showToast(`☠ 殺手怪物【${spawned.name}】降臨了！快往樓梯撤離或準備逃命！`);
      }
    }
  }
  if (INPUT.joyActive) {
    DG.isRunning = !!INPUT.joySprint;
  } else {
    DG.isRunning = !!DG._kbRunning;
  }
  const dtScale = (typeof window !== 'undefined' && window.FRAME_DT_SCALE) ? window.FRAME_DT_SCALE : 1;
  let dx = INPUT.dx, dy = INPUT.dy;
  if (INPUT.keys['ArrowLeft'] || INPUT.keys['KeyA']) dx = -1;
  if (INPUT.keys['ArrowRight'] || INPUT.keys['KeyD']) dx = 1;
  if (INPUT.keys['ArrowUp'] || INPUT.keys['KeyW']) dy = -1;
  if (INPUT.keys['ArrowDown'] || INPUT.keys['KeyS']) dy = 1;
  const len = Math.hypot(dx, dy);
  let mvx = 0, mvy = 0;
  if (len > 0.14) {
    // Manual joystick / keyboard cancels tap-to-move
    DG.path = [];
    DG.targetMarker = null;
    const spd = (DG.isRunning ? 2.85 : 1.85) * dtScale;
    mvx = (dx / len) * spd;
    mvy = (dy / len) * spd;
    if (canWalk(DG.player.x + mvx, DG.player.y)) DG.player.x += mvx;
    if (canWalk(DG.player.x, DG.player.y + mvy)) DG.player.y += mvy;
    revealAroundPlayer();
  } else if (DG.path && DG.path.length > 0) {
    const wp = DG.path[0];
    const pdx = wp.x - DG.player.x, pdy = wp.y - DG.player.y;
    const dist = Math.hypot(pdx, pdy);
    const spd = (DG.isRunning ? 2.95 : 1.95) * dtScale;
    if (dist <= spd + 1) {
      mvx = pdx; mvy = pdy;
      DG.player.x = wp.x; DG.player.y = wp.y;
      DG.path.shift();
      if (DG.path.length === 0) DG.targetMarker = null;
    } else {
      mvx = (pdx / dist) * spd; mvy = (pdy / dist) * spd;
      if (canWalk(DG.player.x + mvx, DG.player.y)) DG.player.x += mvx;
      if (canWalk(DG.player.x, DG.player.y + mvy)) DG.player.y += mvy;
    }
    revealAroundPlayer();
  }

  // Undertale-style crisp 4-directional facing & 4-frame walk cycle (snaps cleanly to idle when stopped!)
  if (Math.hypot(mvx, mvy) > 0.15) {
    if (Math.abs(mvx) > Math.abs(mvy)) DG.player.dir = mvx < 0 ? 'left' : 'right';
    else DG.player.dir = mvy < 0 ? 'up' : 'down';
    DG.player.walkTimer = (DG.player.walkTimer || 0) + 1;
    DG.player.walkFrame = Math.floor(DG.player.walkTimer / (DG.isRunning ? 6 : 9)) % 4;
  } else {
    DG.player.walkTimer = 0;
    DG.player.walkFrame = 0;
  }

  // Smooth Moonlighter 960x540 HD camera follow (with 1.65x local zoom on mobile!)
  const camZ = getDungeonZoom();
  const viewW = 960 / camZ, viewH = 540 / camZ;
  const targetX = Math.max(0, Math.min(MW * TILE - viewW, DG.player.x - viewW / 2));
  const targetY = Math.max(0, Math.min(MH * TILE - viewH, DG.player.y - viewH / 2));
  DG.camX += (targetX - DG.camX) * 0.16;
  DG.camY += (targetY - DG.camY) * 0.16;

  if (DG.followerPos) {
    let leadX = DG.player.x, leadY = DG.player.y;
    for (let i = 0; i < 2; i++) {
      const fp = DG.followerPos[i];
      const dx = leadX - fp.x, dy = leadY - fp.y;
      const d = Math.hypot(dx, dy);
      if (d > 28) {
        const vx = (dx / d) * (d - 28) * 0.10;
        const vy = (dy / d) * (d - 28) * 0.10;
        fp.x += vx;
        fp.y += vy;
        if (Math.abs(vx) > 0.12 || Math.abs(vy) > 0.12) {
          fp.dir = Math.abs(vx) >= Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
        }
      } else {
        fp.dir = DG.player.dir || 'down';
      }
      leadX = fp.x; leadY = fp.y;
    }
  }

  // Roaming visible enemies: Calamity hunters, Lizardmen roam/chase freely; other monsters stay within a fixed patrol range
  DG._calamityAlertDist = 9999;
  for (let i = 0; i < DG.enemies.length; i++) {
    const e = DG.enemies[i];
    const distP = Math.hypot(DG.player.x - e.x, DG.player.y - e.y);
    if (e.isCalamity) {
      if (e.fleeCooldown > 0) e.fleeCooldown--;
      if (e.fleeCooldown <= 0 && distP < DG._calamityAlertDist) DG._calamityAlertDist = distP;
      if (e.homeX == null) e.homeX = e.x;
      if (e.homeY == null) e.homeY = e.y;

      const aggroR = TILE * 4.5;
      const dropR = TILE * 7.5;
      const clampX = (x) => Math.max(TILE, Math.min((MW - 1) * TILE, x));
      const clampY = (y) => Math.max(TILE, Math.min((MH - 1) * TILE, y));
      if (e.fleeCooldown > 0) {
        e.chasing = false;
        e.aggroDelay = 0;
        const hd = Math.hypot(e.homeX - e.x, e.homeY - e.y);
        if (hd > 6) {
          e.x = clampX(e.x + ((e.homeX - e.x) / hd) * 0.65);
          e.y = clampY(e.y + ((e.homeY - e.y) / hd) * 0.65);
        }
        continue;
      }

      // 殺手怪物生成後即持續主動追擊主角（僅於逃跑冷卻 8 秒內暫停追擊）
      if (!e.chasing) {
        e.chasing = true;
        e.aggroDelay = 24;
        DG._killerGlitchStart = performance.now();
        DG._killerGlitchUntil = DG._killerGlitchStart + 1050;
        if (typeof AudioSys !== 'undefined') {
          if (typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(0.75, 0.48);
          else if (typeof AudioSys.sfxEncounter === 'function') { try { AudioSys.sfxEncounter(); } catch {} }
        }
      }

      if (e.chasing && distP > 1) {
        if (e.aggroDelay > 0) {
          e.aggroDelay--;
        } else {
          const dtScale = (typeof window !== 'undefined' && window.FRAME_DT_SCALE) ? window.FRAME_DT_SCALE : 1;
          const spd = (e.noWallClip ? 1.48 : 1.55) * dtScale;
          const stepX = ((DG.player.x - e.x) / distP) * spd;
          const stepY = ((DG.player.y - e.y) / distP) * spd;
          if (e.noWallClip) {
            // 次元裂縫殺手怪物不可穿牆：遵守牆壁碰撞，可沿走廊滑行追擊
            const nx = clampX(e.x + stepX);
            const ny = clampY(e.y + stepY);
            if (canWalk(nx, e.y)) e.x = nx;
            if (canWalk(e.x, ny)) e.y = ny;
          } else {
            // 一般地下城殺手怪物可無視牆壁與鐵門，直線穿牆追擊主角
            e.x = clampX(e.x + stepX);
            e.y = clampY(e.y + stepY);
          }
        }
      } else {
        const hd = Math.hypot(e.x - e.homeX, e.y - e.homeY);
        if (hd > TILE * 2.2) {
          const nx = clampX(e.x + ((e.homeX - e.x) / hd) * 0.55);
          const ny = clampY(e.y + ((e.homeY - e.y) / hd) * 0.55);
          if (!e.noWallClip || canWalk(nx, e.y)) e.x = nx;
          if (!e.noWallClip || canWalk(e.x, ny)) e.y = ny;
        } else {
          if (Math.random() < 0.02) {
            const dirs = [[0.32,0],[-0.32,0],[0,0.32],[0,-0.32],[0,0]];
            const pick = dirs[Math.floor(Math.random()*dirs.length)];
            e.vx = pick[0]; e.vy = pick[1];
          }
          const nx = clampX(e.x + e.vx), ny = clampY(e.y + e.vy);
          if (Math.hypot(nx - e.homeX, ny - e.homeY) <= TILE * 2.6) {
            if (!e.noWallClip || canWalk(nx, e.y)) e.x = nx;
            if (!e.noWallClip || canWalk(e.x, ny)) e.y = ny;
          } else { e.vx = -e.vx; e.vy = -e.vy; }
        }
      }
      if (distP < 24 && e.fleeCooldown <= 0) {
        e.chasing = false;
        e.aggroDelay = 0;
        beginBattleTransition(e);
        return;
      }
      continue;
    }
    if (!e.isMidBoss && !e.isBigBoss) {
      if (e.homeX == null) e.homeX = e.x;
      if (e.homeY == null) e.homeY = e.y;
      if (!e.patrolR) e.patrolR = TILE * 2.4;

      const isLiz = (e.kind === 'lizard');
      const stealthMult = DG.isRunning ? 1.0 : 0.52;
      const dropMult = DG.isRunning ? 1.0 : 0.65;
      const aggroR = Math.round((isLiz ? 215 : 118) * stealthMult);
      const dropR = Math.round((isLiz ? 265 : 158) * dropMult);
      const distHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);
      const playerDistHome = Math.hypot(DG.player.x - e.homeX, DG.player.y - e.homeY);

      if (isLiz) {
        if (distP < aggroR) e.chasing = true;
        else if (distP > dropR) e.chasing = false;
      } else {
        if (distP < aggroR && playerDistHome <= e.patrolR + 24) e.chasing = true;
        else if (distP > dropR || playerDistHome > e.patrolR + 36) e.chasing = false;
      }

      if (e.chasing && distP > 1) {
        const chaseSpd = isLiz ? 1.45 : 1.05;
        const cvx = ((DG.player.x - e.x) / distP) * chaseSpd;
        const cvy = ((DG.player.y - e.y) / distP) * chaseSpd;
        if (isLiz) {
          if (canWalk(e.x + cvx, e.y)) e.x += cvx;
          if (canWalk(e.x, e.y + cvy)) e.y += cvy;
        } else {
          if (canWalk(e.x + cvx, e.y) && Math.hypot((e.x + cvx) - e.homeX, e.y - e.homeY) <= e.patrolR) e.x += cvx;
          if (canWalk(e.x, e.y + cvy) && Math.hypot(e.x - e.homeX, (e.y + cvy) - e.homeY) <= e.patrolR) e.y += cvy;
        }
      } else {
        if (!isLiz && distHome > e.patrolR * 0.92) {
          // Return back inside fixed movement range
          const hDist = Math.max(1, distHome);
          const rvx = ((e.homeX - e.x) / hDist) * 0.50;
          const rvy = ((e.homeY - e.y) / hDist) * 0.50;
          if (canWalk(e.x + rvx, e.y)) e.x += rvx;
          if (canWalk(e.x, e.y + rvy)) e.y += rvy;
          e.vx = rvx; e.vy = rvy;
        } else {
          if (Math.random() < 0.025) {
            const dirs = [[0.42,0],[-0.42,0],[0,0.42],[0,-0.42],[0,0]];
            const pick = dirs[Math.floor(Math.random()*dirs.length)];
            e.vx = pick[0]; e.vy = pick[1];
          }
          const nx = e.x + e.vx, ny = e.y + e.vy;
          const inRange = isLiz || Math.hypot(nx - e.homeX, ny - e.homeY) <= e.patrolR;
          if (inRange && canWalk(nx, ny)) {
            e.x = nx; e.y = ny;
          } else {
            e.vx = -e.vx; e.vy = -e.vy;
          }
        }
      }
    }
    if (distP < 20) {
      e.chasing = false;
      beginBattleTransition(e);
      return;
    }
  }

  // 殺手怪物接近音效壓迫：擴至 10 格內 BGM 漸弱至完全消失，並依距離加快心跳與加劇雜訊聲
  if (typeof AudioSys !== 'undefined' && typeof AudioSys.setProximityDuck === 'function') {
    if (DG._calamityAlertDist < KILLER_DREAD_RANGE) {
      const closeness = Math.max(0, Math.min(1, 1 - DG._calamityAlertDist / KILLER_DREAD_RANGE));
      // 約 2.5 格內（closeness >= 0.75）地下城 BGM 完全消失
      const duck = closeness >= 0.75 ? 0 : Math.pow(1 - closeness / 0.75, 1.15);
      AudioSys.setProximityDuck(duck);
      const nowMs = performance.now();
      const hbInterval = 1520 - closeness * 1000; // 10格約 1.52s，貼臉約 0.52s
      if (!DG._lastHeartbeatMs || (nowMs - DG._lastHeartbeatMs) >= hbInterval) {
        DG._lastHeartbeatMs = nowMs;
        if (typeof AudioSys.playHeartbeat === 'function') AudioSys.playHeartbeat(0.32 + closeness * 0.68);
      }
      // 持續性距離雜訊聲：愈近越頻繁、越重、越長
      const staticInterval = Math.max(220, 2100 - Math.pow(closeness, 0.85) * 1860);
      if (!DG._lastKillerStaticMs || (nowMs - DG._lastKillerStaticMs) >= staticInterval) {
        DG._lastKillerStaticMs = nowMs;
        if (typeof AudioSys.playTvStatic === 'function') {
          const stDur = 0.16 + closeness * 0.30;
          const stInt = 0.08 + Math.pow(closeness, 1.25) * 0.88;
          AudioSys.playTvStatic(stDur, stInt);
        }
      }
    } else {
      AudioSys.setProximityDuck(1.0);
      DG._lastKillerStaticMs = 0;
    }
  }

  // 深處恐怖機關：擊敗中 Boss 後（4F 通關或 5F～7F）牆面與轉角隨機伸出深淵觸手
  if (typeof updateDungeonTentacles === 'function') updateDungeonTentacles();

  if (DG.keys && DG.keys.length) {
    for (const ky of DG.keys) {
      if (!ky.collected && Math.hypot(DG.player.x - ky.x, DG.player.y - ky.y) < 22) {
        ky.collected = true;
        G.items.smallKey = (G.items.smallKey || 0) + 1;
        AudioSys.sfxChest();
        persist();
        updateDungeonHeader();
        showToast('🔑 拾取了「小鑰匙」×1！可用於開啟迷宮中鎖上的鐵欄杆。');
      }
    }
  }

  // Proximity-based Interactable Detection (Shop / Chests / Stairs — triggers ONLY when Interact button or E is pressed!)
  $('btnNextFloor').style.display = 'none';
  let best = null;
  let bestDist = Infinity;

  if (DG.shopNpc) {
    const dShop = Math.hypot(DG.player.x - DG.shopNpc.x, DG.player.y - DG.shopNpc.y);
    if (dShop < 48 && dShop < bestDist) {
      bestDist = dShop;
      best = { type: 'shop', x: DG.shopNpc.x, y: DG.shopNpc.y - 56, label: '🏪 進入蜜莉亞商店', locked: false };
    }
  }

  for (const ch of DG.chests) {
    if (ch.opened) continue;
    const dCh = Math.hypot(DG.player.x - ch.x, DG.player.y - ch.y);
    if (dCh < 46 && dCh < bestDist) {
      bestDist = dCh;
      const locked = !!(ch.rare && !DG.bossDefeated);
      const label = locked ? '🔒 稀有寶箱 (先擊敗大Boss)' : (ch.rare ? '🌟 開啟稀有寶箱' : (ch.advanced ? '💎 開啟進階寶箱' : '🧰 開啟寶箱'));
      best = { type: 'chest', target: ch, x: ch.x, y: ch.y - 18, label, locked };
    }
  }

  if (DG.keys) {
    for (const ky of DG.keys) {
      if (ky.collected) continue;
      const dKey = Math.hypot(DG.player.x - ky.x, DG.player.y - ky.y);
      if (dKey < 42 && dKey < bestDist) {
        bestDist = dKey;
        best = { type: 'key', target: ky, x: ky.x, y: ky.y - 16, label: '🔑 拾取小鑰匙', locked: false };
      }
    }
  }

  if (DG.gates) {
    for (const gt of DG.gates) {
      if (gt.opened) continue;
      let minD = 9999;
      for (const [gx, gy] of gt.tiles) {
        const dTile = Math.hypot(DG.player.x - (gx + 0.5) * TILE, DG.player.y - (gy + 0.5) * TILE);
        if (dTile < minD) minD = dTile;
      }
      if (minD < 46 && minD < bestDist) {
        bestDist = minD;
        const hasKey = ((G.items && G.items.smallKey) || 0) > 0;
        best = {
          type: 'gate',
          target: gt,
          x: gt.x,
          y: gt.y - 18,
          label: hasKey ? '🔑 開啟鐵欄杆' : '🔒 鎖上的鐵欄杆 (需小鑰匙)',
          locked: !hasKey
        };
      }
    }
  }

  if (DG.pots) {
    for (const pot of DG.pots) {
      if (pot.broken) continue;
      const dPot = Math.hypot(DG.player.x - pot.x, DG.player.y - pot.y);
      if (dPot < 44 && dPot < bestDist) {
        bestDist = dPot;
        best = { type: 'pot', target: pot, x: pot.x, y: pot.y - 16, label: '🏺 打破小陶罐', locked: false };
      }
    }
  }

  if (DG.stairs.x >= 0 && DG.floor < getEffectiveDungeonMaxFloors(DG.dungeon)) {
    const sx = (DG.stairs.x + 0.5) * TILE, sy = (DG.stairs.y + 0.5) * TILE;
    const dSt = Math.hypot(DG.player.x - sx, DG.player.y - sy);
    if (dSt < 52 && dSt < bestDist) {
      bestDist = dSt;
      const midBossAlive = DG.enemies.some(e => e.isMidBoss);
      best = { type: 'stairs', x: sx, y: sy - 22, label: midBossAlive ? '🔒 樓梯 (先擊敗中Boss)' : '🪜 前往下一層', locked: midBossAlive };
    }
  }

  DG.nearbyInteract = best;
  const btnInt = $('btnDgInteract');
  if (btnInt) {
    if (best) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = `${best.label}${best.locked ? '' : ' (E)'}`;
      btnInt.classList.toggle('locked', !!best.locked);
    } else {
      btnInt.style.display = 'none';
    }
  }
}

function getDungeonZoom() {
  const isMobile = window.innerWidth <= 720 || (window.innerHeight > window.innerWidth && window.innerWidth <= 900);
  return isMobile ? 1.8 : 1.0;
}

function drawDungeonWallBrassPipe(c, sx, sy, tx, ty, dgId, isFinalFloor, tick) {
  const id = Number(dgId) || 1;
  // 確保每個地下城保有既有風格：僅局部區段出現黃銅管線（蒸氣工坊與各關卡第 8 層「不存在的房間」密度較高）
  const isWorkshop = (id === 5);
  const segHash = ((tx * 31 + ty * 73 + id * 19) >>> 0) % 100;
  const runBand = ((Math.floor(tx / 3) * 43 + ty * 29 + id * 11) >>> 0) % 10;
  const hasPipe = isFinalFloor ? (runBand < 7) : isWorkshop ? (runBand < 6) : (runBand < 3);
  if (!hasPipe) return;

  const pipeY = sy + 15;
  const leftIsWallFront = (tx > 0 && DG.grid[ty][tx - 1] === 1 && ty + 1 < MH && DG.grid[ty + 1][tx - 1] === 0);
  const rightIsWallFront = (tx + 1 < MW && DG.grid[ty][tx + 1] === 1 && ty + 1 < MH && DG.grid[ty + 1][tx + 1] === 0);
  const drawStart = leftIsWallFront ? sx : sx + 3;
  const drawEnd = rightIsWallFront ? sx + TILE : sx + TILE - 3;
  const pw = Math.max(0, drawEnd - drawStart);
  if (pw <= 0) return;

  // 黃銅橫管（深銅底影 → 古銅 → 主黃銅 → 上緣高光）
  px(c, drawStart, pipeY - 1, pw, 7, 'rgba(30, 18, 8, 0.55)');
  px(c, drawStart, pipeY, pw, 5, '#8c5e22');
  px(c, drawStart, pipeY + 1, pw, 3, '#c9933b');
  px(c, drawStart, pipeY + 1, pw, 1, '#f0d082');

  // 管線接合環與鉚釘
  if (tx % 2 === 0 || !leftIsWallFront) {
    const jx = !leftIsWallFront ? drawStart : sx + 1;
    px(c, jx, pipeY - 1, 4, 7, '#5c3c16');
    px(c, jx + 1, pipeY, 2, 5, '#d9ab52');
    px(c, jx + 1, pipeY, 2, 1, '#fff0b8');
  }
  if (!rightIsWallFront) {
    // 末端向下折入牆基的彎頭銅管
    const ex = drawEnd - 5;
    px(c, ex, pipeY, 6, 17, '#4f3212');
    px(c, ex + 1, pipeY + 1, 4, 15, '#c9933b');
    px(c, ex + 1, pipeY + 1, 1, 15, '#f0d082');
    px(c, ex - 1, sy + TILE - 4, 8, 4, '#6e471b');
  }

  // 局部迷你壓力錶（僅少數管節）
  if (segHash % 13 === 0) {
    const gx = sx + 16, gy = pipeY - 4;
    px(c, gx - 4, gy - 4, 8, 8, '#4a2f12');
    px(c, gx - 3, gy - 3, 6, 6, '#e0b354');
    px(c, gx - 2, gy - 2, 4, 4, '#f5ebd6');
    const needleX = Math.sin(tick * 0.08 + tx + ty) > 0 ? 1 : -1;
    px(c, gx + (needleX > 0 ? 0 : -1), gy - 1, 2, 1, '#c9302c');
    px(c, gx, gy, 1, 1, '#3b2410');
  }

  // 局部洩壓閥與間歇性白蒸氣噴出特效（每 ~4 秒循環噴發一次）
  const isVent = isFinalFloor ? (segHash % 6 === 0) : isWorkshop ? (segHash % 7 === 0) : (segHash % 9 === 0);
  if (isVent) {
    const vx = sx + 16;
    // 小型黃銅噴嘴與紅銅轉閥
    px(c, vx - 3, pipeY - 5, 6, 5, '#593916');
    px(c, vx - 2, pipeY - 4, 4, 4, '#d6a449');
    px(c, vx - 4, pipeY - 2, 8, 2, '#b8422b');

    // 間歇蒸氣循環（各噴嘴錯開相位，自然不整齊劃一）
    const cycle = ((tick * 0.014 + (tx * 0.37 + ty * 0.61 + id * 0.23)) % 1);
    if (cycle < 0.34) {
      const sp = cycle / 0.34;
      const puffCount = 4;
      c.save();
      for (let i = 0; i < puffCount; i++) {
        const sub = sp - i * 0.14;
        if (sub <= 0 || sub >= 1) continue;
        const alpha = (1 - sub) * 0.58;
        const pxPos = vx + Math.sin(sub * 5 + i * 1.4 + tx) * (2.5 + sub * 5.5);
        const pyPos = (pipeY - 6) - sub * 20;
        const rad = 2.4 + sub * 5.2;
        c.fillStyle = `rgba(242, 246, 250, ${alpha.toFixed(2)})`;
        c.beginPath();
        c.arc(pxPos, pyPos, rad, 0, Math.PI * 2);
        c.fill();
      }
      // 噴口瞬間淡白氣絲閃光
      if (sp < 0.28) {
        c.fillStyle = `rgba(255, 255, 255, ${((1 - sp / 0.28) * 0.65).toFixed(2)})`;
        c.fillRect(vx - 1, pipeY - 9, 2, 4);
      }
      c.restore();
    }
  }
}

function renderDungeon() {
  if (!DG) return;
  const zoom = getDungeonZoom();
  const viewW = 960 / zoom, viewH = 540 / zoom;
  const ox = -Math.round(DG.camX * zoom) / zoom;
  const oy = -Math.round(DG.camY * zoom) / zoom;
  const d = DG.dungeon;
  px(ctx, 0, 0, 960, 540, '#120e1c');

  ctx.save();
  if (zoom !== 1.0) {
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = false;
  }

  // Compute visible tile bounds for crisp HD Moonlighter rendering
  const x0 = Math.max(0, Math.floor(DG.camX / TILE) - 1);
  const y0 = Math.max(0, Math.floor(DG.camY / TILE) - 1);
  const x1 = Math.min(MW - 1, Math.ceil((DG.camX + viewW) / TILE) + 1);
  const y1 = Math.min(MH - 1, Math.ceil((DG.camY + viewH) / TILE) + 1);

  // Zelda: The Minish Cap-Inspired Lush 2D Beveled Dungeon Tiles & Sculpted Walls
  if (DG.isRift && DG.riftBgCanvas) {
    ctx.drawImage(DG.riftBgCanvas, ox, oy);
  } else for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const sx = ox + x * TILE, sy = oy + y * TILE;
      if (DG.grid[y][x] === 1) {
        const floorBelow = (y + 1 < MH && DG.grid[y + 1][x] === 0);
        const floorAbove = (y > 0 && DG.grid[y - 1][x] === 0);
        const floorLeft  = (x > 0 && DG.grid[y][x - 1] === 0);
        const floorRight = (x + 1 < MW && DG.grid[y][x + 1] === 0);
        if (floorBelow) {
          // Sculpted Minish Cap 3D-perspective stone masonry front wall
          px(ctx, sx, sy, TILE, 9, d.wallCol);
          px(ctx, sx, sy + 7, TILE, 2, 'rgba(255,255,255,0.22)'); // bright sunlit stone bevel
          px(ctx, sx, sy + 9, TILE, TILE - 9, d.wallFace || d.wallCol);
          // Alternating carved stone blocks with highlights & mortar grooves
          px(ctx, sx + 1, sy + 10, 14, 9, 'rgba(255,255,255,0.06)');
          px(ctx, sx + 17, sy + 10, 14, 9, 'rgba(0,0,0,0.07)');
          px(ctx, sx, sy + 20, TILE, 1.5, 'rgba(0,0,0,0.32)');
          px(ctx, sx + 16, sy + 9, 1.5, 11, 'rgba(0,0,0,0.28)');
          px(ctx, sx + 8, sy + 21, 1.5, 11, 'rgba(0,0,0,0.28)');
          px(ctx, sx + 24, sy + 21, 1.5, 11, 'rgba(0,0,0,0.28)');
          px(ctx, sx, sy + TILE - 3, TILE, 3, 'rgba(0,0,0,0.26)'); // wall base plinth
          // Subtle theme accent vine / rune trim on every 4th wall
          if ((x * 7 + y * 3) % 5 === 0) {
            px(ctx, sx + 11, sy + 12, 10, 3, d.accentCol || '#7ef2c8');
          }
          // 蒸氣龐克世界觀共通裝飾：不更動既有地城主題配色，局部嵌設黃銅管線、壓力錶與間歇噴氣閥
          drawDungeonWallBrassPipe(ctx, sx, sy, x, y, d.id, DG.floor === DG.dungeon.floors, animTick);
        } else {
          // Deep shaded dungeon wall roof with crisp beveled stone rims bordering walkable rooms
          px(ctx, sx, sy, TILE, TILE, '#0d0a17');
          if (floorAbove || floorLeft || floorRight) {
            px(ctx, sx + 1, sy + 1, TILE - 2, TILE - 2, d.wallCol);
            if (floorAbove) px(ctx, sx, sy + 1, TILE, 3, 'rgba(255,255,255,0.16)');
            if (floorLeft)  px(ctx, sx + 1, sy, 3, TILE, 'rgba(255,255,255,0.14)');
            if (floorRight) px(ctx, sx + TILE - 4, sy, 3, TILE, 'rgba(0,0,0,0.32)');
          }
        }
      } else {
        // Lush Minish Cap Beveled Flagstone Floor
        px(ctx, sx, sy, TILE, TILE, d.floorCol);
        // Sunlit top-left bevel & shaded bottom-right stone groove
        px(ctx, sx + 1, sy + 1, TILE - 2, 1.5, 'rgba(255,255,255,0.11)');
        px(ctx, sx + 1, sy + 1, 1.5, TILE - 2, 'rgba(255,255,255,0.08)');
        px(ctx, sx, sy + TILE - 1.5, TILE, 1.5, 'rgba(0,0,0,0.18)');
        px(ctx, sx + TILE - 1.5, sy, 1.5, TILE, 'rgba(0,0,0,0.15)');
        // Theme-Differentiated Moonlighter Floor Architecture (Circuits / Planks / Ice / Lava / Caustics / Runes!)
        const th = d.theme || '';
        if (th.includes('沙漠') || th.includes('礦坑')) {
          // Moonlighter Desert Dungeon sandstone copper geometric circuit lines (附圖3!)
          if ((x + y) % 2 === 0) px(ctx, sx + 2, sy + 2, TILE - 4, TILE - 4, 'rgba(255,230,170,0.07)');
          if (x % 3 === 0) px(ctx, sx + 15, sy, 2, TILE, 'rgba(240,145,65,0.34)');
          if (y % 4 === 0) px(ctx, sx, sy + 15, TILE, 2, 'rgba(240,145,65,0.34)');
        } else if (th.includes('蒸氣') || th.includes('鐘樓')) {
          // Moonlighter Dark-Wood Plank & Riveted Brass Floor (附圖2!)
          px(ctx, sx, sy + 10, TILE, 1, 'rgba(0,0,0,0.28)');
          px(ctx, sx, sy + 21, TILE, 1, 'rgba(0,0,0,0.28)');
          if ((x * 3 + y) % 5 === 0) px(ctx, sx + 12, sy + 12, 8, 8, 'rgba(240,178,72,0.18)');
        } else if (th.includes('科技') || th.includes('賽博') || th.includes('雷電')) {
          // Neon Circuit Grid Floor
          if (x % 2 === 0) px(ctx, sx + 15, sy, 1.5, TILE, 'rgba(78,242,242,0.16)');
          if (y % 3 === 0) px(ctx, sx, sy + 15, TILE, 1.5, d.accentCol ? d.accentCol + '33' : 'rgba(255,79,216,0.18)');
        } else if (th.includes('海洋') || th.includes('深海')) {
          // Animated Shimmering Water Caustics
          const wWave = Math.round(Math.sin(animTick * 0.06 + x + y) * 3);
          if ((x + y) % 2 === 0) px(ctx, sx + 6 + wWave, sy + 10, 14, 2, 'rgba(130,235,255,0.18)');
        } else if (th.includes('火山')) {
          // Glowing Molten Basalt Fissures
          if ((x * 5 + y * 7) % 6 === 0) px(ctx, sx + 4, sy + 14, 24, 2, 'rgba(255,110,45,0.45)');
        } else if (th.includes('冰原')) {
          // Frosted Crystalline Ice Sheen
          if ((x + y) % 2 === 0) px(ctx, sx + 4, sy + 4, 10, 2, 'rgba(235,252,255,0.25)');
          if ((x * 3 + y) % 5 === 0) px(ctx, sx + 14, sy + 18, 8, 2, 'rgba(180,240,255,0.28)');
        } else if (th.includes('草原') || th.includes('叢林') || th.includes('竹林')) {
          if ((x + y) % 2 === 0) px(ctx, sx + 2, sy + 2, TILE - 4, TILE - 4, 'rgba(160,245,150,0.05)');
          if ((x * 7 + y * 5) % 9 === 0) px(ctx, sx + 5, sy + 5, 8, 5, 'rgba(110,210,120,0.25)');
        } else {
          // Moonlighter Golem/Ruin/Void Glowing Runic Stone Tiles (附圖1!)
          if ((x + y) % 2 === 0) px(ctx, sx + 2, sy + 2, TILE - 4, TILE - 4, 'rgba(255,255,255,0.04)');
          if ((x * 5 + y * 3) % 7 === 0) px(ctx, sx + 10, sy + 10, 6, 6, (d.accentCol || '#52f2c8') + '38');
        }
        // Soft directional cast drop shadows from top AND left walls (iconic Minish Cap depth!)
        if (y > 0 && DG.grid[y - 1][x] === 1) {
          px(ctx, sx, sy, TILE, 7, 'rgba(0,0,0,0.28)');
          px(ctx, sx, sy + 7, TILE, 3, 'rgba(0,0,0,0.12)');
        }
        if (x > 0 && DG.grid[y][x - 1] === 1) {
          px(ctx, sx, sy, 5, TILE, 'rgba(0,0,0,0.18)');
        }
      }
    }
  }

  // Minish Cap Props (Mosaic Medallions, Shop Rug, Carved Pillars, Flickering Braziers/Torches)
  const flicker = 0.86 + Math.sin(animTick * 0.24) * 0.14;
  for (const p of DG.props) {
    if (p.x < x0 - 1 || p.x > x1 + 1 || p.y < y0 - 1 || p.y > y1 + 1) continue;
    const sx = ox + p.x * TILE, sy = oy + p.y * TILE;
    if (p.type === 'carpet') {
      px(ctx, sx + 2, sy, TILE - 4, TILE, '#852236');
      px(ctx, sx + 4, sy, 2, TILE, '#f2c94c');
      px(ctx, sx + TILE - 6, sy, 2, TILE, '#f2c94c');
    } else if (p.type === 'medallion') {
      // Ornate Minish Cap carved floor medallion
      px(ctx, sx + 2, sy + 2, TILE - 4, TILE - 4, 'rgba(0,0,0,0.22)');
      px(ctx, sx + 5, sy + 5, TILE - 10, TILE - 10, d.accentCol || '#7ef2c8');
      px(ctx, sx + 8, sy + 8, TILE - 16, TILE - 16, d.floorCol);
      px(ctx, sx + 13, sy + 13, 6, 6, '#ffe066');
    } else if (p.type === 'shopRug') {
      // Cozy emerald-and-gold shop carpet + mini wooden potion display table!
      px(ctx, sx - 10, sy - 6, TILE + 20, TILE + 14, '#1f5436');
      px(ctx, sx - 8, sy - 4, TILE + 16, TILE + 10, '#f2c94c');
      px(ctx, sx - 6, sy - 2, TILE + 12, TILE + 6, '#2f7a4f');
      // Mini wooden counter with red & blue potions to her right
      px(ctx, sx + TILE - 2, sy + 8, 14, 14, '#5e381d');
      px(ctx, sx + TILE - 1, sy + 9, 12, 5, '#8c5830');
      px(ctx, sx + TILE + 1, sy + 5, 4, 5, '#ff5964'); // red HP potion
      px(ctx, sx + TILE + 7, sy + 5, 4, 5, '#4cd6ff'); // blue MP potion
    } else if (p.type === 'crate') {
      // Moonlighter-style sculpted wooden dungeon crate with diagonal plank & cast shadow!
      px(ctx, sx + 5, sy + 24, 24, 6, 'rgba(20,14,30,0.38)');
      px(ctx, sx + 4, sy + 5, 24, 22, '#5e381d');
      px(ctx, sx + 6, sy + 7, 20, 18, '#8f5932');
      px(ctx, sx + 6, sy + 7, 20, 4, '#b87a48'); // warm sunlit top plank
      px(ctx, sx + 8, sy + 11, 16, 2, '#5e381d');
      px(ctx, sx + 8, sy + 18, 16, 2, '#5e381d');
      px(ctx, sx + 14, sy + 9, 4, 14, '#784826');
    } else if (p.type === 'tuft') {
      px(ctx, sx + 6, sy + 18, 10, 6, 'rgba(30,22,42,0.22)');
      px(ctx, sx + 7, sy + 14, 3, 7, d.accentCol || '#6fd47c');
      px(ctx, sx + 11, sy + 12, 3, 9, '#8ee88a');
      px(ctx, sx + 15, sy + 15, 3, 6, d.accentCol || '#6fd47c');
    } else if (p.type === 'decal') {
      px(ctx, sx + 7, sy + 11, 9, 2, 'rgba(0,0,0,0.24)');
      px(ctx, sx + 13, sy + 13, 6, 2, d.accentCol || 'rgba(110,180,110,0.4)');
    } else if (p.type === 'pillar') {
      px(ctx, sx + 5, sy + 26, 24, 6, 'rgba(0,0,0,0.38)');
      px(ctx, sx + 6, sy + 3, 20, 25, d.wallFace || d.wallCol);
      px(ctx, sx + 8, sy + 5, 5, 22, 'rgba(255,255,255,0.14)'); // sunlit pillar flute
      px(ctx, sx + 4, sy, 24, 6, d.accentCol || '#c9c2de');
      px(ctx, sx + 5, sy + 1, 22, 2, 'rgba(255,255,255,0.32)');
    } else if (p.type === 'torch') {
      px(ctx, sx + 13, sy + 14, 6, 11, '#523925');
      px(ctx, sx + 11, sy + 13, 10, 3, '#c48f3d'); // brass brazier bowl
      px(ctx, sx + 12, sy + 8, 8, 6, '#ff8c2b');
      px(ctx, sx + 14, sy + 5, 4, 5, '#fff5a8');
      ctx.fillStyle = `rgba(255, 198, 92, ${0.18 * flicker})`;
      ctx.beginPath();
      ctx.arc(sx + 16, sy + 12, 34 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Grayscale Carved Rock/Stone Stairs (灰階岩石材質樓梯)
  if (DG.stairs.x >= 0) {
    const sx = ox + DG.stairs.x * TILE, sy = oy + DG.stairs.y * TILE;
    // Outer stone curb & dark stairwell recess
    px(ctx, sx, sy, TILE, TILE, '#3d414a');
    px(ctx, sx + 2, sy + 2, TILE - 4, TILE - 4, '#1c1e24');
    // Left & right carved granite side walls
    px(ctx, sx + 1, sy + 1, 3, TILE - 2, '#7d838f');
    px(ctx, sx + TILE - 4, sy + 1, 3, TILE - 2, '#555a66');
    // 5 stepped grayscale granite treads with sunlit bevels & mortar shading
    const shades = ['#a6acb8', '#9096a3', '#7a808c', '#636873', '#4c5059'];
    for (let i = 0; i < 5; i++) {
      const syStep = sy + 3 + i * 5;
      px(ctx, sx + 4, syStep, TILE - 8, 4, shades[i]);
      px(ctx, sx + 4, syStep, TILE - 8, 1, '#cfd4de'); // crisp rock top bevel
      px(ctx, sx + 4, syStep + 4, TILE - 8, 1, '#262930'); // step drop shadow
      if (i % 2 === 0) px(ctx, sx + 12 + i, syStep + 2, 3, 1, '#484c54'); // rock grain
    }
    // Show Bouncing Stairs Guide Arrow & Clickable Prompt ONLY when player approaches near the stairs!
    const stDist = Math.hypot(DG.player.x - (DG.stairs.x + 0.5) * TILE, DG.player.y - (DG.stairs.y + 0.5) * TILE);
    if (stDist < 96) {
      const midBossAlive = DG.enemies.some(e => e.isMidBoss);
      const bounce = Math.round(Math.sin(animTick * 0.14) * 3);
      const gx = sx + 16, gy = sy - 10 + bounce;
      ctx.fillStyle = midBossAlive ? '#ff6b78' : '#ffe066';
      ctx.beginPath();
      ctx.moveTo(gx, sy - 2 + bounce);
      ctx.lineTo(gx - 6, sy - 9 + bounce);
      ctx.lineTo(gx + 6, sy - 9 + bounce);
      ctx.closePath();
      ctx.fill();
      const labelTxt = midBossAlive ? '🔒 先擊敗中Boss' : '🪨 樓梯・靠近按互動鈕';
      ctx.font = 'bold 11px sans-serif';
      const tw = ctx.measureText(labelTxt).width + 12;
      const bx = Math.round(gx - tw / 2), by = Math.round(gy - 18);
      ctx.fillStyle = 'rgba(18, 15, 32, 0.92)';
      ctx.fillRect(bx, by, tw, 17);
      ctx.strokeStyle = midBossAlive ? '#ff6b78' : '#ffe066';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 16);
      ctx.fillStyle = midBossAlive ? '#ffc2c8' : '#fff4b8';
      ctx.fillText(labelTxt, bx + 6, by + 12);
    }
  }

  // Shopkeeper NPC (蜜莉亞) on Dungeon 1F — 共用城鎮藥師蜜莉亞模組與貼圖
  if (DG.shopNpc) {
    const miliaNpc = (typeof TOWN_NPCS !== 'undefined') ? TOWN_NPCS.find(n => n.id === 'npc_alchemist') : null;
    if (miliaNpc && typeof drawTownNpc === 'function') {
      const prevAlign = ctx.textAlign;
      drawTownNpc(ctx, { ...miliaNpc, x: ox + DG.shopNpc.x, y: oy + DG.shopNpc.y, name: '🔔 商店 蜜莉亞' }, animTick);
      ctx.textAlign = prevAlign;
    } else {
      const nx = Math.round(ox + DG.shopNpc.x - 16);
      const ny = Math.round(oy + DG.shopNpc.y - 28);
      drawShopkeeperSprite(ctx, nx, ny, 1, animTick);
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#000';
      ctx.fillText('🔔 商店 蜜莉亞', nx - 12, ny - 3);
      ctx.fillStyle = '#ffe680';
      ctx.fillText('🔔 商店 蜜莉亞', nx - 13, ny - 4);
    }
  }

  // Chests (Normal / Advanced Hard-Quiz Chest / Rare Boss Chest)
  for (const ch of DG.chests) {
    drawChestSprite(ctx, ox + ch.x - 10, oy + ch.y - 10, 1.35, ch.opened, ch.rare, !!ch.advanced);
  }

  // Locked Iron Gates (高精細鍛造鐵柵欄／地城牢門)
  if (DG.gates) {
    for (const gt of DG.gates) {
      if (gt.opened) continue;
      const numTiles = gt.tiles.length;
      for (let ti = 0; ti < numTiles; ti++) {
        const [gx, gy] = gt.tiles[ti];
        const sx = Math.round(ox + gx * TILE), sy = Math.round(oy + gy * TILE);
        const isFirst = (ti === 0);
        const isLast = (ti === numTiles - 1);

        if (gt.orientation === 'h') {
          // 1. 投射在地面上的柵欄條狀陰影（建立強烈的立體感）
          px(ctx, sx, sy + 24, TILE, 7, 'rgba(10, 8, 16, 0.38)');
          for (let bx = 3; bx <= 27; bx += 6) {
            px(ctx, sx + bx + 1, sy + 2, 4, TILE - 3, 'rgba(8, 6, 14, 0.32)');
          }

          // 2. 三道鍛鐵橫梁（頂梁／中鎖梁／底門檻，含深描邊、立體斜角高光與底陰影）
          const drawRail = (ry) => {
            px(ctx, sx, ry - 1, TILE, 6, '#14171f');
            px(ctx, sx, ry, TILE, 4, '#464d5c');
            px(ctx, sx, ry, TILE, 1, '#a9b6cc');
            px(ctx, sx, ry + 3, TILE, 1, '#262b36');
          };
          drawRail(sy + 4);
          drawRail(sy + 14);
          drawRail(sy + 23);

          // 3. 圓柱狀垂直鍛鐵柵欄桿（左亮右暗＋頂端矛尖飾頭）
          for (let bx = 3; bx <= 27; bx += 6) {
            const x = sx + bx;
            // 矛尖飾頭（尖頂＋頸環）
            px(ctx, x, sy - 1, 4, 3, '#14171f');
            px(ctx, x + 1, sy, 2, 2, '#9aa8bf');
            px(ctx, x + 1, sy, 1, 1, '#e1ebfa');
            // 鐵桿主體
            px(ctx, x - 1, sy + 2, 6, TILE - 3, '#14171f');
            px(ctx, x, sy + 2, 4, TILE - 4, '#566073');
            px(ctx, x, sy + 2, 1, TILE - 4, '#c2cfe3');     // 左側金屬反光
            px(ctx, x + 1, sy + 2, 1, TILE - 4, '#7d899e');
            px(ctx, x + 3, sy + 2, 1, TILE - 4, '#2b303d'); // 右側圓柱背光
            // 與橫梁交界處的鍛造鉚釘
            for (const ry of [sy + 5, sy + 15, sy + 24]) {
              px(ctx, x + 1, ry, 2, 2, '#8b7355');
              px(ctx, x + 1, ry, 1, 1, '#d9b87c');
            }
          }

          // 4. 門兩端嵌入石牆的鐵扣底座
          if (isFirst) {
            px(ctx, sx, sy + 1, 5, TILE - 2, '#1d1a24');
            px(ctx, sx, sy + 2, 4, TILE - 4, '#6d6978');
            px(ctx, sx, sy + 2, 4, 2, '#a39eb0');
            px(ctx, sx + 1, sy + 6, 2, 2, '#e5b24c');
            px(ctx, sx + 1, sy + 22, 2, 2, '#e5b24c');
          }
          if (isLast) {
            px(ctx, sx + TILE - 5, sy + 1, 5, TILE - 2, '#1d1a24');
            px(ctx, sx + TILE - 4, sy + 2, 4, TILE - 4, '#6d6978');
            px(ctx, sx + TILE - 4, sy + 2, 4, 2, '#a39eb0');
            px(ctx, sx + TILE - 3, sy + 6, 2, 2, '#e5b24c');
            px(ctx, sx + TILE - 3, sy + 22, 2, 2, '#e5b24c');
          }
        } else {
          // 垂直向鐵柵欄門（透視側視＋地板投影＋橫桿＋嵌入式門框）
          px(ctx, sx + 18, sy, 8, TILE, 'rgba(10, 8, 16, 0.36)');
          const drawVRail = (rx) => {
            px(ctx, rx - 1, sy, 6, TILE, '#14171f');
            px(ctx, rx, sy, 4, TILE, '#464d5c');
            px(ctx, rx, sy, 1, TILE, '#a9b6cc');
            px(ctx, rx + 3, sy, 1, TILE, '#262b36');
          };
          drawVRail(sx + 5);
          drawVRail(sx + 14);
          drawVRail(sx + 22);

          for (let by = 3; by <= 27; by += 6) {
            const y = sy + by;
            px(ctx, sx + 1, y - 1, TILE - 2, 6, '#14171f');
            px(ctx, sx + 2, y, TILE - 4, 4, '#566073');
            px(ctx, sx + 2, y, TILE - 4, 1, '#c2cfe3');
            px(ctx, sx + 2, y + 1, TILE - 4, 1, '#7d899e');
            px(ctx, sx + 2, y + 3, TILE - 4, 1, '#2b303d');
            for (const rx of [sx + 6, sx + 15, sx + 23]) {
              px(ctx, rx, y + 1, 2, 2, '#8b7355');
              px(ctx, rx, y + 1, 1, 1, '#d9b87c');
            }
          }

          if (isFirst) {
            px(ctx, sx + 2, sy, TILE - 4, 5, '#1d1a24');
            px(ctx, sx + 3, sy, TILE - 6, 4, '#6d6978');
            px(ctx, sx + 3, sy, TILE - 6, 1, '#a39eb0');
          }
          if (isLast) {
            px(ctx, sx + 2, sy + TILE - 5, TILE - 4, 5, '#1d1a24');
            px(ctx, sx + 3, sy + TILE - 4, TILE - 6, 4, '#6d6978');
          }
        }
      }

      // 5. 中央交叉鎖鏈與立體斜角黃銅重鎖（僅取其中一側相連的鐵門群組置中，避免兩側鐵門平均後飄到房間中央）
      const visited = new Set();
      const tileSet = new Set(gt.tiles.map(([gx, gy]) => `${gx},${gy}`));
      const clusters = [];
      for (const [sx0, sy0] of gt.tiles) {
        const k0 = `${sx0},${sy0}`;
        if (visited.has(k0)) continue;
        const comp = [];
        const q = [[sx0, sy0]];
        visited.add(k0);
        while (q.length) {
          const [cx, cy] = q.shift();
          comp.push([cx, cy]);
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const nk = `${cx + dx},${cy + dy}`;
            if (tileSet.has(nk) && !visited.has(nk)) {
              visited.add(nk);
              q.push([cx + dx, cy + dy]);
            }
          }
        }
        clusters.push(comp);
      }
      const lockCluster = (clusters.length ? clusters[0] : gt.tiles);
      let minGx = Infinity, maxGx = -Infinity, minGy = Infinity, maxGy = -Infinity;
      for (const [gx, gy] of lockCluster) {
        if (gx < minGx) minGx = gx;
        if (gx > maxGx) maxGx = gx;
        if (gy < minGy) minGy = gy;
        if (gy > maxGy) maxGy = gy;
      }
      const lx = Math.round(ox + ((minGx + maxGx + 1) * TILE) / 2);
      const ly = Math.round(oy + ((minGy + maxGy + 1) * TILE) / 2);
      // 鎖鏈（水平門繞左右鐵桿，垂直門繞上下鐵桿，嚴格對稱置中）
      if (gt.orientation === 'h') {
        px(ctx, lx - 10, ly - 2, 20, 4, '#14171f');
        px(ctx, lx - 9, ly - 1, 4, 2, '#8f9cb0');
        px(ctx, lx - 4, ly - 1, 4, 2, '#5c6678');
        px(ctx, lx + 1, ly - 1, 4, 2, '#8f9cb0');
        px(ctx, lx + 5, ly - 1, 4, 2, '#5c6678');
      } else {
        px(ctx, lx - 2, ly - 10, 4, 20, '#14171f');
        px(ctx, lx - 1, ly - 9, 2, 4, '#8f9cb0');
        px(ctx, lx - 1, ly - 4, 2, 4, '#5c6678');
        px(ctx, lx - 1, ly + 1, 2, 4, '#8f9cb0');
        px(ctx, lx - 1, ly + 5, 2, 4, '#5c6678');
      }
      // 鎖鉤 U 形鋼環（對稱於 lx，鎖身置中於 ly）
      px(ctx, lx - 5, ly - 9, 10, 6, '#181312');
      px(ctx, lx - 4, ly - 8, 8, 5, '#b8c4d9');
      px(ctx, lx - 3, ly - 8, 3, 2, '#f0f6ff');
      px(ctx, lx - 2, ly - 6, 4, 3, '#181312');
      // 黃銅厚鎖本體（14×12 嚴格置中於 (lx, ly)）
      px(ctx, lx - 7, ly - 4, 14, 12, '#1e140c');
      px(ctx, lx - 6, ly - 3, 12, 10, '#b57e22');
      px(ctx, lx - 5, ly - 2, 10, 8, '#e8b948');
      px(ctx, lx - 5, ly - 2, 10, 2, '#ffeb99');
      px(ctx, lx - 5, ly + 4, 10, 2, '#9c6817');
      // 四角微鉚釘與正中央鎖孔
      px(ctx, lx - 4, ly - 1, 1, 1, '#fff6cc');
      px(ctx, lx + 3, ly - 1, 1, 1, '#fff6cc');
      px(ctx, lx - 4, ly + 3, 1, 1, '#7a4f10');
      px(ctx, lx + 3, ly + 3, 1, 1, '#7a4f10');
      px(ctx, lx - 1, ly, 2, 2, '#1e140c');
      px(ctx, lx - 1, ly + 2, 2, 2, '#1e140c');
    }
  }

  // Collectible Small Keys (小鑰匙)
  if (DG.keys) {
    const bob = Math.round(Math.sin(animTick * 0.1) * 2);
    for (const ky of DG.keys) {
      if (ky.collected) continue;
      const kx = Math.round(ox + ky.x), kyy = Math.round(oy + ky.y) + bob;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.22)';
      ctx.beginPath();
      ctx.arc(kx, Math.round(oy + ky.y), 11, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, kx - 5, kyy - 6, 7, 7, '#2a1b0e');
      px(ctx, kx - 4, kyy - 5, 5, 5, '#ffd859');
      px(ctx, kx - 2, kyy - 3, 2, 2, '#2a1b0e');
      px(ctx, kx + 1, kyy - 2, 7, 3, '#2a1b0e');
      px(ctx, kx + 1, kyy - 1, 6, 2, '#f2b824');
      px(ctx, kx + 4, kyy + 1, 2, 3, '#ffd859');
      px(ctx, kx + 7, kyy + 1, 1, 2, '#ffd859');
    }
  }

  // Breakable Clay Pots (小陶罐) & Shatter Particles
  if (DG.pots) {
    for (const pot of DG.pots) {
      drawPotSprite(ctx, ox + pot.x, oy + pot.y, pot.broken);
    }
  }
  if (DG.potParticles && DG.potParticles.length) {
    DG.potParticles = DG.potParticles.filter(pt => pt.life > 0);
    for (const pt of DG.potParticles) {
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.16; pt.life--;
      px(ctx, ox + pt.x, oy + pt.y, pt.sz, pt.sz, pt.col);
    }
  }

  // Enemies & Custom 64x64 Boss Models (integer-snapped to prevent flicker!)
  for (const e of DG.enemies) {
    const ex = Math.round(ox + e.x - 13);
    const ey = Math.round(oy + e.y - 14);
    if (e.isCalamity) {
      const cScale = 0.86; // 比一般怪放大約 1.3 倍
      const footX = Math.round(ox + e.x);
      const footY = Math.round(oy + e.y + 8);
      const eTx = Math.floor(e.x / TILE), eTy = Math.floor(e.y / TILE);
      const inWall = !!(DG.grid[eTy] && DG.grid[eTy][eTx] === 1);
      if (typeof drawCalamityAura === 'function') {
        drawCalamityAura(ctx, footX, footY - 3, 25, 10, animTick, e.tint || '#b06ef3');
      }
      if (typeof drawDpCalamitySprite === 'function') {
        ctx.save();
        if (inWall) ctx.globalAlpha = 0.72; // 穿牆時呈半透明幽影壓迫感
        drawDpCalamitySprite(ctx, e.dpId, footX, footY, cScale, false);
        ctx.restore();
      }
      const hiddenLv = (G.level < (e.lv || 99) + 5);
      const tag = hiddenLv ? '☠ Lv.??' : `☠ Lv.${e.lv}`;
      ctx.font = 'bold 9.5px sans-serif';
      const tw = ctx.measureText(tag).width;
      const tx = Math.round(footX - tw / 2) - 4;
      const ty = Math.round(footY - 64 * cScale) - 10;
      ctx.fillStyle = hiddenLv ? 'rgba(54,6,22,0.94)' : 'rgba(54,36,8,0.94)';
      ctx.fillRect(tx, ty, tw + 8, 12);
      ctx.strokeStyle = hiddenLv ? '#ff4d6d' : '#ffd859';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, ty, tw + 8, 12);
      ctx.fillStyle = hiddenLv ? '#ff8fa3' : '#ffe066';
      ctx.fillText(tag, tx + 4, ty + 9);
      if (e.chasing) {
        const alertTxt = e.aggroDelay > 0 ? '!!' : '!';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#ff3347';
        ctx.fillText(alertTxt, footX - (e.aggroDelay > 0 ? 5 : 2), ty - 3);
      }
      continue;
    }
    if (e.isBigBoss || e.isMidBoss) {
      const bScale = e.isBigBoss ? 0.92 : 0.78;
      const bw = Math.round(64 * bScale);
      drawBossSprite(ctx, Math.round(ox + e.x - bw / 2), Math.round(oy + e.y - bw * 0.72), bScale, e.name, e.isBigBoss, animTick, d.accentCol || '#ffe066');
      ctx.font = 'bold 10px sans-serif';
      const tag = (e.isBigBoss ? '👑 ' : '⚔️ ') + e.name;
      const tw = ctx.measureText(tag).width;
      ctx.fillStyle = '#000';
      ctx.fillText(tag, Math.round(ox + e.x - tw / 2) + 1, Math.round(oy + e.y - bw * 0.74) - 2);
      ctx.fillStyle = e.isBigBoss ? '#ffe066' : '#e0b8ff';
      ctx.fillText(tag, Math.round(ox + e.x - tw / 2), Math.round(oy + e.y - bw * 0.74) - 3);
    } else {
      if (e.isElite && typeof drawEliteAura === 'function') {
        drawEliteAura(ctx, ex + 14, ey + 15, 21, 12, animTick);
      }
      drawEnemySprite(ctx, ex - 2, ey - 2, 1.40, e.kind, e.tint, e.chasing, e.pal, e.dgId, e.dpId);
      if (e.isElite) {
        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = 'rgba(64,12,26,0.92)';
        ctx.fillRect(ex - 2, ey - 15, 32, 11);
        ctx.strokeStyle = '#ff9d2e'; ctx.lineWidth = 1;
        ctx.strokeRect(ex - 2, ey - 15, 32, 11);
        ctx.fillStyle = '#ffdf6b';
        ctx.fillText('★菁英', ex + 1, ey - 6);
      }
    }
    if (e.chasing) {
      px(ctx, ex + 11, ey - 10, 4, 7, '#ff3347');
      px(ctx, ex + 11, ey - 2, 4, 2, '#ff3347');
      px(ctx, ex + 12, ey - 9, 2, 5, '#ffe066');
    }
  }

  // Tap-to-Move destination ripple marker
  if (DG.targetMarker) {
    const mx = Math.round(ox + DG.targetMarker.x);
    const my = Math.round(oy + DG.targetMarker.y);
    const rad = 5 + Math.sin(animTick * 0.2) * 3;
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Active Companions physically following behind Hero inside the Dungeon (Moonlighter Familiars!)
  if (DG.followerPos && G.activeCompanions && G.activeCompanions.length) {
    G.activeCompanions.forEach((cid, idx) => {
      const fp = DG.followerPos[idx];
      if (!fp) return;
      drawCompanionSprite(ctx, Math.round(ox + fp.x - 14), Math.round(oy + fp.y - 16), 0.95, cid, animTick + idx * 14, fp.dir || DG.player.dir || 'down');
    });
  }

  // Player (Pokémon Gen-3 GBA Overworld 32x36 sprite with crisp 4-dir walk cycle!)
  const pxScreen = Math.round(ox + DG.player.x - 16);
  const pyScreen = Math.round(oy + DG.player.y - 26);
  drawHeroSprite(ctx, pxScreen, pyScreen, 1, G.gender, G.classId, DG.player.walkFrame || 0, null, null, DG.player.dir || 'down');

  // 深處牆面與轉角隨機伸出的章魚觸手（覆蓋於地板／邊角上）
  if (typeof drawDungeonTentacles === 'function') drawDungeonTentacles(ctx, ox, oy);

  ctx.restore();

  // 被觸手擊中時的暗紅畫面邊緣閃爍
  if (DG._tentacleFlash > 0) {
    const tf = DG._tentacleFlash / 16;
    ctx.save();
    ctx.fillStyle = `rgba(180, 14, 38, ${(tf * 0.34).toFixed(2)})`;
    ctx.fillRect(0, 0, 960, 540);
    ctx.restore();
  }

  // Theme-Matched Moonlighter Atmospheric Particles (Snow / Embers / Bubbles / Sand / Fireflies / Neon Sparks!)
  const pTh = d.theme || '';
  const pCol = pTh.includes('冰原') ? 'rgba(235,252,255,0.62)'
    : pTh.includes('火山') ? 'rgba(255,145,60,0.68)'
    : (pTh.includes('海洋') || pTh.includes('深海')) ? 'rgba(145,235,255,0.45)'
    : (pTh.includes('科技') || pTh.includes('賽博') || pTh.includes('雷電')) ? (d.accentCol || '#4ef2f2')
    : (pTh.includes('草原') || pTh.includes('叢林') || pTh.includes('竹林')) ? 'rgba(195,255,145,0.52)'
    : 'rgba(255,240,190,0.34)';
  const pVy = pTh.includes('冰原') ? 0.55 : (pTh.includes('火山') || pTh.includes('海洋') || pTh.includes('深海')) ? -0.55 : 0.15;
  for (let m = 0; m < 18; m++) {
    const mx = (m * 79 + animTick * 0.35 + Math.sin(animTick * 0.02 + m) * 18 + 960) % 960;
    const my = (m * 53 + animTick * pVy + Math.cos(animTick * 0.018 + m) * 14 + 5400) % 540;
    ctx.fillStyle = pCol;
    const sz = (pTh.includes('冰原') || pTh.includes('海洋')) ? 3 : 2;
    ctx.fillRect(Math.round(mx), Math.round(my), sz, sz);
  }
  const vig = ctx.createRadialGradient(480, 270, 260, 480, 270, 560);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(12, 8, 24, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 960, 540);

  // 災厄種接近預警（10 格內）：脈動暗紅／深紫暗角＋警訊＋隨距離加劇的持續性老電視雜訊
  const proxCloseness = (typeof DG._calamityAlertDist === 'number' && DG._calamityAlertDist < KILLER_DREAD_RANGE)
    ? Math.max(0, Math.min(1, 1 - DG._calamityAlertDist / KILLER_DREAD_RANGE))
    : 0;
  if (proxCloseness > 0) {
    const pulse = 0.55 + Math.sin(animTick * (0.12 + proxCloseness * 0.18)) * 0.45;
    const innerR = Math.max(95, 250 - proxCloseness * 135);
    const calVig = ctx.createRadialGradient(480, 270, innerR, 480, 270, 560);
    calVig.addColorStop(0, 'rgba(0,0,0,0)');
    calVig.addColorStop(1, `rgba(125, 10, 46, ${(0.14 + proxCloseness * 0.50 * pulse).toFixed(2)})`);
    ctx.fillStyle = calVig;
    ctx.fillRect(0, 0, 960, 540);
    ctx.save();
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const warnJitX = proxCloseness > 0.55 ? (Math.random() - 0.5) * (proxCloseness * 6) : 0;
    const warnJitY = proxCloseness > 0.72 ? (Math.random() - 0.5) * (proxCloseness * 2.5) : 0;
    const warnText = proxCloseness > 0.72 ? '⚠ 殺手怪物就在眼前！' : '⚠ 殺手怪物氣息逼近…';
    ctx.fillStyle = `rgba(255, 115, 138, ${(0.38 + proxCloseness * 0.34 + pulse * 0.28).toFixed(2)})`;
    ctx.fillText(warnText, 480 + warnJitX, 26 + warnJitY);
    ctx.restore();
  }

  // 殺手怪物出場／鎖定及接近時的老電視雜訊特效（距離愈近雜訊愈重並向內蔓延，中央仍保留辨識通道）
  const _gNow = performance.now();
  let gFade = 0;
  if (DG._killerGlitchUntil && _gNow < DG._killerGlitchUntil) {
    const gStart = DG._killerGlitchStart || (_gNow - 100);
    const gDur = Math.max(1, DG._killerGlitchUntil - gStart);
    const gProg = Math.max(0, Math.min(1, (_gNow - gStart) / gDur));
    gFade = Math.max(0, 1 - Math.pow(gProg, 1.5));
  }
  const proxStatic = proxCloseness > 0 ? Math.pow(proxCloseness, 1.05) : 0;
  const staticPower = Math.max(gFade, proxStatic);
  if (staticPower > 0.02) {
    const edgeX = 76 + staticPower * 195; // 遠：約 95px，貼臉：約 271px（中央仍保留約 418px 清晰通道）
    const edgeY = 46 + staticPower * 115; // 遠：約 57px，貼臉：約 161px
    ctx.save();
    // 1. 四周像素雪花雜訊顆粒（隨接近度大幅增多與變粗）
    const speckCount = Math.floor(28 + Math.pow(staticPower, 1.35) * 420);
    for (let i = 0; i < speckCount; i++) {
      const band = i % 4;
      const gw = 3 + Math.floor(Math.random() * (9 + staticPower * 18));
      const gh = 1 + Math.floor(Math.random() * (3 + staticPower * 5));
      let gx = 0, gy = 0;
      if (band === 0) { gx = Math.random() * 960; gy = Math.random() * edgeY; }
      else if (band === 1) { gx = Math.random() * 960; gy = 540 - Math.random() * edgeY; }
      else if (band === 2) { gx = Math.random() * edgeX; gy = Math.random() * 540; }
      else { gx = 960 - Math.random() * edgeX; gy = Math.random() * 540; }
      const rRoll = Math.random();
      ctx.fillStyle = rRoll < 0.60
        ? `rgba(235,235,245,${(Math.random() * (0.18 + staticPower * 0.56)).toFixed(2)})`
        : rRoll < 0.84
          ? `rgba(255,48,96,${(Math.random() * (0.14 + staticPower * 0.50)).toFixed(2)})`
          : `rgba(72,240,255,${(Math.random() * (0.10 + staticPower * 0.36)).toFixed(2)})`;
      ctx.fillRect(Math.round(gx), Math.round(gy), gw, gh);
    }
    // 2. 中高強度時加入稀疏全畫面微干擾雪點（保持低透明度不遮擋視線）
    if (staticPower > 0.32) {
      const midAlphaBase = (staticPower - 0.32) / 0.68;
      const midCount = Math.floor(14 + midAlphaBase * 78);
      for (let m = 0; m < midCount; m++) {
        const mx = Math.random() * 960;
        const my = Math.random() * 540;
        const mw = 4 + Math.floor(Math.random() * (8 + midAlphaBase * 22));
        const mh = 1 + Math.floor(Math.random() * 2);
        ctx.fillStyle = (m % 5 === 0)
          ? `rgba(255,55,95,${(Math.random() * 0.24 * midAlphaBase).toFixed(2)})`
          : `rgba(240,240,255,${(Math.random() * 0.22 * midAlphaBase).toFixed(2)})`;
        ctx.fillRect(Math.round(mx), Math.round(my), mw, mh);
      }
    }
    // 3. 橫向撕裂掃描線條
    const barCount = Math.floor(1 + staticPower * 17);
    for (let b = 0; b < barCount; b++) {
      const isBandMid = (staticPower > 0.65 && Math.random() < 0.28);
      const by = isBandMid
        ? Math.random() * 540
        : (Math.random() < 0.5) ? Math.random() * (edgeY + 40) : (540 - Math.random() * (edgeY + 40));
      const bh = 1 + Math.floor(Math.random() * (3 + staticPower * 6));
      const bw = isBandMid ? (140 + Math.random() * 480) : (85 + Math.random() * (140 + staticPower * 220));
      const isLeft = (b % 2 === 0);
      const bx = isBandMid ? Math.random() * (960 - bw) : (isLeft ? 0 : 960 - bw);
      ctx.fillStyle = (b % 3 === 0)
        ? `rgba(255,50,90,${((0.12 + staticPower * 0.34) * (isBandMid ? 0.55 : 1)).toFixed(2)})`
        : (b % 5 === 0)
          ? `rgba(60,235,255,${((0.08 + staticPower * 0.24) * (isBandMid ? 0.5 : 1)).toFixed(2)})`
          : `rgba(255,255,255,${((0.10 + staticPower * 0.30) * (isBandMid ? 0.45 : 1)).toFixed(2)})`;
      ctx.fillRect(Math.round(bx), Math.round(by), Math.round(bw), bh);
    }
    // 4. 邊緣掃描線閃爍（隨距離擴大掃描覆蓋寬度）
    if (Math.random() < 0.28 + 0.62 * staticPower) {
      const scanW = Math.round(52 + staticPower * 120);
      const stepY = staticPower > 0.7 ? 8 : 12;
      ctx.strokeStyle = `rgba(255,255,255,${(0.06 + 0.18 * staticPower).toFixed(2)})`;
      ctx.lineWidth = 1;
      for (let sy = 4; sy < 540; sy += stepY) {
        ctx.beginPath();
        ctx.moveTo(0, sy); ctx.lineTo(scanW, sy);
        ctx.moveTo(960 - scanW, sy); ctx.lineTo(960, sy);
        ctx.stroke();
      }
    }
    // 5. 極近距離短暫全螢幕雜訊微閃
    if (staticPower > 0.72 && Math.random() < (staticPower - 0.68) * 0.45) {
      const fAlpha = Math.min(0.14, (staticPower - 0.7) * 0.38);
      ctx.fillStyle = Math.random() < 0.5
        ? `rgba(255,255,255,${fAlpha.toFixed(2)})`
        : `rgba(180,20,60,${fAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, 960, 540);
    }
    ctx.restore();
  }

  // 次元裂縫：只剩主角周邊一圈的極暗視野遮罩（並隱藏小地圖）
  const mmWrap = $('minimapWrap');
  if (DG.isRift) {
    if (mmWrap) mmWrap.style.display = 'none';
    const pxScr = (DG.player.x + ox) * zoom;
    const pyScr = (DG.player.y + oy) * zoom;
    const innerR = 96 + Math.sin(animTick * 0.08) * 5;
    const outerR = 178 + Math.sin(animTick * 0.06) * 8;
    ctx.save();
    const mask = ctx.createRadialGradient(pxScr, pyScr, innerR, pxScr, pyScr, outerR);
    mask.addColorStop(0, 'rgba(8, 4, 14, 0)');
    mask.addColorStop(0.55, 'rgba(10, 5, 18, 0.78)');
    mask.addColorStop(1, 'rgba(6, 3, 10, 0.985)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, 960, 540);
    // 視野邊緣的微弱手繪混亂蠟筆顫動圈
    ctx.strokeStyle = 'rgba(255, 108, 230, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pxScr + (Math.random() - 0.5) * 2, pyScr + (Math.random() - 0.5) * 2, innerR + 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    if (mmWrap) mmWrap.style.display = '';
    // Render Unchanged Bottom-Right Minimap
    renderMinimap();
  }
}

function renderMinimap() {
  const cw = miniCanvas.width, ch = miniCanvas.height;
  miniCtx.fillStyle = '#09080f';
  miniCtx.fillRect(0, 0, cw, ch);
  const tw = cw / MW, th = ch / MH;
  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      if (!DG.explored[y][x]) continue;
      miniCtx.fillStyle = DG.grid[y][x] === 1 ? '#3c3357' : '#7b6da8';
      miniCtx.fillRect(x * tw, y * th, Math.ceil(tw), Math.ceil(th));
    }
  }
  if (DG.stairs.x >= 0 && DG.explored[DG.stairs.y] && DG.explored[DG.stairs.y][DG.stairs.x]) {
    miniCtx.fillStyle = '#e2e6ef';
    miniCtx.fillRect(DG.stairs.x * tw, DG.stairs.y * th, Math.max(2, tw + 1), Math.max(2, th + 1));
  }
  if (DG.gates) {
    for (const gt of DG.gates) {
      if (gt.opened) continue;
      miniCtx.fillStyle = '#ff7b3b';
      for (const [gx, gy] of gt.tiles) {
        if (DG.explored[gy] && DG.explored[gy][gx]) {
          miniCtx.fillRect(gx * tw, gy * th, Math.max(2, tw), Math.max(2, th));
        }
      }
    }
  }
  if (DG.keys) {
    for (const ky of DG.keys) {
      if (ky.collected) continue;
      const kx = Math.floor(ky.x / TILE), kyT = Math.floor(ky.y / TILE);
      if (DG.explored[kyT] && DG.explored[kyT][kx]) {
        miniCtx.fillStyle = '#ffe066';
        miniCtx.fillRect(kx * tw, kyT * th, Math.max(2, tw), Math.max(2, th));
      }
    }
  }
  for (const c of DG.chests) {
    if (c.opened) continue;
    const cx = Math.floor(c.x / TILE), cy = Math.floor(c.y / TILE);
    if (DG.explored[cy] && DG.explored[cy][cx]) {
      miniCtx.fillStyle = c.advanced ? '#5dade2' : '#ffd43b';
      miniCtx.fillRect(cx * tw, cy * th, Math.max(2, tw), Math.max(2, th));
    }
  }
  for (const e of DG.enemies) {
    const ex = Math.floor(e.x / TILE), ey = Math.floor(e.y / TILE);
    if (DG.explored[ey] && DG.explored[ey][ex]) {
      miniCtx.fillStyle = (e.isMidBoss || e.isBigBoss) ? '#d66bff' : '#ff4f5e';
      miniCtx.fillRect(ex * tw, ey * th, Math.max(2, tw), Math.max(2, th));
    }
  }
  miniCtx.fillStyle = '#4ce0f5';
  miniCtx.fillRect((DG.player.x / TILE) * tw - 1.5, (DG.player.y / TILE) * th - 1.5, 3.5, 3.5);
}

/* ============================================================
   深處恐怖機關：擊敗中 Boss 後，牆面與轉角隨機伸出的章魚觸手
   - 觸發條件：4F 擊敗中 Boss 後，或進入 5F～（最終層前）之深處樓層
   - 支援水平／垂直翻轉，貼合任何轉角或平整牆面伸出
   - 命中主角損失 10% 最大 HP（保留至少 1 HP，並附無敵冷卻防連擊）
   ============================================================ */
const _tentacleSprites = { a: null, b: null, started: false };

function _ensureTentacleSprites() {
  if (_tentacleSprites.started) return;
  _tentacleSprites.started = true;
  const load = (src) => {
    const rec = { img: new Image(), ready: false, failed: false };
    rec.img.onload = () => { rec.ready = true; };
    rec.img.onerror = () => { rec.failed = true; };
    rec.img.src = src;
    return rec;
  };
  _tentacleSprites.a = load('./assets/dungeon/tentacle_a.png');
  _tentacleSprites.b = load('./assets/dungeon/tentacle_b.png');
}

function isTentacleHazardActive() {
  if (!DG || !DG.dungeon || !DG.grid) return false;
  const isFinal = (DG.floor === DG.dungeon.floors);
  if (isFinal) return false;
  return (DG.floor >= 5) || (DG.floor === 4 && !!DG.midBossDefeated);
}

function _buildTentacleSpots() {
  const spots = [];
  if (!DG || !DG.grid) return spots;
  const isWall = (tx, ty) => (ty >= 0 && ty < MH && tx >= 0 && tx < MW && DG.grid[ty][tx] === 1);
  const spawnTx = DG.spawn ? DG.spawn.x / TILE : 0;
  const spawnTy = DG.spawn ? DG.spawn.y / TILE : 0;
  const stairTx = (DG.stairs && DG.stairs.x >= 0) ? DG.stairs.x : -99;
  const stairTy = (DG.stairs && DG.stairs.y >= 0) ? DG.stairs.y : -99;

  for (let y = 1; y < MH - 1; y++) {
    for (let x = 1; x < MW - 1; x++) {
      if (DG.grid[y][x] !== 0) continue; // 必須是可行走地板格
      if (Math.hypot(x + 0.5 - spawnTx, y + 0.5 - spawnTy) < 3.0) continue;
      if (Math.hypot(x - stairTx, y - stairTy) < 1.8) continue;

      const wN = isWall(x, y - 1);
      const wS = isWall(x, y + 1);
      const wW = isWall(x - 1, y);
      const wE = isWall(x + 1, y);
      if (!wN && !wS && !wW && !wE) continue;

      // 決定觸手錨定方向（牆面／轉角），確保觸手從牆內伸向走道
      // tentacle_a 原圖基底位於右下角 (1,1)，向左上 (-1,-1) 捲曲
      // tentacle_b 原圖基底位於左上角 (0,0)，向右下 (+1,+1) 捲曲
      let anchorDirX = 0, anchorDirY = 0; // +1=右/下牆, -1=左/上牆
      if (wE && !wW) anchorDirX = 1;
      else if (wW && !wE) anchorDirX = -1;
      if (wS && !wN) anchorDirY = 1;
      else if (wN && !wS) anchorDirY = -1;
      if (anchorDirX === 0 && anchorDirY === 0) continue;

      // 平整牆面（只有單邊靠牆）時，隨機選一個垂直方向做自然傾斜
      const opts = [];
      if (anchorDirX !== 0 && anchorDirY !== 0) {
        opts.push({ ax: anchorDirX, ay: anchorDirY });
      } else if (anchorDirX !== 0) {
        opts.push({ ax: anchorDirX, ay: 1 });
        opts.push({ ax: anchorDirX, ay: -1 });
      } else {
        opts.push({ ax: 1, ay: anchorDirY });
        opts.push({ ax: -1, ay: anchorDirY });
      }
      const pick = opts[Math.floor(Math.random() * opts.length)];
      const variant = Math.random() < 0.5 ? 'a' : 'b';
      // 透過翻轉讓基底對齊 (pick.ax, pick.ay) 角落方向
      const flipX = variant === 'a' ? (pick.ax < 0) : (pick.ax > 0);
      const flipY = variant === 'a' ? (pick.ay < 0) : (pick.ay > 0);

      spots.push({
        tx: x,
        ty: y,
        variant,
        flipX,
        flipY,
        // 錨點位於靠近牆面的邊緣，伸出方向指向走道中心
        anchorX: (x + 0.5 + pick.ax * 0.48) * TILE,
        anchorY: (y + 0.5 + pick.ay * 0.48) * TILE,
        reachDirX: -pick.ax,
        reachDirY: -pick.ay,
        isCorner: (anchorDirX !== 0 && anchorDirY !== 0)
      });
    }
  }
  return spots;
}

function updateDungeonTentacles() {
  if (!DG) return;
  if (DG._tentacleHitCd > 0) DG._tentacleHitCd--;
  if (DG._tentacleFlash > 0) DG._tentacleFlash--;
  if (!isTentacleHazardActive()) {
    if (DG._tentacles && DG._tentacles.length) DG._tentacles = [];
    return;
  }
  _ensureTentacleSprites();
  if (!DG._tentacleSpots) DG._tentacleSpots = _buildTentacleSpots();
  if (!Array.isArray(DG._tentacles)) DG._tentacles = [];
  if (!DG._tentacleSpots.length) return;

  // 定期在玩家附近（2.2～10.5 格）的牆面／轉角生成觸手
  DG._tentacleSpawnTimer = (DG._tentacleSpawnTimer || 0) - 1;
  if (DG._tentacleSpawnTimer <= 0 && DG._tentacles.length < 3) {
    const pxT = DG.player.x / TILE, pyT = DG.player.y / TILE;
    const near = DG._tentacleSpots.filter(s => {
      const dist = Math.hypot(s.tx + 0.5 - pxT, s.ty + 0.5 - pyT);
      if (dist < 2.2 || dist > 10.5) return false;
      return !DG._tentacles.some(t => Math.hypot(t.tx - s.tx, t.ty - s.ty) < 2.5);
    });
    if (near.length > 0) {
      const sp = near[Math.floor(Math.random() * near.length)];
      DG._tentacles.push({
        ...sp,
        phase: 'warn', // warn -> extend -> hold -> retract
        timer: 0,
        ext: 0,
        size: 56 + Math.floor(Math.random() * 14),
        wobbleSeed: Math.random() * 10
      });
      DG._tentacleSpawnTimer = 115 + Math.floor(Math.random() * 115); // 約 2~3.8 秒一隻
    } else {
      DG._tentacleSpawnTimer = 60;
    }
  }

  // 更新每隻觸手的伸縮生命週期與碰撞判定
  const WARN_F = 54, EXT_F = 22, HOLD_F = 96, RET_F = 26;
  const alive = [];
  for (const t of DG._tentacles) {
    t.timer++;
    if (t.phase === 'warn') {
      t.ext = 0;
      if (t.timer >= WARN_F) { t.phase = 'extend'; t.timer = 0; }
    } else if (t.phase === 'extend') {
      const p = Math.min(1, t.timer / EXT_F);
      // easeOutBack 營造猛然竄出牆面的驚悚感
      const c1 = 1.70158, c3 = c1 + 1;
      t.ext = Math.max(0, 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2));
      if (t.timer >= EXT_F) { t.phase = 'hold'; t.timer = 0; t.ext = 1; }
    } else if (t.phase === 'hold') {
      t.ext = 1;
      if (t.timer >= HOLD_F) { t.phase = 'retract'; t.timer = 0; }
    } else if (t.phase === 'retract') {
      const p = Math.min(1, t.timer / RET_F);
      t.ext = Math.max(0, 1 - p * p);
      if (t.timer >= RET_F) continue;
    }

    // 觸手伸出超過 35% 時具備傷害判定（碰到扣 10% 最大 HP）
    if (t.ext > 0.35 && DG._tentacleHitCd <= 0 && G && typeof maxHpForLv === 'function') {
      const reachLen = Math.min(1, t.ext) * (t.size * 0.56);
      const midX = t.anchorX + t.reachDirX * reachLen * 0.55;
      const midY = t.anchorY + t.reachDirY * reachLen * 0.55;
      const tipX = t.anchorX + t.reachDirX * reachLen * 0.92;
      const tipY = t.anchorY + t.reachDirY * reachLen * 0.92;
      const dMid = Math.hypot(DG.player.x - midX, DG.player.y - midY);
      const dTip = Math.hypot(DG.player.x - tipX, DG.player.y - tipY);
      if (dMid < 23 || dTip < 21) {
        const dmg = Math.max(1, Math.round(maxHpForLv(G.level) * 0.10));
        G.hp = Math.max(1, (G.hp || 1) - dmg);
        DG._tentacleHitCd = 96; // 約 1.6 秒無敵緩衝
        DG._tentacleFlash = 16;
        if (typeof AudioSys !== 'undefined') {
          if (typeof AudioSys.sfxHit === 'function') AudioSys.sfxHit();
          if (typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(0.26, 0.35);
        }
        if (typeof updateTopHud === 'function') updateTopHud();
        if (typeof persist === 'function') persist();
        if (typeof showToast === 'function') showToast(`🩸 被深淵觸手擊中！損失 ${dmg} HP（10%）`);
      }
    }
    alive.push(t);
  }
  DG._tentacles = alive;
}

function drawDungeonTentacles(c, ox, oy) {
  if (!DG || !Array.isArray(DG._tentacles) || !DG._tentacles.length) return;
  for (const t of DG._tentacles) {
    const ax = Math.round(ox + t.anchorX);
    const ay = Math.round(oy + t.anchorY);
    if (ax < -120 || ax > 1080 || ay < -120 || ay > 660) continue;

    // 1. 牆縫暗紅裂痕預警（warn 階段強烈脈動）
    const crackAlpha = t.phase === 'warn'
      ? (0.45 + Math.sin(animTick * 0.38 + t.wobbleSeed) * 0.38)
      : Math.min(0.82, Math.max(0.25, t.ext));
    c.save();
    c.globalAlpha = crackAlpha;
    c.fillStyle = '#24050c';
    c.beginPath();
    c.ellipse(ax, ay, 13, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ff2e54';
    c.lineWidth = t.phase === 'warn' ? 2 : 1.2;
    c.beginPath();
    c.ellipse(ax, ay, t.phase === 'warn' ? (10 + Math.sin(animTick * 0.32) * 3) : 12, 7, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    if (t.ext <= 0.02) continue;
    const rec = t.variant === 'b' ? _tentacleSprites.b : _tentacleSprites.a;
    if (!rec || !rec.ready || rec.failed) continue;

    const sc = Math.max(0.05, Math.min(1.12, t.ext));
    const sway = Math.sin(animTick * 0.14 + t.wobbleSeed) * 0.10 * Math.min(1, t.ext);
    const sz = t.size;

    c.save();
    c.translate(ax, ay);
    c.rotate(sway);
    c.scale((t.flipX ? -1 : 1) * sc, (t.flipY ? -1 : 1) * sc);
    c.imageSmoothingEnabled = false;
    // tentacle_a 原圖基底在右下 (sz, sz)；tentacle_b 原圖基底在左上 (0, 0)
    const drawX = t.variant === 'a' ? -sz : 0;
    const drawY = t.variant === 'a' ? -sz : 0;
    c.drawImage(rec.img, drawX, drawY, sz, sz);
    c.restore();
  }
}