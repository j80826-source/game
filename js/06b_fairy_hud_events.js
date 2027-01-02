// === [模組 6B] 導覽妖精露娜與頂部 HUD / 選單按鈕事件 — 原 script L11919-L12136 ===
/* ============================================================
   GUIDE FAIRY (露娜) — Animated Pixel Sprite, Dynamic Guidance & Help Desk
   ============================================================ */
const fairyCanvas = $('fairyCanvas');
const fairyCtx = fairyCanvas ? fairyCanvas.getContext('2d') : null;

function drawGuideFairy(tick) {
  if (!fairyCtx) return;
  const fc = fairyCtx;
  fc.clearRect(0, 0, 64, 64);
  const cx = 32;
  const cy = 36 + Math.sin(tick * 0.08) * 2.5;
  const flap = Math.sin(tick * 0.18) * 0.16;

  // Helper to draw a pair of symmetric veined fairy wings (matching 附圖 Navi-style!)
  const drawWing = (side, isUpper) => {
    fc.save();
    fc.translate(cx, cy + (isUpper ? -2 : 4));
    fc.scale(side, 1);
    fc.rotate(isUpper ? -flap : flap * 0.8);
    fc.fillStyle = 'rgba(232, 248, 255, 0.88)';
    fc.strokeStyle = 'rgba(140, 175, 195, 0.92)';
    fc.lineWidth = 1.25;
    fc.beginPath();
    if (isUpper) {
      fc.moveTo(4, -2);
      fc.quadraticCurveTo(16, -18, 28, -24);
      fc.quadraticCurveTo(26, -4, 6, 3);
    } else {
      fc.moveTo(4, 2);
      fc.quadraticCurveTo(16, 4, 18, 12);
      fc.quadraticCurveTo(11, 18, 4, 6);
    }
    fc.closePath();
    fc.fill();
    fc.stroke();

    // Delicate wing veins
    fc.strokeStyle = 'rgba(155, 190, 210, 0.72)';
    fc.lineWidth = 0.9;
    fc.beginPath();
    if (isUpper) {
      fc.moveTo(6, -1); fc.lineTo(23, -18);
      fc.moveTo(13, -8); fc.lineTo(14, -14);
      fc.moveTo(17, -12); fc.lineTo(19, -18);
      fc.moveTo(15, -7); fc.lineTo(22, -7);
    } else {
      fc.moveTo(5, 4); fc.lineTo(15, 10);
      fc.moveTo(10, 7); fc.lineTo(11, 13);
    }
    fc.stroke();
    fc.restore();
  };

  // 4 Translucent Veined Wings (2 upper large, 2 lower small)
  drawWing(-1, true);  drawWing(1, true);
  drawWing(-1, false); drawWing(1, false);

  // Luminous Sky-Blue Glowing Orb Core (radial gradient matching 附圖!)
  const rad = 11.5;
  const grad = fc.createRadialGradient(cx - 1.5, cy - 1.5, 1.5, cx, cy, rad);
  grad.addColorStop(0, '#e8fbff');
  grad.addColorStop(0.45, '#6cd4fa');
  grad.addColorStop(0.85, '#25a8e6');
  grad.addColorStop(1, '#1484bf');
  fc.fillStyle = grad;
  fc.strokeStyle = '#0d689c';
  fc.lineWidth = 1.4;
  fc.beginPath();
  fc.arc(cx, cy, rad, 0, Math.PI * 2);
  fc.fill();
  fc.stroke();
}

