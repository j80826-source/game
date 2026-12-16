(function () {
  const cssText = `
    #battleUI {
      position: absolute; inset: 0; display: none; flex-direction: column;
      justify-content: space-between; padding: 8px;
    }
    .battle-top {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
    }
    .combatant-card {
      background: rgba(36, 23, 15, 0.92); border: 1.5px solid #a87832;
      border-radius: 8px; padding: 6px 10px; min-width: 175px; max-width: 46%;
      font-size: 12px;
    }
    .combatant-title { font-weight: 700; display: flex; justify-content: space-between; gap: 6px; margin-bottom: 4px; }
    .bar-track {
      width: 100%; height: 10px; background: #1c110b; border-radius: 5px; overflow: hidden;
      border: 1px solid #825a28; margin-bottom: 3px;
    }
    .bar-fill { height: 100%; transition: width 0.25s ease; }
    #battleTransitionCanvas {
      position: absolute; inset: 0; width: 100%; height: 100%;
      z-index: 80; pointer-events: none; display: none;
      image-rendering: pixelated;
    }
    #battleLogPanel {
      position: absolute; right: 8px; top: auto; bottom: 130px; height: 144px; width: 178px;
      background: rgba(28, 18, 12, 0.88); border: 1.5px solid #a87832;
      border-radius: 8px; padding: 5px 7px; display: flex; flex-direction: column;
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
      background: rgba(255,255,255,0.05); border-left: 2px solid #8a7ab8;
      padding: 3px 5px; border-radius: 3px; color: #f0ebf8;
    }
    .bt-log-entry.player { border-left-color: #ffe066; color: #fff4cc; }
    .bt-log-entry.enemy  { border-left-color: #ff5964; color: #ffd4d8; }
    .bt-log-entry.heal   { border-left-color: #56c2a5; color: #c7f9ea; }
    .battle-bottom {
      background: rgba(34, 22, 15, 0.96); border: 2px solid #b88435;
      border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 6px;
    }
    .battle-main-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .battle-big-btn {
      background: linear-gradient(180deg, #543724 0%, #362216 100%);
      color: var(--text); border: 1.5px solid #b88435; border-radius: 8px;
      padding: 11px 6px; font-size: 14px; font-weight: 800; cursor: pointer;
      font-family: var(--font); display: flex; flex-direction: column; align-items: center; gap: 2px;
    }
    .battle-big-btn.atk { border-color: #e8727e; background: linear-gradient(180deg, #592632 0%, #381822 100%); }
    .battle-big-btn.skl { border-color: #6ab5ff; background: linear-gradient(180deg, #243b5c 0%, #18273d 100%); }
    .battle-big-btn.itm { border-color: #65d6b1; background: linear-gradient(180deg, #1f4f42 0%, #15362d 100%); }
    #battleWarningBanner {
      position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%);
      z-index: 60; display: none; flex-direction: column; align-items: center; justify-content: center;
      background: rgba(24, 8, 8, 0.92); border-top: 3px solid #ff4d4d; border-bottom: 3px solid #ff4d4d;
      pointer-events: none; overflow: hidden;
    }
    #battleWarningBanner.show { display: flex; }
    .warn-stripes {
      width: 100%; height: 10px;
      background: repeating-linear-gradient(-45deg, #d93829 0 16px, #1f140e 16px 32px);
    }
    .warn-text {
      font-size: clamp(30px, 6vw, 54px); font-weight: 900; letter-spacing: 8px;
      color: #ff4d4d; padding: 8px 16px 2px;
    }
    .warn-sub { font-size: 13px; font-weight: 800; color: #ffe08a; letter-spacing: 2px; padding-bottom: 10px; }
    #btEnemyCard { padding: 4px 8px; }
    #btEnemyCard .combatant-title { margin-bottom: 2px; font-size: 11px; }
    #btEnemyCard .bar-track { height: 6px; margin-bottom: 2px; }
    .bt-target-box { border: 1px solid transparent; border-radius: 5px; padding: 2px 4px; cursor: pointer; }
    .bt-target-box.bt-target-active { border-color: #ffe066; background: rgba(196, 143, 61, 0.18); }
    .bt-target-box.dead { opacity: 0.42; cursor: default; }
    .reinf-row {
      background: rgba(20, 12, 8, 0.55); border: 1px solid rgba(196, 143, 61, 0.45);
      border-radius: 5px; padding: 2px 5px; cursor: pointer;
    }
    .reinf-row.bt-target-active { border-color: #ffe066; background: rgba(196, 143, 61, 0.24); }
    .reinf-row.dead { opacity: 0.42; cursor: default; }
  `;

  const htmlText = `
    <canvas id="battleTransitionCanvas"></canvas>
    <div id="battleWarningBanner">
      <div class="warn-stripes"></div>
      <div class="warn-text">WARNING</div>
      <div class="warn-sub">強敵現身</div>
      <div class="warn-stripes"></div>
    </div>
    <div id="battleUI" class="interactive">
      <div class="battle-top">
        <div id="btPlayerCard" class="combatant-card">
          <div class="combatant-title"><span>冒險者</span><span id="btPlayerHpTxt"></span></div>
          <div class="bar-track"><div id="btPlayerHpFill" class="bar-fill" style="background:var(--hp);width:100%"></div></div>
          <div class="bar-track"><div id="btPlayerMpFill" class="bar-fill" style="background:var(--mp);width:100%"></div></div>
        </div>
        <div id="btEnemyCard" class="combatant-card"></div>
      </div>
      <div id="battleLogPanel">
        <div class="bt-log-head">戰鬥紀錄</div>
        <div id="battleLogList"></div>
      </div>
      <div id="battleCmdPanel" class="battle-bottom">
        <div class="battle-main-grid">
          <button id="btCmdAtk" class="battle-big-btn atk" type="button">⚔️ 攻擊</button>
          <button id="btCmdSkill" class="battle-big-btn skl" type="button">✨ 技能</button>
          <button id="btCmdItem" class="battle-big-btn itm" type="button">🧪 道具</button>
          <button id="btCmdRun" class="battle-big-btn" type="button">🏃 逃跑</button>
        </div>
      </div>
    </div>
  `;

  const battleModule = {
    name: "battle",
    init() {
      if (!document.getElementById("style-mod-battle")) {
        const st = document.createElement("style");
        st.id = "style-mod-battle";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
      const stage = document.getElementById("stage");
      if (stage && !document.getElementById("battleTransitionCanvas")) {
        stage.insertAdjacentHTML("beforeend", '<canvas id="battleTransitionCanvas"></canvas>');
      }
      const overlay = document.getElementById("uiOverlay");
      if (overlay && !document.getElementById("battleUI")) {
        overlay.insertAdjacentHTML("beforeend", htmlText);
      }
    },
    integrate(registry) {
      this.init();
      this.peers = {
        map: registry.map || null,
        shop: registry.shop || null,
        quiz: registry.quiz || null
      };
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("battle", battleModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.battle = battleModule;
  }
})();