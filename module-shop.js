(function () {
  const cssText = `
    .shop-hub-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 4px 0;
    }
    .shop-cat-btn {
      border-radius: 12px; padding: 16px 12px; min-height: 108px;
      border: 2px solid #d49c42; color: #fff6e3; cursor: pointer;
      font-family: var(--font); display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 6px; text-align: center;
      transition: transform 0.12s, filter 0.15s, border-color 0.15s;
    }
    .shop-cat-btn:hover { transform: translateY(-2px); filter: brightness(1.12); border-color: #ffe299; }
    .shop-cat-btn:active { transform: scale(0.97); }
    .shop-cat-btn.cat-weapon { background-color: #6b1d22; border-color: #d47a5e; }
    .shop-cat-btn.cat-armor  { background-color: #19345c; border-color: #6b9bd2; }
    .shop-cat-btn.cat-item   { background-color: #1b4d32; border-color: #67b88b; }
    .shop-cat-btn.cat-comp   { background-color: #2b6e94; border-color: #82d0f5; }
    .shop-cat-title { font-size: 16px; font-weight: 800; letter-spacing: 0.5px; text-shadow: 0 1px 3px rgba(0,0,0,0.6); }
    .shop-cat-sub { font-size: 11px; color: rgba(255,244,224,0.86); line-height: 1.35; }

    #gachaCutsceneOverlay {
      position: fixed; inset: 0; z-index: 9999; display: none;
      align-items: center; justify-content: center;
      background: radial-gradient(circle at center, #1c1336 0%, #090612 100%);
      overflow: hidden; user-select: none;
    }
    #gachaCutsceneOverlay.active { display: flex; }
    #gachaCutsceneCanvas { width: 100%; height: 100%; display: block; }
    #gachaCutsceneCaption {
      position: absolute; bottom: 14%; left: 50%; transform: translateX(-50%);
      padding: 8px 18px; border-radius: 999px;
      background: rgba(15, 11, 28, 0.84); border: 1.5px solid rgba(255, 224, 102, 0.65);
      color: #fff6cc; font-size: 15px; font-weight: 800; letter-spacing: 1px;
      white-space: nowrap; pointer-events: none;
    }
    #btnSkipGacha {
      position: absolute; top: 16px; right: 16px; padding: 7px 14px;
      border-radius: 999px; border: 1.5px solid rgba(255,255,255,0.35);
      background: rgba(20, 15, 36, 0.78); color: #e8e2ff;
      font-size: 13px; font-weight: 700; cursor: pointer;
    }
    @keyframes gachaCardPop {
      0% { opacity: 0; transform: scale(0.72) translateY(14px); }
      70% { opacity: 1; transform: scale(1.04) translateY(-2px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes gachaGoldPulse {
      0%, 100% { box-shadow: 0 0 10px rgba(255, 216, 89, 0.45), inset 0 0 8px rgba(255, 216, 89, 0.2); }
      50% { box-shadow: 0 0 22px rgba(255, 216, 89, 0.88), inset 0 0 14px rgba(255, 240, 160, 0.35); }
    }
    .gacha-card-anim { animation: gachaCardPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
    .gacha-card-ssr { animation: gachaCardPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both, gachaGoldPulse 1.6s ease-in-out infinite 0.45s; }
  `;

  const htmlText = `
    <div id="gachaCutsceneOverlay">
      <canvas id="gachaCutsceneCanvas"></canvas>
      <div id="gachaCutsceneCaption">召喚進行中...</div>
      <button id="btnSkipGacha" type="button">跳過</button>
    </div>
  `;

  const shopModule = {
    name: "shop",
    init() {
      if (!document.getElementById("style-mod-shop")) {
        const st = document.createElement("style");
        st.id = "style-mod-shop";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
      if (!document.getElementById("gachaCutsceneOverlay")) {
        document.body.insertAdjacentHTML("beforeend", htmlText);
      }
    },
    integrate(registry) {
      this.init();
      this.peers = {
        map: registry.map || null,
        battle: registry.battle || null,
        quiz: registry.quiz || null
      };
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("shop", shopModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.shop = shopModule;
  }
})();