function updateFairyGuidance() {
  const w = $('fairyWidget');
  const tip = $('fairyTip');
  if (!w || !tip || !G) return;
  if (MODE === 'battle') { w.style.display = 'none'; return; }
  w.style.display = 'flex';
  if (MODE === 'town') {
    const activeQ = (G.quests && G.quests.active) || {};
    const doneQ = (G.quests && Array.isArray(G.quests.completed)) ? G.quests.completed : [];
    const claimableMain = [1,2,3,4,5,6,7,8].find(i => activeQ[`mq_explore_${i}`] >= 1);
    const nextInfo = (typeof getNextTargetDungeonInfo === 'function') ? getNextTargetDungeonInfo() : null;
    if (claimableMain) tip.textContent = '🎁 主線任務完成了！快去左下方「冒險者公會」找艾莉領獎！';
    else if (activeQ.mq_explore_1 === undefined && !doneQ.includes('mq_explore_1')) tip.textContent = '📜 先去左下方藍屋頂「冒險者公會」找艾莉接取主線任務！';
    else if (nextInfo && nextInfo.questState === 'unaccepted') tip.textContent = `📜 可至左下方公會接取下一章主線【#${nextInfo.dgId} ${nextInfo.name}】！`;
    else if (nextInfo) tip.textContent = `🧭 目標：出城往「${nextInfo.dirShort}」探索 #${nextInfo.dgId} ${nextInfo.name}！`;
    else tip.textContent = '🧚‍♀️ 點我可以隨時複習世界觀與戰鬥教學喔♪';
  } else if (MODE === 'world') {
    const activeQ = (G.quests && G.quests.active) || {};
    const claimableMain = [1,2,3,4,5,6,7,8].find(i => activeQ[`mq_explore_${i}`] >= 1);
    const nextInfo = (typeof getNextTargetDungeonInfo === 'function') ? getNextTargetDungeonInfo() : null;
    const clearedList = Array.isArray(G.clearedDungeons) ? G.clearedDungeons : [];
    const savedValid = (G.savedDungeonRun && !G.savedDungeonRun.bossDefeated && !clearedList.includes(Number(G.savedDungeonRun.dungeonId)))
      ? DUNGEONS.find(x => x.id === G.savedDungeonRun.dungeonId) : null;
    if (G.level >= 30 && !G.hasJobChanged) tip.textContent = '🎉 達 30 等了！打開右上選單→角色轉職！';
    else if (G.stamina <= 0) tip.textContent = '⚡ 體力歸零囉！點「答題補體力」繼續冒險！';
    else if (claimableMain) tip.textContent = '🎁 主線任務完成了！快回城鎮「冒險者公會」找艾莉領獎！';
    else if (nextInfo && nextInfo.questState === 'unaccepted') tip.textContent = `📜 尚未接取主線！快回城鎮公會接取【#${nextInfo.dgId} ${nextInfo.name}】！`;
    else if (nextInfo) tip.textContent = `🧭 主線目標：出城鎮往「${nextInfo.dirShort}」前往 #${nextInfo.dgId} ${nextInfo.name}！`;
    else if (savedValid) tip.textContent = `💾 探索存檔：#${savedValid.id} ${savedValid.name} 第 ${G.savedDungeonRun.floor} 層可接續！`;
    else tip.textContent = `🗺️ 已通關 ${clearedList.length}/8 關！有問題隨時點我解惑♪`;
  } else if (MODE === 'dungeon' && DG) {
    const f8Locked = !DG.isRift && DG.floor === 7 && typeof hasDungeonFloor8Unlocked === 'function' && !hasDungeonFloor8Unlocked(DG.dungeon.id);
    if (DG.floor === DG.dungeon.floors) tip.textContent = DG.isRift ? '👁️ 裂縫深處守門者就在前方！擊敗後開啟神話寶箱！' : '👑 大 Boss 就在前方！擊敗後開啟稀有武器箱！';
    else if (f8Locked) tip.textContent = '🧱 7F 是原本的最深處！先回公會接取對應主線委託再來探索異變吧！';
    else if (DG.floor === 4 && !DG.isRift) tip.textContent = '⚔️ 本層有中 Boss 守著岩石樓梯，準備好再前進！';
    else if (DG.floor === 1 && !DG.isRift) tip.textContent = '🔔 1F 入口旁有蜜莉亞商店，支線藏著寶箱喔！';
    else tip.textContent = `🪨 探索 ${DG.floor}F 支線拿寶箱，尋找岩石樓梯往下！`;
  }
}

