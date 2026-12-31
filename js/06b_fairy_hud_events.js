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
    const nextInfo = (typeof getNextTargetDungeonInfo === 'function') ? getNextTargetDungeonInfo() : null;
    if (G.level >= 30 && !G.hasJobChanged) tip.textContent = '🎉 達 30 等了！打開右上選單→角色轉職！';
    else if (G.stamina <= 0) tip.textContent = '⚡ 體力歸零囉！點「答題補體力」繼續冒險！';
    else if (G.savedDungeonRun) { const sd = DUNGEONS.find(x => x.id === G.savedDungeonRun.dungeonId); tip.textContent = sd ? `💾 探索存檔：#${sd.id} ${sd.name} 第 ${G.savedDungeonRun.floor} 層可接續！` : '✨ 點擊紅點開始冒險！'; }
    else if (nextInfo) tip.textContent = `🧭 主線目標：出城鎮往「${nextInfo.dirShort}」前往 #${nextInfo.dgId} ${nextInfo.name}！`;
    else tip.textContent = `🗺️ 已通關 ${G.clearedDungeons.length}/8 關！有問題隨時點我解惑♪`;
  } else if (MODE === 'dungeon' && DG) {
    if (DG.floor === DG.dungeon.floors) tip.textContent = '👑 大 Boss 就在前方！擊敗後開啟稀有武器箱！';
    else if (DG.floor === 4) tip.textContent = '⚔️ 本層有中 Boss 守著岩石樓梯，準備好再前進！';
    else if (DG.floor === 1) tip.textContent = '🔔 1F 入口旁有蜜莉亞商店，支線藏著寶箱喔！';
    else tip.textContent = `🪨 探索 ${DG.floor}F 支線拿寶箱，尋找岩石樓梯往下！`;
  }
}

