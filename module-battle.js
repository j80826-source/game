(function () {
  const cssText = `
    #battleUI {
      position: absolute; inset: 0; display: none; flex-direction: column;
      justify-content: space-between; padding: 10px; pointer-events: none;
    }
    .battle-top {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;
    }
    .combatant-card {
      background: rgba(36, 23, 15, 0.94); border: 1.5px solid #a87832;
      border-radius: 8px; padding: 7px 11px; min-width: 190px; max-width: 46%;
      font-size: 12px; pointer-events: auto;
    }
    .combatant-title { font-weight: 800; display: flex; justify-content: space-between; gap: 6px; margin-bottom: 4px; color: #ffe680; }
    .bar-track {
      width: 100%; height: 9px; background: #1c110b; border-radius: 5px; overflow: hidden;
      border: 1px solid #825a28; margin-bottom: 4px;
    }
    .bar-fill { height: 100%; transition: width 0.25s ease; }
    #battleLogPanel {
      position: absolute; right: 10px; bottom: 118px; height: 138px; width: 230px;
      background: rgba(28, 18, 12, 0.90); border: 1.5px solid #a87832;
      border-radius: 8px; padding: 6px 8px; display: flex; flex-direction: column;
      overflow: hidden; pointer-events: auto; backdrop-filter: blur(3px);
    }
    .bt-log-head {
      font-size: 11px; font-weight: 800; color: var(--accent);
      border-bottom: 1px solid #7d5422; padding-bottom: 3px; margin-bottom: 4px;
    }
    #battleLogList {
      flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;
      font-size: 11px; line-height: 1.35; scrollbar-width: thin;
    }
    .bt-log-entry {
      background: rgba(255,255,255,0.05); border-left: 3px solid #8a7ab8;
      padding: 3px 6px; border-radius: 3px; color: #f0ebf8;
    }
    .bt-log-entry.player { border-left-color: #ffe066; color: #fff4cc; }
    .bt-log-entry.enemy  { border-left-color: #ff5964; color: #ffd4d8; }
    .bt-log-entry.heal   { border-left-color: #56c2a5; color: #c7f9ea; }
    .battle-bottom {
      background: rgba(34, 22, 15, 0.96); border: 2px solid #b88435;
      border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 6px;
      pointer-events: auto;
    }
    .battle-main-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .battle-big-btn {
      background: linear-gradient(180deg, #543724 0%, #362216 100%);
      color: var(--text); border: 1.5px solid #b88435; border-radius: 8px;
      padding: 10px 6px; font-size: 13px; font-weight: 800; cursor: pointer;
      font-family: var(--font); display: flex; flex-direction: column; align-items: center; gap: 2px;
    }
    .battle-big-btn:hover:not(:disabled) { filter: brightness(1.15); border-color: #ffe08a; }
    .battle-big-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .battle-big-btn.atk { border-color: #e8727e; background: linear-gradient(180deg, #592632 0%, #381822 100%); }
    .battle-big-btn.skl { border-color: #6ab5ff; background: linear-gradient(180deg, #243b5c 0%, #18273d 100%); }
    .battle-big-btn.itm { border-color: #65d6b1; background: linear-gradient(180deg, #1f4f42 0%, #15362d 100%); }
  `;

  const htmlText = `
    <div id="battleUI">
      <div class="battle-top">
        <div id="btPlayerCard" class="combatant-card">
          <div class="combatant-title"><span>🛡️ 冒險者</span><span id="btPlayerHpTxt">25/25</span></div>
          <div class="bar-track"><div id="btPlayerHpFill" class="bar-fill" style="background:var(--hp);width:100%"></div></div>
          <div class="bar-track"><div id="btPlayerMpFill" class="bar-fill" style="background:var(--mp);width:100%"></div></div>
          <div id="btPlayerMpTxt" style="font-size:11px;color:#7cc0ff">MP 20/20</div>
        </div>
        <div id="btEnemyCard" class="combatant-card">
          <div class="combatant-title"><span id="btEnemyName">👾 魔物</span><span id="btEnemyHpTxt">30/30</span></div>
          <div class="bar-track"><div id="btEnemyHpFill" class="bar-fill" style="background:var(--hp);width:100%"></div></div>
          <div id="btEnemyMeta" style="font-size:11px;color:var(--muted)">領域：生物 ｜ 攻擊：5</div>
        </div>
      </div>
      <div id="battleLogPanel">
        <div class="bt-log-head">📜 戰鬥過程紀錄</div>
        <div id="battleLogList"></div>
      </div>
      <div id="battleCmdPanel" class="battle-bottom">
        <div class="battle-main-grid">
          <button id="btCmdAtk" class="battle-big-btn atk" type="button"><span>⚔️ 普通攻擊</span><span style="font-size:10px;color:#ffd4d8">無消耗穩定輸出</span></button>
          <button id="btCmdSkill" class="battle-big-btn skl" type="button"><span>✨ 自然科技能</span><span style="font-size:10px;color:#bfe0ff">消耗 6 MP·答題爆擊</span></button>
          <button id="btCmdItem" class="battle-big-btn itm" type="button"><span>🧪 生命藥水</span><span id="btPotionCount" style="font-size:10px;color:#c7f9ea">持有：2</span></button>
          <button id="btCmdRun" class="battle-big-btn" type="button"><span>🏃 戰術撤退</span><span style="font-size:10px;color:var(--muted)">返回地圖探索</span></button>
        </div>
      </div>
    </div>
  `;

  let busRef = null;
  let bt = null;
  let busy = false;
  let shakeTimer = 0;

  function addLog(text, cls = "") {
    const list = document.getElementById("battleLogList");
    if (!list) return;
    const div = document.createElement("div");
    div.className = "bt-log-entry " + cls;
    div.textContent = text;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
  }

  function syncBattleBars() {
    if (!busRef || !bt) return;
    const st = busRef.state;
    document.getElementById("btPlayerHpTxt").textContent = `${st.hp}/${st.maxHp}`;
    document.getElementById("btPlayerMpTxt").textContent = `MP ${st.mp}/${st.maxMp}`;
    document.getElementById("btPlayerHpFill").style.width = `${Math.max(0, (st.hp / st.maxHp) * 100)}%`;
    document.getElementById("btPlayerMpFill").style.width = `${Math.max(0, (st.mp / st.maxMp) * 100)}%`;

    document.getElementById("btEnemyName").textContent = `${bt.isBoss ? "👑" : "👾"} ${bt.enemyName}`;
    document.getElementById("btEnemyHpTxt").textContent = `${Math.max(0, bt.enemyHp)}/${bt.enemyMaxHp}`;
    document.getElementById("btEnemyHpFill").style.width = `${Math.max(0, (bt.enemyHp / bt.enemyMaxHp) * 100)}%`;
    document.getElementById("btEnemyMeta").textContent = `領域：${bt.subject} ｜ 攻擊：${bt.enemyAtk}`;
    document.getElementById("btPotionCount").textContent = `持有：${st.bag.it_hp || 0}`;
    busRef.updateHud();
  }

  function setBtnsDisabled(flag) {
    ["btCmdAtk", "btCmdSkill", "btCmdItem", "btCmdRun"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = flag;
    });
  }

  function endBattle(victory) {
    document.getElementById("battleUI").style.display = "none";
    const cb = victory ? bt.onVictory : bt.onRetreatOrDefeat;
    bt = null;
    busy = false;
    if (typeof cb === "function") cb();
  }

  function enemyTurn() {
    if (!bt || !busRef) return;
    const st = busRef.state;
    const def = busRef.getPlayerDef();
    const rawDmg = Math.max(1, bt.enemyAtk - Math.floor(def * 0.5) + Math.floor(Math.random() * 3));
    st.hp = Math.max(0, st.hp - rawDmg);
    shakeTimer = 0.25;
    addLog(`💥 ${bt.enemyName} 發動反擊，造成 ${rawDmg} 點傷害！`, "enemy");
    syncBattleBars();
    busRef.saveState();

    if (st.hp <= 0) {
      addLog("💀 冒險者體力耗盡，緊急撤回安全營地...", "enemy");
      setTimeout(() => endBattle(false), 1100);
      return;
    }
    busy = false;
    setBtnsDisabled(false);
  }

  function playerAttack(multiplier = 1.0, label = "普通攻擊") {
    if (!bt || !busRef) return;
    const base = busRef.getPlayerAtk();
    const dmg = Math.max(2, Math.round(base * multiplier + Math.random() * 3));
    bt.enemyHp = Math.max(0, bt.enemyHp - dmg);
    shakeTimer = 0.25;
    addLog(`⚔️ 冒險者施展「${label}」，造成 ${dmg} 點傷害！`, "player");
    syncBattleBars();

    if (bt.enemyHp <= 0) {
      addLog(`🏆 擊敗了 ${bt.enemyName}！獲得 ${bt.expReward} EXP 與 ${bt.goldReward} 金幣！`, "heal");
      busRef.gainExpAndGold(bt.expReward, bt.goldReward);
      setTimeout(() => endBattle(true), 1100);
      return;
    }
    setTimeout(enemyTurn, 650);
  }

  function startBattle(opts) {
    if (!busRef) return;
    bt = {
      enemyName: opts.enemyName || "異界史萊姆",
      enemyHp: opts.enemyMaxHp || 30,
      enemyMaxHp: opts.enemyMaxHp || 30,
      enemyAtk: opts.enemyAtk || 5,
      subject: opts.subject || "生物",
      expReward: opts.expReward || 15,
      goldReward: opts.goldReward || 25,
      isBoss: !!opts.isBoss,
      onVictory: opts.onVictory,
      onRetreatOrDefeat: opts.onRetreatOrDefeat
    };
    busRef.state.scene = "battle";
    busRef.updateHud();

    document.getElementById("worldMapUI").style.display = "none";
    document.getElementById("dungeonUI").style.display = "none";
    document.getElementById("mapLabelsLayer").style.display = "none";
    document.getElementById("battleUI").style.display = "flex";
    document.getElementById("battleLogList").innerHTML = "";

    busy = false;
    setBtnsDisabled(false);
    syncBattleBars();
    addLog(`⚠️ 遭遇 ${bt.enemyName}（${bt.subject}領域），戰鬥開始！`);
  }

  function drawBattleScene(ctx, w, h, t) {
    if (!bt) return;
    // 戰鬥背景漸層
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#24142b");
    bg.addColorStop(0.65, "#1a1114");
    bg.addColorStop(1, "#2b1b12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 地面平台
    ctx.fillStyle = "#3d271a";
    ctx.beginPath();
    ctx.ellipse(w * 0.27, h * 0.64, 95, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.70, h * 0.48, 110, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // 玩家像素立繪（左側）
    const pBob = Math.sin(t * 4) * 3;
    ctx.fillStyle = "#2e6f40";
    ctx.fillRect(w * 0.27 - 18, h * 0.64 - 48 + pBob, 36, 40);
    ctx.fillStyle = "#ffdbac";
    ctx.fillRect(w * 0.27 - 14, h * 0.64 - 72 + pBob, 28, 24);
    ctx.fillStyle = "#c68642";
    ctx.fillRect(w * 0.27 - 16, h * 0.64 - 80 + pBob, 32, 12);
    // 武器
    ctx.fillStyle = "#f3d285";
    ctx.fillRect(w * 0.27 + 20, h * 0.64 - 64 + pBob, 6, 44);

    // 敵方魔物（右側）
    const shakeX = shakeTimer > 0 ? Math.sin(t * 60) * 6 : 0;
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - 0.016);
    const eBob = Math.cos(t * 3.5) * 5;
    const size = bt.isBoss ? 52 : 38;
    ctx.fillStyle = bt.subject === "生物" ? "#45a868" : (bt.subject === "理化" ? "#4c9be8" : "#d96b38");
    ctx.beginPath();
    ctx.arc(w * 0.70 + shakeX, h * 0.48 - size * 0.7 + eBob, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffe680";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 魔物雙眼
    ctx.fillStyle = "#fff";
    ctx.fillRect(w * 0.70 - 16 + shakeX, h * 0.48 - size * 0.8 + eBob, 10, 10);
    ctx.fillRect(w * 0.70 + 6 + shakeX, h * 0.48 - size * 0.8 + eBob, 10, 10);
    ctx.fillStyle = "#140d09";
    ctx.fillRect(w * 0.70 - 14 + shakeX, h * 0.48 - size * 0.75 + eBob, 5, 5);
    ctx.fillRect(w * 0.70 + 8 + shakeX, h * 0.48 - size * 0.75 + eBob, 5, 5);
  }

  function bindBattleButtons() {
    document.getElementById("btCmdAtk").onclick = () => {
      if (busy || !bt) return;
      busy = true; setBtnsDisabled(true);
      playerAttack(1.0, "科學觀測斬");
    };

    document.getElementById("btCmdSkill").onclick = () => {
      if (busy || !bt || !busRef) return;
      const st = busRef.state;
      if (st.mp < 6) {
        busRef.showToast("💧 MP 不足 6 點，無法施放自然科技能！");
        return;
      }
      st.mp -= 6;
      syncBattleBars();
      busy = true; setBtnsDisabled(true);

      if (busRef.modules.quiz && busRef.modules.quiz.openStandaloneQuiz) {
        busRef.modules.quiz.openStandaloneQuiz(bt.subject, (correct) => {
          if (correct) {
            addLog("💡 學科原理共鳴成功！技能威力提升至 1.85 倍！", "heal");
            playerAttack(1.85, `${bt.subject}奧義·真理共鳴`);
          } else {
            addLog("⚠️ 原理推導偏差，技能威力降為 0.75 倍！", "enemy");
            playerAttack(0.75, `${bt.subject}不穩定射線`);
          }
        });
      } else {
        playerAttack(1.5, "自然科能量衝擊");
      }
    };

    document.getElementById("btCmdItem").onclick = () => {
      if (busy || !bt || !busRef) return;
      const st = busRef.state;
      if ((st.bag.it_hp || 0) <= 0) {
        busRef.showToast("🧪 背包裡沒有生命回復藥水了！");
        return;
      }
      busy = true; setBtnsDisabled(true);
      st.bag.it_hp -= 1;
      st.hp = Math.min(st.maxHp, st.hp + 35);
      addLog("🧪 飲用生命回復藥水，回復了 35 點 HP！", "heal");
      syncBattleBars();
      busRef.saveState();
      setTimeout(enemyTurn, 650);
    };

    document.getElementById("btCmdRun").onclick = () => {
      if (busy || !bt) return;
      busRef.showToast("🏃 成功脫離戰鬥！");
      endBattle(false);
    };
  }

  const battleModule = {
    name: "battle",
    startBattle,
    drawBattleScene,
    init() {
      if (!document.getElementById("style-mod-battle")) {
        const st = document.createElement("style");
        st.id = "style-mod-battle";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
      const overlay = document.getElementById("uiOverlay");
      if (overlay && !document.getElementById("battleUI")) {
        overlay.insertAdjacentHTML("beforeend", htmlText);
      }
    },
    integrate(registry, runtimeBus) {
      this.init();
      busRef = runtimeBus || window.RPGRuntimeBus;
      bindBattleButtons();
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("battle", battleModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.battle = battleModule;
  }
})();