function openFairyHelpModal(topic = 'world') {
  const nextInfo = (typeof getNextTargetDungeonInfo === 'function') ? getNextTargetDungeonInfo() : null;
  const activeQ = (G && G.quests && G.quests.active) || {};
  const claimableMain = [1,2,3,4,5,6,7,8].find(i => activeQ[`mq_explore_${i}`] >= 1);
  const handMode = (typeof getHandMode === 'function') ? getHandMode() : 'right';
  const joySideText = handMode === 'left' ? '左側虛擬搖桿' : '右側虛擬搖桿';

  const statusBanner = claimableMain
    ? `<div style="margin-bottom:10px;padding:8px 10px;background:rgba(88,214,141,0.14);border:1.5px solid #58d68d;font-size:12px;line-height:1.55;">
        🎁 <strong style="color:#a7f3d0;">主線任務已完成！</strong>請返回城鎮左下方的「冒險者公會」找艾莉回報並領取豐厚獎賞。
       </div>`
    : nextInfo
      ? `<div style="margin-bottom:10px;padding:8px 10px;background:rgba(245,190,72,0.13);border:1.5px solid #e5b24c;font-size:12px;line-height:1.55;">
          🧭 <strong style="color:#ffe6a3;">目前主線目標：</strong>【#${nextInfo.dgId} ${nextInfo.name}】（出城鎮後往<strong>「${nextInfo.dirShort}」</strong>・${nextInfo.region}）<br>
          <span style="font-size:11.5px;color:#e6d7bd;">${nextInfo.questState === 'unaccepted' ? '尚未接取對應主線委託，建議先去城鎮公會找艾莉承接再出發喔！' : nextInfo.routeText}</span>
         </div>`
      : `<div style="margin-bottom:10px;padding:8px 10px;background:rgba(88,214,141,0.13);border:1.5px solid #58d68d;font-size:12px;">🏆 八大地下城的主線調查已全數完成！現在可自由巡檢各地城、經營莊園與派遣隨從遠征。</div>`;

  const topics = [
    {
      id: 'world',
      label: '🌍 世界與目標',
      body:
        '<strong>【蒸氣與綠意之都・艾瑟利亞】</strong><br>' +
        '・這座城鎮仰賴地脈蒸氣與黃銅機關運轉，原本和平繁榮。然而近期各地氣候反常劇變，野外魔物湧現，八座地下城的最深處更憑空多出了舊地圖上不存在的「第 8 層」。<br>' +
        '・先前往城鎮左下方的<strong>「冒險者公會」</strong>找<strong>接待員・艾莉</strong>接取八章主線委託【探索地下城】，並隨時詢問下一個目標在出城後的方位。<br>' +
        '・出城前也可善用鎮上設施：向<strong>布隆</strong>鍛造武器防具、向<strong>蜜莉亞</strong>採購藥水與技能卡、在<strong>蘿莎</strong>的黃銅小館享用戰前餐，或去<strong>奇奇</strong>的科學遊樂場挑戰搶答賺金幣！' +
        '<div style="margin-top:9px;"><button type="button" class="dg-btn" id="btnReplayFairyIntro" style="background:#263c52;border-color:#6cd4fa;color:#e8fbff;">🧚‍♀️ 重播露娜的序章世界觀導覽</button></div>'
    },
    {
      id: 'explore',
      label: '🗺️ 探索與莊園',
      body:
        '<strong>【移動與迷宮探索】</strong><br>' +
        `・可使用「${joySideText}」、鍵盤方向鍵／WASD，或直接點擊地面移動（若想左右手互換，可於主選單「帳號存檔 → 設定」隨時切換）。<br>` +
        '・每層支線死胡同藏有寶箱：答題升級寶箱可獲得珍貴結晶碎片與飾品；藍寶石封印寶箱答對難題必定開出武器碎片！<br>' +
        '・找到灰色岩石樓梯即可前往下一層。若中途想先回城鎮整頓，系統會自動記住目前樓層供下次接續（擊敗大首領後離開才會重新從 1 樓開始）。<br>' +
        '・深入 5 樓以上要留意牆面突然伸出的異常觸手；若背景音樂消失並出現雜訊與心跳聲，代表「殺手怪物」正在逼近，沒把握時建議立刻避開或逃跑！<br>' +
        '<strong>【專屬莊園與隨從遠征】</strong><br>' +
        '・從城鎮西側可進入莊園種植作物、照料隨從並製作料理；在公會還能派遣閒置的隨從組成「遠征隊」，自動帶回家具、食材與裝備碎片！'
    },
    {
      id: 'battle',
      label: '⚔️ 戰鬥與弱點',
      body:
        '<strong>【屬性弱點與震懾】</strong><br>' +
        '・水、火、草、光、暗五種屬性互相剋制。用敵人的<strong>弱點屬性</strong>進攻會造成更高傷害，並有機會觸發<strong>「弱點震懾」</strong>讓敵人停頓一回合無法行動！<br>' +
        '・命中一般魔物或大首領的弱點時，還會開啟綠色的<strong>「追擊良機」</strong>，答對問題即可直接終結一般怪，或對大首領造成毀滅性重創。<br>' +
        '<strong>【首領護盾與穿透攻擊】</strong><br>' +
        '・首領身邊帶有黃銅護盾，持續命中弱點將護盾擊破後，首領將陷入破防並暫停行動。<br>' +
        '・砲師的科技招式與「口袋魔法」攻擊道具能夠穿透敵人防禦，面對高防敵人特別有效！<br>' +
        '<strong>【異常狀態】</strong><br>' +
        '・<strong>麻痺／震懾</strong>：暫時無法行動 1 回合。｜<strong>中毒</strong>：每回合持續損血（可疊加）。｜<strong>混亂</strong>：容易誤傷自己導致出招失誤。' +
        '<div style="margin-top:9px;"><button type="button" class="dg-btn" id="btnReplayBattleTut" style="background:#263c52;border-color:#6cd4fa;color:#e8fbff;">🧚‍♀️ 重播戰鬥畫面聚光燈導覽</button></div>'
    },
    {
      id: 'equip',
      label: '✨ 技能與裝備',
      body:
        '<strong>【8 格技能配置與技能卡】</strong><br>' +
        '・隨著等級提升會不斷領悟主動與被動技能；主角最多同時攜帶 <strong>8 個技能</strong>（普通攻擊不佔格），隨時可在<strong>「背包 → 技能調整」</strong>查看消耗與效果並自由替換。<br>' +
        '・城鎮藥師蜜莉亞也販售各階段稀有的「技能卡」，每張終身限購一次，能學會跨職業的強力招式與被動！<br>' +
        '<strong>【裝備、飾品與 Lv.30 轉職】</strong><br>' +
        '・武器與防具可在打鐵舖強化或鍛造；3 格裝飾品已整合在<strong>「背包 → 防具與飾品」</strong>中，湊齊同套裝還有額外加成。<br>' +
        '・練至 <strong>Lv.30</strong> 時會解鎖唯一一次<strong>進階轉職</strong>機會，可依喜好轉職為高爆擊先手的「盜賊」、高防回復的「牧師」或穿透火力的「砲師」！'
    },
    {
      id: 'stamina',
      label: '⚡ 體力與答題',
      body:
        '<strong>【體力恢復與戰敗復活】</strong><br>' +
        '・每天預設提供 2 次地下城挑戰體力（午夜自動恢復）。體力用完時，點選大地圖的<strong>「補體力」</strong>答對 5 題中的 4 題以上即可立刻恢復 1 點體力！<br>' +
        '・如果在戰鬥中不小心力竭倒下，只要答對 1 題自然科題目，就能立刻恢復大量生命與魔力原地復活再戰！<br>' +
        '・答錯的題目會自動收入錯題本並在後續適時複習，幫助你越戰越熟練喔♪'
    }
  ];
  const cur = topics.find(t => t.id === topic) || topics[0];
  const rate = G.stats.quizTotal ? Math.round((G.stats.quizCorrect / G.stats.quizTotal) * 100) : 0;
  openModal(`
    <div class="modal-header">
      <h2>🧚‍♀️ 導覽妖精・露娜的冒險指南</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    ${statusBanner}
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">
      ${topics.map(t => `<button class="skill-tab ${t.id===cur.id?'active':''} fairy-q-btn" data-id="${t.id}">${t.label}</button>`).join('')}
    </div>
    <div class="card-item selected" style="font-size:13px;line-height:1.68;margin-bottom:12px;">
      ${cur.body}
    </div>
    <div class="card-item" style="display:flex;flex-direction:column;gap:8px;">
      <div style="font-size:12px;"><strong>📚 預設練習題庫</strong>（累計答對 ${G.stats.quizCorrect}/${G.stats.quizTotal} 題｜正確率 ${rate}%）</div>
      ${buildQuestionBankPickerHtml('fairySemSel', G.quizSem)}
    </div>
  `);
  $('mClose').onclick = closeModal;
  if ($('btnReplayFairyIntro')) {
    $('btnReplayFairyIntro').onclick = () => {
      AudioSys.sfxClick();
      closeModal();
      if (typeof maybeTriggerFairyWorldIntro === 'function') maybeTriggerFairyWorldIntro(true);
    };
  }
  if ($('btnReplayBattleTut')) {
    $('btnReplayBattleTut').onclick = () => {
      AudioSys.sfxClick();
      closeModal();
      if (typeof MODE !== 'undefined' && MODE === 'battle' && typeof maybeTriggerBattleTutorial === 'function') {
        maybeTriggerBattleTutorial(true);
      } else if (typeof G !== 'undefined' && G && G.story) {
        G.story.seenBattleIntro = false;
        if (typeof persist === 'function') persist();
        showToast('🧚‍♀️ 已重置！下次進入戰鬥時，露娜會再次為你介紹戰鬥畫面。');
      }
    };
  }
  document.querySelectorAll('.fairy-q-btn').forEach(b => b.onclick = () => { AudioSys.sfxClick(); openFairyHelpModal(b.dataset.id); });
  $('fairySemSel').onchange = () => {
    G.quizSem = $('fairySemSel').value;
    persist();
    showToast(`📚 已切換預設題庫為：${QUESTION_BANK[G.quizSem].label}`);
  };
}

