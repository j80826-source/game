// === [模組 3B] 寶箱開啟、答題升級與獎勵發放 — 原 script L7268-L7451 ===
/* ============================================================
   10. CHEST OPENING + QUIZ UPGRADE SYSTEM
   ============================================================ */
function openChestModal(ch) {
  AudioSys.sfxChest();
  if (ch.isRiftMythic && typeof rollRiftMythicReward === 'function') {
    ch.opened = true;
    DG.bossChestOpened = true;
    const rolled = rollRiftMythicReward();
    const item = rolled.item;
    const bonusGold = 5000;
    G.gold = (G.gold || 0) + bonusGold;
    if (!G.items) G.items = {};
    G.items.killerCore = (G.items.killerCore || 0) + 2;
    persist();

    const finishRift = () => {
      closeModal();
      const mmWrap = $('minimapWrap');
      if (mmWrap) mmWrap.style.display = '';
      DG = null;
      BT = null;
      if (typeof enterTown === 'function') enterTown({ x: 320, y: 245, dir: 'up' });
      else setMode('town');
      showToast(`🌌 征服「次元裂縫」！獲得神話級【${item.name}】並平安返回城鎮！`);
    };

    const kindLabel = rolled.kind === 'weapon' ? '⚔️ 裂縫神話武器' : rolled.kind === 'armor' ? '🛡️ 裂縫神話防具' : '💍 裂縫神話飾品';
    const statLine = rolled.kind === 'weapon'
      ? `攻擊力 +${item.atk}｜屬性：${elemById(item.element).icon} ${elemById(item.element).name}`
      : rolled.kind === 'armor'
        ? `防禦力 +${item.def}｜殺手剋星共鳴`
        : (item.affixes || []).map(a => `${a.label}+${a.val}${a.unit || ''}`).join('｜');
    const blockReason = rolled.kind === 'weapon' ? getWeaponEquipBlockReason(item) : null;
    const canEquipDirect = rolled.kind === 'weapon' || rolled.kind === 'armor';

    openModal(`
      <div class="modal-header" style="border-bottom-color:rgba(255,108,230,0.55);">
        <h2 style="color:#ff9ef2;">🌌 次元裂縫深處・神話寶箱！</h2>
        <button class="close-btn" id="mClose">✕</button>
      </div>
      <div class="card-item selected" style="border-color:#ff6ce6;background:rgba(32,12,42,0.9);margin-bottom:12px;">
        <div style="font-size:12px;color:#ffb8f6;font-weight:700;margin-bottom:4px;">${kindLabel}</div>
        <div style="font-size:17px;font-weight:900;color:#fff0fd;margin-bottom:4px;">✨ ${item.name}（${item.rarity}）</div>
        <div style="font-size:12.5px;color:#ffe6a3;">${statLine}</div>
        <div style="margin-top:8px;font-size:12px;color:#a7f3d0;font-weight:700;">🎁 額外征服賞賜：💰 ${bonusGold} 金幣 ＋ ☠️ 暗夜魔核 ×2</div>
        <div style="margin-top:5px;font-size:11.5px;color:#c7b8d8;">領取後將安全脫離次元裂縫並返回艾瑟利亞城鎮。</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        ${canEquipDirect ? `<button class="btn btn-primary" id="btnRiftEquipNow" ${blockReason ? 'disabled' : ''}>${blockReason ? `🔒 ${blockReason}` : '立即裝備並返城'}</button>` : ''}
        <button class="btn btn-primary" id="btnRiftKeep">${canEquipDirect ? '收入背包並返城' : '收下並返回城鎮'}</button>
      </div>
    `);
    $('mClose').onclick = $('btnRiftKeep').onclick = finishRift;
    if ($('btnRiftEquipNow') && canEquipDirect) {
      $('btnRiftEquipNow').onclick = () => {
        if (rolled.kind === 'armor') {
          G.equippedArmorId = item.id; persist(); showToast(`🛡️ 已換穿神話防具 ${item.name}！`); finishRift();
        } else {
          const reason = getWeaponEquipBlockReason(item);
          if (reason) return showToast(`🔒 無法裝備（${reason}），已收進背包！`);
          G.equippedWeaponId = item.id; persist(); showToast(`⚔️ 已裝備神話武器 ${item.name}！`); finishRift();
        }
      };
    }
    return;
  }
  if (ch.rare) {
    // Big Boss Rare Chest: Gear level strictly = (4F highest monster lv - 1) = max(1, minLv + 2) to prevent power creep!
    ch.opened = true;
    if (typeof updateQuestProgress === 'function') updateQuestProgress('chest', 1);
    DG.bossChestOpened = true;
    const cappedGearLv = Math.max(1, DG.dungeon.minLv + 2);
    const isArmorDrop = Math.random() < 0.45;
    const item = isArmorDrop ? generateArmor(cappedGearLv, '稀有') : generateWeapon(cappedGearLv, '稀有');
    const rareWShards = Math.random() < 0.55 ? (5 + Math.floor(Math.random() * 4)) : (3 + Math.floor(Math.random() * 2));
    if (isArmorDrop) G.armors.push(item); else G.weapons.push(item);
    G.shards.weapon += rareWShards;
    G.gold += 80 + DG.dungeon.minLv * 12;
    const rareHsDrops = (typeof rollDungeonHomesteadDrop === 'function') ? rollDungeonHomesteadDrop('rareChest') : [];
    const rareHsHtml = rareHsDrops.length
      ? `<div style="margin-top:4px;color:#a8f0c8;font-weight:700;font-size:12px;">🏡 家園收集物：${rareHsDrops.map(d => `${d.icon}${d.name}×${d.amt}`).join('、')}</div>`
      : '';
    persist();
    const isD8FinalChest = !!(DG && DG.dungeon && Number(DG.dungeon.id) === 8);
    const finishRareChest = () => {
      closeModal();
      if (isD8FinalChest) {
        if (G) G.savedDungeonRun = null;
        DG = null;
        BT = null;
        if (typeof persist === 'function') persist(true);
        if (typeof enterTown === 'function') enterTown({ x: 124, y: 342, dir: 'up' });
        else setMode('town');
        if (typeof showToast === 'function') showToast('✨ 完成「虛空終焉神殿」，已傳送返回城鎮公會門前！');
      }
    };
    const blockReason = isArmorDrop ? null : getWeaponEquipBlockReason(item);
    openModal(`
      <div class="modal-header">
        <h2>🌟 通關限定稀有裝備寶箱！</h2>
        <button class="close-btn" id="mClose">✕</button>
      </div>
      <div class="card-item selected" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;">
        ${equipIconHtml(item, isArmorDrop ? 'armor' : 'weapon', 48)}
        <div>
          <div style="font-size:15px;font-weight:700;color:var(--accent);">${isArmorDrop ? '🛡️' : '⚔️'} 獲得：${item.name}（Lv.${item.level}｜${item.rarity}）</div>
          <div style="margin-top:4px;font-size:12px;">${isArmorDrop ? `防禦數值：+${item.def}` : `武器數值：+${item.atk}｜${weaponRangeLabel(item)}｜屬性：${elemById(item.element).icon} ${elemById(item.element).name}`}</div>
          <div style="margin-top:5px;color:#ffe066;font-weight:700;font-size:12px;">✨ 稀有寶箱額外掉落：武器碎片 ×${rareWShards}${rareWShards >= 5 ? '（大獎 5+！）' : ''}</div>
          ${rareHsHtml}
          ${isD8FinalChest ? '<div style="margin-top:6px;color:#a8e6ff;font-size:11.5px;font-weight:700;">🏘️ 領取後將直接傳送回艾瑟利亞城鎮・冒險者公會門前</div>' : ''}
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn btn-primary" id="btnEquipNow" ${blockReason ? 'disabled' : ''}>${blockReason ? `🔒 ${blockReason}` : (isD8FinalChest ? '立即裝備並回公會' : '立即裝備')}</button>
        <button class="btn" id="btnKeepBag">${isD8FinalChest ? '收入背包並回公會' : '收入背包'}</button>
      </div>
    `);
    $('mClose').onclick = $('btnKeepBag').onclick = finishRareChest;
    $('btnEquipNow').onclick = () => {
      if (isArmorDrop) {
        G.equippedArmorId = item.id; persist(); showToast(`🛡️ 已換穿 ${item.name}！`); finishRareChest();
      } else {
        const reason = getWeaponEquipBlockReason(item);
        if (reason) return showToast(`🔒 無法裝備（${reason}），已收進背包！`);
        G.equippedWeaponId = item.id; persist(); showToast(`⚔️ 已裝備 ${item.name}！`); finishRareChest();
      }
    };
    return;
  }

  // Advanced Locked Chest (高級寶箱: MUST answer a HARD question, GUARANTEED Weapon Shards!)
  if (ch.advanced) {
    openModal(`
      <div class="modal-header">
        <h2>💎 發現高級封印寶箱！（需答對難題開啟）</h2>
        <button class="close-btn" id="mClose">✕</button>
      </div>
      <div class="card-item selected" style="margin-bottom:12px;border-color:#5dade2;">
        <strong style="color:#7cc0ff;">🔒 魔導封印：無法直接開啟！</strong>
        <div style="font-size:12px;color:var(--muted);margin:5px 0 8px;">答對 1 題「進階難題」即可解開高級封印，<strong>必定獲得武器碎片與對應稀有度碎片</strong>，並有機率獲得隨機詞條裝飾品！</div>
        ${buildQuestionBankPickerHtml('advSemSelect', G.quizSem)}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="btnAdvLeave">稍後再來</button>
        <button class="btn btn-primary" id="btnAdvChallenge">🧠 挑戰難題開箱</button>
      </div>
    `);
    $('mClose').onclick = $('btnAdvLeave').onclick = () => { DG.player.y += 10; closeModal(); };
    $('btnAdvChallenge').onclick = () => {
      G.quizSem = $('advSemSelect').value;
      persist();
      launchSingleQuiz(G.quizSem, (correct) => {
        if (correct) {
          ch.opened = true;
          if (typeof updateQuestProgress === 'function') updateQuestProgress('chest', 1);
          const dgLv = DG ? DG.dungeon.minLv : G.level;
          const rar = rarityForDungeonLv(dgLv, true);
          const wShards = Math.min(3, 1 + Math.floor(dgLv / 30) + (Math.random() < 0.4 ? 1 : 0));
          const rarShards = 2 + Math.floor(dgLv / 15);
          const goldAdd = 45 + dgLv * 6;
          G.shards.weapon += wShards;
          G.shardsByRarity[rar.id] = (G.shardsByRarity[rar.id] || 0) + rarShards;
          G.gold += goldAdd;
          let accMsg = '';
          if (Math.random() < 0.75) {
            const acc = generateRandomAccessory(Math.max(G.level, dgLv), rar.name, dgLv);
            G.accessories.push(acc);
            accMsg = `、飾品「${acc.name}(${acc.rarity})」`;
          }
          const advHsDrops = (typeof rollDungeonHomesteadDrop === 'function') ? rollDungeonHomesteadDrop('advChest') : [];
          persist();
          const advChips = [
            { icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${rarShards}`, border: rar.color },
            { icon: shardIconHtml('rare', 18), text: `武器碎片 +${wShards}`, border: '#5dade2' },
            { icon: '<svg viewBox="0 0 16 16" width="15" height="15" style="vertical-align:-2px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg>', text: `金幣 +${goldAdd}` }
          ];
          advHsDrops.forEach(d => advChips.push({ icon: d.icon, text: `${d.name} +${d.amt}`, border: d.color }));
          if (accMsg) advChips.push({ icon: '💍', text: accMsg.replace('、飾品',''), border: '#ffe066' });
          showLootBanner('💎 高級封印寶箱解封！獲得戰利品', advChips);
        } else {
          DG.player.y += 10;
          showToast('🔒 難題答錯，高級寶箱封印尚未解開，複習後可再次挑戰！');
        }
      }, '高級寶箱難題', true);
    };
    return;
  }

  // Normal floor chest: Direct Claim = ONLY small amount of Gold; Quiz Upgrade = Shards + Potions + Accessory!
  const dgLv = DG ? DG.dungeon.minLv : G.level;
  const smallGold = 15 + dgLv * 2;
  const baseReward = {
    hpPot: Math.random() < 0.5 ? 1 : 0,
    mpPot: Math.random() < 0.4 ? 1 : 0,
    wShard: Math.random() < 0.75 ? 1 : 2,
    aShard: 1 + Math.floor(Math.random() * 2),
    gold: smallGold
  };
  openModal(`
    <div class="modal-header">
      <h2>📦 發現地下城寶箱！</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <p style="font-size:13px;margin-top:0;">直接領取僅可獲得<strong>少量金幣（${smallGold} 金幣）</strong>。</p>
    <div class="card-item" style="margin-bottom:12px;border-color:var(--accent);">
      <strong style="color:var(--accent);">✨ 答題升級寶箱才能獲得碎片！</strong>
      <div style="font-size:12px;color:var(--muted);margin:4px 0 8px;">選擇年級與學期並答對 1 題自然科題目，即可升級寶箱獲得<strong>武器／裝備對應稀有度碎片</strong>、回復藥水與隨機裝飾品！</div>
      ${buildQuestionBankPickerHtml('chestSemSelect', G.quizSem)}
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
      <button class="btn" id="btnDirectClaim">直接領取 (${smallGold} 金幣)</button>
      <button class="btn btn-primary" id="btnQuizUpgrade">🧠 答題升級拿碎片</button>
    </div>
  `);
  $('mClose').onclick = () => { ch.opened = true; if (typeof updateQuestProgress === 'function') updateQuestProgress('chest', 1); grantChestReward(baseReward, false); closeModal(); };
  $('btnDirectClaim').onclick = () => { ch.opened = true; if (typeof updateQuestProgress === 'function') updateQuestProgress('chest', 1); grantChestReward(baseReward, false); closeModal(); };
  $('btnQuizUpgrade').onclick = () => {
    G.quizSem = $('chestSemSelect').value;
    persist();
    launchSingleQuiz(G.quizSem, (correct) => {
      ch.opened = true;
      if (typeof updateQuestProgress === 'function') updateQuestProgress('chest', 1);
      grantChestReward(baseReward, correct);
    }, '寶箱升級', false);
  };
}

function rarityForDungeonLv(lv, upgraded = false) {
  let idx = lv >= 70 ? 4 : lv >= 50 ? 3 : lv >= 28 ? 2 : lv >= 12 ? 1 : 0;
  if (upgraded && lv > 5 && idx < 4) idx++;
  return RARITIES[idx];
}

function grantChestReward(r, upgraded = false) {
  const dgLv = DG ? DG.dungeon.minLv : G.level;
  if (!upgraded) {
    // Direct claim or wrong answer: ONLY small Gold (NO shards!)
    G.gold += r.gold;
    persist();
    showToast(`📦 開啟普通寶箱：獲得 ${r.gold} 金幣（答題升級才能獲得碎片！）`);
    return;
  }
  const rar = rarityForDungeonLv(dgLv, true);
  const shardAdd = Math.max(2, Math.ceil((r.wShard + r.aShard) * 0.9));
  const g = Math.ceil(r.gold * 1.6);
  const hp = r.hpPot + 1;
  const mp = r.mpPot;
  G.shards.weapon += r.wShard;
  G.shards.armor += r.aShard;
  G.shardsByRarity[rar.id] = (G.shardsByRarity[rar.id] || 0) + shardAdd;
  G.gold += g;
  G.items.hpPot += hp; G.items.mpPot += mp;

  let accMsg = '';
  if (Math.random() < 0.65) {
    const acc = generateRandomAccessory(Math.max(G.level, dgLv), null, dgLv);
    G.accessories.push(acc);
    accMsg = `、飾品「${acc.name}(${acc.rarity})」`;
  }
  const upHsDrops = (typeof rollDungeonHomesteadDrop === 'function') ? rollDungeonHomesteadDrop('normalChestUpgraded') : [];
  persist();
  const upChips = [
    { icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${shardAdd}`, border: rar.color },
    { icon: '<svg viewBox="0 0 16 16" width="15" height="15" style="vertical-align:-2px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg>', text: `金幣 +${g}` },
    { icon: '❤️', text: `回復藥水 +${hp}` }
  ];
  upHsDrops.forEach(d => upChips.push({ icon: d.icon, text: `${d.name} +${d.amt}`, border: d.color }));
  if (accMsg) upChips.push({ icon: '💍', text: accMsg.replace('、飾品',''), border: '#ffe066' });
  showLootBanner('🌟 寶箱升級成功！獲得結晶碎片與寶物', upChips);
}