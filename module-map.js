(function () {
  const cssText = `
    #worldMapImg {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: cover; display: none; pointer-events: none; z-index: 1;
    }
    #mapLabelsLayer {
      position: absolute; inset: 0; pointer-events: none; z-index: 8;
    }
    .map-pin-label {
      position: absolute; transform: translate(-50%, -135%);
      background: rgba(28, 18, 12, 0.90); color: #fff4db;
      border: 1px solid rgba(242, 183, 73, 0.7); border-radius: 5px;
      padding: 1px 5px; font-size: 10px; font-weight: 700; white-space: nowrap;
      pointer-events: auto; cursor: pointer;
      box-shadow: 0 2px 6px rgba(0,0,0,0.45);
    }
    .map-pin-label.locked { opacity: 0.72; color: #c7c2d6; border-color: rgba(140,130,165,0.55); }
    .map-pin-label.cleared { border-color: #56c2a5; color: #a7f3dc; }
    #worldMapUI {
      position: absolute; inset: 0; display: none; flex-direction: column;
      justify-content: space-between; padding: 10px;
    }
    .map-top-bar {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
    }
    .map-title-box {
      background: rgba(34, 22, 15, 0.90); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 10px; font-size: 13px;
      backdrop-filter: blur(4px);
    }
    .map-title-box strong { color: var(--accent); font-size: 14px; }
    .map-bottom-bar {
      display: flex; align-items: center; gap: 6px; overflow-x: auto;
      background: rgba(34, 22, 15, 0.92); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 8px; scrollbar-width: thin;
    }
    .dungeon-chip {
      flex-shrink: 0; background: #3d271a; border: 1.5px solid #9c6d2c;
      color: var(--text); border-radius: 6px; padding: 4px 8px; font-size: 12px;
      cursor: pointer; font-family: var(--font); display: flex; align-items: center; gap: 4px;
    }
    .dungeon-chip.locked { opacity: 0.55; border-color: #3a344d; }
    .dungeon-chip.cleared { border-color: var(--accent-2); color: #a7f3dc; }
    #dungeonUI { position: absolute; inset: 0; display: none; }
    .dg-top-left {
      position: absolute; top: 8px; left: 8px;
      background: rgba(34, 22, 15, 0.92); border: 1.5px solid var(--border);
      border-radius: 8px; padding: 6px 10px; font-size: 12px;
      display: flex; flex-direction: column; gap: 4px; max-width: 58%;
    }
    .dg-top-actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .dg-btn {
      background: #4a3020; color: var(--text); border: 1.5px solid #b88435;
      border-radius: 6px; padding: 3px 8px; font-size: 11px; font-weight: 700;
      cursor: pointer; font-family: var(--font);
    }
    #minimapWrap {
      position: absolute; right: 10px; bottom: 8px;
      background: rgba(26, 16, 10, 0.92); border: 2px solid #b88435;
      border-radius: 8px; padding: 4px; display: flex; flex-direction: column; align-items: center;
    }
    #minimapLabel { font-size: 10px; color: var(--muted); margin-bottom: 2px; font-weight: 700; }
    #minimapCanvas {
      width: 92px; height: 68px; display: block; image-rendering: pixelated;
      background: #09080f; border-radius: 4px;
    }
    #joystickZone {
      position: absolute; left: 16px; bottom: 18px;
      width: 110px; height: 110px; border-radius: 50%;
      background: radial-gradient(circle, rgba(90,77,122,0.32) 0%, rgba(24,20,40,0.72) 100%);
      border: 2px solid rgba(242, 183, 73, 0.62);
      display: flex; align-items: center; justify-content: center;
      touch-action: none; cursor: grab;
    }
    #joystickKnob {
      width: 42px; height: 42px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ffd980, #d48c24);
      border: 2px solid #fff3cf; box-shadow: 0 3px 10px rgba(0,0,0,0.45);
      transform: translate(0px, 0px); pointer-events: none;
    }
    #btnDgRun {
      position: absolute; left: -6px; top: -38px; z-index: 26;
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
      display: flex; gap: 8px; align-items: center; white-space: nowrap;
    }
    #btnDgInteract {
      position: absolute; right: 14px; bottom: 92px; z-index: 25; display: none;
      align-items: center; gap: 7px; padding: 10px 16px; border-radius: 999px;
      border: 2px solid #ffe066; background: linear-gradient(180deg, #3c2b63 0%, #241940 100%);
      color: #fff6cc; font-size: 14px; font-weight: 800; cursor: pointer;
    }
  `;

  const htmlText = `
    <div id="mapLabelsLayer"></div>
    <div id="worldMapUI" class="interactive">
      <div class="map-top-bar">
        <div class="map-title-box">
          <strong>異世界自然科冒險地圖</strong>
          <div>探索各地下城節點進行自然科挑戰</div>
        </div>
      </div>
      <div id="dungeonChipBar" class="map-bottom-bar"></div>
    </div>
    <div id="dungeonUI" class="interactive">
      <div class="dg-top-left">
        <div id="dgTopInfo">地下城探索中</div>
        <div class="dg-top-actions">
          <button id="btnReturnWorld" class="dg-btn" type="button">返回世界地圖</button>
        </div>
      </div>
      <div id="joystickZone">
        <button id="btnDgRun" type="button">🏃 行走</button>
        <div id="joystickKnob"></div>
      </div>
      <button id="btnDgInteract" type="button">⚡ 互動</button>
      <div class="dg-bottom-left">搖桿／方向鍵移動</div>
      <div id="minimapWrap">
        <div id="minimapLabel">小地圖</div>
        <canvas id="minimapCanvas" width="92" height="68"></canvas>
      </div>
    </div>
  `;

  const mapModule = {
    name: "map",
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
    integrate(registry) {
      this.init();
      this.peers = {
        shop: registry.shop || null,
        battle: registry.battle || null,
        quiz: registry.quiz || null
      };
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("map", mapModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.map = mapModule;
  }
})();