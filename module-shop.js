(function () {
  const cssText = `
    .shop-hub-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 4px 0; margin-bottom: 10px;
    }
    .shop-cat-btn {
      border-radius: 10px; padding: 12px 10px;
      border: 2px solid #d49c42; color: #fff6e3; cursor: pointer;
      font-family: var(--font); display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 4px; text-align: center;
      transition: transform 0.12s, filter 0.15s, border-color 0.15s;
    }
    .shop-cat-btn:hover { transform: translateY(-2px); filter: brightness(1.12); border-color: #ffe299; }
    .shop-cat-btn.cat-weapon { background-color: #6b1d22; border-color: #d47a5e; }
    .shop-cat-btn.cat-armor  { background-color: #19345c; border-color: #6b9bd2; }
    .shop-cat-btn.cat-item   { background-color: #1b4d32; border-color: #67b88b; }
    .shop-cat-btn.cat-comp   { background-color: #2b6e94; border-color: #82d0f5; }
    .shop-cat-title { font-size: 14px; font-weight: 800; }
    .shop-cat-sub { font-size: 11px; color: rgba(255,244,224,0.88); }
  `;

  const CATALOG = [
    { id: "wp_lens", cat: "weapon", name: "凸透鏡聚光法杖", price: 65, atk: 8, elem: "光", desc: "ATK +8，匯聚平行光線釋放高溫光束。" },
    { id: "wp_lever", cat: "weapon", name: "槓桿力矩戰錘", price: 115, atk: 13, elem: "物理", desc: "ATK +13，施力臂加倍的重力衝擊。" },
    { id: "wp_tesla", cat: "weapon", name: "電磁感應線圈砲", price: 175, atk: 19, elem: "電", desc: "ATK +19，高壓電流貫穿敵方護甲。" },
    { id: "ar_coat", cat: "armor", name: "隔熱保溫實驗袍", price: 60, def: 3, hpBonus: 18, desc: "DEF +3、MaxHP +18，減少熱傳導傷害。" },
    { id: "ar_mag", cat: "armor", name: "磁力偏轉護盾", price: 125, def: 6, hpBonus: 35, desc: "DEF +6、MaxHP +35，穩定磁場守護。" },
    { id: "it_hp", cat: "item", name: "生命回復藥水", price: 25, desc: "戰鬥或探索中回復 35 點 HP。" },
    { id: "it_mp", cat: "item", name: "魔力凝鍊藥水", price: 30, desc: "戰鬥或探索中回復 25 點 MP。" },
    { id: "cp_leaf", cat: "companion", name: "葉綠素小精靈", price: 95, atk: 4, desc: "光合作用隨從，出戰時角色攻擊力 +4。" },
    { id: "cp_volt", cat: "companion", name: "靜電火花獸", price: 150, atk: 8, desc: "電學隨從，出戰時角色攻擊力 +8。" }
  ];

  let busRef = null;
  let activeCat = "ALL";

  function renderShopBody() {
    if (!busRef) return "";
    const st = busRef.state;
    const filtered = activeCat === "ALL" ? CATALOG : CATALOG.filter(i => i.cat === activeCat);

    const cards = filtered.map(item => {
      const isOwnedEquip = (item.cat === "weapon" || item.cat === "armor") && st.ownedEquip.includes(item.id);
      const isOwnedComp = item.cat === "companion" && st.companions.some(c => c.id === item.id);
      const isEquipped = (item.cat === "weapon" && st.weapon.id === item.id) || (item.cat === "armor" && st.armor.id === item.id);
      let btnLabel = `🪙 ${item.price} 購買`;
      let disabled = false;
      if (isEquipped) { btnLabel = "✅ 裝備中"; disabled = true; }
      else if (isOwnedEquip) { btnLabel = "穿戴裝備"; }
      else if (isOwnedComp) { btnLabel = "✅ 已招募"; disabled = true; }

      return `
        <div class="card-box">
          <div class="row-between"><strong>${item.name}</strong><span style="color:#ffe680">${item.price} G</span></div>
          <div>${item.desc}</div>
          <button class="hud-btn accent" data-buy-id="${item.id}" ${disabled ? "disabled" : ""}>${btnLabel}</button>
        </div>
      `;
    }).join("");

    return `
      <div class="row-between" style="margin-bottom:8px;font-size:13px">
        <span>歡迎光臨異界自然科補給商店！</span>
        <span class="hud-pill" style="color:#ffe680">🪙 持有金幣：${st.gold}</span>
      </div>
      <div class="shop-hub-grid">
        <button class="shop-cat-btn cat-weapon" data-shop-cat="weapon" type="button">
          <span class="shop-cat-title">⚔️ 武器工坊</span>
          <span class="shop-cat-sub">提升科學武器攻擊力</span>
        </button>
        <button class="shop-cat-btn cat-armor" data-shop-cat="armor" type="button">
          <span class="shop-cat-title">🛡️ 防具鍛造</span>
          <span class="shop-cat-sub">提升防禦力與最大 HP</span>
        </button>
        <button class="shop-cat-btn cat-item" data-shop-cat="item" type="button">
          <span class="shop-cat-title">🧪 冒險道具</span>
          <span class="shop-cat-sub">購買 HP / MP 回復藥水</span>
        </button>
        <button class="shop-cat-btn cat-comp" data-shop-cat="companion" type="button">
          <span class="shop-cat-title">🐾 隨從夥伴</span>
          <span class="shop-cat-sub">招募自然科異界精靈</span>
        </button>
      </div>
      <div class="row-between" style="margin-bottom:8px">
        <strong style="font-size:13px;color:var(--accent)">商品清單（${activeCat === "ALL" ? "全部" : activeCat}）</strong>
        <button class="dg-btn" id="btnShopAll" type="button">顯示全部</button>
      </div>
      <div class="item-grid">${cards}</div>
    `;
  }

  function handleBuy(itemId) {
    if (!busRef) return;
    const st = busRef.state;
    const item = CATALOG.find(x => x.id === itemId);
    if (!item) return;

    if (item.cat === "weapon" && st.ownedEquip.includes(item.id)) {
      st.weapon = { id: item.id, name: item.name, atk: item.atk, elem: item.elem };
      busRef.updateHud(); busRef.saveState();
      busRef.showToast(`⚔️ 已換上武器「${item.name}」！`);
      openShopModal();
      return;
    }
    if (item.cat === "armor" && st.ownedEquip.includes(item.id)) {
      st.armor = { id: item.id, name: item.name, def: item.def, hpBonus: item.hpBonus };
      busRef.updateHud(); busRef.saveState();
      busRef.showToast(`🛡️ 已換上防具「${item.name}」！`);
      openShopModal();
      return;
    }

    if (st.gold < item.price) {
      busRef.showToast("🪙 金幣不足！擊敗魔物或開啟寶箱可獲得更多金幣。");
      return;
    }

    st.gold -= item.price;
    if (item.cat === "weapon") {
      st.ownedEquip.push(item.id);
      st.weapon = { id: item.id, name: item.name, atk: item.atk, elem: item.elem };
      busRef.showToast(`⚔️ 購買並裝備了「${item.name}」！`);
    } else if (item.cat === "armor") {
      st.ownedEquip.push(item.id);
      st.armor = { id: item.id, name: item.name, def: item.def, hpBonus: item.hpBonus };
      busRef.showToast(`🛡️ 購買並穿戴了「${item.name}」！`);
    } else if (item.cat === "item") {
      st.bag[item.id] = (st.bag[item.id] || 0) + 1;
      busRef.showToast(`🧪 購買了 1 瓶「${item.name}」！`);
    } else if (item.cat === "companion") {
      st.companions.push({ id: item.id, name: item.name, atk: item.atk, desc: item.desc });
      st.activeCompanion = { id: item.id, name: item.name, atk: item.atk, desc: item.desc };
      busRef.showToast(`🐾 成功招募隨從「${item.name}」並設為出戰！`);
    }

    busRef.updateHud();
    busRef.saveState();
    openShopModal();
  }

  function openShopModal() {
    if (!busRef) return;
    busRef.openModal("🛒 異界自然科裝備與補給商店", renderShopBody());
    document.querySelectorAll("[data-shop-cat]").forEach(btn => {
      btn.onclick = () => {
        activeCat = btn.getAttribute("data-shop-cat");
        openShopModal();
      };
    });
    const btnAll = document.getElementById("btnShopAll");
    if (btnAll) btnAll.onclick = () => { activeCat = "ALL"; openShopModal(); };
    document.querySelectorAll("[data-buy-id]").forEach(btn => {
      btn.onclick = () => handleBuy(btn.getAttribute("data-buy-id"));
    });
  }

  const shopModule = {
    name: "shop",
    openShopModal,
    init() {
      if (!document.getElementById("style-mod-shop")) {
        const st = document.createElement("style");
        st.id = "style-mod-shop";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
    },
    integrate(registry, runtimeBus) {
      this.init();
      busRef = runtimeBus || window.RPGRuntimeBus;
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("shop", shopModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.shop = shopModule;
  }
})();