$('fairyWidget').onclick = () => { AudioSys.sfxClick(); openFairyHelpModal('world'); };

// Top-Right 3x2 Collapsible Main Menu Dropdown Logic
const closeMenu = () => {
  $('mainMenuDropdown').classList.remove('open');
  if ($('menuBackdrop')) $('menuBackdrop').classList.remove('open');
};
$('btnMainMenu').onclick = (e) => {
  e.stopPropagation();
  if (MODE === 'battle' || BATTLE_TRANSITION.active) {
    closeMenu();
    AudioSys.sfxClick();
    showToast('⚔️ 戰鬥中無法開啟主選單！');
    return;
  }
  AudioSys.sfxClick();
  const isOpen = $('mainMenuDropdown').classList.toggle('open');
  if ($('menuBackdrop')) $('menuBackdrop').classList.toggle('open', isOpen);
  if (isOpen && $('btnQuestLog') && G && G.quests && G.quests.active && typeof SIDE_QUESTS !== 'undefined') {
    const hasReady = Object.entries(G.quests.active).some(([qId, prog]) => SIDE_QUESTS[qId] && prog >= SIDE_QUESTS[qId].target);
    $('btnQuestLog').classList.toggle('alert', hasReady);
  }
};
if ($('menuBackdrop')) $('menuBackdrop').onclick = closeMenu;
$('btnCloseMenu').onclick = (e) => {
  e.stopPropagation();
  AudioSys.sfxClick();
  closeMenu();
};
document.addEventListener('click', (e) => {
  if (!e.target || !e.target.isConnected) return;
  if (!$('menuWrap').contains(e.target)) closeMenu();
});