function openFairyHelpModal(topic = 'world') {
  const nextInfo = (typeof getNextTargetDungeonInfo === 'function') ? getNextTargetDungeonInfo() : null;
  const nextDirBox = nextInfo
    ? `<div style="margin-top:8px;padding:7px 9px;background:rgba(245,190,72,0.13);border:1px solid #e5b24c;border-radius:7px;font-size:12px;">
        🧭 <strong>目前主線指引：</strong>【#${nextInfo.dgId} ${nextInfo.name}】（出城鎮後往<strong>「${nextInfo.dirShort}」</strong>・${nextInfo.region}）<br>
        <span style="font-size:11px;color:#e6d7bd;">${nextInfo.routeText}</span>
       </div>`
    : `<div style="margin-top:8px;padding:7px 9px;background:rgba(88,214,141,0.13);border:1px solid #58d68d;border-radius:7px;font-size:12px;">🏆 已完成全部 8 座地下城的主線調查！</div>`;

  const topics = [
    {
      id: 'world',
      label: '🌍 世界觀與公會指引',
      body:
        '<strong>【蒸氣與綠意之都・艾瑟利亞】</strong><br>' +
        '・這座世界仰賴地脈蒸氣與黃銅齒輪機關運轉。然而近期各地氣候出現異常劇變，野外魔物大量湧現，各座地下城最深處更出現了舊地圖上不存在的「第 8 層」房間。<br>' +
        '・請先前往城鎮左下方的<strong>「📜 冒險者公會」</strong>找<strong>接待員・艾莉</strong>接取八章主線任務<strong>【探索地下城】</strong>（可獲豐厚經驗與賞金），準備出發時也可向公會詢問下一個目標地下城在出城後的哪個方位！' +
        nextDirBox +
        '<div style="margin-top:8px;"><button type="button" class="dg-btn" id="btnReplayFairyIntro" style="background:#263c52;border-color:#6cd4fa;color:#e8fbff;">🧚‍♀️ 重播露娜的新手世界觀導覽對話</button></div>'
    },
    { id:'explore', label:'🗺️ 探索與寶箱', body:'・使用「左側虛擬搖桿」、「方向鍵/WASD」或「直接點擊地板」移動（點擊新位置可立刻轉向）。<br>・每層支線死胡同藏有寶箱：一般寶箱直接拿僅得少量金幣，<strong>答題升級才能獲得結晶碎片與飾品</strong>；藍寶石「高級封印寶箱」需答對難題開啟，<strong>必定獲得武器碎片</strong>！<br>・找到灰階「岩石樓梯」即可前往下一層（愈深層迷宮愈大愈複雜）。' },
    { id:'battle',  label:'⚔️ 戰鬥機制', body:
      '<strong>【傷害與防禦】</strong><br>' +
      '・普通攻擊：<code>(主角攻擊力 + 武器攻擊力) × 0.8</code>；技能攻擊：<code>(主角攻擊力 + 武器攻擊力 + 技能威力) × 1</code>。<br>' +
      '・砲師科技技能與「口袋魔法」道具皆<strong>無視敵人防禦力</strong>！MP 技能消耗為固定定值（10～90 MP），不會隨等級提高。<br>' +
      '<strong>【弱點與抗性（新機制）】</strong><br>' +
      '・水／火／草／光／暗五種屬性互相剋制：命中<strong>弱點傷害 ×1.2</strong>、命中<strong>抗性傷害 ×0.8</strong>。<br>' +
      '・以<strong>弱點屬性</strong>攻擊敵人（含屬性魔法、砲師屬性重砲、口袋魔法）時，有 <strong>25% 機率觸發「弱點震懾」</strong>，使敵人<strong>無法動彈 1 回合</strong>！<br>' +
      '<strong>【異常狀態】</strong><br>' +
      '・<strong>⚡ 麻痺／無法動彈</strong>：跳過 1 回合無法行動（不可疊加）。<br>' +
      '・<strong>☠️ 中毒</strong>：每回合持續扣除 HP，持續 3 回合（<strong>可疊加</strong>）。<br>' +
      '・<strong>💫 混亂</strong>：持續 3 回合，每回合 50% 機率自傷並導致攻擊失敗。<br>' +
      '<strong>【暴擊與先手】</strong><br>' +
      '・暴擊觸發時造成 <strong>1.5× 傷害</strong>（可由職業、技能與飾品詞條提高暴擊率）。<br>' +
      '・<strong>盜賊</strong>天生擁有 20% 暴擊率，且進入任何戰鬥<strong>必定先手攻擊</strong>！' +
      '<div style="margin-top:8px;"><button type="button" class="dg-btn" id="btnReplayBattleTut" style="background:#263c52;border-color:#6cd4fa;color:#e8fbff;">🧚‍♀️ 重播戰鬥畫面聚光燈教學</button></div>'
    },
    { id:'job',     label:'🌟 職業與轉職', body:'・初始選擇性別與職業後即固定，不可隨時更換。<br>・角色練至 <strong>Lv.30</strong> 時會獲得<strong>唯一一次轉職機會</strong>，可轉職為高爆擊近戰「盜賊」、高防回復「牧師」或無視防禦「砲師」，請謹慎決定！' },
    { id:'equip',   label:'💍 裝備與商店', body:'・商店僅限在<strong>大地圖</strong>或<strong>地下城 1F</strong>（蜜莉亞攤位）使用，可花金幣或對應稀有度結晶碎片兌換裝備。<br>・Lv.30 後商店會解鎖高級紅藍藥水（回復 80%）與攻防強化藥劑（+30% 三回合，不可疊加）。<br>・裝飾品僅由地下城寶箱隨機掉落，在背包「先點飾品、再點飾品格」即可穿戴。' },
    { id:'stamina', label:'⚡ 體力與復活', body:'・每日預設 2 次地下城挑戰體力（凌晨 00:00 自動重置）；體力用完可點大地圖「答題補體力」，5 題答對 4 題以上即 +1 體力。<br>・戰鬥力竭倒下時可選擇答對 1 題自然科題目，立即恢復 60% HP/MP 原地復活繼續戰鬥！' }
  ];
  const cur = topics.find(t => t.id === topic) || topics[0];
  const rate = G.stats.quizTotal ? Math.round((G.stats.quizCorrect / G.stats.quizTotal) * 100) : 0;
  openModal(`
    <div class="modal-header">
      <h2>🧚‍♀️ 導覽小妖精・露娜的冒險解惑屋</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">
      ${topics.map(t => `<button class="skill-tab ${t.id===cur.id?'active':''} fairy-q-btn" data-id="${t.id}">${t.label}</button>`).join('')}
    </div>
    <div class="card-item selected" style="font-size:13px;line-height:1.6;margin-bottom:12px;">
      ${cur.body}
    </div>
    <div class="card-item" style="display:flex;flex-direction:column;gap:8px;">
      <div style="font-size:12px;"><strong>📚 預設題庫</strong>（已答對 ${G.stats.quizCorrect}/${G.stats.quizTotal} 題｜${rate}%）</div>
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
  if (DG && DG.dungeon) {
    const dName = DG.dungeon.name, fl = DG.floor;
    saveDungeonProgress();
    DG = null; setMode('world');
    showToast(`💾 已暫存進度（${dName} 第 ${fl} 層），下次可從同層接續！`);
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
  if (!DG || DG.floor >= DG.dungeon.floors) return;
  AudioSys.sfxChest();
  generateFloor(DG.floor + 1);
  showToast(`⬆️ 進入第 ${DG.floor} 層！`);
};

/* ============================================================
   14. MAIN LOOP & INITIALIZATION
   ============================================================ */
function loop() {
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
