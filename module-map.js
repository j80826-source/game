(function () {
  const cssText = `
    #mapLabelsLayer {
      position: absolute; inset: 0; pointer-events: none; z-index: 8;
    }
    .map-pin-label {
      position: absolute; transform: translate(-50%, -135%);
      background: rgba(28, 18, 12, 0.92); color: #fff4db;
      border: 1.5px solid rgba(242, 183, 73, 0.8); border-radius: 6px;
      padding: 2px 7px; font-size: 11px; font-weight: 800; white-space: nowrap;
      pointer-events: auto; cursor: pointer;
      box-shadow: 0 2px 8px rgba(0,0,0,0.55);
      transition: transform 0.12s, background 0.15s;
    }
    .map-pin-label:hover { transform: translate(-50%, -145%) scale(1.06); background: #4a3020; }
    .map-pin-label.locked { opacity: 0.72; color: #c7c2d6; border-color: rgba(140,130,165,0.55); }
    .map-pin-label.cleared { border-color: #56c2a5; color: #a7f3dc; }
    #worldMapUI {
      position: absolute; inset: 0; display: none; flex-direction: column;
      justify-content: space-between; padding: 10px; pointer-events: none;
    }
    .map-top-bar {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
    }
    .map-title-box {
      background: rgba(34, 22, 15, 0.92); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 12px; font-size: 12px; pointer-events: auto;
      backdrop-filter: blur(4px);
    }
    .map-title-box strong { color: var(--accent); font-size: 14px; display: block; margin-bottom: 2px; }
    .map-bottom-bar {
      display: flex; align-items: center; gap: 6px; overflow-x: auto; pointer-events: auto;
      background: rgba(34, 22, 15, 0.94); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 8px; scrollbar-width: thin;
    }
    .dungeon-chip {
      flex-shrink: 0; background: #3d271a; border: 1.5px solid #9c6d2c;
      color: var(--text); border-radius: 6px; padding: 5px 10px; font-size: 12px; font-weight: 700;
      cursor: pointer; font-family: var(--font); display: flex; align-items: center; gap: 5px;
    }
    .dungeon-chip:hover { background: #543724; border-color: #ffe08a; }
    .dungeon-chip.locked { opacity: 0.55; border-color: #524866; }
    .dungeon-chip.cleared { border-color: var(--accent-2); color: #a7f3dc; }
    #dungeonUI { position: absolute; inset: 0; display: none; pointer-events: none; }
    .dg-top-left {
      position: absolute; top: 8px; left: 8px; pointer-events: auto;
      background: rgba(34, 22, 15, 0.92); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 10px; font-size: 12px;
      display: flex; flex-direction: column; gap: 5px;
    }
    .dg-top-actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .dg-btn {
      background: #4a3020; color: var(--text); border: 1.5px solid #b88435;
      border-radius: 6px; padding: 4px 9px; font-size: 11px; font-weight: 700;
      cursor: pointer; font-family: var(--font);
    }
    .dg-btn:hover { background: #63412b; }
    #minimapWrap {
      position: absolute; right: 10px; bottom: 8px; pointer-events: auto;
      background: rgba(26, 16, 10, 0.92); border: 2px solid #b88435;
      border-radius: 8px; padding: 4px; display: flex; flex-direction: column; align-items: center;
    }
    #minimapLabel { font-size: 10px; color: var(--muted); margin-bottom: 2px; font-weight: 700; }
    #minimapCanvas {
      width: 96px; height: 72px; display: block; image-rendering: pixelated;
      background: #09080f; border-radius: 4px;
    }
    #joystickZone {
      position: absolute; left: 16px; bottom: 18px; pointer-events: auto;
      width: 104px; height: 104px; border-radius: 50%;
      background: radial-gradient(circle, rgba(90,77,122,0.32) 0%, rgba(24,20,40,0.72) 100%);
      border: 2px solid rgba(242, 183, 73, 0.62);
      display: flex; align-items: center; justify-content: center;
      touch-action: none; cursor: grab;
    }
    #joystickKnob {
      width: 40px; height: 40px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ffd980, #d48c24);
      border: 2px solid #fff3cf; box-shadow: 0 3px 10px rgba(0,0,0,0.45);
      transform: translate(0px, 0px); pointer-events: none;
    }
    #btnDgRun {
      position: absolute; left: -4px; top: -36px; z-index: 26;
      padding: 4px 9px; border-radius: 8px;
      background: linear-gradient(180deg, #4b3322, #2b1b11);
      border: 1.5px solid #b8843b; color: #f5dfb0;
      font-size: 11px; font-weight: 800; cursor: pointer;
    }
    #btnDgRun.running {
      background: linear-gradient(180deg, #b86a24, #7c3f11);
      border-color: #ffe08a; color: #fff6d6;
    }
    .dg-bottom-left {
      position: absolute; left: 50%; transform: translateX(-50%); bottom: 8px;
      background: rgba(32, 20, 13, 0.88); border: 1px solid #8f6227;
      border-radius: 8px; padding: 4px 10px; font-size: 11px; color: var(--muted);
      white-space: nowrap;
    }
    #btnDgInteract {
      position: absolute; right: 118px; bottom: 22px; z-index: 25; display: none; pointer-events: auto;
      align-items: center; gap: 6px; padding: 9px 15px; border-radius: 999px;
      border: 2px solid #ffe066; background: linear-gradient(180deg, #5c3e10 0%, #362216 100%);
      color: #fff6cc; font-size: 13px; font-weight: 800; cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.55);
    }
  `;

  const htmlText = `
    <div id="worldMapUI">
      <div class="map-top-bar">
        <div class="map-title-box">
          <strong>🗺️ 艾瑟利亞自然科學大陸</strong>
          <div>點擊地圖上的關卡圖釘或下方列表進入地下城（支援方向鍵 / WASD / 虛擬搖桿）</div>
        </div>
      </div>
      <div id="dungeonChipBar" class="map-bottom-bar"></div>
    </div>
    <div id="dungeonUI">
      <div class="dg-top-left">
        <div id="dgTopInfo" style="font-weight:800;color:#ffe680">地下城探索中</div>
        <div class="dg-top-actions">
          <button id="btnReturnWorld" class="dg-btn" type="button">🚪 返回大地圖</button>
          <button id="btnOpenDgShop" class="dg-btn" type="button">🛒 補給商店</button>
        </div>
      </div>
      <div id="joystickZone">
        <button id="btnDgRun" type="button">🚶 行走</button>
        <div id="joystickKnob"></div>
      </div>
      <button id="btnDgInteract" type="button">✨ 互動 (E)</button>
      <div class="dg-bottom-left">方向鍵 / WASD / 搖桿移動 ｜ 靠近寶箱、商人或首領按互動</div>
      <div id="minimapWrap">
        <div id="minimapLabel">導航小地圖</div>
        <canvas id="minimapCanvas" width="96" height="72"></canvas>
      </div>
    </div>
  `;

  const DUNGEONS = [
    { id: "dg_01", num: "01", name: "翠綠試煉洞窟", subject: "生物", reqLv: 1, x: 0.22, y: 0.62, floorColor: "#263b29", wallColor: "#152417", boss: { name: "巨岩葉綠史萊姆", hp: 38, atk: 6, exp: 22, gold: 45, subject: "生物" }, mob: { name: "細胞孢子怪", hp: 22, atk: 4, exp: 12, gold: 22, subject: "生物" } },
    { id: "dg_02", num: "02", name: "迷霧叢林遺跡", subject: "生物", reqLv: 2, x: 0.36, y: 0.44, floorColor: "#1f3a32", wallColor: "#11221d", boss: { name: "光合古樹精王", hp: 55, atk: 9, exp: 32, gold: 65, subject: "生物" }, mob: { name: "脈管藤蔓靈", hp: 30, atk: 6, exp: 16, gold: 30, subject: "生物" } },
    { id: "dg_03", num: "03", name: "齒輪蒸氣工坊", subject: "理化", reqLv: 3, x: 0.52, y: 0.66, floorColor: "#3d2c20", wallColor: "#241811", boss: { name: "槓桿力矩鐵巨像", hp: 72, atk: 12, exp: 45, gold: 85, subject: "理化" }, mob: { name: "發條齒輪兵", hp: 38, atk: 8, exp: 22, gold: 38, subject: "理化" } },
    { id: "dg_04", num: "04", name: "霓虹晶片核心", subject: "理化", reqLv: 4, x: 0.67, y: 0.40, floorColor: "#232b42", wallColor: "#131826", boss: { name: "電磁感應主腦", hp: 90, atk: 15, exp: 60, gold: 110, subject: "理化" }, mob: { name: "靜電火花靈", hp: 46, atk: 10, exp: 28, gold: 48, subject: "理化" } },
    { id: "dg_05", num: "05", name: "板塊斷層峽谷", subject: "地科", reqLv: 5, x: 0.78, y: 0.68, floorColor: "#3f2722", wallColor: "#261512", boss: { name: "隱沒帶熔岩巨獸", hp: 115, atk: 18, exp: 80, gold: 140, subject: "地科" }, mob: { name: "玄武岩傀儡", hp: 56, atk: 12, exp: 35, gold: 60, subject: "地科" } },
    { id: "dg_06", num: "06", name: "星象觀測神殿", subject: "地科", reqLv: 6, x: 0.84, y: 0.28, floorColor: "#292242", wallColor: "#171226", boss: { name: "黃道星辰守護龍", hp: 145, atk: 22, exp: 110, gold: 180, subject: "地科" }, mob: { name: "隕石星塵靈", hp: 68, atk: 14, exp: 42, gold: 72, subject: "地科" } }
  ];

  // 地下城網格地圖 (24 x 14, 每格 40px -> 960x560 視野)
  const COLS = 24, ROWS = 14, TILE = 40;
  let currentDg = null;
  let grid = [];
  let entities = [];
  let playerPos = { x: 2.5 * TILE, y: 7.5 * TILE, dir: "down", walkFrame: 0 };
  let keys = {};
  let joyVec = { x: 0, y: 0 };
  let isRunning = false;
  let nearbyEntity = null;
  let animId = null;
  let busRef = null;

  function buildDungeonGrid(dg) {
    grid = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 ? 1 : 0))
    );
    // 內部牆壁障礙設計
    for (let r = 2; r <= 5; r++) grid[r][6] = 1;
    for (let r = 8; r <= 11; r++) grid[r][6] = 1;
    for (let c = 10; c <= 14; c++) grid[4][c] = 1;
    for (let c = 10; c <= 14; c++) grid[9][c] = 1;
    for (let r = 3; r <= 10; r++) {
      if (r !== 6 && r !== 7) grid[r][18] = 1;
    }

    playerPos = { x: 2.5 * TILE, y: 7.0 * TILE, dir: "right", walkFrame: 0 };
    entities = [
      { id: "chest_1", type: "chest", name: "自然補給寶箱", x: 4.5 * TILE, y: 2.5 * TILE, opened: false, gold: 35 },
      { id: "mob_1", type: "mob", name: dg.mob.name, x: 8.5 * TILE, y: 6.5 * TILE, defeated: false, data: dg.mob },
      { id: "npc_shop", type: "shop", name: "行腳鍊金商人", x: 12.5 * TILE, y: 6.5 * TILE },
      { id: "chest_2", type: "chest", name: "賢者知識寶箱", x: 15.5 * TILE, y: 11.5 * TILE, opened: false, gold: 50 },
      { id: "boss_1", type: "boss", name: `【首領】${dg.boss.name}`, x: 21.0 * TILE, y: 7.0 * TILE, defeated: false, data: dg.boss }
    ];
  }

  function renderWorldMapPins() {
    const layer = document.getElementById("mapLabelsLayer");
    const chipBar = document.getElementById("dungeonChipBar");
    if (!layer || !chipBar || !busRef) return;
    const st = busRef.state;
    layer.innerHTML = "";
    chipBar.innerHTML = "";

    DUNGEONS.forEach(dg => {
      const locked = st.lv < dg.reqLv;
      const cleared = st.clearedDungeons.includes(dg.id);

      const pin = document.createElement("div");
      pin.className = "map-pin-label" + (locked ? " locked" : "") + (cleared ? " cleared" : "");
      pin.style.left = `${dg.x * 100}%`;
      pin.style.top = `${dg.y * 100}%`;
      pin.textContent = `${cleared ? "✅" : (locked ? "🔒" : "🚩")} ${dg.num}.${dg.name} (Lv.${dg.reqLv})`;
      pin.onclick = () => enterDungeon(dg);
      layer.appendChild(pin);

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "dungeon-chip" + (locked ? " locked" : "") + (cleared ? " cleared" : "");
      chip.textContent = `${cleared ? "✅" : "⚔️"} ${dg.name} [${dg.subject}·Lv.${dg.reqLv}]`;
      chip.onclick = () => enterDungeon(dg);
      chipBar.appendChild(chip);
    });
  }

  function enterWorldMap() {
    if (!busRef) return;
    busRef.state.scene = "world";
    busRef.updateHud();
    document.getElementById("worldMapUI").style.display = "flex";
    document.getElementById("dungeonUI").style.display = "none";
    document.getElementById("mapLabelsLayer").style.display = "block";
    renderWorldMapPins();
  }

  function enterDungeon(dg) {
    if (!busRef) return;
    const st = busRef.state;
    if (st.lv < dg.reqLv) {
      busRef.showToast(`🔒 需要等級 Lv.${dg.reqLv} 才能挑戰「${dg.name}」！`);
      return;
    }
    if (st.stamina <= 0) {
      busRef.showToast("⚡ 體力不足！請點擊上方「📚 答題補體力」補充體力。");
      return;
    }
    st.stamina -= 1;
    st.scene = "dungeon";
    currentDg = dg;
    buildDungeonGrid(dg);
    busRef.updateHud();
    busRef.saveState();

    document.getElementById("worldMapUI").style.display = "none";
    document.getElementById("mapLabelsLayer").style.display = "none";
    document.getElementById("dungeonUI").style.display = "block";
    document.getElementById("dgTopInfo").textContent = `🏰 ${dg.name}（${dg.subject}領域）`;
    busRef.showToast(`⚔️ 進入「${dg.name}」，消耗 1 點體力！`);
  }

  function canWalkTo(nx, ny) {
    const pad = 11;
    const pts = [
      [nx - pad, ny - pad], [nx + pad, ny - pad],
      [nx - pad, ny + pad], [nx + pad, ny + pad]
    ];
    for (const [px, py] of pts) {
      const c = Math.floor(px / TILE);
      const r = Math.floor(py / TILE);
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || grid[r][c] === 1) return false;
    }
    return true;
  }

  function triggerInteraction(ent) {
    if (!ent || !busRef) return;
    if (ent.type === "chest") {
      if (ent.opened) {
        busRef.showToast("📦 這個寶箱已經開啟過了。");
        return;
      }
      if (busRef.modules.quiz && busRef.modules.quiz.openStandaloneQuiz) {
        busRef.showToast("🔐 解答自然科謎題以開啟寶箱！");
        busRef.modules.quiz.openStandaloneQuiz(currentDg.subject, (ok) => {
          if (ok) {
            ent.opened = true;
            busRef.state.gold += ent.gold;
            busRef.state.bag.it_hp = (busRef.state.bag.it_hp || 0) + 1;
            busRef.updateHud(); busRef.saveState();
            busRef.showToast(`🎉 解鎖寶箱！獲得 ${ent.gold} 金幣與 1 瓶生命藥水！`);
          } else {
            busRef.showToast("❌ 答錯了，寶箱封印尚未解開，可再次挑戰！");
          }
        });
      }
    } else if (ent.type === "shop") {
      if (busRef.modules.shop) busRef.modules.shop.openShopModal();
    } else if (ent.type === "mob" || ent.type === "boss") {
      if (ent.defeated) return;
      if (busRef.modules.battle) {
        busRef.modules.battle.startBattle({
          enemyName: ent.data.name,
          enemyMaxHp: ent.data.hp,
          enemyAtk: ent.data.atk,
          subject: ent.data.subject,
          expReward: ent.data.exp,
          goldReward: ent.data.gold,
          isBoss: ent.type === "boss",
          onVictory: () => {
            ent.defeated = true;
            if (ent.type === "boss") {
              if (!busRef.state.clearedDungeons.includes(currentDg.id)) {
                busRef.state.clearedDungeons.push(currentDg.id);
              }
              busRef.saveState();
              busRef.showToast(`🏆 恭喜通關「${currentDg.name}」！`);
              setTimeout(() => enterWorldMap(), 1200);
            } else {
              busRef.state.scene = "dungeon";
              busRef.updateHud();
            }
          },
          onRetreatOrDefeat: () => {
            if (busRef.state.hp <= 0) {
              busRef.state.hp = Math.max(10, Math.floor(busRef.state.maxHp * 0.5));
              busRef.saveState();
              enterWorldMap();
            } else {
              busRef.state.scene = "dungeon";
              busRef.updateHud();
            }
          }
        });
      }
    }
  }

  function updateDungeon(dt) {
    if (!busRef || busRef.state.scene !== "dungeon") return;
    let vx = joyVec.x;
    let vy = joyVec.y;
    if (keys["ArrowUp"] || keys["KeyW"]) vy -= 1;
    if (keys["ArrowDown"] || keys["KeyS"]) vy += 1;
    if (keys["ArrowLeft"] || keys["KeyA"]) vx -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) vx += 1;

    const len = Math.hypot(vx, vy);
    if (len > 0.05) {
      vx /= Math.max(1, len);
      vy /= Math.max(1, len);
      const speed = isRunning ? 210 : 135;
      const nx = playerPos.x + vx * speed * dt;
      const ny = playerPos.y + vy * speed * dt;
      if (canWalkTo(nx, playerPos.y)) playerPos.x = nx;
      if (canWalkTo(playerPos.x, ny)) playerPos.y = ny;
      playerPos.walkFrame += dt * (isRunning ? 12 : 8);
    }

    // 檢查鄰近互動物件
    nearbyEntity = null;
    let minDist = 54;
    for (const ent of entities) {
      if ((ent.type === "mob" || ent.type === "boss") && ent.defeated) continue;
      const d = Math.hypot(ent.x - playerPos.x, ent.y - playerPos.y);
      if (d < minDist) {
        minDist = d;
        nearbyEntity = ent;
      }
    }
    const btnInt = document.getElementById("btnDgInteract");
    if (btnInt) {
      if (nearbyEntity) {
        btnInt.style.display = "inline-flex";
        btnInt.textContent = `✨ ${nearbyEntity.name} (E)`;
      } else {
        btnInt.style.display = "none";
      }
    }
  }

  function drawWorldMapCanvas(ctx, w, h, t) {
    // 海洋背景
    const seaGrad = ctx.createLinearGradient(0, 0, 0, h);
    seaGrad.addColorStop(0, "#15324a");
    seaGrad.addColorStop(1, "#0d2033");
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    // 像素海浪波紋
    ctx.fillStyle = "rgba(124, 192, 255, 0.14)";
    for (let y = 24; y < h; y += 36) {
      const shift = Math.sin(t * 1.5 + y * 0.05) * 14;
      for (let x = 20; x < w; x += 90) {
        ctx.fillRect(x + shift, y, 22, 3);
      }
    }

    // 主大陸島嶼地形
    ctx.fillStyle = "#2d5233";
    ctx.beginPath();
    ctx.ellipse(w * 0.52, h * 0.52, w * 0.38, h * 0.34, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // 沙灘外框
    ctx.strokeStyle = "#c9a66b";
    ctx.lineWidth = 6;
    ctx.stroke();

    // 蒸氣工業區與火山高地區塊
    ctx.fillStyle = "#5c4028";
    ctx.beginPath();
    ctx.arc(w * 0.54, h * 0.64, 78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#4f2622";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.66, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#362b59";
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.30, 62, 0, Math.PI * 2);
    ctx.fill();

    // 連接各地下城的冒險路徑
    ctx.strokeStyle = "#f2c94c";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    DUNGEONS.forEach((dg, idx) => {
      const px = dg.x * w;
      const py = dg.y * h;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // 關卡節點紅點
    DUNGEONS.forEach(dg => {
      const px = dg.x * w;
      const py = dg.y * h;
      const cleared = busRef && busRef.state.clearedDungeons.includes(dg.id);
      ctx.fillStyle = cleared ? "#56c2a5" : "#e85d68";
      ctx.beginPath();
      ctx.arc(px, py, 8 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff4db";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  function drawDungeonCanvas(ctx, w, h, t) {
    if (!currentDg) return;
    ctx.fillStyle = currentDg.wallColor;
    ctx.fillRect(0, 0, w, h);

    const offsetY = (h - ROWS * TILE) / 2;
    ctx.save();
    ctx.translate(0, offsetY);

    // 繪製地板與牆壁
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * TILE;
        const y = r * TILE;
        if (grid[r][c] === 0) {
          ctx.fillStyle = (r + c) % 2 === 0 ? currentDg.floorColor : "#1e1610";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = "rgba(255,255,255,0.04)";
          ctx.strokeRect(x, y, TILE, TILE);
        } else {
          ctx.fillStyle = "#473222";
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = "#8f6227";
          ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
        }
      }
    }

    // 繪製互動物件
    entities.forEach(ent => {
      if ((ent.type === "mob" || ent.type === "boss") && ent.defeated) return;
      const bob = Math.sin(t * 4 + ent.x) * 2.5;
      if (ent.type === "chest") {
        ctx.fillStyle = ent.opened ? "#6b5b4b" : "#d99626";
        ctx.fillRect(ent.x - 13, ent.y - 10, 26, 20);
        ctx.strokeStyle = "#ffe680";
        ctx.strokeRect(ent.x - 13, ent.y - 10, 26, 20);
      } else if (ent.type === "shop") {
        ctx.fillStyle = "#4c9be8";
        ctx.beginPath();
        ctx.arc(ent.x, ent.y + bob, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("商", ent.x, ent.y + 4 + bob);
      } else if (ent.type === "mob" || ent.type === "boss") {
        const radius = ent.type === "boss" ? 18 : 13;
        ctx.fillStyle = ent.type === "boss" ? "#d93829" : "#e85d68";
        ctx.beginPath();
        ctx.arc(ent.x, ent.y + bob, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffe066";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // 繪製冒險者角色
    const walkBob = Math.sin(playerPos.walkFrame) * 2;
    ctx.fillStyle = "#f2c94c";
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y + walkBob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#140d09";
    ctx.lineWidth = 2;
    ctx.stroke();
    // 角色眼睛
    ctx.fillStyle = "#140d09";
    ctx.fillRect(playerPos.x - 5, playerPos.y - 3 + walkBob, 3, 3);
    ctx.fillRect(playerPos.x + 2, playerPos.y - 3 + walkBob, 3, 3);

    ctx.restore();

    // 繪製小地圖
    const mm = document.getElementById("minimapCanvas");
    if (mm) {
      const mctx = mm.getContext("2d");
      mctx.clearRect(0, 0, mm.width, mm.height);
      const sx = mm.width / COLS;
      const sy = mm.height / ROWS;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          mctx.fillStyle = grid[r][c] === 1 ? "#6e481a" : "#241911";
          mctx.fillRect(c * sx, r * sy, sx, sy);
        }
      }
      entities.forEach(ent => {
        if ((ent.type === "mob" || ent.type === "boss") && ent.defeated) return;
        mctx.fillStyle = ent.type === "boss" ? "#ff4d4d" : (ent.type === "chest" ? "#ffd885" : "#56c2a5");
        mctx.fillRect((ent.x / TILE) * sx - 2, (ent.y / TILE) * sy - 2, 4, 4);
      });
      mctx.fillStyle = "#ffffff";
      mctx.fillRect((playerPos.x / TILE) * sx - 2.5, (playerPos.y / TILE) * sy - 2.5, 5, 5);
    }
  }

  function startRenderLoop() {
    if (animId) cancelAnimationFrame(animId);
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const canvas = document.getElementById("gameCanvas");
      if (canvas && busRef) {
        const ctx = canvas.getContext("2d");
        const st = busRef.state;
        if (st.scene === "world") {
          drawWorldMapCanvas(ctx, canvas.width, canvas.height, t);
        } else if (st.scene === "dungeon") {
          updateDungeon(dt);
          drawDungeonCanvas(ctx, canvas.width, canvas.height, t);
        } else if (st.scene === "battle" && busRef.modules.battle && busRef.modules.battle.drawBattleScene) {
          busRef.modules.battle.drawBattleScene(ctx, canvas.width, canvas.height, t);
        }
      }
      animId = requestAnimationFrame(frame);
    }
    animId = requestAnimationFrame(frame);
  }

  function bindControls() {
    window.addEventListener("keydown", (e) => {
      keys[e.code] = true;
      if ((e.code === "KeyE" || e.code === "Space" || e.code === "Enter") && busRef && busRef.state.scene === "dungeon") {
        if (nearbyEntity) triggerInteraction(nearbyEntity);
      }
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });

    const btnRet = document.getElementById("btnReturnWorld");
    if (btnRet) btnRet.onclick = () => enterWorldMap();

    const btnDgShop = document.getElementById("btnOpenDgShop");
    if (btnDgShop) btnDgShop.onclick = () => {
      if (busRef && busRef.modules.shop) busRef.modules.shop.openShopModal();
    };

    const btnInt = document.getElementById("btnDgInteract");
    if (btnInt) btnInt.onclick = () => { if (nearbyEntity) triggerInteraction(nearbyEntity); };

    const btnRun = document.getElementById("btnDgRun");
    if (btnRun) btnRun.onclick = () => {
      isRunning = !isRunning;
      btnRun.classList.toggle("running", isRunning);
      btnRun.textContent = isRunning ? "⚡ 跑步中" : "🚶 行走";
    };

    // 虛擬搖桿觸控／滑鼠支援
    const zone = document.getElementById("joystickZone");
    const knob = document.getElementById("joystickKnob");
    if (zone && knob) {
      let dragging = false;
      const maxR = 34;
      const handleMove = (clientX, clientY) => {
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        joyVec.x = dx / maxR;
        joyVec.y = dy / maxR;
      };
      const resetJoy = () => {
        dragging = false;
        knob.style.transform = "translate(0px, 0px)";
        joyVec = { x: 0, y: 0 };
      };
      zone.addEventListener("pointerdown", (e) => {
        if (e.target.id === "btnDgRun") return;
        dragging = true;
        zone.setPointerCapture(e.pointerId);
        handleMove(e.clientX, e.clientY);
      });
      zone.addEventListener("pointermove", (e) => { if (dragging) handleMove(e.clientX, e.clientY); });
      zone.addEventListener("pointerup", resetJoy);
      zone.addEventListener("pointercancel", resetJoy);
    }
  }

  const mapModule = {
    name: "map",
    enterWorldMap,
    init() {
      if (!document.getElementById("style-mod-map")) {
        const st = document.createElement("style");
        st.id = "style-mod-map";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
      const stageScreen = document.getElementById("stageScreen");
      if (stageScreen && !document.getElementById("mapLabelsLayer")) {
        stageScreen.insertAdjacentHTML("beforeend", '<div id="mapLabelsLayer"></div>');
      }
      const overlay = document.getElementById("uiOverlay");
      if (overlay && !document.getElementById("worldMapUI")) {
        overlay.insertAdjacentHTML("beforeend", htmlText);
      }
    },
    integrate(registry, runtimeBus) {
      this.init();
      busRef = runtimeBus || window.RPGRuntimeBus;
      bindControls();
      enterWorldMap();
      startRenderLoop();
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("map", mapModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.map = mapModule;
  }
})();