// Button bindings
$('btnDaily').onclick = () => { closeMenu(); AudioSys.sfxClick(); openDailyModal(); };
$('btnBag').onclick = () => { closeMenu(); AudioSys.sfxClick(); openBagModal('hub'); };
$('btnDgBag').onclick = () => { AudioSys.sfxClick(); openBagModal('hub'); };
// $('btnShop').onclick = () => { closeMenu(); AudioSys.sfxClick(); openShopModal(); };$('btnShop').onclick = () => { closeMenu(); AudioSys.sfxClick(); openShopModal('hub'); };
$('btnChar').onclick = () => { closeMenu(); AudioSys.sfxClick(); openCharModal(); };
$('btnComp').onclick = () => { closeMenu(); AudioSys.sfxClick(); openCompModal(); };
$('btnHealSkill').onclick = () => { closeMenu(); AudioSys.sfxClick(); openHealSkillModal(); };
$('btnAccount').onclick = () => { closeMenu(); AudioSys.sfxClick(); openAccountModal(false); };
if ($('btnQuestLog')) $('btnQuestLog').onclick = () => { closeMenu(); AudioSys.sfxClick(); openQuestLogModal('active'); };

function openQuestLogModal(tab = 'active') {
  if (!G) return;
  if (typeof ensureQuestState === 'function') ensureQuestState();
  const qDb = (typeof SIDE_QUESTS !== 'undefined') ? SIDE_QUESTS : {};
  const npcs = (typeof TOWN_NPCS !== 'undefined') ? TOWN_NPCS : [];
  const giverName = (giverId) => {
    const n = npcs.find(x => x.id === giverId);
    return n ? `${n.role}・${n.name}` : '冒險者公會';
  };
  const activeEntries = Object.entries((G.quests && G.quests.active) || {})
    .map(([id, prog]) => ({ q: qDb[id], id, prog: Number(prog || 0) }))
    .filter(x => !!x.q);
  const completedIds = (G.quests && Array.isArray(G.quests.completed)) ? G.quests.completed : [];
  const completedList = completedIds.map(id => qDb[id]).filter(Boolean);

  const mainActive = activeEntries.filter(x => x.q.isMain);
  const sideActive = activeEntries.filter(x => !x.q.isMain);
  const readyCount = activeEntries.filter(x => x.prog >= x.q.target).length;

  const renderCard = (q, prog, isDone = false) => {
    const ready = !isDone && prog >= q.target;
    const pct = isDone ? 100 : Math.min(100, Math.round((prog / Math.max(1, q.target)) * 100));
    const accHtml = (q.reward && q.reward.accessory) ? (() => {
      const a = q.reward.accessory;
      const rCol = (typeof rarityByName === 'function') ? rarityByName(a.rarity).color : '#ffe08a';
      const aff = (a.affixes || []).map(f => `${f.label}+${f.val}${f.unit || ''}`).join('｜');
      return `<div style="font-size:10.5px;color:${rCol};margin-top:2px;">飾品獎勵：<strong>${a.name}（${a.rarity}）</strong>｜${aff}</div>`;
    })() : '';
    const statusBadge = isDone
      ? `<span class="badge" style="background:#1c4738;color:#9cf0c4;border-color:#58d68d;">已完成</span>`
      : ready
        ? `<span class="badge" style="background:#2a6e54;color:#e6fff2;border-color:#7ef2c8;">可回城領獎</span>`
        : `<span class="badge" style="color:#ffe6a3;">進度 ${prog} / ${q.target}</span>`;
    return `
      <div class="card-item ${q.isMain || ready ? 'selected' : ''}" style="padding:9px 10px;margin-bottom:6px;border-color:${isDone ? '#4d6b5e' : ready ? '#7ef2c8' : q.isMain ? '#e0b04a' : '#6b4d1c'};">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div style="min-width:0;">
            <strong style="color:${q.isMain ? '#ffe066' : 'var(--text)'};font-size:12.5px;">${q.isMain ? '【主線】' : ''}${q.title}</strong>
            <div style="font-size:10.5px;color:#d9b87a;margin-top:2px;">委託人：${giverName(q.giver)}</div>
          </div>
          <div style="flex-shrink:0;">${statusBadge}</div>
        </div>
        <div style="font-size:11.5px;color:var(--muted);margin:5px 0;">${q.desc}</div>
        ${!isDone ? `<div class="bar-track" style="height:7px;margin-bottom:5px;"><div class="bar-fill" style="background:${ready ? '#58d68d' : q.isMain ? '#e0b04a' : '#4aa3e8'};width:${pct}%;"></div></div>` : ''}
        <div style="font-size:10.5px;color:#a8e6cf;">獎勵：金幣 ${q.reward ? q.reward.gold : 0}｜經驗 ${q.reward ? q.reward.exp : 0} EXP</div>
        ${accHtml}
      </div>`;
  };

  let bodyHtml = '';
  if (tab === 'active') {
    if (!activeEntries.length) {
      bodyHtml = `<div class="card-item" style="text-align:center;padding:18px 12px;color:var(--muted);">
        目前沒有承接中的任務。<br>
        <span style="font-size:11px;">請前往城鎮找「冒險者公會・艾莉」或「蒸氣打鐵舖・布隆」接取主線與支線委託！</span>
      </div>`;
    } else {
      if (mainActive.length) {
        bodyHtml += `<div style="font-size:12px;font-weight:800;color:#ffe066;margin:4px 0 6px;">主線任務（${mainActive.length}）</div>`;
        bodyHtml += mainActive.map(x => renderCard(x.q, x.prog, false)).join('');
      }
      if (sideActive.length) {
        bodyHtml += `<div style="font-size:12px;font-weight:800;color:#f0cf86;margin:${mainActive.length ? '10px' : '4px'} 0 6px;">支線委託（${sideActive.length}）</div>`;
        bodyHtml += sideActive.map(x => renderCard(x.q, x.prog, false)).join('');
      }
    }
  } else {
    bodyHtml = completedList.length
      ? completedList.map(q => renderCard(q, q.target, true)).join('')
      : `<div class="card-item" style="text-align:center;padding:18px 12px;color:var(--muted);">尚未完成任何任務。</div>`;
  }

  openModal(`
    <div class="modal-header">
      <h2>承接任務一覽（進行中 ${activeEntries.length}${readyCount ? `・可領獎 ${readyCount}` : ''}）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
      <button type="button" class="skill-tab ${tab === 'active' ? 'active' : ''}" id="qTabActive">進行中 (${activeEntries.length})</button>
      <button type="button" class="skill-tab ${tab === 'done' ? 'active' : ''}" id="qTabDone">已完成 (${completedList.length})</button>
    </div>
    <div style="max-height:min(52vh,380px);overflow-y:auto;padding-right:2px;">
      ${bodyHtml}
    </div>
  `);
  $('mClose').onclick = closeModal;
  if ($('qTabActive')) $('qTabActive').onclick = () => { AudioSys.sfxClick(); openQuestLogModal('active'); };
  if ($('qTabDone')) $('qTabDone').onclick = () => { AudioSys.sfxClick(); openQuestLogModal('done'); };
}
function logoutAccount() {
  if (typeof DG !== 'undefined' && DG && DG.dungeon && typeof saveDungeonProgress === 'function') {
    try { saveDungeonProgress(); } catch {}
  }
  if (typeof G !== 'undefined' && G && G.account && G.account.username && !G._isGuestPlaceholder) {
    try { persist(true); } catch {}
  }
  if (typeof stopHsModalRefresh === 'function') stopHsModalRefresh();
  if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
  if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
  safeRemoveLS(ACTIVE_KEY);
  DG = null;
  BT = null;
  if (typeof HS !== 'undefined') HS = null;
  BATTLE_TRANSITION.active = false;
  G = createDefaultSave();
  G._isGuestPlaceholder = true;
  if (typeof enterTown === 'function') {
    enterTown({ x: 320, y: 245, dir: 'up', silent: true });
    if (typeof renderTown === 'function') renderTown();
  } else {
    setMode('town');
  }
  if (typeof populateDungeonChips === 'function') populateDungeonChips();
  if ($('btnAccount') && $('btnAccount').querySelector('span')) {
    $('btnAccount').querySelector('span').textContent = '帳號存檔';
  }
  showToast('👋 已登出帳號並返回城鎮，請重新登入或建立新帳號！');
  openAccountModal(true);
}
$('btnLogout').onclick = () => { closeMenu(); AudioSys.sfxClick(); logoutAccount(); };
$('btnStaminaQuiz').onclick = () => { AudioSys.sfxClick(); openStaminaQuizModal(); };
(function bindAudioControls() {
  const btnSound = $('btnSound');
  const pop = $('soundPopover');
  const slider = $('bgmVolSlider');
  const volLabel = $('bgmVolLabel');
  const btnBgm = $('btnToggleBgm');
  const btnAll = $('btnToggleAllAudio');
  const syncUi = () => {
    const pct = Math.round((AudioSys.bgmVol || 0) * 100);
    if (slider) slider.value = String(pct);
    if (volLabel) volLabel.textContent = `${pct}%`;
    if (btnSound) btnSound.innerHTML = (AudioSys.muted || (AudioSys.bgmMuted && AudioSys.muted)) ? pxIcon('sound_off') : (AudioSys.bgmMuted || pct === 0) ? pxIcon('sound_low') : pxIcon('sound_on');
    if (btnBgm) btnBgm.textContent = AudioSys.bgmMuted ? '音樂：關' : '音樂：開';
    if (btnAll) btnAll.textContent = AudioSys.muted ? '總音：關' : '總音：開';
  };
  if (btnSound && pop) {
    btnSound.onclick = (e) => {
      e.stopPropagation();
      const willOpen = pop.style.display === 'none' || !pop.style.display;
      pop.style.display = willOpen ? 'block' : 'none';
      if (willOpen) syncUi();
    };
    pop.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => { pop.style.display = 'none'; });
  } else if (btnSound) {
    btnSound.onclick = () => {
      if (typeof AudioSys.setMuted === 'function') AudioSys.setMuted(!AudioSys.muted);
      else AudioSys.muted = !AudioSys.muted;
      syncUi();
    };
  }
  if (slider) {
    slider.addEventListener('input', () => {
      const v = Number(slider.value) / 100;
      if (typeof AudioSys.setBgmVolume === 'function') AudioSys.setBgmVolume(v);
      if (v > 0 && AudioSys.muted) AudioSys.setMuted(false);
      if (v > 0 && AudioSys.bgmMuted) AudioSys.toggleBgmMute();
      syncUi();
    });
  }
  if (btnBgm) btnBgm.onclick = () => { if (typeof AudioSys.toggleBgmMute === 'function') AudioSys.toggleBgmMute(); syncUi(); };
  if (btnAll) btnAll.onclick = () => { if (typeof AudioSys.setMuted === 'function') AudioSys.setMuted(!AudioSys.muted); syncUi(); };
  syncUi();
})();
$('btnExitDungeon').onclick = () => {
  AudioSys.sfxClick();
  const mmWrap = $('minimapWrap');
  if (mmWrap) mmWrap.style.display = '';
  if (DG && DG.isRift) {
    DG = null; setMode('world');
    showToast('👁️ 已撤離「次元裂縫」（裂縫不保留中途樓層進度）');
    return;
  }
  if (DG && DG.dungeon) {
    const dName = DG.dungeon.name, fl = DG.floor;
    if (DG.bossDefeated) {
      if (typeof clearSavedDungeonRun === 'function') clearSavedDungeonRun();
      DG = null; setMode('world');
      showToast(`🏆 已通關並離開「${dName}」（快速傳送已移除，下次請從頭進入）`);
    } else {
      saveDungeonProgress();
      DG = null; setMode('world');
      showToast(`💾 已暫存進度（${dName} 第 ${fl} 層），下次可從同層接續！`);
    }
  } else {
    DG = null; setMode('world');
    showToast('已返回大地圖！');
  }
};
$('btnPrevFloor').onclick = () => {
  if (!DG || DG.floor <= 1) return;
  AudioSys.sfxClick();
  generateFloor(DG.floor - 1);
  showToast(`⬇️ 返回第 ${DG.floor} 層（寶箱位置與內容已刷新！）`);
};
$('btnNextFloor').onclick = () => {
  const maxF = (DG && typeof getEffectiveDungeonMaxFloors === 'function') ? getEffectiveDungeonMaxFloors(DG.dungeon) : (DG ? DG.dungeon.floors : 0);
  if (!DG || DG.floor >= maxF) return;
  AudioSys.sfxChest();
  generateFloor(DG.floor + 1);
  showToast(`⬆️ 進入第 ${DG.floor} 層！`);
};

/* ============================================================
   14. MAIN LOOP & INITIALIZATION
   ============================================================ */
let _lastLoopTs = 0;
window.FRAME_DT_SCALE = 1;
function loop(now) {
  const ts = now || (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (!_lastLoopTs) _lastLoopTs = ts;
  const dtMs = Math.max(4, Math.min(45, ts - _lastLoopTs));
  _lastLoopTs = ts;
  window.FRAME_DT_SCALE = dtMs / 16.6667;
  animTick++;
  drawGuideFairy(animTick);
  if (MODE === 'world') renderWorldMap();
  else if (MODE === 'town' && typeof renderTown === 'function') renderTown();
  else if (MODE === 'homestead' && typeof renderHomestead === 'function') renderHomestead();
  else if (MODE === 'home' && typeof renderHome === 'function') renderHome();
  else if (MODE === 'dungeon') { updateDungeon(); renderDungeon(); }
  else if (MODE === 'battle') renderBattleScene();
  if (BATTLE_TRANSITION.active) renderBattleTransition();
  requestAnimationFrame(loop);
}

function _bootGameApp() {
  if (_bootGameApp._done) return;
  _bootGameApp._done = true;
  // 效能最佳化：題庫改為背景非同步載入（不阻塞首屏渲染與登入畫面）
  if (typeof loadExternalQuestionBanks === 'function') {
    setTimeout(() => { loadExternalQuestionBanks().catch(() => {}); }, 60);
  }
  initJoystick();
  if ($('btnQuickTravel')) $('btnQuickTravel').onclick = () => { AudioSys.sfxClick(); openQuickTravelModal(); };
  if ($('btnWmInteract')) $('btnWmInteract').onclick = (e) => { e.stopPropagation(); triggerWorldInteract(); };
  if ($('btnWmRun')) $('btnWmRun').onclick = (e) => { e.stopPropagation(); toggleWorldRun(); };

  let activeUser = safeGetLS(ACTIVE_KEY);
  const all = loadAllLocalAccounts();
  const isGhostAdventurer = (key, acc) => {
    if (!acc || !acc.account) return true;
    const uname = String(acc.account.username || '').trim();
    if (!uname) return true;
    if (acc._isGuestPlaceholder) return true;
    const st = acc.stats || {};
    return (
      key === '冒險者' &&
      (acc.level || 1) === 1 &&
      (acc.exp || 0) === 0 &&
      (acc.gold || 0) === 160 &&
      (st.battlesWon || 0) === 0 &&
      (st.quizTotal || 0) === 0
    );
  };
  if (activeUser && (!all[activeUser] || isGhostAdventurer(activeUser, all[activeUser]))) {
    if (all[activeUser] && isGhostAdventurer(activeUser, all[activeUser])) {
      delete all[activeUser];
      safeSetLS(STORAGE_KEY, JSON.stringify(all));
    }
    safeRemoveLS(ACTIVE_KEY);
    activeUser = null;
  }
  const spawnInTown = () => {
    DG = null; BT = null; BATTLE_TRANSITION.active = false;
    if (typeof enterTown === 'function') enterTown({ silent: true });
    else setMode('town');
    if (window.FRLGCompSprites && FRLGCompSprites.preloadActiveCompanions) {
      FRLGCompSprites.preloadActiveCompanions();
    }
  };
  if (activeUser && all[activeUser]) {
    G = migrateSave(all[activeUser]);
    delete G._isGuestPlaceholder;
    spawnInTown();
    if (G.daily.lastClaimDate !== todayStr()) openDailyModal();
  } else {
    const realKeys = Object.keys(all).filter(k => !isGhostAdventurer(k, all[k]));
    if (realKeys.length === 1) {
      G = migrateSave(all[realKeys[0]]);
      delete G._isGuestPlaceholder;
      safeSetLS(ACTIVE_KEY, realKeys[0]);
      spawnInTown();
      if (G.daily.lastClaimDate !== todayStr()) openDailyModal();
    } else {
      G = createDefaultSave();
      G._isGuestPlaceholder = true;
      spawnInTown();
      openAccountModal(true);
    }
  }
  requestAnimationFrame(loop);
}

// 效能關鍵：改用 DOMContentLoaded（不再苦等所有外部圖片載完的 window.onload），啟動時間壓進 1 秒內！
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', _bootGameApp);
} else {
  _bootGameApp();
}
