// === [模組 6] 主選單、彈窗、搖桿按鍵與主迴圈事件 (Modals, HUD, Input & Main Loop) — 原 script L9130-10748, L11201-11918, L12137-12164 ===
/* ============================================================
   12. MODALS: DAILY REWARD, CHARACTER/JOB/FORGE, COMPANIONS, QUIZ, ACCOUNT
   ============================================================ */
function openModal(html) {
  window._lastModalSwapMs = Date.now();
  const card = $('modalCard');
  if (card) card.innerHTML = html;
  $('modalBackdrop').classList.add('open');
}
function closeModal() {
  if (window._sgModalAnimTimer) {
    clearInterval(window._sgModalAnimTimer);
    window._sgModalAnimTimer = null;
  }
  if (typeof stopHsModalRefresh === 'function') stopHsModalRefresh();
  if ($('modalCard')) $('modalCard').removeAttribute('data-venue');
  $('modalBackdrop').classList.remove('open');
  setTimeout(() => {
    if (typeof maybeTriggerFairyWorldIntro === 'function') maybeTriggerFairyWorldIntro(false);
  }, 180);
}

// Fisher-Yates 無偏差洗牌演算法（取代有偏差的 sort(() => Math.random() - 0.5)）
function fisherYatesShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

// 每日答題紀錄（跨日自動重置），搭配「洗牌袋（Shuffle Bag）＋LRU 冷卻」確保同一天內盡量不重複
function ensureDailyQuizLog() {
  const today = (typeof todayStr === 'function') ? todayStr() : new Date().toISOString().slice(0, 10);
  if (G) {
    if (!G.dailyQuizLog || typeof G.dailyQuizLog !== 'object' || G.dailyQuizLog.date !== today) {
      G.dailyQuizLog = { date: today, seen: {}, bag: {} };
    }
    if (!G.dailyQuizLog.seen || typeof G.dailyQuizLog.seen !== 'object') G.dailyQuizLog.seen = {};
    if (!G.dailyQuizLog.bag || typeof G.dailyQuizLog.bag !== 'object') G.dailyQuizLog.bag = {};
    return G.dailyQuizLog;
  }
  if (!window._dailyQuizFallback || window._dailyQuizFallback.date !== today) {
    window._dailyQuizFallback = { date: today, seen: {}, bag: {} };
  }
  return window._dailyQuizFallback;
}

// 安全打亂選項順序（若選項含「以上皆是／A與B」等位置相依字眼則保留原順序）
function shuffleQuestionOptions(q) {
  if (!q || !Array.isArray(q.opts) || q.opts.length < 2) return q;
  const positionalRe = /以上|以下|皆是|皆非|皆正確|皆錯誤|皆對|皆錯|上述|兩者皆|三者皆|都不|[A-DＡ-Ｄ]\s*[與和及、]|①|②/;
  if (q.opts.some(opt => positionalRe.test(String(opt || '')))) return q;
  const indexed = q.opts.map((text, idx) => ({ text, isAns: idx === q.ans }));
  const shuffled = fisherYatesShuffle(indexed);
  const newAns = shuffled.findIndex(x => x.isAns);
  if (newAns < 0) return q;
  return { ...q, opts: shuffled.map(x => x.text), ans: newAns };
}

function ensureStudyLog() {
  if (!G) return { wrongBook: {}, bySubject: {}, mastered: {}, masteryClaimed: {}, bestStreak: 0, curStreak: 0 };
  if (!G.studyLog || typeof G.studyLog !== 'object') {
    G.studyLog = { wrongBook: {}, bySubject: {}, mastered: {}, masteryClaimed: {}, bestStreak: 0, curStreak: 0 };
  }
  if (!G.studyLog.wrongBook || typeof G.studyLog.wrongBook !== 'object') G.studyLog.wrongBook = {};
  if (!G.studyLog.bySubject || typeof G.studyLog.bySubject !== 'object') G.studyLog.bySubject = {};
  if (!G.studyLog.mastered || typeof G.studyLog.mastered !== 'object') G.studyLog.mastered = {};
  if (!G.studyLog.masteryClaimed || typeof G.studyLog.masteryClaimed !== 'object') G.studyLog.masteryClaimed = {};
  G.studyLog.bestStreak = Number(G.studyLog.bestStreak) || 0;
  G.studyLog.curStreak = Number(G.studyLog.curStreak) || 0;
  return G.studyLog;
}

const MASTERY_TIERS = [
  { pct: 30,  medal: '🥉', title: '初窺門徑', gold: 300,  stamina: 1, tickets: 0 },
  { pct: 60,  medal: '🥈', title: '融會貫通', gold: 800,  stamina: 0, tickets: 1 },
  { pct: 100, medal: '🥇', title: '單元制霸', gold: 2000, stamina: 2, tickets: 2 }
];

function checkUnitMasteryRewards(semCode) {
  if (!G || !semCode) return;
  const bank = QUESTION_BANK[semCode];
  if (!bank || bank.isCombined || !Array.isArray(bank.qs) || bank.qs.length === 0) return;
  const sl = ensureStudyLog();
  const arr = Array.isArray(sl.mastered[semCode]) ? sl.mastered[semCode] : [];
  const pct = Math.floor((arr.length / bank.qs.length) * 100);
  MASTERY_TIERS.forEach(tier => {
    const mKey = `${semCode}:${tier.pct}`;
    if (pct >= tier.pct && !sl.masteryClaimed[mKey]) {
      sl.masteryClaimed[mKey] = true;
      G.gold = (G.gold || 0) + tier.gold;
      if (tier.stamina) G.stamina = (G.stamina || 0) + tier.stamina;
      if (tier.tickets) {
        if (!G.items) G.items = {};
        G.items.summonTicket = (G.items.summonTicket || 0) + tier.tickets;
      }
      if (typeof updateTopHud === 'function') updateTopHud();
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
      const parts = [`💰${tier.gold}金`];
      if (tier.stamina) parts.push(`⚡體力+${tier.stamina}`);
      if (tier.tickets) parts.push(`🎫召喚券×${tier.tickets}`);
      if (typeof showToast === 'function') {
        showToast(`${tier.medal} 【${bank.label}】精熟度達 ${tier.pct}%（${tier.title}）！獲得 ${parts.join('＋')}！`);
      }
    }
  });
}

function recordStudyOutcome(q, ok) {
  if (!G || !q) return;
  const sl = ensureStudyLog();
  const sem = q._origSem || q._semKey || G.quizSem || '7-1';
  const origIdx = (typeof q._origIdx === 'number') ? q._origIdx : ((typeof q._qbIdx === 'number') ? q._qbIdx : -1);
  const qbKey = (origIdx >= 0) ? `${sem}:${origIdx}` : (q._qbKey || '');
  if (!sl.bySubject[sem]) sl.bySubject[sem] = { total: 0, correct: 0 };
  sl.bySubject[sem].total = (sl.bySubject[sem].total || 0) + 1;
  if (ok) {
    sl.bySubject[sem].correct = (sl.bySubject[sem].correct || 0) + 1;
    sl.curStreak = (sl.curStreak || 0) + 1;
    if (sl.curStreak > sl.bestStreak) sl.bestStreak = sl.curStreak;
    if (origIdx >= 0) {
      if (!Array.isArray(sl.mastered[sem])) sl.mastered[sem] = [];
      if (!sl.mastered[sem].includes(origIdx)) {
        sl.mastered[sem].push(origIdx);
        checkUnitMasteryRewards(sem);
      }
    }
    if (qbKey && sl.wrongBook[qbKey]) {
      const entry = sl.wrongBook[qbKey];
      entry.rightStreak = (entry.rightStreak || 0) + 1;
      entry.lastAt = Date.now();
      if (entry.rightStreak >= 2) {
        delete sl.wrongBook[qbKey];
        if (typeof showToast === 'function') showToast('🎉 錯題克服！連續答對 2 次，已移出錯題本！');
      }
    }
  } else {
    sl.curStreak = 0;
    if (qbKey) {
      const prev = sl.wrongBook[qbKey];
      sl.wrongBook[qbKey] = {
        sem,
        idx: origIdx,
        q: String(q.q || '').slice(0, 120),
        exp: String(q.exp || '').slice(0, 200),
        wrongCount: (prev ? (prev.wrongCount || 0) : 0) + 1,
        rightStreak: 0,
        lastAt: Date.now()
      };
    }
  }
  if (typeof saveAccountLocal === 'function') saveAccountLocal(G);
}

function pickUniqueQuestion(semKey, hardOnly = false, excludeKeys = null) {
  const bank = QUESTION_BANK[semKey] || QUESTION_BANK['7-1'];
  const dgUsed = (DG && DG.usedQuestions) ? DG.usedQuestions : new Set();
  const recentList = (G && Array.isArray(G.recentQuestions)) ? G.recentQuestions : (window._recentQFallback = window._recentQFallback || []);
  const recentSet = new Set(recentList);
  const dLog = ensureDailyQuizLog();
  const bucketKey = `${semKey}:${hardOnly ? 'hard' : 'normal'}`;

  const tierItems = [];
  bank.qs.forEach((q, idx) => {
    const isHard = !!q.hard;
    if (hardOnly && !isHard) return;
    if (!hardOnly && isHard) return;
    tierItems.push({ q, idx, key: `${semKey}:${idx}` });
  });
  if (tierItems.length === 0) {
    bank.qs.forEach((q, idx) => tierItems.push({ q, idx, key: `${semKey}:${idx}` }));
  }
  const byIdx = new Map(tierItems.map(it => [it.idx, it]));
  const validIndices = tierItems.map(it => it.idx);
  const excluded = excludeKeys instanceof Set ? excludeKeys : new Set();

  // 間隔重複（Spaced Repetition）：28% 機率優先從同科「錯題本」抽題（排除剛出過的那題）
  const sl = ensureStudyLog();
  const lastAskedKey = recentList.length > 0 ? recentList[recentList.length - 1] : null;
  const dueWrongItems = tierItems.filter(it => sl.wrongBook[it.key] && !excluded.has(it.key) && it.key !== lastAskedKey);
  if (dueWrongItems.length > 0 && Math.random() < 0.28) {
    const wp = dueWrongItems[Math.floor(Math.random() * dueWrongItems.length)];
    if (DG && DG.usedQuestions) DG.usedQuestions.add(wp.key);
    const nextRecent = recentList.filter(k => k !== wp.key);
    nextRecent.push(wp.key);
    while (nextRecent.length > 200) nextRecent.shift();
    if (G) { G.recentQuestions = nextRecent; saveAccountLocal(G); }
    if (excluded) excluded.add(wp.key);
    const out = shuffleQuestionOptions(wp.q);
    out._qbKey = wp.key; out._semKey = semKey; out._qbIdx = wp.idx; out._isReview = true;
    return out;
  }

  // 初始化／校驗洗牌袋（若題庫有擴充或跨日清空則以 Fisher-Yates 重新洗牌）
  const seenArr = Array.isArray(dLog.seen[bucketKey]) ? dLog.seen[bucketKey] : [];
  const seenToday = new Set(seenArr.filter(i => byIdx.has(i)));
  let bag = Array.isArray(dLog.bag[bucketKey]) ? dLog.bag[bucketKey].filter(i => byIdx.has(i)) : [];
  if (bag.length === 0) {
    const unseen = validIndices.filter(i => !seenToday.has(i));
    bag = fisherYatesShuffle(unseen.length > 0 ? unseen : validIndices);
  }

  const bagItems = bag.map(i => byIdx.get(i)).filter(it => it && !excluded.has(it.key));
  const fallbackItems = tierItems.filter(it => !excluded.has(it.key));
  const srcItems = bagItems.length > 0 ? bagItems : (fallbackItems.length > 0 ? fallbackItems : tierItems);

  // 四階去重優先序（從洗牌袋中取題，確保機率均勻且同一天內極少重複）
  // 1. 今日未出 × 當前地下城未出 × 跨日近期冷卻(LRU)未出
  let pool = srcItems.filter(it => !seenToday.has(it.idx) && !dgUsed.has(it.key) && !recentSet.has(it.key));
  // 2. 今日未出 × 當前地下城未出
  if (pool.length === 0) pool = srcItems.filter(it => !seenToday.has(it.idx) && !dgUsed.has(it.key));
  // 3. 今日未出（放寬同場地下城限制）
  if (pool.length === 0) pool = srcItems.filter(it => !seenToday.has(it.idx));
  // 4. 若今日已抽完該題庫全部題目：排除剛出現的那一題，並依「最久未出現 (LRU)」取前 35% 視窗隨機抽選，同時重置洗牌袋
  let resetBagAfter = false;
  if (pool.length === 0) {
    const allBase = (fallbackItems.length > 0 ? fallbackItems : tierItems);
    const lastKey = recentList.length > 0 ? recentList[recentList.length - 1] : null;
    const withoutLast = (allBase.length > 1 && lastKey) ? allBase.filter(it => it.key !== lastKey) : allBase;
    const ranked = [...withoutLast].sort((a, b) => recentList.indexOf(a.key) - recentList.indexOf(b.key));
    const oldestWindow = Math.max(1, Math.min(ranked.length, Math.ceil(ranked.length * 0.35)));
    pool = ranked.slice(0, oldestWindow);
    resetBagAfter = true;
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];

  // 更新當日已出題紀錄與洗牌袋
  if (resetBagAfter) {
    dLog.seen[bucketKey] = [picked.idx];
    dLog.bag[bucketKey] = fisherYatesShuffle(validIndices.filter(i => i !== picked.idx));
  } else {
    seenToday.add(picked.idx);
    dLog.seen[bucketKey] = Array.from(seenToday);
    dLog.bag[bucketKey] = bag.filter(i => i !== picked.idx);
  }
  if (DG && DG.usedQuestions) DG.usedQuestions.add(picked.key);

  // 更新跨日 LRU 近期佇列（保留最近 200 題）
  const nextRecent = recentList.filter(k => k !== picked.key);
  nextRecent.push(picked.key);
  while (nextRecent.length > 200) nextRecent.shift();
  if (G) {
    G.recentQuestions = nextRecent;
    saveAccountLocal(G);
  } else {
    window._recentQFallback = nextRecent;
  }
  if (excluded) excluded.add(picked.key);
  const out = shuffleQuestionOptions(picked.q);
  out._qbKey = picked.key; out._semKey = semKey; out._qbIdx = picked.idx; out._isReview = false;
  return out;
}

// 批次抽取多題不重複題目（供 5 題體力測驗、10 連抽測驗共用）
function pickUniqueQuestions(semKey, count = 5, hardOnly = false) {
  const sessionUsed = new Set();
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push(pickUniqueQuestion(semKey, hardOnly, sessionUsed));
  }
  return fisherYatesShuffle(list);
}

function semesterOptionsHtml(selected) {
  return Object.entries(QUESTION_BANK).map(([k, v]) =>
    `<option value="${k}" ${k === selected ? 'selected' : ''}>${v.label}</option>`
  ).join('');
}

const QB_STAGE_META = {
  jh:    { title: '國中題庫', icon: '🏫', badge: '國中' },
  sh:    { title: '高中題庫', icon: '🎓', badge: '高中' },
  other: { title: '其他／自訂題庫', icon: '📚', badge: '其他' }
};

function classifyQuestionBank(code, label) {
  const c = String(code || '').toLowerCase();
  const l = String(label || '');
  let stage = 'other';
  if (l.includes('高中') || /^(sh|h\d?)-/.test(c)) {
    stage = 'sh';
  } else if (l.includes('國中') || l.includes('國一') || l.includes('國二') || l.includes('國三') || /^[789]-/.test(c)) {
    stage = 'jh';
  }
  let subject = '綜合';
  let icon = '📚';
  if (l.includes('總複習')) {
    subject = '綜合總複習'; icon = '🎯';
  } else if (l.includes('生物')) {
    subject = '生物'; icon = '🧬';
  } else if (l.includes('理化') || l.includes('地科') || l.includes('物理') || l.includes('化學')) {
    subject = '理化・地科'; icon = '⚗️';
  } else if (l.includes('數學') || c.includes('math')) {
    subject = '數學'; icon = '📐';
  } else if (l.includes('國文') || c.includes('chi')) {
    subject = '國文'; icon = '📖';
  } else if (l.includes('英文') || c.includes('eng')) {
    subject = '英文'; icon = '🔤';
  } else if (l.includes('歷史') || l.includes('地理') || l.includes('公民') || l.includes('社會')) {
    subject = '社會'; icon = '🌍';
  }
  return { stage, subject, icon };
}

function getGroupedQuestionBanks() {
  const stages = { jh: [], sh: [], other: [] };
  Object.entries(QUESTION_BANK).forEach(([code, bank]) => {
    const label = (bank && bank.label) || code;
    const count = (bank && Array.isArray(bank.qs)) ? bank.qs.length : 0;
    const info = classifyQuestionBank(code, label);
    stages[info.stage].push({ code, label, count, subject: info.subject, icon: info.icon });
  });
  return stages;
}

function buildQuestionBankPickerHtml(id, selected) {
  const safeId = escHtml(id);
  const stages = getGroupedQuestionBanks();
  const safeSel = QUESTION_BANK[selected] ? selected : (Object.keys(QUESTION_BANK)[0] || '7-1');
  const curBank = QUESTION_BANK[safeSel] || { label: safeSel, qs: [] };
  const curInfo = classifyQuestionBank(safeSel, curBank.label);
  const curMeta = QB_STAGE_META[curInfo.stage] || QB_STAGE_META.other;

  const renderSubjectGroups = (stageKey) => {
    const items = stages[stageKey] || [];
    const bySub = new Map();
    items.forEach(it => {
      if (!bySub.has(it.subject)) bySub.set(it.subject, { icon: it.icon, list: [] });
      bySub.get(it.subject).list.push(it);
    });
    return Array.from(bySub.entries()).map(([subName, grp]) => `
      <div class="qb-subject-group">
        <div class="qb-group-label">${grp.icon} ${escHtml(subName)}</div>
        <div class="qb-unit-grid">
          ${grp.list.map(it => `
            <button type="button" class="qb-unit-btn ${it.code === safeSel ? 'selected' : ''}" data-qb-code="${escHtml(it.code)}" data-qb-stage="${stageKey}">
              <span>${it.code === safeSel ? '✓ ' : ''}${escHtml(it.label)}</span>
              <span class="qb-unit-count">${it.count}題</span>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');
  };

  const otherBtnHtml = stages.other.length > 0
    ? `<button type="button" class="qb-other-btn qb-stage-btn-trigger" data-qb-open-stage="other">📚 其他年級／自訂題庫（${stages.other.length} 個單元）${curInfo.stage === 'other' ? '・目前使用中' : ''}</button>`
    : '';

  return `
    <div class="qb-picker" data-picker-id="${safeId}">
      <input type="hidden" id="${safeId}" value="${escHtml(safeSel)}">
      <div class="qb-current">
        <span>目前選擇：</span>
        <span class="qb-stage-badge ${curInfo.stage}" data-qb-cur-badge>${curMeta.badge}</span>
        <strong data-qb-cur-label>${escHtml(curBank.label)}</strong>
      </div>
      <div class="qb-stage-view">
        <div class="qb-stage-grid">
          <button type="button" class="qb-stage-btn jh qb-stage-btn-trigger ${curInfo.stage === 'jh' ? 'has-active' : ''}" data-qb-open-stage="jh">
            <span class="qb-s-icon">🏫</span>
            <span class="qb-s-title">國中題庫</span>
            <span class="qb-s-sub">${stages.jh.length} 個單元${curInfo.stage === 'jh' ? '・使用中' : ''}</span>
          </button>
          <button type="button" class="qb-stage-btn sh qb-stage-btn-trigger ${curInfo.stage === 'sh' ? 'has-active' : ''}" data-qb-open-stage="sh">
            <span class="qb-s-icon">🎓</span>
            <span class="qb-s-title">高中題庫</span>
            <span class="qb-s-sub">${stages.sh.length} 個單元${curInfo.stage === 'sh' ? '・使用中' : ''}</span>
          </button>
        </div>
        ${otherBtnHtml}
      </div>
      ${['jh', 'sh', 'other'].filter(sk => stages[sk].length > 0).map(sk => `
        <div class="qb-subject-view" data-qb-stage-panel="${sk}" style="display:none;">
          <div class="qb-subject-head">
            <button type="button" class="qb-back-btn">← 返回</button>
            <span class="qb-subject-title">${QB_STAGE_META[sk].icon} ${QB_STAGE_META[sk].title}・請選擇科目</span>
          </div>
          <div class="qb-subject-groups">${renderSubjectGroups(sk)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

if (!window._qbPickerDelegatedBound) {
  window._qbPickerDelegatedBound = true;
  document.addEventListener('click', (e) => {
    const openBtn = e.target && e.target.closest ? e.target.closest('.qb-stage-btn-trigger') : null;
    if (openBtn) {
      const wrap = openBtn.closest('.qb-picker');
      if (!wrap) return;
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      const targetStage = openBtn.getAttribute('data-qb-open-stage');
      const stageView = wrap.querySelector('.qb-stage-view');
      if (stageView) stageView.style.display = 'none';
      wrap.querySelectorAll('.qb-subject-view').forEach(p => {
        p.style.display = (p.getAttribute('data-qb-stage-panel') === targetStage) ? 'flex' : 'none';
        if (p.style.display === 'flex') {
          p.style.flexDirection = 'column';
          p.style.gap = '7px';
        }
      });
      return;
    }

    const backBtn = e.target.closest('.qb-back-btn');
    if (backBtn) {
      const wrap = backBtn.closest('.qb-picker');
      if (!wrap) return;
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      wrap.querySelectorAll('.qb-subject-view').forEach(p => { p.style.display = 'none'; });
      const stageView = wrap.querySelector('.qb-stage-view');
      if (stageView) stageView.style.display = '';
      return;
    }

    const unitBtn = e.target.closest('.qb-unit-btn');
    if (unitBtn) {
      const wrap = unitBtn.closest('.qb-picker');
      if (!wrap) return;
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      const code = unitBtn.getAttribute('data-qb-code');
      const stage = unitBtn.getAttribute('data-qb-stage') || 'other';
      const pid = wrap.getAttribute('data-picker-id');
      const inp = pid ? $(pid) : wrap.querySelector('input[type="hidden"]');
      if (!inp || !QUESTION_BANK[code]) return;
      inp.value = code;
      const bank = QUESTION_BANK[code];
      const meta = QB_STAGE_META[stage] || QB_STAGE_META.other;

      // Update currently selected banner
      const badge = wrap.querySelector('[data-qb-cur-badge]');
      const lbl = wrap.querySelector('[data-qb-cur-label]');
      if (badge) {
        badge.className = `qb-stage-badge ${stage}`;
        badge.textContent = meta.badge;
      }
      if (lbl) lbl.textContent = bank.label;

      // Update unit button states
      wrap.querySelectorAll('.qb-unit-btn').forEach(btn => {
        const bCode = btn.getAttribute('data-qb-code');
        const bBank = QUESTION_BANK[bCode];
        const isSel = (bCode === code);
        btn.classList.toggle('selected', isSel);
        const span = btn.querySelector('span:first-child');
        if (span && bBank) span.textContent = `${isSel ? '✓ ' : ''}${bBank.label}`;
      });

      // Update stage button active highlight & subtext
      wrap.querySelectorAll('.qb-stage-btn').forEach(btn => {
        const bStage = btn.getAttribute('data-qb-open-stage');
        btn.classList.toggle('has-active', bStage === stage);
        const sub = btn.querySelector('.qb-s-sub');
        if (sub) {
          const base = sub.textContent.replace('・使用中', '');
          sub.textContent = `${base}${bStage === stage ? '・使用中' : ''}`;
        }
      });
      const otherBtn = wrap.querySelector('.qb-other-btn');
      if (otherBtn) {
        const base = otherBtn.textContent.replace('・目前使用中', '');
        otherBtn.textContent = `${base}${stage === 'other' ? '・目前使用中' : ''}`;
      }

      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function renderQuizPassageHtml(q) {
  if (!q) return '';
  const tags = [];
  if (q.core) tags.push(`<span style="background:rgba(124,192,255,.16);border:1px solid rgba(124,192,255,.35);color:#bfe0ff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">核心選文：${escHtml(q.core)}</span>`);
  if (q.src) tags.push(`<span style="background:rgba(242,183,73,.16);border:1px solid rgba(242,183,73,.35);color:#ffe29a;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">對照文本：${escHtml(q.src)}</span>`);
  const metaHtml = tags.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">${tags.join('')}</div>` : '';
  const passageHtml = q.passage
    ? `<div style="max-height:170px;overflow-y:auto;background:rgba(10,16,30,.72);border:1px solid #2b3c63;border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:13px;line-height:1.7;color:#e6eefc;white-space:pre-wrap;">${escHtml(q.passage)}</div>`
    : '';
  return metaHtml + passageHtml;
}

function launchSingleQuiz(semKey, onDone, modeLabel = '寶箱升級', hardOnly = false) {
  const bank = QUESTION_BANK[semKey] || QUESTION_BANK['7-1'];
  const q = pickUniqueQuestion(semKey, hardOnly);
  const headerPrefix = modeLabel === '逃離殺手' ? '🏃 逃離殺手怪物' : `🧠 知識${modeLabel}`;
  const reviewBadge = q._isReview ? ' <span class="badge" style="background:#5c2028;color:#ffb4be;border-color:#ff7b86;">📕 錯題複習</span>' : '';
  openModal(`
    <div class="modal-header">
      <h2>${headerPrefix} — ${escHtml(bank.label)}${reviewBadge}</h2>
    </div>
    ${renderQuizPassageHtml(q)}
    <div style="font-size:15px;font-weight:700;margin-bottom:12px;line-height:1.5;">${escHtml(q.q)}</div>
    <div id="sqOpts"></div>
    <div id="sqResult" style="display:none;margin-top:10px;" class="card-item"></div>
  `);
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'quiz-opt-btn';
    b.textContent = `${['A','B','C','D'][i]}. ${opt}`;
    b.onclick = () => {
      G.stats.quizTotal++;
      const ok = (i === q.ans);
      recordStudyOutcome(q, ok);
      if (ok) {
        G.stats.quizCorrect++;
        if (typeof updateQuestProgress === 'function') updateQuestProgress('quiz', 1);
        if (typeof advanceHomesteadGrowth === 'function') advanceHomesteadGrowth(90, false);
        AudioSys.sfxWin();
      } else {
        AudioSys.sfxWrong();
      }
      const btns = $('sqOpts').querySelectorAll('button');
      btns.forEach((bb, j) => {
        bb.disabled = true;
        if (j === q.ans) bb.classList.add('correct');
        else if (j === i && !ok) bb.classList.add('wrong');
      });
      $('sqResult').style.display = 'block';
      const okMsg = modeLabel === '復活試煉' ? '✅ 答對了！奇蹟復活（恢復 60% HP/MP）！'
        : modeLabel === '高級寶箱難題' ? '✅ 難題破解！高級寶箱解封（必得武器碎片）！'
        : modeLabel === '追擊機會' ? '✅ 答對了！發動 Chance 追擊！'
        : modeLabel === '逃離殺手' ? '✅ 看破破綻！成功擺脫殺手怪物，無傷脫身！'
        : '✅ 答對了！寶箱成功升級！';
      const failMsg = modeLabel === '復活試煉' ? '❌ 答錯了，將傳送回冒險者公會門前重整旗鼓。'
        : modeLabel === '高級寶箱難題' ? '❌ 難題答錯，高級寶箱維持封印。'
        : modeLabel === '追擊機會' ? '❌ 答錯了，錯失本次追擊機會。'
        : modeLabel === '逃離殺手' ? '❌ 答錯了！倉皇逃離並承受 15% HP 威壓擦傷。'
        : '❌ 答錯了，僅獲得少量金幣。';
      const btnText = modeLabel === '復活試煉' ? (ok ? '繼續戰鬥' : '傳送至公會門前')
        : modeLabel === '追擊機會' ? '回到戰鬥'
        : modeLabel === '逃離殺手' ? '快逃吧...'
        : (modeLabel === '高級寶箱難題' && !ok ? '返回迷宮' : '領取獎勵');
      const correctAnsLine = !ok ? `<div style="margin:4px 0;font-size:12.5px;color:#7ef2c8;font-weight:700;">正確答案：${['A','B','C','D'][q.ans]}. ${escHtml(q.opts[q.ans] || '')}</div>` : '';
      $('sqResult').innerHTML = `
        <strong style="color:${ok ? '#68f2b8' : '#ff7b86'}">${ok ? okMsg : failMsg}</strong>
        ${correctAnsLine}
        <div style="margin:6px 0;font-size:12px;color:#e6dcc8;line-height:1.55;">詳解：${escHtml(q.exp || '（無詳解）')}</div>
        <button class="btn btn-primary" id="sqContinue" ${ok ? '' : 'disabled'}>${ok ? btnText : '請先閱讀詳解 (1.5s)...'}</button>
      `;
      const contBtn = $('sqContinue');
      contBtn.onclick = () => { closeModal(); onDone(ok); };
      if (!ok) {
        // 答錯強制閱讀緩衝 1.5 秒，防止亂猜狂點跳過
        setTimeout(() => {
          const btnNow = $('sqContinue');
          if (btnNow) { btnNow.disabled = false; btnNow.textContent = btnText; }
        }, 1500);
      }
    };
    $('sqOpts').appendChild(b);
  });
}


function parseCsvRows(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r') { continue; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else { cell += ch; }
    }
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}

function normalizeImportedQuestions(rawText, fallbackCode, fallbackLabel) {
  const trimmed = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!trimmed) throw new Error('請先選擇檔案或貼上題庫內容。');
  const ansMap = { A: 0, B: 1, C: 2, D: 3, '0': 0, '1': 1, '2': 2, '3': 3 };
  const byBank = {};
  const pushQ = (code, label, item) => {
    const c = (code || fallbackCode || 'custom-1').trim();
    const l = (label || fallbackLabel || c).trim();
    if (!byBank[c]) byBank[c] = { label: l, qs: [] };
    byBank[c].qs.push(item);
  };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : (parsed.questions || parsed.qs || []);
    const defaultLabel = (!Array.isArray(parsed) && (parsed.label || parsed.title)) || fallbackLabel || fallbackCode || '自訂題庫';
    const defaultCode = (!Array.isArray(parsed) && parsed.code) || fallbackCode || 'custom-1';
    list.forEach(item => {
      if (!item) return;
      const qText = item.q || item.question;
      if (!qText) return;
      let opts = item.opts;
      if (!Array.isArray(opts) && item.options && typeof item.options === 'object') {
        opts = ['A', 'B', 'C', 'D'].map(k => item.options[k] || '');
      }
      if (!Array.isArray(opts) || opts.length < 2) return;
      let ans = item.ans;
      if (ans === undefined && item.answer !== undefined) {
        ans = ansMap[String(item.answer).trim().toUpperCase()];
      }
      if (typeof ans !== 'number' || isNaN(ans)) ans = 0;
      const obj = {
        q: String(qText).trim(),
        opts: opts.map(o => String(o).trim()),
        ans,
        exp: String(item.exp || item.explanation || '').trim()
      };
      if (item.hard || item.category === '古文對照閱讀') obj.hard = true;
      if (item.core || item.core_text) obj.core = String(item.core || item.core_text).trim();
      if (item.src || item.external_source) obj.src = String(item.src || item.external_source).trim();
      if (item.passage || item.reference_passage) obj.passage = String(item.passage || item.reference_passage).trim();
      pushQ(defaultCode, defaultLabel, obj);
    });
  } else {
    const rows = parseCsvRows(trimmed);
    if (rows.length < 2) throw new Error('CSV 至少需要標題列與一筆題目資料。');
    const header = rows[0].map(h => String(h).trim());
    const idxOf = (...names) => {
      for (const n of names) {
        const i = header.indexOf(n);
        if (i !== -1) return i;
      }
      return -1;
    };
    const iCode = idxOf('題庫代碼', 'code');
    const iLabel = idxOf('題庫名稱', 'label');
    const iHard = idxOf('難題', 'hard');
    const iQ = idxOf('題目', 'q', 'question');
    const iA = idxOf('選項A', 'A');
    const iB = idxOf('選項B', 'B');
    const iC = idxOf('選項C', 'C');
    const iD = idxOf('選項D', 'D');
    const iAns = idxOf('正確答案', '答案', 'ans', 'answer');
    const iExp = idxOf('詳解', 'exp', 'explanation');
    const iCore = idxOf('核心選文', 'core');
    const iSrc = idxOf('對照文本', 'src');
    const iPass = idxOf('對照原文', 'passage');
    if (iQ === -1 || iA === -1 || iB === -1 || iAns === -1) {
      throw new Error('CSV 缺少必要欄位（需含：題目、選項A、選項B、正確答案）。');
    }
    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const qText = String(cols[iQ] || '').trim();
      if (!qText) continue;
      const opts = [iA, iB, iC, iD].filter(ix => ix !== -1).map(ix => String(cols[ix] || '').trim());
      const rawAns = String(cols[iAns] || 'A').trim().toUpperCase();
      const ans = ansMap[rawAns] !== undefined ? ansMap[rawAns] : 0;
      const obj = {
        q: qText,
        opts,
        ans,
        exp: iExp !== -1 ? String(cols[iExp] || '').trim() : ''
      };
      if (iHard !== -1 && /^(TRUE|1|是|Y)$/i.test(String(cols[iHard] || '').trim())) obj.hard = true;
      if (iCore !== -1 && cols[iCore] && cols[iCore].trim()) obj.core = cols[iCore].trim();
      if (iSrc !== -1 && cols[iSrc] && cols[iSrc].trim()) obj.src = cols[iSrc].trim();
      if (iPass !== -1 && cols[iPass] && cols[iPass].trim()) obj.passage = cols[iPass].trim();
      const c = iCode !== -1 && cols[iCode] ? cols[iCode].trim() : fallbackCode;
      const l = iLabel !== -1 && cols[iLabel] ? cols[iLabel].trim() : fallbackLabel;
      pushQ(c, l, obj);
    }
  }
  if (Object.keys(byBank).length === 0) throw new Error('未能解析出任何有效題目，請檢查格式。');
  return byBank;
}


function applyAndSavePluginPack(pack, grantCompanions = true) {
  if (!pack || typeof pack !== 'object') throw new Error('外掛格式必須為 JSON 物件。');
  const id = String(pack.id || ('plugin_' + Date.now())).trim();
  const name = String(pack.name || id).trim();
  const normalized = {
    id,
    name,
    version: String(pack.version || '1.0.0'),
    skills: Array.isArray(pack.skills) ? pack.skills : [],
    classes: Array.isArray(pack.classes) ? pack.classes : [],
    companions: Array.isArray(pack.companions) ? pack.companions : []
  };
  if (normalized.skills.length === 0 && normalized.classes.length === 0 && normalized.companions.length === 0) {
    throw new Error('外掛包內未包含任何 skills、classes 或 companions。');
  }
  if (!Array.isArray(G.customPlugins)) G.customPlugins = [];
  const existingIdx = G.customPlugins.findIndex(p => p.id === id);
  if (existingIdx !== -1) G.customPlugins[existingIdx] = normalized;
  else G.customPlugins.push(normalized);

  restoreCustomPlugins(G);
  if (grantCompanions && normalized.companions.length > 0) {
    if (!Array.isArray(G.companions)) G.companions = [];
    normalized.companions.forEach(c => {
      if (c && c.id && !G.companions.includes(c.id)) G.companions.push(c.id);
    });
  }
  persist();
  return normalized;
}

function openPluginImportModal() {
  const plugins = Array.isArray(G.customPlugins) ? G.customPlugins : [];
  const listHtml = plugins.length === 0
    ? '<div style="font-size:12px;color:var(--muted);padding:6px 0;">尚未安裝任何角色外掛擴充包。</div>'
    : plugins.map(p => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-bottom:1px solid #223050;font-size:12px;">
        <div>
          <strong>${escHtml(p.name)}</strong> <span style="color:var(--muted);">(v${escHtml(p.version)})</span><br>
          <span style="color:#bfe0ff;font-size:11px;">職業 +${(p.classes||[]).length}｜隨從 +${(p.companions||[]).length}｜技能 +${(p.skills||[]).length}</span>
        </div>
        <button class="btn btn-danger" style="padding:3px 8px;font-size:11px;" data-del-plugin="${escHtml(p.id)}">移除</button>
      </div>
    `).join('');

  openModal(`
    <div class="modal-header">
      <h2>🧩 角色外掛擴充（職業・隨從・技能）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <p style="font-size:12px;color:var(--muted);margin-top:0;line-height:1.6;">
      透過標準 JSON 外掛包即可隨時為遊戲新增主角職業、隨從夥伴與專屬技能，無須改動主程式，並會自動隨帳號存檔保存。
    </p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
      <button class="btn btn-primary" id="btnLoadDemoPlugin" style="font-size:12px;">✨ 載入示範擴充包（煉金術師＋星光鳳凰）</button>
      <button class="btn" id="btnDlPluginTpl" style="font-size:12px;">⬇️ 下載外掛範本 (.json)</button>
    </div>
    <div class="form-row">
      <label>選擇外掛檔案 (.json)</label>
      <input type="file" id="piFile" accept=".json,application/json" style="font-size:12px;">
    </div>
    <div class="form-row">
      <label>或直接貼上外掛 JSON 內容</label>
      <textarea id="piText" rows="5" style="width:100%;background:#0e1526;color:#e6eefc;border:1px solid #2b3c63;border-radius:8px;padding:8px;font-size:12px;font-family:monospace;" placeholder='{"id":"my_pack_1","name":"新角色包","classes":[...],"companions":[...],"skills":[...]}'></textarea>
    </div>
    <div id="piStatus" style="font-size:12px;margin-bottom:8px;min-height:18px;"></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:12px;">
      <button class="btn btn-primary" id="btnDoImportPlugin">安裝／更新外掛包</button>
    </div>
    <div class="card-item" style="max-height:180px;overflow-y:auto;padding:6px 10px;">
      <div style="font-size:12px;font-weight:700;margin-bottom:4px;color:#bfe0ff;">已安裝外掛（目前總職業 ${Object.keys(CLASSES).length} 個｜隨從 ${COMPANION_POOL.length} 隻）</div>
      ${listHtml}
    </div>
  `);

  $('mClose').onclick = closeModal;
  $('piFile').onchange = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    $('piText').value = await f.text();
    $('piStatus').innerHTML = `<span style="color:#68f2b8;">已讀取外掛檔：${escHtml(f.name)}，請點擊「安裝／更新外掛包」。</span>`;
  };
  $('btnLoadDemoPlugin').onclick = () => {
    try {
      const pack = applyAndSavePluginPack(DEMO_CHARACTER_PLUGIN_PACK, true);
      AudioSys.sfxWin();
      openPluginImportModal();
      $('piStatus').innerHTML = `<span style="color:#68f2b8;">✅ 已安裝「${escHtml(pack.name)}」！可至「角色轉職」與「隨從夥伴」查看並裝備星光鳳凰。</span>`;
    } catch (err) {
      AudioSys.sfxWrong();
      $('piStatus').innerHTML = `<span style="color:#ff7b86;">❌ 載入失敗：${escHtml(err.message)}</span>`;
    }
  };
  $('btnDlPluginTpl').onclick = () => {
    const blob = new Blob([JSON.stringify(DEMO_CHARACTER_PLUGIN_PACK, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'isekai_character_plugin_template.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $('btnDoImportPlugin').onclick = () => {
    try {
      const parsed = JSON.parse($('piText').value);
      const pack = applyAndSavePluginPack(parsed, true);
      AudioSys.sfxWin();
      openPluginImportModal();
      $('piStatus').innerHTML = `<span style="color:#68f2b8;">✅ 成功安裝外掛包「${escHtml(pack.name)}」！</span>`;
    } catch (err) {
      AudioSys.sfxWrong();
      $('piStatus').innerHTML = `<span style="color:#ff7b86;">❌ 安裝失敗：${escHtml(err.message)}</span>`;
    }
  };
  document.querySelectorAll('[data-del-plugin]').forEach(btn => {
    btn.onclick = () => {
      const pid = btn.getAttribute('data-del-plugin');
      G.customPlugins = (G.customPlugins || []).filter(p => p.id !== pid);
      restoreCustomPlugins(G);
      if (!CLASSES[G.classId]) G.classId = 'explorer';
      persist();
      openPluginImportModal();
    };
  });
}

function openQuestionImportModal() {
  const customKeys = Object.keys(G.customQuestionBanks || {});
  const allBanksHtml = Object.entries(QUESTION_BANK).map(([k, v]) => {
    const isCustom = !!(G.customQuestionBanks && G.customQuestionBanks[k]);
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-bottom:1px solid #223050;font-size:12px;">
      <span><strong>${escHtml(v.label)}</strong> <span style="color:var(--muted);">(${escHtml(k)}｜${v.qs.length} 題${isCustom ? '・含自訂匯入' : ''})</span></span>
      ${isCustom ? `<button class="btn btn-danger" style="padding:3px 8px;font-size:11px;" data-del-qb="${escHtml(k)}">移除自訂</button>` : ''}
    </div>`;
  }).join('');

  openModal(`
    <div class="modal-header">
      <h2>📥 題庫擴充／匯入（支援雲端試算表 CSV・JSON）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <p style="font-size:12px;color:var(--muted);margin-top:0;line-height:1.6;">
      從 Google 試算表點選「檔案 → 下載 → 逗號分隔值 (.csv)」後直接匯入，即可為不同科目或年級新增題庫並自動儲存於帳號存檔中。
    </p>
    <div class="form-row">
      <label>選擇 .csv 或 .json 檔案</label>
      <input type="file" id="qiFile" accept=".csv,.json,text/csv,application/json" style="font-size:12px;">
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div class="form-row">
        <label>預設題庫代碼（若 CSV/JSON 未指定）</label>
        <input type="text" id="qiCode" placeholder="例如 h-bio 或 e6-sci" value="custom-1">
      </div>
      <div class="form-row">
        <label>預設題庫名稱</label>
        <input type="text" id="qiLabel" placeholder="例如 高中生物（必修）" value="自訂擴充題庫">
      </div>
    </div>
    <div class="form-row">
      <label>匯入模式</label>
      <select id="qiMode">
        <option value="merge">合併新增（保留同代碼原有題目，自動略過重複）</option>
        <option value="overwrite">覆寫同代碼題庫</option>
      </select>
    </div>
    <div class="form-row">
      <label>或直接貼上 CSV / JSON 內容</label>
      <textarea id="qiText" rows="5" style="width:100%;background:#0e1526;color:#e6eefc;border:1px solid #2b3c63;border-radius:8px;padding:8px;font-size:12px;font-family:monospace;" placeholder="貼上試算表 CSV 或 JSON 題庫..."></textarea>
    </div>
    <div id="qiStatus" style="font-size:12px;margin-bottom:8px;min-height:18px;"></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:12px;">
      <button class="btn btn-primary" id="btnDoImportQuiz">確認匯入題庫</button>
    </div>
    <div class="card-item" style="max-height:180px;overflow-y:auto;padding:6px 10px;">
      <div style="font-size:12px;font-weight:700;margin-bottom:4px;color:#bfe0ff;">目前遊戲內可用題庫（${Object.keys(QUESTION_BANK).length} 類）</div>
      ${allBanksHtml}
    </div>
  `);
  $('mClose').onclick = closeModal;
  $('qiFile').onchange = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    $('qiText').value = await f.text();
    $('qiStatus').innerHTML = `<span style="color:#68f2b8;">已讀取檔案：${escHtml(f.name)}，請點擊「確認匯入題庫」。</span>`;
  };
  $('btnDoImportQuiz').onclick = () => {
    try {
      const mode = $('qiMode').value;
      const byBank = normalizeImportedQuestions($('qiText').value, $('qiCode').value, $('qiLabel').value);
      if (!G.customQuestionBanks) G.customQuestionBanks = {};
      let firstCode = null, totalAdded = 0;
      Object.entries(byBank).forEach(([code, data]) => {
        if (!firstCode) firstCode = code;
        const prev = G.customQuestionBanks[code];
        if (mode === 'merge' && prev && Array.isArray(prev.qs)) {
          const seen = new Set(prev.qs.map(x => x.q));
          const mergedQs = [...prev.qs, ...data.qs.filter(x => !seen.has(x.q))];
          G.customQuestionBanks[code] = { label: data.label, mode: 'merge', qs: mergedQs };
        } else {
          G.customQuestionBanks[code] = { label: data.label, mode, qs: data.qs };
        }
        totalAdded += data.qs.length;
      });
      restoreCustomQuestionBanks(G);
      if (firstCode) G.quizSem = firstCode;
      persist();
      AudioSys.sfxWin();
      openQuestionImportModal();
      $('qiStatus').innerHTML = `<span style="color:#68f2b8;">✅ 成功匯入 ${totalAdded} 題！已切換預設測驗題庫為「${escHtml(QUESTION_BANK[firstCode].label)}」。</span>`;
    } catch (err) {
      AudioSys.sfxWrong();
      $('qiStatus').innerHTML = `<span style="color:#ff7b86;">❌ 匯入失敗：${escHtml(err.message)}</span>`;
    }
  };
  document.querySelectorAll('[data-del-qb]').forEach(btn => {
    btn.onclick = () => {
      const code = btn.getAttribute('data-del-qb');
      if (G.customQuestionBanks) delete G.customQuestionBanks[code];
      restoreCustomQuestionBanks(G);
      if (!QUESTION_BANK[G.quizSem]) G.quizSem = '7-1';
      persist();
      openQuestionImportModal();
    };
  });
}

/* Stamina Recharge Quiz (5 questions, >= 4/5 correct -> +1 Stamina) */
function openStaminaQuizModal() {
  openModal(`
    <div class="modal-header">
      <h2>⚡ 答題補充冒險體力</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <p style="font-size:13px;margin-top:0;">每日預設可挑戰 2 次地下城（凌晨 00:00 重置）。完成 5 題知識測驗且答對 <strong>4 題以上（80%）</strong> 即可獲得 <strong>+1 次地下城挑戰體力</strong>！</p>
    <div class="form-row">
      <label>選擇作答題庫（先選國中／高中，再選科目）</label>
      ${buildQuestionBankPickerHtml('stQuizSem', G.quizSem)}
    </div>
    <div style="display:flex;justify-content:flex-end;">
      <button class="btn btn-primary" id="btnStartStQuiz">開始 5 題測驗</button>
    </div>
  `);
  $('mClose').onclick = closeModal;
  $('btnStartStQuiz').onclick = () => {
    G.quizSem = $('stQuizSem').value;
    persist();
    const pool = pickUniqueQuestions(G.quizSem, 5, false);
    let idx = 0, score = 0;
    const renderQ = () => {
      const q = pool[idx];
      openModal(`
        <div class="modal-header">
          <h2>⚡ 體力補充測驗 (${idx + 1}/5)｜目前答對 ${score} 題</h2>
        </div>
        ${renderQuizPassageHtml(q)}
        <div style="font-size:15px;font-weight:700;margin-bottom:10px;">${escHtml(q.q)}</div>
        <div id="stOpts"></div>
        <div id="stRes" style="display:none;margin-top:8px;" class="card-item"></div>
      `);
      q.opts.forEach((opt, oi) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'quiz-opt-btn';
        b.textContent = `${['A','B','C','D'][oi]}. ${opt}`;
        b.onclick = () => {
          G.stats.quizTotal++;
          const ok = oi === q.ans;
          if (ok) { score++; G.stats.quizCorrect++; if (typeof advanceHomesteadGrowth === 'function') advanceHomesteadGrowth(90, false); AudioSys.sfxWin(); } else { AudioSys.sfxWrong(); }
          $('stOpts').querySelectorAll('button').forEach((bb, j) => {
            bb.disabled = true;
            if (j === q.ans) bb.classList.add('correct');
            else if (j === oi && !ok) bb.classList.add('wrong');
          });
          $('stRes').style.display = 'block';
          $('stRes').innerHTML = `
            <div>${ok ? '✅ 正確！' : '❌ 錯誤！'} ${q.exp}</div>
            <button class="btn btn-primary" style="margin-top:8px;" id="stNext">${idx < 4 ? '下一題' : '查看結果'}</button>
          `;
          $('stNext').onclick = () => {
            idx++;
            if (idx < 5) renderQ();
            else {
              const pass = score >= 4;
              if (pass) { G.stamina++; persist(); }
              openModal(`
                <div class="modal-header"><h2>⚡ 測驗結算：${score} / 5 題</h2><button class="close-btn" id="mClose">✕</button></div>
                <p style="font-size:14px;">${pass ? '🎉 恭喜達標（≥80%）！已獲得 <strong>+1 冒險體力</strong>！' : '😢 差一點點（需答對 4 題以上），複習後再挑戰一次吧！'}</p>
                <div style="display:flex;justify-content:flex-end;"><button class="btn btn-primary" id="mOk">確定</button></div>
              `);
              $('mClose').onclick = $('mOk').onclick = closeModal;
            }
          };
        };
        $('stOpts').appendChild(b);
      });
    };
    renderQ();
  };
}

/* Daily Login Reward Modal */
function openDailyModal() {
  const today = todayStr();
  const canClaim = G.daily.lastClaimDate !== today;
  const nextDay = (G.daily.dayCount % 7) + 1;
  openModal(`
    <div class="modal-header">
      <h2>📅 每日登入獎勵（第 7 天大獎勵）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="grid-3" style="margin-bottom:12px;">
      ${DAILY_REWARDS.map(r => {
        const claimed = (r.day < nextDay) || (!canClaim && r.day === (G.daily.dayCount % 7 || 7));
        const isToday = canClaim && r.day === nextDay;
        return `<div class="card-item ${isToday ? 'selected' : ''}" style="${r.day===7 ? 'grid-column:span 2;border-color:var(--accent);' : ''}">
          <div style="font-weight:700;color:${r.day===7 ? '#ffd859' : '#fff'}">Day ${r.day}｜${r.title} ${claimed ? '✅' : ''}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:3px;">${r.desc}</div>
        </div>`;
      }).join('')}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:12px;color:var(--muted);">已累計簽到 ${G.daily.dayCount} 天</span>
      <button class="btn btn-primary" id="btnClaimDaily" ${canClaim ? '' : 'disabled'}>${canClaim ? `🎁 領取第 ${nextDay} 天獎勵` : '✅ 今日已領取'}</button>
    </div>
  `);
  $('mClose').onclick = closeModal;
  $('btnClaimDaily').onclick = () => {
    if (!canClaim) return;
    const reward = DAILY_REWARDS[nextDay - 1];
    reward.grant(G);
    G.daily.dayCount++;
    G.daily.lastClaimDate = today;
    AudioSys.sfxWin();
    persist();
    showToast(`🎁 已領取 Day ${nextDay}：${reward.title}！`);
    openDailyModal();
  };
}

/* Character, Job Change (Lv.30+), Equipment & Shard Forging Modal */
function getCompanionOutHealMpCost(comp) {
  if (!comp || !(comp.heal > 0)) return 0;
  return comp.heal >= 0.18 ? 6 : comp.heal >= 0.12 ? 5 : 4;
}

function castCompanionOutHeal(compId) {
  if (BT) {
    showToast('⚔️ 戰鬥中請使用戰鬥指令！');
    return false;
  }
  const comp = getCompObj(compId);
  if (!comp || !(comp.heal > 0)) {
    showToast('❌ 此隨從不具備回血能力！');
    return false;
  }
  const mHp = maxHpForLv(G.level);
  if (G.hp >= mHp) {
    showToast('💚 HP 已是全滿狀態，無需回復！');
    return false;
  }
  const mpCost = getCompanionOutHealMpCost(comp);
  if (G.mp < mpCost) {
    showToast(`💧 主角 MP 不足（需要 ${mpCost} MP）！`);
    return false;
  }
  G.mp -= mpCost;
  const healAmt = Math.max(1, Math.round(mHp * comp.heal));
  const before = G.hp;
  G.hp = Math.min(mHp, G.hp + healAmt);
  AudioSys.sfxWin();
  showToast(`🐾 ${comp.name}消耗主角 ${mpCost} MP，為主角回復 ${G.hp - before} HP！`);
  updateTopHud();
  persist();
  return true;
}

function openHealSkillModal() {
  if (BT) {
    showToast('⚔️ 戰鬥中請直接使用戰鬥畫面的「💚 回復技能」！');
    return;
  }
  const cls = getClass();
  const maxHp = maxHpForLv(G.level);
  const maxMp = maxMpForLv(G.level);
  const healSkills = (cls.skills || [])
    .map(id => SKILLS[id])
    .filter(sk => sk && sk.cat === 'heal');

  const activeHealComps = (G.activeCompanions || [])
    .map(id => getCompObj(id))
    .filter(c => c && c.heal > 0);
  const ownedHealCompsCount = (G.companions || [])
    .map(id => getCompObj(id))
    .filter(c => c && c.heal > 0).length;

  const hpPct = Math.round((G.hp / Math.max(1, maxHp)) * 100);
  const mpPct = Math.round((G.mp / Math.max(1, maxMp)) * 100);

  openModal(`
    <div class="modal-header">
      <h2>💚 主選單回復技能（${cls.name}）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="card-item" style="margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:4px;">
        <span style="color:#ff8a93;">❤️ HP：${G.hp} / ${maxHp} (${hpPct}%)</span>
        <span style="color:#7cc0ff;">💧 MP：${G.mp} / ${maxMp} (${mpPct}%)</span>
      </div>
      <div style="font-size:11px;color:var(--muted);">可在大地圖與地下城探索期間消耗 MP 施放職業回復技能，或請具回血能力的出戰隨從支援回復。</div>
    </div>

    <div style="font-size:12px;font-weight:700;color:#a7f3d0;margin-bottom:6px;">✨ 主角回復技能</div>
    ${healSkills.length ? `
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
        ${healSkills.map(sk => {
          const reqLv = (typeof getSkillReqLvForClass === 'function') ? getSkillReqLvForClass(cls.id, sk.id) : (sk.reqLv || 1);
          const unlocked = G.level >= reqLv;
          const cost = getSkillCost(sk);
          const canAfford = G.mp >= cost;
          const needHeal = sk.healPct ? (G.hp < maxHp) : (G.mp < maxMp);
          const disabled = !unlocked || !canAfford || !needHeal;
          let statusTxt = '';
          if (!unlocked) statusTxt = `需 Lv.${sk.reqLv}`;
          else if (!needHeal) statusTxt = sk.healPct ? 'HP 已滿' : 'MP 已滿';
          else if (!canAfford) statusTxt = 'MP 不足';
          else statusTxt = '✨ 立即施放';
          return `
            <div class="card-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;opacity:${unlocked ? 1 : 0.6};">
              <div>
                <div style="font-weight:800;font-size:13px;color:#a7f3d0;">${sk.name} <span class="badge">消耗 ${cost} MP</span></div>
                <div style="font-size:11px;color:var(--muted);margin-top:2px;">${sk.effect}</div>
              </div>
              <button class="btn btn-green cast-main-heal" data-sid="${sk.id}" ${disabled ? 'disabled' : ''}>${statusTxt}</button>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="card-item" style="text-align:center;color:var(--muted);padding:12px;margin-bottom:12px;">
        目前職業「${cls.name}」尚未習得回復類技能。<br>
        <span style="font-size:11px;">可習得回復技能的職業：牧師（全回復系）、法師（小幅回復：回復 30% HP）、探險家（回血：回復 20% HP）。</span>
      </div>
    `}

    <div style="font-size:12px;font-weight:700;color:#fde047;margin-bottom:6px;">🐾 隨從支援回復（消耗主角少量 MP）</div>
    ${activeHealComps.length ? `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${activeHealComps.map(c => {
          const mpCost = getCompanionOutHealMpCost(c);
          const healPctNum = Math.round(c.heal * 100);
          const healAmt = Math.max(1, Math.round(maxHp * c.heal));
          const canAfford = G.mp >= mpCost;
          const needHeal = G.hp < maxHp;
          const disabled = !canAfford || !needHeal;
          const btnTxt = !needHeal ? 'HP 已滿' : !canAfford ? 'MP 不足' : `💚 回復 ${healAmt} HP`;
          return `
            <div class="card-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-color:#56c2a5;">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                <canvas class="heal-comp-cvs" data-cid="${c.id}" width="64" height="64" style="width:44px;height:44px;image-rendering:pixelated;image-rendering:crisp-edges;background:#151126;border-radius:8px;flex-shrink:0;"></canvas>
                <div style="min-width:0;">
                  <div style="font-weight:800;font-size:13px;color:#fef08a;">${c.name} <span class="badge">${c.rarity}・${c.role}</span> <span class="badge">消耗 ${mpCost} MP</span></div>
                  <div style="font-size:11px;color:var(--muted);margin-top:2px;">回復主角最大 HP 的 ${healPctNum}%（約 +${healAmt} HP）</div>
                </div>
              </div>
              <button class="btn btn-green cast-comp-heal" data-cid="${c.id}" ${disabled ? 'disabled' : ''}>${btnTxt}</button>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="card-item" style="text-align:center;color:var(--muted);padding:12px;">
        目前出戰中的隨從沒有具備回血能力的夥伴。<br>
        <span style="font-size:11px;">${ownedHealCompsCount > 0 ? `背包中有 ${ownedHealCompsCount} 隻具回血能力的隨從，請至「🐾 隨從夥伴」派駐出戰即可使用！` : '可透過召喚獲得小史萊姆、小妖精、小魔像、小狗或元素精靈等具回復能力的隨從。'}</span>
      </div>
    `}
  `);

  if (activeHealComps.length) startSgModalSpriteAnim('.heal-comp-cvs');

  $('mClose').onclick = closeModal;
  document.querySelectorAll('.cast-main-heal').forEach(btn => {
    btn.onclick = () => {
      const sk = SKILLS[btn.dataset.sid];
      if (!sk) return;
      const cost = getSkillCost(sk);
      const mHp = maxHpForLv(G.level);
      const mMp = maxMpForLv(G.level);
      if (G.level < (sk.reqLv || 1)) return showToast(`尚未達到 Lv.${sk.reqLv}！`);
      if (G.mp < cost) return showToast('💧 MP 不足！');
      if (sk.healPct) {
        if (G.hp >= mHp) return showToast('💚 HP 已是全滿狀態！');
        G.mp -= cost;
        const healAmt = Math.max(1, Math.round(mHp * sk.healPct));
        const before = G.hp;
        G.hp = Math.min(mHp, G.hp + healAmt);
        AudioSys.sfxWin();
        showToast(`💚 施放「${sk.name}」，回復 ${G.hp - before} HP！`);
      } else if (sk.restoreMp) {
        if (G.mp >= mMp) return showToast('💧 MP 已是全滿狀態！');
        G.mp -= cost;
        const mpAmt = Math.max(1, Math.round(mMp * sk.restoreMp));
        const beforeMp = G.mp;
        G.mp = Math.min(mMp, G.mp + mpAmt);
        AudioSys.sfxWin();
        showToast(`💧 施放「${sk.name}」，回復 ${G.mp - beforeMp} MP！`);
      }
      updateTopHud();
      persist();
      openHealSkillModal();
    };
  });

  document.querySelectorAll('.cast-comp-heal').forEach(btn => {
    btn.onclick = () => {
      if (castCompanionOutHeal(btn.dataset.cid)) {
        openHealSkillModal();
      }
    };
  });
}


function openJobChangerModal() { openCharModal(); }

function openCharModal() {
  const cls = getClass();
  const wep = getWeapon();
  const freeJobChange = G.level >= 30 && !G.hasJobChanged;
  const jobItemCnt = (G.items && G.items.jobChanger) || 0;
  const canJobChange = freeJobChange || jobItemCnt > 0;
  openModal(`
    <div class="modal-header">
      <h2>🎒 冒險者狀態、裝備與轉職</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="grid-2" style="margin-bottom:10px;">
      <div class="card-item">
        <strong>${G.account.username}</strong>（${G.gender==='female'?'女':'男'}｜${cls.name}）<br>
        等級：Lv.${G.level} / 100（EXP ${G.exp}/${expToNextLv(G.level)}）<br>
        HP：${G.hp}/${maxHpForLv(G.level)}｜MP：${G.mp}/${maxMpForLv(G.level)}（每升1級皆+2）<br>
        近戰：${getPlayerMelee()}｜遠程：${getPlayerRanged()}｜防禦：${getPlayerDef()}｜爆擊：${Math.round(cls.critBase*100)}%
      </div>
      <div class="card-item">
        <strong>🛡️ 防具碎片強化</strong><br>
        武器碎片：${G.shards.weapon}｜裝備碎片：${G.shards.armor}<br>
        目前防具等級：Lv.${Math.min(5, G.armorLv || 1)} / 5<br>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;">※ 武器鍛造強化最高 +5級；防具強化最高 Lv.5</div>
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
          <button class="dg-btn" id="btnUpgArm" ${(G.armorLv || 1) >= 5 ? 'disabled' : ''}>${(G.armorLv || 1) >= 5 ? '✅ 已達上限 (Lv.5)' : '🛡️ 強化防具(3裝備碎片)'}</button>
        </div>
      </div>
    </div>
    <div class="card-item" style="margin-bottom:10px;">
      <strong>⚔️ 武器庫（決定魔法遠程屬性：水/火/草/光/暗）</strong>
      <div class="grid-2" style="margin-top:6px;max-height:110px;overflow-y:auto;">
        ${G.weapons.map(w => `
          <div class="card-item ${w.id === wep.id ? 'selected' : ''}" style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-weight:700">${w.name}</div>
              <div style="font-size:11px;color:var(--muted)">Lv.${w.level}｜攻+${w.atk}｜${elemById(w.element).icon}${elemById(w.element).name}</div>
            </div>
            <button class="dg-btn eq-wep-btn" data-id="${w.id}">${w.id===wep.id?'已裝備':'裝備'}</button>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="card-item">
      <strong>🌟 職業與轉職系統 ${freeJobChange ? '<span style="color:#7ef2c8">(🎉 已達 Lv.30！擁有 1 次免費轉職機會)</span>' : (jobItemCnt > 0 ? `<span style="color:#7ef2c8">(📜 持有轉職憑證 ×${jobItemCnt}，可隨意更換職業)</span>` : '<span style="color:var(--muted)">(達 Lv.30 免費轉職 1 次，或至「公會」購買轉職憑證 8000💰 隨意更換)</span>')}</strong>
      <div class="grid-3" style="margin-top:6px;">
        ${Object.values(CLASSES).map(c => {
          const isCur = c.id === G.classId;
          const locked = isCur || !canJobChange;
          const btnTxt = isCur ? '目前職業' : (freeJobChange ? '免費轉職(Lv.30)' : (jobItemCnt > 0 ? '使用憑證轉職' : '需轉職憑證'));
          return `<div class="card-item ${isCur?'selected':''}" style="opacity:${(!isCur && !canJobChange)?0.52:1}">
            <div style="font-weight:700">${c.name} ${c.tier===2?'(進階)':''}</div>
            <div style="font-size:10px;color:var(--muted);margin:3px 0;">${c.desc}</div>
            <button class="dg-btn chg-cls-btn" data-id="${c.id}" ${locked ? 'disabled' : ''}>${btnTxt}</button>
          </div>`;
        }).join('')}
      </div>
    </div>
  `);
  $('mClose').onclick = closeModal;
  if ($('btnUseJobChangerChar')) $('btnUseJobChangerChar').onclick = () => { AudioSys.sfxClick(); openJobChangerModal(); };
  $('btnUpgArm').onclick = () => {
    const maxForgeLv = (typeof MAX_FORGE_LV !== 'undefined') ? MAX_FORGE_LV : 5;
    if ((G.armorLv || 1) >= maxForgeLv) return showToast(`✅ 防具已達最高鍛造上限 (Lv.${maxForgeLv})！`);
    if (G.shards.armor < 3) return showToast('裝備碎片不足（需要 3 個）');
    G.shards.armor -= 3;
    G.armorLv = Math.min(maxForgeLv, (G.armorLv || 1) + 1);
    AudioSys.sfxChest(); persist(); showToast(`🛡️ 防具強化至 Lv.${G.armorLv}/${maxForgeLv}！`); openCharModal();
  };
  document.querySelectorAll('.eq-wep-btn').forEach(b => b.onclick = () => {
    const tw = G.weapons.find(x => x.id === b.dataset.id);
    const reason = getWeaponEquipBlockReason(tw);
    if (reason) return showToast(`🔒 無法裝備此武器（${reason}）！`);
    G.equippedWeaponId = b.dataset.id; persist(); openCharModal();
  });
  document.querySelectorAll('.chg-cls-btn').forEach(b => b.onclick = () => {
    const useFree = G.level >= 30 && !G.hasJobChanged;
    const useItem = !useFree && ((G.items && G.items.jobChanger) || 0) > 0;
    if (!useFree && !useItem) return showToast('需要達 Lv.30 或持有「轉職憑證」（可於公會以 8000💰 購買）！');
    const targetCls = CLASSES[b.dataset.id];
    const costText = useFree
      ? '本次使用 <strong>Lv.30 免費轉職機會</strong>（之後仍可於公會購買「轉職憑證」隨意轉職）。'
      : `本次將消耗 <strong>1 張轉職憑證</strong>（目前持有 ×${G.items.jobChanger}，使用後剩餘 ×${G.items.jobChanger - 1}）。`;
    openModal(`
      <div class="modal-header"><h2>🌟 確認轉職</h2><button class="close-btn" id="mClose">✕</button></div>
      <p style="font-size:13px;line-height:1.5;">${costText}<br>確定要將職業轉換為 <strong style="color:var(--accent);font-size:15px;">「${targetCls.name}」</strong> 嗎？</p>
      <div class="card-item" style="margin-bottom:12px;font-size:12px;color:var(--muted);">${targetCls.desc}</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="btnCancelJob">再考慮一下</button>
        <button class="btn btn-primary" id="btnConfirmJob">✅ 確定轉職</button>
      </div>
    `);
    $('mClose').onclick = $('btnCancelJob').onclick = () => openCharModal();
    $('btnConfirmJob').onclick = () => {
      if (useFree) {
        G.hasJobChanged = true;
      } else {
        G.items.jobChanger = Math.max(0, (G.items.jobChanger || 0) - 1);
      }
      G.classId = targetCls.id;
      if (typeof ensureSkillLoadoutState === 'function') ensureSkillLoadoutState();
      if (!canClassEquipWeapon(G.classId, getWeapon())) {
        let compat = G.weapons.find(w => canClassEquipWeapon(G.classId, w));
        if (!compat) {
          const fallbackStyle = (G.classId === 'gunner') ? 'cannon' : ((G.classId === 'mage' || G.classId === 'cleric') ? 'staff' : 'sword');
          compat = { id:'w_job_'+Date.now(), name: fallbackStyle==='cannon'?'見習魔導砲':fallbackStyle==='staff'?'見習木杖':'見習鐵劍', rarity:'普通', level:G.level, upgLv:0, atk:Math.round(8+G.level*2), element:'water', style:fallbackStyle, effect:'none' };
          G.weapons.push(compat);
        }
        G.equippedWeaponId = compat.id;
      }
      AudioSys.sfxWin();
      persist();
      showToast(`🎉 轉職成功！已正式成為「${targetCls.name}」！`);
      openCharModal();
    };
  });
}

function equipCompareArrow(candidateVal, equippedVal) {
  const diff = (Number(candidateVal) || 0) - (Number(equippedVal) || 0);
  if (diff > 0) {
    return `<span title="比目前裝備高 +${diff}" style="display:inline-flex;align-items:center;gap:2px;color:#4ade80;font-weight:800;margin-left:5px;font-size:11px;vertical-align:middle;"><svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><polygon points="6,1 11,9 8,9 8,11 4,11 4,9 1,9" fill="#4ade80"/></svg>+${diff}</span>`;
  }
  if (diff < 0) {
    return `<span title="比目前裝備低 ${diff}" style="display:inline-flex;align-items:center;gap:2px;color:#f87171;font-weight:800;margin-left:5px;font-size:11px;vertical-align:middle;"><svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><polygon points="6,11 11,3 8,3 8,1 4,1 4,3 1,3" fill="#f87171"/></svg>${diff}</span>`;
  }
  return '';
}

function confirmDiscardEquip({ title, detailHtml, returnTab, onConfirm }) {
  openModal(`
    <div class="modal-header">
      <h2>⚠️ ${title}</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="card-item" style="margin-bottom:10px;font-size:13px;line-height:1.55;border-color:#ff6b78;background:#2f1720;">
      ${detailHtml}
    </div>
    <div style="font-size:11px;color:var(--muted);margin-bottom:12px;">
      ※ 丟棄後<strong>無法復原</strong>，且不會獲得金幣（若想換金幣，請改至商店「裝備售出」）。
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
      <button class="btn" id="btnCancelDiscard">取消</button>
      <button class="btn btn-danger" id="btnConfirmDiscard">🗑️ 確定丟棄</button>
    </div>
  `);
  $('mClose').onclick = $('btnCancelDiscard').onclick = () => {
    AudioSys.sfxClick();
    openBagModal(returnTab);
  };
  $('btnConfirmDiscard').onclick = () => {
    onConfirm();
    openBagModal(returnTab);
  };
}

function buildBagStatusPanelHtml() {
  const cls = getClass();
  const wep = getWeapon();
  const arm = getArmor();
  const mhp = maxHpForLv(G.level);
  const mmp = maxMpForLv(G.level);
  const wepElem = elemById(wep.element);
  const wepIsRanged = (typeof isRangedWeapon === 'function') ? isRangedWeapon(wep) : (wep.style === 'staff' || wep.style === 'cannon');
  const effLabel = id => (WEAPON_EFFECTS.find(e => e.id === id) || WEAPON_EFFECTS[0]).label;
  const bufLabel = id => (ARMOR_BUFFS.find(b => b.id === id) || ARMOR_BUFFS[0]).label;

  const activeMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  const mb = (activeMeal && activeMeal.buff) ? activeMeal.buff : {};
  const mealRecipe = (activeMeal && typeof RECIPE_BY_ID !== 'undefined') ? RECIPE_BY_ID[activeMeal.id] : null;

  // 基礎與加成後攻擊／防禦（對齊 04_battle_engine.js 計算公式）
  const baseStat = getBaseStatForLv(G.level);
  const accAtkPct = getAccBonus('atkPct');
  const accDefPct = getAccBonus('defPct');
  const accCritPct = getAccBonus('critBonus');
  const accHpFlat = getAccBonus('hpBonus');
  const accHpPct = getAccBonus('hpPct');
  const accMpFlat = getAccBonus('mpBonus');
  const accMpPct = getAccBonus('mpPct');
  const accExpPct = getAccBonus('expBonus');
  const accGoldPct = getAccBonus('goldBonus');

  const mealAtkPct = mb.atkPct || 0;
  const mealDefPct = mb.defPct || 0;
  const mealCritPct = Math.round((mb.critAdd || 0) * 1000) / 10;
  const mealExpPct = mb.expPct || 0;
  const mealGoldPct = mb.goldPct || 0;

  const charMelee = getPlayerMelee();
  const charRanged = getPlayerRanged();
  const wepAtk = wep.atk || 0;
  const mealAtkMul = 1 + mealAtkPct / 100;
  const mealDefMul = 1 + mealDefPct / 100;

  const totalMelee = Math.round((charMelee + wepAtk) * mealAtkMul);
  const totalRanged = Math.round((charRanged + wepAtk) * mealAtkMul);
  const panelDef = getPlayerDef();
  const totalDef = Math.round(panelDef * mealDefMul);

  // 爆擊率完整彙總
  const clsCritPct = Math.round((cls.critBase || 0) * 1000) / 10;
  const wepCritPct = wep.effect === 'crit' ? 12 : 0;
  const totalCritPct = Math.min(100, Math.round((clsCritPct + wepCritPct + accCritPct + mealCritPct) * 10) / 10);
  const critParts = [`職業基礎 ${clsCritPct}%`];
  if (wepCritPct) critParts.push(`武器銳利 +${wepCritPct}%`);
  if (accCritPct) critParts.push(`飾品 +${accCritPct}%`);
  if (mealCritPct) critParts.push(`戰前餐 +${mealCritPct}%`);

  // 每回合自動回復（HP / MP）
  const armHpRegenPct = arm.defBuff === 'regen' ? 6 : 0;
  const mealHpRegenPct = mb.regenPct ? Math.round(mb.regenPct * 1000) / 10 : 0;
  const totalHpRegenPct = Math.round((armHpRegenPct + mealHpRegenPct) * 10) / 10;
  const hpRegenVal = (arm.defBuff === 'regen' ? Math.max(1, Math.round(mhp * 0.06)) : 0)
    + (mb.regenPct ? Math.max(1, Math.round(mhp * mb.regenPct)) : 0);
  const hpRegenSrc = [];
  if (armHpRegenPct) hpRegenSrc.push(`防具再生 ${armHpRegenPct}%`);
  if (mealHpRegenPct) hpRegenSrc.push(`戰前餐 ${mealHpRegenPct}%`);

  const armMpRegenPct = arm.defBuff === 'mpRegen' ? 5 : 0;
  const mpRegenVal = arm.defBuff === 'mpRegen' ? Math.max(1, Math.round(mmp * 0.05)) : 0;

  // 額外戰鬥效果彙整
  const extraRows = [];
  // 攻擊向
  if (wep.effect === 'lifesteal')     extraRows.push({ icon: '🩸', color: '#ff8da1', label: '吸血（武器）', val: '造成傷害 12% 轉為 HP' });
  if (wep.effect === 'pen')           extraRows.push({ icon: '🗡️', color: '#f5be48', label: '破甲（武器）', val: '無視敵人 20% 防禦' });
  if (wep.effect === 'mpLeech')       extraRows.push({ icon: '🔮', color: '#7cc0ff', label: '聚魔（武器）', val: '每次攻擊額外回復 4 MP' });
  if (wep.effect === 'burn')          extraRows.push({ icon: '🔥', color: '#ff9248', label: '元素灼燒（武器）', val: '攻擊額外 +15% 傷害' });
  if (wep.effect === 'calamityBreak') extraRows.push({ icon: '⚔️', color: '#f5d0fe', label: '破界裁決（殺手武器）', val: '對護盾/減傷 +40%，對殺手怪物 +25%（可破聖盾）' });
  if (wep.effect === 'abyssalBite')   extraRows.push({ icon: '🩸', color: '#ff5e78', label: '深淵噬咬（殺手武器）', val: '爆擊 +15%、吸血 15%，對 HP<50% 敵人 +25%' });
  if (wep.effect === 'sealResonance') extraRows.push({ icon: '👁️', color: '#c084fc', label: '破印共鳴（殺手武器）', val: '攻擊回 6 MP，敵人每種異常/殺手狀態增傷 +15%' });
  if (wep.effect === 'voidOverload')  extraRows.push({ icon: '⚡', color: '#f59e0b', label: '虛空過載（殺手武器）', val: '無視 30% 防禦，每第 3 次攻擊必爆且 +30% 傷害' });
  if (arm.defBuff === 'gutsWard')     extraRows.push({ icon: '🛡️', color: '#ffd859', label: '不屈暗甲（殺手防具）', val: '受傷 -15%；每戰 1 次致命傷保留 1 HP 並反彈 25%' });
  if (arm.defBuff === 'sanityCloak')  extraRows.push({ icon: '🌌', color: '#c084fc', label: '清明結界（殺手防具）', val: '每回合回 6% HP/MP、免疫混亂、古神理智侵蝕減半' });
  if (typeof getActiveGearSets === 'function') {
    getActiveGearSets().forEach(s => {
      extraRows.push({ icon: s.icon, color: s.color || '#ffe066', label: `套裝共鳴【${s.name}】(2/2)`, val: s.desc });
    });
  }
  if (mb.weakDmgPct)              extraRows.push({ icon: '🎯', color: '#ffe066', label: '弱點增傷（戰前餐）', val: `弱點傷害額外 +${mb.weakDmgPct}%` });
  const weakStunPct = 25 + Math.round((mb.weakStunBonus || 0) * 100);
  extraRows.push({
    icon: '⚡', color: mb.weakStunBonus ? '#ffe066' : '#cfd4e0',
    label: '弱點震懾機率',
    val: mb.weakStunBonus ? `${weakStunPct}%（基礎 25%＋戰前餐 +${Math.round(mb.weakStunBonus * 100)}%）` : '25%（基礎機制）'
  });

  // 生存防禦向（減傷乘算、荊棘加算，與 04_battle_engine.js 完全一致）
  const armDmgRed = arm.defBuff === 'dmgReduce' ? 12 : 0;
  const mealDmgRed = mb.dmgReducePct || 0;
  if (armDmgRed || mealDmgRed) {
    const keepMul = (armDmgRed ? 0.88 : 1) * (1 - mealDmgRed / 100);
    const effRed = Math.round((1 - keepMul) * 1000) / 10;
    const redSrc = [];
    if (armDmgRed) redSrc.push(`防具堅韌 ${armDmgRed}%`);
    if (mealDmgRed) redSrc.push(`戰前餐 ${mealDmgRed}%`);
    extraRows.push({ icon: '🧱', color: '#8fd3ff', label: '傷害減免', val: `受到傷害 -${effRed}%（${redSrc.join(' × ')}）` });
  }
  const armThorns = arm.defBuff === 'thorns' ? 15 : 0;
  const mealThorns = mb.thornsPct || 0;
  if (armThorns || mealThorns) {
    const thSrc = [];
    if (armThorns) thSrc.push(`防具荊棘 ${armThorns}%`);
    if (mealThorns) thSrc.push(`戰前餐 ${mealThorns}%`);
    extraRows.push({ icon: '🌵', color: '#8ae89c', label: '荊棘反彈', val: `反彈 ${armThorns + mealThorns}% 所受傷害（${thSrc.join('＋')}）` });
  }
  if (arm.defBuff === 'evade') {
    extraRows.push({ icon: '💨', color: '#a8f0e8', label: '靈巧閃避（防具）', val: '12% 機率完全閃避攻擊' });
  }
  const immList = [];
  if (mb.immunePoison) immList.push('中毒');
  if (mb.immuneParalyze) immList.push('麻痺／震懾');
  if (mb.immuneConfuse) immList.push('混亂');
  if (immList.length) {
    extraRows.push({ icon: '🛡️', color: '#9cf0c4', label: '異常免疫（戰前餐）', val: `免疫：${immList.join('、')}` });
  }
  if (mb.startHpPct) {
    extraRows.push({ icon: '💚', color: '#68f2b8', label: '開場回血（戰前餐）', val: `每場開場 +${Math.round(mb.startHpPct * 100)}% HP（+${Math.max(1, Math.round(mhp * mb.startHpPct))}）` });
  }
  if (mb.startMpPct) {
    extraRows.push({ icon: '💙', color: '#78c5ff', label: '開場回魔（戰前餐）', val: `每場開場 +${Math.round(mb.startMpPct * 100)}% MP（+${Math.max(1, Math.round(mmp * mb.startMpPct))}）` });
  }

  // 收益探索向
  const totalExpPct = accExpPct + mealExpPct;
  const totalGoldPct = accGoldPct + mealGoldPct;
  if (totalExpPct) {
    const src = [];
    if (accExpPct) src.push(`飾品 +${accExpPct}%`);
    if (mealExpPct) src.push(`戰前餐 +${mealExpPct}%`);
    extraRows.push({ icon: '📈', color: '#c4e1ff', label: '經驗值加成', val: `+${totalExpPct}%（${src.join('＋')}）` });
  }
  if (totalGoldPct) {
    const src = [];
    if (accGoldPct) src.push(`飾品 +${accGoldPct}%`);
    if (mealGoldPct) src.push(`戰前餐 +${mealGoldPct}%`);
    extraRows.push({ icon: '💰', color: '#ffe066', label: '金幣加成', val: `+${totalGoldPct}%（${src.join('＋')}）` });
  }
  if (mb.collectibleBonusPct) {
    extraRows.push({ icon: '🎁', color: '#e2b8ff', label: '收集物掉落（戰前餐）', val: `額外掉落機率 +${mb.collectibleBonusPct}%` });
  }

  // 飾品總詞條彙整
  const accSummaryDefs = [
    { key: 'atkPct',    label: '攻擊力',   unit: '%', val: accAtkPct },
    { key: 'defPct',    label: '防禦力',   unit: '%', val: accDefPct },
    { key: 'hpBonus',   label: '最大HP',   unit: '',  val: accHpFlat },
    { key: 'hpPct',     label: '最大HP',   unit: '%', val: accHpPct },
    { key: 'mpBonus',   label: '最大MP',   unit: '',  val: accMpFlat },
    { key: 'mpPct',     label: '最大MP',   unit: '%', val: accMpPct },
    { key: 'critBonus', label: '爆擊率',   unit: '%', val: accCritPct },
    { key: 'expBonus',  label: '經驗加成', unit: '%', val: accExpPct },
    { key: 'goldBonus', label: '金幣加成', unit: '%', val: accGoldPct }
  ].filter(x => x.val !== 0);

  const equippedAccSlots = [0, 1, 2].map(i => {
    const id = (G.equippedAccessories || [])[i];
    const acc = id ? (G.accessories || []).find(a => a.id === id) : null;
    if (!acc) return `<div style="padding:5px 7px;border:1px dashed var(--border);border-radius:6px;font-size:11px;color:var(--muted);">飾品格 ${i + 1}：未裝備</div>`;
    const col = rarityByName(acc.rarity).color;
    const afTxt = (acc.affixes || []).map(af => `${af.label}+${af.val}${af.unit || ''}`).join('、');
    return `<div style="padding:5px 7px;border:1px solid ${col}66;background:#1a1529;border-radius:6px;font-size:11px;line-height:1.45;">
      <strong style="color:${col};">💍 格${i + 1}：${acc.name}</strong> <span class="badge">${acc.rarity}</span>
      <div style="color:#d9d2f2;">${afTxt || '無詞條'}</div>
    </div>`;
  }).join('');

  const statTile = (title, main, sub, borderCol = 'var(--border)') => `
    <div style="background:#1a1529;border:1px solid ${borderCol};border-radius:8px;padding:7px 9px;min-width:0;">
      <div style="font-size:11px;color:var(--muted);">${title}</div>
      <div style="font-size:15px;font-weight:800;margin:2px 0;color:#fff7e0;word-break:break-word;">${main}</div>
      <div style="font-size:10px;color:#b9b0d8;line-height:1.35;">${sub}</div>
    </div>`;

  const armorLv = G.armorLv || 0;
  const wepUpg = wep.upgLv || 0;

  return `
    <div style="display:flex;flex-direction:column;gap:8px;padding-right:2px;">
      <div class="card-item" style="margin:0;">
        <div style="font-size:12px;font-weight:700;color:#ffe6a3;margin-bottom:6px;">📊 核心能力總覽</div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
          ${statTile(
            `⚔️ 近戰總攻${!wepIsRanged ? '（主武器）' : ''}`,
            `${totalMelee}${mealAtkPct ? ` <span style="font-size:11px;color:#9cf0c4;">(+${mealAtkPct}%)</span>` : ''}`,
            `角色 ${charMelee}（基礎${Math.round(baseStat * cls.meleeMul)}${accAtkPct ? `×飾品+${accAtkPct}%` : ''}）＋ 武器 ${wepAtk}`,
            !wepIsRanged ? '#f5be48' : 'var(--border)'
          )}
          ${statTile(
            `🏹 遠程總攻${wepIsRanged ? '（主武器）' : ''}`,
            `${totalRanged}${mealAtkPct ? ` <span style="font-size:11px;color:#9cf0c4;">(+${mealAtkPct}%)</span>` : ''}`,
            `角色 ${charRanged}（基礎${Math.round(baseStat * cls.rangedMul)}${accAtkPct ? `×飾品+${accAtkPct}%` : ''}）＋ 武器 ${wepAtk}`,
            wepIsRanged ? '#f5be48' : 'var(--border)'
          )}
          ${statTile(
            '🛡️ 總防禦力',
            `${totalDef}${mealDefPct ? ` <span style="font-size:11px;color:#9cf0c4;">(+${mealDefPct}%)</span>` : ''}`,
            `基礎 ${Math.round(baseStat * cls.defMul)}＋防具 ${arm.def}${armorLv ? `＋強化 ${armorLv * 2}` : ''}${accDefPct ? `（飾品+${accDefPct}%）` : ''}`
          )}
          ${statTile(
            '✨ 武器屬性與型態',
            `<span style="color:${wepElem.color};">${wepElem.icon} ${wepElem.name}屬性</span>`,
            `${wepIsRanged ? '遠程武器' : '近戰武器'}｜打中弱點觸發增傷與 ${weakStunPct}% 震懾`
          )}
          ${statTile(
            '💥 總爆擊率',
            `<span style="color:#ffdf6b;">${totalCritPct}%</span>`,
            critParts.join('＋')
          )}
          ${statTile(
            '❤️ HP / 💙 MP 上限',
            `<span style="color:#ff8a93;">${mhp}</span> / <span style="color:#7cc0ff;">${mmp}</span>`,
            `目前 ${G.hp}/${mhp} HP｜${G.mp}/${mmp} MP`
          )}
        </div>
      </div>

      <div class="card-item" style="margin:0;">
        <div style="font-size:12px;font-weight:700;color:#9cf0c4;margin-bottom:6px;">💚 每回合自動回復</div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:12px;">
          <div style="background:#182420;border:1px solid ${totalHpRegenPct ? '#58d68d88' : 'var(--border)'};border-radius:7px;padding:6px 8px;">
            <div style="color:#9cf0c4;font-weight:700;">❤️ 每回合回復 HP</div>
            <div style="font-size:14px;font-weight:800;margin-top:2px;">${totalHpRegenPct ? `+${hpRegenVal} HP（${totalHpRegenPct}%）` : '0（無回復效果）'}</div>
            ${hpRegenSrc.length ? `<div style="font-size:10px;color:#bfead2;">來源：${hpRegenSrc.join('＋')}</div>` : ''}
          </div>
          <div style="background:#172030;border:1px solid ${armMpRegenPct ? '#5dade288' : 'var(--border)'};border-radius:7px;padding:6px 8px;">
            <div style="color:#8cd0ff;font-weight:700;">💙 每回合回復 MP</div>
            <div style="font-size:14px;font-weight:800;margin-top:2px;">${armMpRegenPct ? `+${mpRegenVal} MP（${armMpRegenPct}%）` : '0（無回復效果）'}</div>
            ${armMpRegenPct ? `<div style="font-size:10px;color:#b8dfff;">來源：防具魔力護盾 ${armMpRegenPct}%</div>` : ''}
          </div>
        </div>
      </div>

      <div class="card-item" style="margin:0;">
        <div style="font-size:12px;font-weight:700;color:#ffd0a3;margin-bottom:6px;">✨ 身上所有額外效果彙整</div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
          ${extraRows.map(r => `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:4px 6px;background:#1a1529;border-radius:6px;">
              <span style="color:${r.color};font-weight:700;flex-shrink:0;">${r.icon} ${r.label}</span>
              <span style="color:#ece6ff;text-align:right;">${r.val}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card-item" style="margin:0;">
        <div style="font-size:12px;font-weight:700;color:#d6c8ff;margin-bottom:6px;">🧰 裝備與飾品明細</div>
        <div style="display:flex;flex-direction:column;gap:5px;font-size:11px;line-height:1.45;">
          <div style="padding:5px 7px;background:#1a1529;border:1px solid ${rarityByName(wep.rarity).color}66;border-radius:6px;">
            <strong style="color:${rarityByName(wep.rarity).color};">⚔️ 武器：${wep.name}${wepUpg > 0 ? ` +${wepUpg}` : ''}</strong> <span class="badge">${wep.rarity}｜Lv.${wep.level}</span>
            <div style="color:#d9d2f2;">攻+${wepAtk}｜${wepElem.icon}${wepElem.name}｜${wepIsRanged ? '遠程' : '近戰'}｜${effLabel(wep.effect)}</div>
          </div>
          <div style="padding:5px 7px;background:#1a1529;border:1px solid ${rarityByName(arm.rarity).color}66;border-radius:6px;">
            <strong style="color:${rarityByName(arm.rarity).color};">🛡️ 防具：${arm.name}${armorLv > 0 ? `（強化+${armorLv}）` : ''}</strong> <span class="badge">${arm.rarity}｜Lv.${arm.level}</span>
            <div style="color:#d9d2f2;">防+${arm.def}${armorLv ? `（強化+${armorLv * 2}）` : ''}｜${bufLabel(arm.defBuff)}</div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:4px;">
            ${equippedAccSlots}
          </div>
          ${accSummaryDefs.length ? `
            <div style="padding:5px 7px;background:#241c38;border:1px solid #8a7ab866;border-radius:6px;">
              <strong style="color:#e6dcff;">💍 飾品詞條加總：</strong>
              <span style="color:#ffe6a3;">${accSummaryDefs.map(x => `${x.label}+${x.val}${x.unit}`).join('｜')}</span>
            </div>
          ` : ''}
          <div style="padding:5px 7px;background:#251f18;border:1px solid ${activeMeal ? '#f5be4888' : 'var(--border)'};border-radius:6px;">
            ${activeMeal
              ? `<strong style="color:#ffe6a3;">🍽️ 戰前餐：${(mealRecipe && mealRecipe.icon) || '🍱'} ${activeMeal.name}（剩餘 ${activeMeal.battlesLeft} 場）</strong><div style="color:#f5deb3;">${(mealRecipe && mealRecipe.effectText) || '效果生效中'}</div>`
              : `<span style="color:var(--muted);">🍽️ 戰前餐：目前無生效中的料理效果（可至黃銅小館享用或在家園廚房製作）</span>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

/* Backpack Modal (Usable anytime in Dungeon or World: Potions, Weapons, Armors, 3 Accessory Slots) */
function openBagModal(activeTab = 'hub', preserveScroll = false) {
  const prevCardScroll = (preserveScroll && $('modalCard')) ? $('modalCard').scrollTop : 0;
  const prevBodyScroll = (preserveScroll && $('bagContent')) ? $('bagContent').scrollTop : 0;
  const wep = getWeapon();
  const arm = getArmor();
  const mhp = maxHpForLv(G.level), mmp = maxMpForLv(G.level);
  const effLabel = id => (WEAPON_EFFECTS.find(e => e.id === id) || WEAPON_EFFECTS[0]).label;
  const bufLabel = id => (ARMOR_BUFFS.find(b => b.id === id) || ARMOR_BUFFS[0]).label;
  const _hdrMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  const _hdrAtkPct = (_hdrMeal && _hdrMeal.buff && _hdrMeal.buff.atkPct) ? _hdrMeal.buff.atkPct : 0;
  const _hdrDefPct = (_hdrMeal && _hdrMeal.buff && _hdrMeal.buff.defPct) ? _hdrMeal.buff.defPct : 0;
  const _hdrIsRanged = (typeof isRangedWeapon === 'function') ? isRangedWeapon(wep) : (wep.style === 'staff' || wep.style === 'cannon');
  const _hdrMainAtk = Math.round(((_hdrIsRanged ? getPlayerRanged() : getPlayerMelee()) + (wep.atk || 0)) * (1 + _hdrAtkPct / 100));
  const _hdrTotalDef = Math.round(getPlayerDef() * (1 + _hdrDefPct / 100));
  const _hdrCritPct = Math.min(100, Math.round(((getClass().critBase || 0) * 100 + (wep.effect === 'crit' ? 12 : 0) + ((typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_lucky')) ? 15 : 0) + getAccBonus('critBonus') + ((_hdrMeal && _hdrMeal.buff && _hdrMeal.buff.critAdd) ? _hdrMeal.buff.critAdd * 100 : 0)) * 10) / 10);
  const _loHdr = (typeof ensureSkillLoadoutState === 'function') ? ensureSkillLoadoutState() : { learned: [], equipped: [] };
  const _maxEqSk = (typeof MAX_EQUIPPED_SKILLS !== 'undefined') ? MAX_EQUIPPED_SKILLS : 8;
  const _bagIcon = (k, s = 34) => (typeof window.uiIconHtml === 'function') ? window.uiIconHtml(k, s) : '';
  const _tabTitles = {
    status: '角色狀態一覽',
    items: '藥水與隨身道具',
    weapons: `武器裝備（${G.weapons.length}）`,
    armors: `防具與裝飾品（防具 ${G.armors.length}・飾品 ${G.accessories.length}）`,
    acc: `防具與裝飾品（飾品 3 格・${G.accessories.length}）`,
    skills: `技能調整（${_loHdr.equipped.length} / ${_maxEqSk}）`
  };
  const _potTotal = (G.items.hpPot || 0) + (G.items.mpPot || 0) + (G.items.hiHpPot || 0) + (G.items.hiMpPot || 0);
  const _isArmorSub = (activeTab === 'armors' || activeTab === 'acc');

  openModal(`
    <div class="modal-header">
      <h2 style="display:flex;align-items:center;gap:8px;">${_bagIcon('bag', 24)} 冒險者背包</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;" class="card-item">
      <canvas id="bagHeroPrev" width="64" height="96" style="width:52px;height:78px;image-rendering:pixelated;background:#161226;border:1px solid var(--border);border-radius:8px;flex-shrink:0;"></canvas>
      <div style="font-size:12px;line-height:1.5;flex:1;">
        <div><strong>${G.account.username}</strong>（${getClass().name} Lv.${G.level}）｜HP <strong style="color:#ff8a93">${G.hp}/${mhp}</strong>｜MP <strong style="color:#7cc0ff">${G.mp}/${mmp}</strong></div>
        <div>武器：<strong>${wep.name}</strong>（攻+${wep.atk}｜${elemById(wep.element).icon}${elemById(wep.element).name}）</div>
        <div>防具：<strong>${arm.name}</strong>（防+${arm.def}）｜總攻 <strong style="color:#ffe6a3;">${_hdrMainAtk}</strong>｜總防 <strong style="color:#9cf0c4;">${_hdrTotalDef}</strong>｜爆擊 <strong style="color:#ffdf6b;">${_hdrCritPct}%</strong></div>
      </div>
    </div>
    ${activeTab === 'hub' ? `
      <div class="npc-hub-grid" style="margin-top:6px;">
        <button class="npc-hub-card tone-blue" id="bTabStatus">
          ${_bagIcon('account', 34)}
          <span class="npc-hub-title">角色狀態</span>
          <span class="npc-hub-sub">攻防・爆擊・回血回魔總覽</span>
        </button>
        <button class="npc-hub-card tone-green" id="bTabItems">
          ${_bagIcon('alchemy', 34)}
          <span class="npc-hub-title">藥水道具</span>
          <span class="npc-hub-sub">藥水 ×${_potTotal}・口袋魔法・鑰匙</span>
        </button>
        <button class="npc-hub-card tone-red" id="bTabWep">
          ${_bagIcon('anvil', 34)}
          <span class="npc-hub-title">武器 (${G.weapons.length})</span>
          <span class="npc-hub-sub">切換・鎖定・整理武器</span>
        </button>
        <button class="npc-hub-card tone-blue" id="bTabArm">
          ${_bagIcon('shield', 34)}
          <span class="npc-hub-title">防具與飾品</span>
          <span class="npc-hub-sub">防具 (${G.armors.length})・裝飾品 3 格 (${G.accessories.length})</span>
        </button>
        <button class="npc-hub-card tone-void" id="bTabSkills">
          ${_bagIcon('magic', 34)}
          <span class="npc-hub-title">技能調整 (${_loHdr.equipped.length}/${_maxEqSk})</span>
          <span class="npc-hub-sub">裝備主動與被動技能・查看消耗與效果</span>
        </button>
        ${typeof openMealBagModal === 'function' ? `
        <button class="npc-hub-card tone-gold" id="bTabMeals">
          ${_bagIcon('restaurant', 34)}
          <span class="npc-hub-title">料理／戰前餐</span>
          <span class="npc-hub-sub">${_hdrMeal ? `生效中：${_hdrMeal.name}` : '食用料理與檢視增益'}</span>
        </button>` : ''}
      </div>
    ` : `
      <div class="npc-sub-bar">
        <button class="btn" id="bTabBack">← 返回背包</button>
        <div class="npc-sub-title">${_tabTitles[activeTab] || '背包內容'}</div>
      </div>
      ${_isArmorSub ? `
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <button type="button" class="btn ${activeTab === 'armors' ? 'btn-primary' : ''}" id="bSubArm" style="flex:1;padding:7px 10px;">🛡️ 防具裝備 (${G.armors.length})</button>
          <button type="button" class="btn ${activeTab === 'acc' ? 'btn-primary' : ''}" id="bSubAcc" style="flex:1;padding:7px 10px;">💍 裝飾品 3 格 (${G.accessories.length})</button>
        </div>
      ` : ''}
      <div id="bagContent" style="max-height:${activeTab==='status'||activeTab==='skills'?'min(50vh,410px)':'min(44vh,340px)'};overflow-y:auto;"></div>
    `}
  `);
  if ($('bTabMeals')) $('bTabMeals').onclick = () => { AudioSys.sfxClick(); openMealBagModal(); };

  const drawBagPrev = () => {
    const c = $('bagHeroPrev').getContext('2d');
    c.clearRect(0, 0, 64, 96);
    drawHeroSprite(c, 0, 0, 2, G.gender, G.classId, 0, null, null, 'down');
  };
  drawBagPrev();

  $('mClose').onclick = closeModal;
  if (activeTab === 'hub') {
    $('bTabStatus').onclick = () => { AudioSys.sfxClick(); openBagModal('status'); };
    $('bTabItems').onclick = () => { AudioSys.sfxClick(); openBagModal('items'); };
    $('bTabWep').onclick = () => { AudioSys.sfxClick(); openBagModal('weapons'); };
    $('bTabArm').onclick = () => { AudioSys.sfxClick(); openBagModal('armors'); };
    if ($('bTabSkills')) $('bTabSkills').onclick = () => { AudioSys.sfxClick(); openBagModal('skills'); };
    return;
  }
  $('bTabBack').onclick = () => { AudioSys.sfxClick(); openBagModal('hub'); };
  if ($('bSubArm')) $('bSubArm').onclick = () => { AudioSys.sfxClick(); openBagModal('armors'); };
  if ($('bSubAcc')) $('bSubAcc').onclick = () => { AudioSys.sfxClick(); openBagModal('acc'); };

  const body = $('bagContent');
  if (activeTab === 'status') {
    body.innerHTML = buildBagStatusPanelHtml();
  } else if (activeTab === 'skills') {
    const _lo = (typeof ensureSkillLoadoutState === 'function') ? ensureSkillLoadoutState() : { learned: [], equipped: [] };
    const _catLabel = { melee:'近戰', magic:'魔法', tech:'科技', support:'輔助', heal:'回復', passive:'被動' };
    const _catCol   = { melee:'#ff8f99', magic:'#8ac6ff', tech:'#5ce6ff', support:'#ffe066', heal:'#68f2b8', passive:'#d8b4fe' };
    const _eqSet = new Set(_lo.equipped);
    const _formatSkillCostBadge = (sk) => {
      if (sk.passive) return '<span style="color:#d8b4fe;">被動常駐</span>';
      const c = (typeof getSkillCost === 'function') ? getSkillCost(sk) : (sk.cost || 0);
      if (sk.costType === 'hp') return `<span style="color:#ff8f99;">消耗 ${c} HP（${Math.round((sk.costPct || 0) * 100)}%）</span>`;
      if (sk.costType === 'mp') return `<span style="color:#8ac6ff;">消耗 ${c} MP</span>`;
      return '<span style="color:#b8f0cf;">0 消耗</span>';
    };
    const _renderSkillCard = (id, isEquipped) => {
      const sk = SKILLS[id];
      if (!sk) return '';
      const powTxt = sk.power > 0 ? `｜威力 <strong style="color:#ffe6a3;">${sk.power}</strong>${sk.aoe ? '（全體）' : ''}` : '';
      const clsBlocked = (typeof canClassUseSkillCard === 'function' && !canClassUseSkillCard(G.classId, id));
      return `
        <div class="card-item" style="padding:8px 10px;border-color:${isEquipped ? '#e0b04a' : '#5a4322'};display:flex;justify-content:space-between;align-items:center;gap:8px;opacity:${clsBlocked ? 0.55 : 1};">
          <div style="flex:1;min-width:0;line-height:1.45;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <strong style="color:${isEquipped ? '#ffe6a3' : '#f2e8d5'};font-size:13px;">${sk.name}</strong>
              <span class="badge" style="color:${_catCol[sk.cat] || '#fff'};font-size:10px;">${_catLabel[sk.cat] || ''}</span>
              ${sk.isCard ? '<span class="badge" style="background:#3a2457;color:#e5c3ff;font-size:9.5px;">技能卡</span>' : ''}
            </div>
            <div style="font-size:11px;margin-top:2px;">${_formatSkillCostBadge(sk)}${powTxt}</div>
            <div style="font-size:11px;color:#cbbba0;margin-top:2px;">效果：${sk.effect || '無'}</div>
          </div>
          <div style="flex-shrink:0;">
            ${isEquipped
              ? `<button type="button" class="btn btn-danger sk-unequip-btn" data-id="${id}" style="padding:5px 10px;font-size:11.5px;">卸下</button>`
              : clsBlocked
                ? `<button type="button" class="btn" disabled style="padding:5px 9px;font-size:11px;">職業不符</button>`
                : `<button type="button" class="btn btn-green sk-equip-btn" data-id="${id}" style="padding:5px 10px;font-size:11.5px;">裝備</button>`}
          </div>
        </div>`;
    };
    const _eqCards = _lo.equipped.map(id => _renderSkillCard(id, true)).join('');
    const _unEqIds = _lo.learned.filter(id => !_eqSet.has(id) && SKILLS[id]);
    const _libCards = _unEqIds.length ? _unEqIds.map(id => _renderSkillCard(id, false)).join('')
      : '<div style="font-size:12px;color:#b9a98d;padding:6px 0;">所有已習得的技能都已裝備。</div>';
    body.innerHTML = `
      <div style="font-size:11.5px;color:#cbbba0;margin-bottom:8px;">
        普通攻擊固定可用（不佔 8 格）；以下顯示已套用裝備與被動後的<strong>實際消耗與效果</strong>。
      </div>
      <div style="font-size:12.5px;font-weight:800;color:#ffe6a3;margin-bottom:5px;">⚔️ 目前攜帶中（${_lo.equipped.length} / ${_maxEqSk}）</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
        ${_eqCards || '<div style="font-size:12px;color:#b9a98d;">尚未裝備任何技能，請從下方技能庫選擇。</div>'}
      </div>
      <div style="font-size:12.5px;font-weight:800;color:#9cf0c4;margin-bottom:5px;">📚 已習得技能庫（點擊裝備）</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${_libCards}
      </div>
    `;
    body.querySelectorAll('.sk-unequip-btn').forEach(btn => btn.onclick = () => {
      const sid = btn.dataset.id;
      const lo = ensureSkillLoadoutState();
      G.equippedSkills = lo.equipped.filter(x => x !== sid);
      AudioSys.sfxClick(); persist();
      showToast(`已卸下技能「${(SKILLS[sid] || {}).name || sid}」`);
      openBagModal('skills', true);
    });
    body.querySelectorAll('.sk-equip-btn').forEach(btn => btn.onclick = () => {
      const sid = btn.dataset.id;
      const lo = ensureSkillLoadoutState();
      if (lo.equipped.length >= _maxEqSk) {
        AudioSys.sfxWrong();
        return showToast(`⚠️ 技能槽已滿（${_maxEqSk}/${_maxEqSk}），請先卸下 1 個舊技能再裝備！`);
      }
      if (!lo.equipped.includes(sid)) G.equippedSkills.push(sid);
      AudioSys.sfxClick(); persist();
      showToast(`✅ 已裝備技能「${(SKILLS[sid] || {}).name || sid}」`);
      openBagModal('skills', true);
    });
  } else if (activeTab === 'items') {
    body.innerHTML = `
      <div class="grid-2">
        <div class="card-item">
          <strong>❤️ 回復藥水（持有 ${G.items.hpPot||0}）</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">立即恢復 40% 最大 HP。</div>
          <button class="btn btn-green" id="btnUseHpBag" ${(G.items.hpPot||0)<=0 || G.hp>=mhp ? 'disabled' : ''}>飲用 (+40% HP)</button>
        </div>
        <div class="card-item">
          <strong>💙 魔力藥水（持有 ${G.items.mpPot||0}）</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">立即恢復 40% 最大 MP。</div>
          <button class="btn btn-primary" id="btnUseMpBag" ${(G.items.mpPot||0)<=0 || G.mp>=mmp ? 'disabled' : ''}>飲用 (+40% MP)</button>
        </div>
        <div class="card-item">
          <strong>💖 高級回復藥水（持有 ${G.items.hiHpPot||0}）</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">立即恢復 80% 最大 HP。</div>
          <button class="btn btn-green" id="btnUseHiHpBag" ${(G.items.hiHpPot||0)<=0 || G.hp>=mhp ? 'disabled' : ''}>飲用 (+80% HP)</button>
        </div>
        <div class="card-item">
          <strong>💎 高級魔力藥水（持有 ${G.items.hiMpPot||0}）</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">立即恢復 80% 最大 MP。</div>
          <button class="btn btn-primary" id="btnUseHiMpBag" ${(G.items.hiMpPot||0)<=0 || G.mp>=mmp ? 'disabled' : ''}>飲用 (+80% MP)</button>
        </div>
      </div>
      <div class="card-item" style="margin-top:8px;font-size:12px;">
        <strong>🧪 戰鬥強化道具：</strong>⚔️ 攻擊強化 ×${G.items.atkElixir||0}｜🛡️ 防禦強化 ×${G.items.defElixir||0}（於戰鬥「道具」中使用）<br>
        <strong>🪄 口袋魔法（單體）：</strong>💧水×${G.items.pocketWater||0}｜🔥火×${G.items.pocketFire||0}｜🌿草×${G.items.pocketGrass||0}｜✨光×${G.items.pocketLight||0}｜🌑暗×${G.items.pocketDark||0}<br>
        <strong>✨ 口袋魔法（全體）：</strong>💧水×${G.items.pocketAoeWater||0}｜🔥火×${G.items.pocketAoeFire||0}｜🌿草×${G.items.pocketAoeGrass||0}｜✨光×${G.items.pocketAoeLight||0}｜🌑暗×${G.items.pocketAoeDark||0}<br>
        <span style="color:#ffe49e;display:inline-block;margin-top:4px;">🔑 <strong>迷宮小鑰匙 ×${G.items.smallKey||0}</strong>（用於開啟迷宮中鎖上的鐵欄杆）｜📜 <strong>轉職憑證 ×${G.items.jobChanger||0}</strong>（可於角色轉職隨意更換職業）</span>
      </div>
      <div class="card-item" style="margin-top:8px;">
        <strong>✨ 各稀有度結晶碎片（可於商店兌換裝備）</strong>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:12px;">
          ${RARITIES.map(r => `<span style="color:${r.color};font-weight:700;display:inline-flex;align-items:center;gap:4px;">${shardIconHtml(r.id, 18)}${r.name}碎片：${G.shardsByRarity[r.id] || 0}</span>`).join('')}
        </div>
      </div>

    `;

    $('btnUseHpBag').onclick = () => {
      if ((G.items.hpPot||0) <= 0) return;
      G.items.hpPot--; const h = Math.round(mhp * 0.4); G.hp = Math.min(mhp, G.hp + h);
      AudioSys.sfxHeal(); persist(); showToast(`❤️ 回復 ${h} HP！`); openBagModal('items');
    };
    $('btnUseMpBag').onclick = () => {
      if ((G.items.mpPot||0) <= 0) return;
      G.items.mpPot--; const m = Math.round(mmp * 0.4); G.mp = Math.min(mmp, G.mp + m);
      AudioSys.sfxHeal(); persist(); showToast(`💙 回復 ${m} MP！`); openBagModal('items');
    };
    $('btnUseHiHpBag').onclick = () => {
      if ((G.items.hiHpPot||0) <= 0) return;
      G.items.hiHpPot--; const h = Math.round(mhp * 0.8); G.hp = Math.min(mhp, G.hp + h);
      AudioSys.sfxHeal(); persist(); showToast(`💖 大幅回復 ${h} HP！`); openBagModal('items');
    };
    $('btnUseHiMpBag').onclick = () => {
      if ((G.items.hiMpPot||0) <= 0) return;
      G.items.hiMpPot--; const m = Math.round(mmp * 0.8); G.mp = Math.min(mmp, G.mp + m);
      AudioSys.sfxHeal(); persist(); showToast(`💎 大幅回復 ${m} MP！`); openBagModal('items');
    };
  } else if (activeTab === 'weapons') {
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;border-color:var(--accent);background:#241c38;font-size:12px;line-height:1.5;">
        <div>🔨 <strong>背包專屬武器鍛造強化</strong>｜持有武器碎片：<strong style="color:#ffe066;font-size:14px;">${G.shards.weapon}</strong> 個</div>
        <div style="font-size:11px;color:var(--muted);">等比強化難度（普通2／精良4／稀有8／史詩16／傳說32，每階 ×1.5）；可勾選多把未裝備武器進行批量丟棄。</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center;">
          <button class="dg-btn" id="btnWepSelAll">☑️ 全選未裝備</button>
          <button class="dg-btn" id="btnWepSelCommon">☑️ 全選普通</button>
          <button class="dg-btn" id="btnWepBatchDrop" disabled style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">🗑️ 批量丟棄已選 (0)</button>
        </div>
      </div>
      <div class="grid-2">${G.weapons.map(w => {
      const rCol = rarityByName(w.rarity).color;
      const uLv = w.upgLv || 0;
      const uCost = getWeaponUpgradeCost(w);
      const uGain = getWeaponUpgradeGain(w);
      const blockReason = getWeaponEquipBlockReason(w);
      const canEq = !blockReason;
      const isEq = w.id === wep.id;
      const isLocked = !!w.locked;
      return `<div class="card-item ${isEq?'selected':''}" style="display:flex;gap:8px;align-items:flex-start;opacity:${canEq?1:0.72};${isLocked?'border-color:#f2c94c;':''}">
        ${(!isEq && !isLocked) ? `<input type="checkbox" class="bag-wep-chk" data-id="${w.id}" data-rar="${w.rarity}" style="width:18px;height:18px;margin-top:10px;accent-color:#ff6b78;cursor:pointer;flex-shrink:0;">` : ''}
        ${equipIconHtml(w, 'weapon', 40)}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:${rCol}">${isLocked?'🔒 ':''}${w.name}${uLv > 0 ? ` <span style="color:#ffe066;">+${uLv}</span>` : ''} <span class="badge">${weaponRangeLabel(w)}｜${w.rarity}｜Lv.${w.level}</span></div>
          <div style="font-size:11px;color:var(--muted);margin:3px 0;">攻+${w.atk}${!isEq ? equipCompareArrow(w.atk, wep.atk) : ''}｜${elemById(w.element).icon}${elemById(w.element).name}｜${effLabel(w.effect)}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            <button class="dg-btn bag-eq-wep" data-id="${w.id}" ${(isEq || !canEq)?'disabled':''}>${isEq?'✅ 裝備中':(!canEq?`🔒 ${blockReason}`:'裝備')}</button>
            <button class="dg-btn bag-upg-wep" data-id="${w.id}" ${(uLv >= 5 || G.shards.weapon < uCost) ? 'disabled' : ''} style="background:#263c52;border-color:#5dade2;color:#cfeaff;">${uLv >= 5 ? '✅ 已滿級 (+5)' : `🔨 鍛造強化 +${uGain}攻 (${uCost}碎片)`}</button>
            <button class="dg-btn bag-lock-wep" data-id="${w.id}" style="${isLocked?'background:#5c4318;border-color:#f2c94c;color:#fff2c2;':'background:#2c2538;border-color:#8a7ab8;color:#e6e0f5;'}">${isLocked?'🔒 已鎖定':'🔓 鎖定'}</button>
            ${!isEq ? `<button class="dg-btn bag-drop-wep" data-id="${w.id}" ${isLocked?'disabled':''} style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">${isLocked?'🔒 已鎖定':'🗑️ 丟棄'}</button>` : ''}
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('.bag-lock-wep').forEach(b => b.onclick = () => {
      const tw = G.weapons.find(x => x.id === b.dataset.id);
      if (!tw) return;
      tw.locked = !tw.locked;
      AudioSys.sfxClick(); persist();
      showToast(tw.locked ? `🔒 已鎖定武器「${tw.name}」（防止販賣與丟棄）` : `🔓 已解除鎖定「${tw.name}」`);
      openBagModal('weapons', true);
    });
    body.querySelectorAll('.bag-eq-wep').forEach(b => b.onclick = () => {
      const tw = G.weapons.find(x => x.id === b.dataset.id);
      const reason = getWeaponEquipBlockReason(tw);
      if (reason) return showToast(`🔒 無法裝備此武器（${reason}）！`);
      G.equippedWeaponId = b.dataset.id; AudioSys.sfxClick(); persist(); openBagModal('weapons');
    });
    body.querySelectorAll('.bag-drop-wep').forEach(b => b.onclick = () => {
      if (b.dataset.id === G.equippedWeaponId) return showToast('無法丟棄裝備中的武器！');
      const tw = G.weapons.find(x => x.id === b.dataset.id);
      if (!tw) return;
      if (tw.locked) return showToast('🔒 此武器已鎖定，請先解鎖後再丟棄！');
      confirmDiscardEquip({
        title: '確認丟棄武器',
        detailHtml: `確定要丟棄武器 <strong style="color:${rarityByName(tw.rarity).color};">「${tw.name}」</strong>（${tw.rarity}｜Lv.${tw.level}｜攻+${tw.atk}）嗎？`,
        returnTab: 'weapons',
        onConfirm: () => {
          G.weapons = G.weapons.filter(x => x.id !== tw.id);
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已丟棄「${tw.name}」（欲換金幣可至商店售出）`);
        }
      });
    });
    body.querySelectorAll('.bag-upg-wep').forEach(b => b.onclick = () => {
      const target = G.weapons.find(x => x.id === b.dataset.id);
      if (!target) return;
      const maxForgeLv = (typeof MAX_FORGE_LV !== 'undefined') ? MAX_FORGE_LV : 5;
      if ((target.upgLv || 0) >= maxForgeLv) return showToast(`✅ 「${target.name}」已達最高鍛造上限 (+${maxForgeLv})！`);
      const cost = getWeaponUpgradeCost(target);
      if (G.shards.weapon < cost) return showToast(`武器碎片不足（需要 ${cost} 個）！`);
      const gain = getWeaponUpgradeGain(target);
      G.shards.weapon -= cost;
      target.upgLv = Math.min(maxForgeLv, (target.upgLv || 0) + 1);
      target.atk += gain;
      AudioSys.sfxChest(); persist();
      showToast(`🔨 「${target.name}」強化至 +${target.upgLv}/${maxForgeLv}（攻擊力 +${gain}）！`);
      openBagModal('weapons', true);
    });
    const syncWepBatchBtn = () => {
      const chks = [...body.querySelectorAll('.bag-wep-chk:checked')];
      const b = $('btnWepBatchDrop');
      if (b) { b.disabled = chks.length === 0; b.textContent = `🗑️ 批量丟棄已選 (${chks.length})`; }
    };
    body.querySelectorAll('.bag-wep-chk').forEach(c => c.onchange = syncWepBatchBtn);
    if ($('btnWepSelAll')) $('btnWepSelAll').onclick = () => {
      const chks = [...body.querySelectorAll('.bag-wep-chk')];
      const allChecked = chks.length > 0 && chks.every(c => c.checked);
      chks.forEach(c => c.checked = !allChecked);
      syncWepBatchBtn();
    };
    if ($('btnWepSelCommon')) $('btnWepSelCommon').onclick = () => {
      body.querySelectorAll('.bag-wep-chk').forEach(c => { c.checked = (c.dataset.rar === '普通'); });
      syncWepBatchBtn();
    };
    if ($('btnWepBatchDrop')) $('btnWepBatchDrop').onclick = () => {
      const ids = [...body.querySelectorAll('.bag-wep-chk:checked')].map(c => c.dataset.id).filter(id => {
        const w = G.weapons.find(x => x.id === id);
        return w && id !== G.equippedWeaponId && !w.locked;
      });
      if (!ids.length) return;
      const targets = G.weapons.filter(w => ids.includes(w.id));
      const preview = targets.slice(0, 6).map(w => `・${w.name}（${w.rarity}）`).join('<br>') + (targets.length > 6 ? `<br>…等共 ${targets.length} 把` : '');
      confirmDiscardEquip({
        title: `確認批量丟棄 ${ids.length} 把武器`,
        detailHtml: `確定要丟棄以下 <strong>${ids.length}</strong> 把武器嗎？<div style="font-size:12px;margin-top:6px;color:#ffd0d5;">${preview}</div>`,
        returnTab: 'weapons',
        onConfirm: () => {
          G.weapons = G.weapons.filter(w => !ids.includes(w.id));
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已批量丟棄 ${ids.length} 把武器！`);
        }
      });
    };
  } else if (activeTab === 'armors') {
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button class="dg-btn" id="btnArmSelAll">☑️ 全選未穿著</button>
        <button class="dg-btn" id="btnArmBatchDrop" disabled style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">🗑️ 批量丟棄已選 (0)</button>
      </div>
      <div class="grid-2">${G.armors.map(a => {
      const rCol = rarityByName(a.rarity).color;
      const isEq = a.id === arm.id;
      const isLocked = !!a.locked;
      return `<div class="card-item ${isEq?'selected':''}" style="display:flex;gap:8px;align-items:flex-start;${isLocked?'border-color:#f2c94c;':''}">
        ${(!isEq && !isLocked) ? `<input type="checkbox" class="bag-arm-chk" data-id="${a.id}" style="width:18px;height:18px;margin-top:10px;accent-color:#ff6b78;cursor:pointer;flex-shrink:0;">` : ''}
        ${equipIconHtml(a, 'armor', 40)}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:${rCol}">${isLocked?'🔒 ':''}${a.name} <span class="badge">${a.rarity}</span></div>
          <div style="font-size:11px;color:var(--muted);margin:3px 0;">防+${a.def}${!isEq ? equipCompareArrow(a.def, arm.def) : ''}｜${bufLabel(a.defBuff)}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="dg-btn bag-eq-arm" data-id="${a.id}" ${isEq?'disabled':''}>${isEq?'✅ 穿著中':'換穿'}</button>
            <button class="dg-btn bag-lock-arm" data-id="${a.id}" style="${isLocked?'background:#5c4318;border-color:#f2c94c;color:#fff2c2;':'background:#2c2538;border-color:#8a7ab8;color:#e6e0f5;'}">${isLocked?'🔒 已鎖定':'🔓 鎖定'}</button>
            ${!isEq ? `<button class="dg-btn bag-drop-arm" data-id="${a.id}" ${isLocked?'disabled':''} style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">${isLocked?'🔒 已鎖定':'🗑️ 丟棄'}</button>` : ''}
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('.bag-lock-arm').forEach(b => b.onclick = () => {
      const ta = G.armors.find(x => x.id === b.dataset.id);
      if (!ta) return;
      ta.locked = !ta.locked;
      AudioSys.sfxClick(); persist();
      showToast(ta.locked ? `🔒 已鎖定防具「${ta.name}」（防止販賣與丟棄）` : `🔓 已解除鎖定「${ta.name}」`);
      openBagModal('armors', true);
    });
    const syncArmBatchBtn = () => {
      const chks = [...body.querySelectorAll('.bag-arm-chk:checked')];
      const b = $('btnArmBatchDrop');
      if (b) { b.disabled = chks.length === 0; b.textContent = `🗑️ 批量丟棄已選 (${chks.length})`; }
    };
    body.querySelectorAll('.bag-arm-chk').forEach(c => c.onchange = syncArmBatchBtn);
    if ($('btnArmSelAll')) $('btnArmSelAll').onclick = () => {
      const chks = [...body.querySelectorAll('.bag-arm-chk')];
      const allChecked = chks.length > 0 && chks.every(c => c.checked);
      chks.forEach(c => c.checked = !allChecked);
      syncArmBatchBtn();
    };
    if ($('btnArmBatchDrop')) $('btnArmBatchDrop').onclick = () => {
      const ids = [...body.querySelectorAll('.bag-arm-chk:checked')].map(c => c.dataset.id).filter(id => {
        const a = G.armors.find(x => x.id === id);
        return a && id !== G.equippedArmorId && !a.locked;
      });
      if (!ids.length) return;
      const targets = G.armors.filter(a => ids.includes(a.id));
      const preview = targets.slice(0, 6).map(a => `・${a.name}（${a.rarity}）`).join('<br>') + (targets.length > 6 ? `<br>…等共 ${targets.length} 件` : '');
      confirmDiscardEquip({
        title: `確認批量丟棄 ${ids.length} 件防具`,
        detailHtml: `確定要丟棄以下 <strong>${ids.length}</strong> 件防具嗎？<div style="font-size:12px;margin-top:6px;color:#ffd0d5;">${preview}</div>`,
        returnTab: 'armors',
        onConfirm: () => {
          G.armors = G.armors.filter(a => !ids.includes(a.id));
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已批量丟棄 ${ids.length} 件防具！`);
        }
      });
    };
    body.querySelectorAll('.bag-eq-arm').forEach(b => b.onclick = () => {
      G.equippedArmorId = b.dataset.id; AudioSys.sfxClick(); persist(); openBagModal('armors');
    });
    body.querySelectorAll('.bag-drop-arm').forEach(b => b.onclick = () => {
      if (b.dataset.id === G.equippedArmorId) return showToast('無法丟棄穿著中的防具！');
      const ta = G.armors.find(x => x.id === b.dataset.id);
      if (!ta) return;
      if (ta.locked) return showToast('🔒 此防具已鎖定，請先解鎖後再丟棄！');
      confirmDiscardEquip({
        title: '確認丟棄防具',
        detailHtml: `確定要丟棄防具 <strong style="color:${rarityByName(ta.rarity).color};">「${ta.name}」</strong>（${ta.rarity}｜防+${ta.def}）嗎？`,
        returnTab: 'armors',
        onConfirm: () => {
          G.armors = G.armors.filter(x => x.id !== ta.id);
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已丟棄「${ta.name}」`);
        }
      });
    });
  } else if (activeTab === 'acc') {
    let pickedAccId = window._pickedAccId || null;
    if (pickedAccId && !G.accessories.find(x => x.id === pickedAccId)) pickedAccId = null;
    const pickedObj = G.accessories.find(x => x.id === pickedAccId);

    const hintHtml = pickedObj
      ? `<div class="card-item selected" style="margin-bottom:8px;border-color:#56c2a5;background:#1d3b32;font-size:12px;">
          ✨ 已選取 <strong>${pickedObj.name}</strong> — 請直接<strong>點擊上方「飾品格 1 / 2 / 3」</strong>完成裝備！
        </div>`
      : `<div style="font-size:11px;color:var(--muted);margin-bottom:6px;">💡 操作方式：先點擊下方想穿戴的裝飾品，再點擊上方任一飾品欄位即可裝備（直接點已裝備欄位可卸下）。</div>`;

    const slotsHtml = [0,1,2].map(si => {
      const aid = G.equippedAccessories[si];
      const a = G.accessories.find(x => x.id === aid);
      const pulseStyle = pickedObj ? 'border:2px dashed #56c2a5;cursor:pointer;' : 'cursor:pointer;';
      return `<div class="card-item acc-slot-card ${a?'selected':''}" data-slot="${si}" style="${pulseStyle}">
        <div style="font-size:11px;color:var(--accent);font-weight:700;display:flex;justify-content:space-between;">
          <span>💍 飾品格 ${si + 1}</span>
          ${pickedObj ? '<span style="color:#7ef2c8;">點此放入</span>' : (a ? '<span style="color:#ff9aa2;">點此卸下</span>' : '')}
        </div>
        ${a ? `<div style="font-weight:700;color:${rarityByName(a.rarity).color};margin-top:2px;">${a.name} (${a.rarity})</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px;">${a.affixes.map(f=>`${f.label}+${f.val}${f.unit}`).join('、')}</div>`
          : `<div style="font-size:11px;color:var(--muted);margin-top:6px;">空欄位</div>`}
      </div>`;
    }).join('');

    const listHtml = G.accessories.length === 0
      ? `<div class="card-item" style="margin-top:8px;color:var(--muted);">尚未獲得裝飾品。開啟地下城寶箱並答題升級即可隨機取得帶詞條的裝飾品！</div>`
      : `<div class="card-item" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button class="dg-btn" id="btnAccSelAll">☑️ 全選未裝備</button>
          <button class="dg-btn" id="btnAccSelCommon">☑️ 全選普通</button>
          <button class="dg-btn" id="btnAccBatchDrop" disabled style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">🗑️ 批量丟棄已選 (0)</button>
        </div>
        <div class="grid-2" style="margin-top:8px;">${G.accessories.map(a => {
          const eqIdx = G.equippedAccessories.indexOf(a.id);
          const isPicked = a.id === pickedAccId;
          const isLocked = !!a.locked;
          return `<div class="card-item acc-pick-card ${isPicked?'selected':''}" data-id="${a.id}" style="cursor:pointer;${isPicked?'border:2px solid #56c2a5;background:#263d3a;':(isLocked?'border-color:#f2c94c;':'')}">
            <div style="font-weight:700;color:${rarityByName(a.rarity).color};display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="display:flex;align-items:center;gap:5px;">
                ${(eqIdx < 0 && !isLocked) ? `<input type="checkbox" class="bag-acc-chk" data-id="${a.id}" data-rar="${a.rarity}" style="width:17px;height:17px;accent-color:#ff6b78;cursor:pointer;flex-shrink:0;">` : ''}
                <span>${isLocked?'🔒 ':''}${a.name} <span class="badge">${a.rarity}</span></span>
              </span>
              ${eqIdx >= 0 ? `<span class="badge" style="background:#1f5c47;color:#a7f3dc;">格${eqIdx+1}裝備中</span>` : (isPicked ? '<span class="badge" style="background:#d99626;color:#171224;">已選取</span>' : '')}
            </div>
            <div style="font-size:11px;color:var(--muted);margin-top:4px;">${a.affixes.map(f=>`${f.label}+${f.val}${f.unit}`).join('｜')}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
              <button class="dg-btn bag-lock-acc" data-id="${a.id}" style="font-size:10px;padding:3px 7px;${isLocked?'background:#5c4318;border-color:#f2c94c;color:#fff2c2;':'background:#2c2538;border-color:#8a7ab8;color:#e6e0f5;'}">${isLocked?'🔒 已鎖定':'🔓 鎖定'}</button>
              ${eqIdx < 0 ? `<button class="dg-btn bag-drop-acc" data-id="${a.id}" ${isLocked?'disabled':''} style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;font-size:10px;padding:3px 7px;">${isLocked?'🔒 已鎖定':'🗑️ 丟棄'}</button>` : ''}
            </div>
          </div>`;
        }).join('')}</div>`;

    body.innerHTML = `${hintHtml}<div class="grid-3">${slotsHtml}</div>${listHtml}`;
    body.querySelectorAll('.bag-lock-acc').forEach(btn => btn.onclick = (e) => {
      e.stopPropagation();
      const ta = G.accessories.find(x => x.id === btn.dataset.id);
      if (!ta) return;
      ta.locked = !ta.locked;
      AudioSys.sfxClick(); persist();
      showToast(ta.locked ? `🔒 已鎖定裝飾品「${ta.name}」（防止販賣與丟棄）` : `🔓 已解除鎖定「${ta.name}」`);
      openBagModal('acc', true);
    });

    const syncAccBatchBtn = () => {
      const chks = [...body.querySelectorAll('.bag-acc-chk:checked')];
      const b = $('btnAccBatchDrop');
      if (b) { b.disabled = chks.length === 0; b.textContent = `🗑️ 批量丟棄已選 (${chks.length})`; }
    };
    body.querySelectorAll('.bag-acc-chk').forEach(c => {
      c.onclick = (e) => e.stopPropagation();
      c.onchange = syncAccBatchBtn;
    });
    if ($('btnAccSelAll')) $('btnAccSelAll').onclick = () => {
      const chks = [...body.querySelectorAll('.bag-acc-chk')];
      const allChecked = chks.length > 0 && chks.every(c => c.checked);
      chks.forEach(c => c.checked = !allChecked);
      syncAccBatchBtn();
    };
    if ($('btnAccSelCommon')) $('btnAccSelCommon').onclick = () => {
      body.querySelectorAll('.bag-acc-chk').forEach(c => { c.checked = (c.dataset.rar === '普通'); });
      syncAccBatchBtn();
    };
    if ($('btnAccBatchDrop')) $('btnAccBatchDrop').onclick = () => {
      const ids = [...body.querySelectorAll('.bag-acc-chk:checked')].map(c => c.dataset.id).filter(id => {
        const a = G.accessories.find(x => x.id === id);
        return a && !G.equippedAccessories.includes(id) && !a.locked;
      });
      if (!ids.length) return;
      const targets = G.accessories.filter(a => ids.includes(a.id));
      const preview = targets.slice(0, 6).map(a => `・${a.name}（${a.rarity}）`).join('<br>') + (targets.length > 6 ? `<br>…等共 ${targets.length} 件` : '');
      confirmDiscardEquip({
        title: `確認批量丟棄 ${ids.length} 件裝飾品`,
        detailHtml: `確定要丟棄以下 <strong>${ids.length}</strong> 件裝飾品嗎？<div style="font-size:12px;margin-top:6px;color:#ffd0d5;">${preview}</div>`,
        returnTab: 'acc',
        onConfirm: () => {
          G.accessories = G.accessories.filter(a => !ids.includes(a.id));
          if (ids.includes(window._pickedAccId)) window._pickedAccId = null;
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已批量丟棄 ${ids.length} 件裝飾品！`);
        }
      });
    };
    body.querySelectorAll('.bag-drop-acc').forEach(btn => btn.onclick = (e) => {
      e.stopPropagation();
      const aid = btn.dataset.id;
      if (G.equippedAccessories.includes(aid)) return showToast('請先卸下裝飾品再丟棄！');
      const ta = G.accessories.find(x => x.id === aid);
      if (!ta) return;
      if (ta.locked) return showToast('🔒 此裝飾品已鎖定，請先解鎖後再丟棄！');
      const affStr = (ta.affixes || []).map(f => `${f.label}+${f.val}${f.unit}`).join('｜');
      confirmDiscardEquip({
        title: '確認丟棄裝飾品',
        detailHtml: `確定要丟棄裝飾品 <strong style="color:${rarityByName(ta.rarity).color};">「${ta.name}」</strong>（${ta.rarity}）嗎？${affStr ? `<div style="font-size:11px;margin-top:4px;color:#f5effa;">詞條：${affStr}</div>` : ''}`,
        returnTab: 'acc',
        onConfirm: () => {
          G.accessories = G.accessories.filter(x => x.id !== aid);
          if (window._pickedAccId === aid) window._pickedAccId = null;
          AudioSys.sfxClick(); persist();
          showToast(`🗑️ 已丟棄「${ta.name}」（欲換金幣可至商店售出）`);
        }
      });
    });
    body.querySelectorAll('.acc-pick-card').forEach(el => el.onclick = () => {
      window._pickedAccId = (window._pickedAccId === el.dataset.id) ? null : el.dataset.id;
      AudioSys.sfxClick();
      openBagModal('acc');
    });
    body.querySelectorAll('.acc-slot-card').forEach(el => el.onclick = () => {
      const si = Number(el.dataset.slot);
      if (window._pickedAccId) {
        // Remove from any other slot first so no duplicates
        G.equippedAccessories = G.equippedAccessories.map(x => x === window._pickedAccId ? null : x);
        G.equippedAccessories[si] = window._pickedAccId;
        window._pickedAccId = null;
        AudioSys.sfxChest();
        persist();
        showToast(`💍 已裝備至飾品格 ${si + 1}！`);
        openBagModal('acc');
      } else if (G.equippedAccessories[si]) {
        G.equippedAccessories[si] = null;
        G.hp = Math.min(G.hp, maxHpForLv(G.level)); G.mp = Math.min(G.mp, maxMpForLv(G.level));
        AudioSys.sfxClick();
        persist();
        showToast(`已卸下飾品格 ${si + 1} 的裝飾品`);
        openBagModal('acc');
      }
    });
  }
  if (preserveScroll) {
    if ($('bagContent')) $('bagContent').scrollTop = prevBodyScroll;
    if ($('modalCard')) $('modalCard').scrollTop = prevCardScroll;
  }
}

function canUseShop() {
  return MODE === 'world' || MODE === 'town' || (MODE === 'dungeon' && DG && DG.floor === 1);
}

function openBlacksmithShopModal(tab = 'weapons') {
  return openShopModal(tab, 'blacksmith');
}

function openGuildGachaModal() {
  return openShopModal('gacha', 'guild');
}

/* Separated Venue Shop Engine:
   - venue === 'general':    蜜莉亞雜貨鋪（僅藥水／道具，無隨從召喚與武器防具買賣）
   - venue === 'blacksmith': 布隆鐵匠鋪（武器購買、武器碎片抽卡、防具購買、裝備售出）
   - venue === 'guild':      公會隨從召喚所（獨立介面，僅負責隨從召喚） */
function openShopModal(tab = 'potions', venue = 'general') {
  // 確保舊呼叫不會誤導流至蜜莉亞雜貨鋪
  if (venue === 'general') {
    if (tab === 'gacha') return openGuildGachaModal();
    if (tab === 'weapons' || tab === 'armors' || tab === 'wepGacha' || tab === 'sell' || tab === 'calamity') {
      return openBlacksmithShopModal(tab);
    }
    tab = 'potions';
  }
  if (venue === 'general' && !canUseShop()) {
    return showToast('🏪 雜貨鋪僅限於「大地圖」或「地下城 1F」使用！');
  }
  const effLabel = id => (WEAPON_EFFECTS.find(e => e.id === id) || WEAPON_EFFECTS[0]).label;
  const bufLabel = id => (ARMOR_BUFFS.find(b => b.id === id) || ARMOR_BUFFS[0]).label;

  let headerTitle = '⚙️ 蜜莉亞的蒸氣工坊雜貨鋪';
  const miliaDgQuote = (MODE === 'dungeon' && DG && DG.dungeon && typeof getDungeonMiliaEntry === 'function')
    ? `「${getDungeonMiliaEntry(DG.dungeon.id).text}」`
    : '「歡迎光臨蜜莉亞的雜貨鋪♪ 這裡專賣冒險藥水與戰鬥強化道具喔！」';
  let bannerHtml = `
    <img src="${SHOPKEEPER_IMG}" alt="商店老闆娘蜜莉亞" style="width:70px;height:70px;border-radius:10px;border:2px solid var(--accent);object-fit:cover;flex-shrink:0;">
    <div style="font-size:12px;line-height:1.5;">
      <div style="font-weight:700;color:#ffe08a;font-size:13px;">🔔 商店老闆娘・蜜莉亞</div>
      <div style="color:#f5effa;margin-top:2px;">${miliaDgQuote}</div>
    </div>`;
  let subNavHtml = '';

  if (venue === 'blacksmith') {
    headerTitle = '⚒️ 蒸氣打鐵舖 — 武器・防具鍛造與收購';
    bannerHtml = `
      <div style="width:52px;height:52px;border-radius:10px;border:2px solid #d47a5e;background:#3b1e16;display:flex;align-items:center;justify-content:center;font-size:28px;flex-shrink:0;">⚒️</div>
      <div style="font-size:12px;line-height:1.5;">
        <div style="font-weight:700;color:#ffd8a8;font-size:13px;">鐵匠・布隆</div>
        <div style="color:#f5effa;margin-top:2px;">「武器、防具的買賣、碎片抽卡與收購都在我這搞定！需要強化當前武器也可以回鐵匠鋪主頁。」</div>
      </div>`;
    subNavHtml = `
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;align-items:center;">
        <button class="btn" id="sBtnBackSmith" style="padding:5px 10px;font-size:12px;">← 返回鐵匠鋪</button>
        <button class="skill-tab ${tab==='weapons'?'active':''}" id="sTabWep">⚔️ 武器購買</button>
        <button class="skill-tab ${tab==='wepGacha'?'active':''}" id="sTabWepGacha">🎲 武器碎片抽卡</button>
        <button class="skill-tab ${tab==='armors'?'active':''}" id="sTabArm">🛡️ 防具購買</button>
        ${(typeof hasUnlockedCalamityForge === 'function' && hasUnlockedCalamityForge()) ? `<button class="skill-tab ${tab==='calamity'?'active':''}" id="sTabCal" style="${tab==='calamity'?'':'border-color:#a855f7;color:#f5d0fe;'}">☠️ 殺手限定</button>` : ''}
        <button class="skill-tab ${tab==='sell'?'active':''}" id="sTabSell">💰 裝備售出</button>
      </div>`;
  } else if (venue === 'guild') {
    headerTitle = '🌟 冒險者公會 — 星界隨從召喚所';
    bannerHtml = `
      <div style="width:52px;height:52px;border-radius:10px;border:2px solid #82d0f5;background:#16293d;display:flex;align-items:center;justify-content:center;font-size:28px;flex-shrink:0;">🌟</div>
      <div style="font-size:12px;line-height:1.5;">
        <div style="font-weight:700;color:#a8e1ff;font-size:13px;">接待員・艾莉（公會隨從召喚所）</div>
        <div style="color:#f5effa;margin-top:2px;">「歡迎來到公會獨立的星界召喚所！可使用每日免費額度、召喚券或金幣招募夥伴。」</div>
      </div>`;
    subNavHtml = `
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;align-items:center;">
        <button class="btn" id="sBtnBackGuild" style="padding:5px 10px;font-size:12px;">← 返回公會</button>
      </div>`;
  }

  openModal(`
    <div class="modal-header">
      <h2>${headerTitle}</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="card-item" style="display:flex;align-items:center;gap:12px;margin-bottom:8px;border-color:var(--accent);background:#2e1d13;">
      ${bannerHtml}
    </div>
    <div class="card-item" style="margin-bottom:8px;font-size:12px;">
      <svg viewBox="0 0 16 16" width="15" height="15" style="vertical-align:-2px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg> 金幣：<strong>${G.gold}</strong>｜${RARITIES.map(r => `<span style="color:${r.color};display:inline-flex;align-items:center;gap:2px;">${shardIconHtml(r.id, 15)}${r.name}:${G.shardsByRarity[r.id]||0}</span>`).join(' ')}
    </div>
    ${subNavHtml}
    <div id="shopBody" style="max-height:260px;overflow-y:auto;"></div>
  `);
  $('mClose').onclick = closeModal;
  if ($('sBtnBackSmith')) $('sBtnBackSmith').onclick = () => { closeModal(); if (typeof openBlacksmithModal === 'function') openBlacksmithModal(TOWN_NPCS.find(n => n.id === 'npc_smith')); };
  if ($('sBtnBackGuild')) $('sBtnBackGuild').onclick = () => { closeModal(); if (typeof openGuildModal === 'function') openGuildModal(TOWN_NPCS.find(n => n.id === 'npc_guild')); };
  if ($('sTabWep')) $('sTabWep').onclick = () => openBlacksmithShopModal('weapons');
  if ($('sTabWepGacha')) $('sTabWepGacha').onclick = () => openBlacksmithShopModal('wepGacha');
  if ($('sTabArm')) $('sTabArm').onclick = () => openBlacksmithShopModal('armors');
  if ($('sTabCal')) $('sTabCal').onclick = () => openBlacksmithShopModal('calamity');
  if ($('sTabSell')) $('sTabSell').onclick = () => openBlacksmithShopModal('sell');

  const body = $('shopBody');
  if (tab === 'hub') {
    return openShopModal('potions', 'general');
  } else if (tab === 'sell') {
    const sellWeps = G.weapons.filter(w => w.id !== G.equippedWeaponId && !w.locked);
    const sellArms = G.armors.filter(a => a.id !== G.equippedArmorId && !a.locked);
    const sellAccs = G.accessories.filter(a => !G.equippedAccessories.includes(a.id) && !a.locked);
    const lockedCount = G.weapons.filter(w => w.locked).length + G.armors.filter(a => a.locked).length + G.accessories.filter(a => a.locked).length;
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;border-color:#d47a5e;font-size:12px;">
        <div>💰 <strong>布隆鐵匠鋪・批量裝備收購</strong>（等差收購價：普通 20｜精良 40｜稀有 60｜史詩 80｜傳說 100 金幣）</div>
        ${lockedCount > 0 ? `<div style="font-size:11px;color:#ffe08a;margin-top:3px;">🔒 目前有 <strong>${lockedCount}</strong> 件已鎖定裝備（已自動排除，請先至背包解鎖後才可販售）。</div>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center;">
          <button class="dg-btn" id="btnSellSelAll">☑️ 全選全部</button>
          <button class="dg-btn" id="btnSellSelCommon">☑️ 全選普通</button>
          <button class="dg-btn" id="btnBatchSellExec" disabled style="background:#5c4318;border-color:var(--accent);color:#ffe6a3;">💰 批量售出已選 (0件｜+0金幣)</button>
        </div>
      </div>
      <div style="font-weight:700;font-size:12px;color:#ffe08a;margin:6px 0;">⚔️ 可售出武器 (${sellWeps.length})</div>
      ${sellWeps.length === 0 ? '<div class="card-item" style="font-size:11px;color:var(--muted);">沒有未裝備的武器可售出。</div>' : `<div class="grid-2">${sellWeps.map(w => {
        const price = getWeaponSellPrice(w);
        const rCol = rarityByName(w.rarity).color;
        return `<div class="card-item" style="display:flex;gap:8px;align-items:center;">
          <input type="checkbox" class="sell-batch-chk" data-kind="wep" data-id="${w.id}" data-price="${price}" data-rar="${w.rarity}" style="width:18px;height:18px;accent-color:#f2b749;cursor:pointer;flex-shrink:0;">
          ${equipIconHtml(w, 'weapon', 34)}
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;color:${rCol};font-size:12px;">${w.name}${w.upgLv>0?` +${w.upgLv}`:''} <span class="badge">${w.rarity}</span></div>
            <div style="font-size:10px;color:var(--muted);">Lv.${w.level}｜攻+${w.atk}｜${weaponRangeLabel(w)}</div>
            <button class="dg-btn sell-wep-btn" data-id="${w.id}" style="margin-top:4px;background:#5c4318;border-color:var(--accent);color:#ffe6a3;">售出 +${price}</button>
          </div>
        </div>`;
      }).join('')}</div>`}
      <div style="font-weight:700;font-size:12px;color:#ffe08a;margin:10px 0 6px;">🛡️ 可售出防具 (${sellArms.length})</div>
      ${sellArms.length === 0 ? '<div class="card-item" style="font-size:11px;color:var(--muted);">沒有未穿著的防具可售出。</div>' : `<div class="grid-2">${sellArms.map(a => {
        const price = getArmorSellPrice(a);
        const rCol = rarityByName(a.rarity).color;
        return `<div class="card-item" style="display:flex;gap:8px;align-items:center;">
          <input type="checkbox" class="sell-batch-chk" data-kind="arm" data-id="${a.id}" data-price="${price}" data-rar="${a.rarity}" style="width:18px;height:18px;accent-color:#f2b749;cursor:pointer;flex-shrink:0;">
          ${equipIconHtml(a, 'armor', 36)}
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;color:${rCol};font-size:12px;">${a.name} <span class="badge">${a.rarity}</span></div>
            <div style="font-size:10px;color:var(--muted);">防+${a.def}</div>
            <button class="dg-btn sell-arm-btn" data-id="${a.id}" style="margin-top:4px;background:#5c4318;border-color:var(--accent);color:#ffe6a3;">售出 +${price}</button>
          </div>
        </div>`;
      }).join('')}</div>`}
      <div style="font-weight:700;font-size:12px;color:#ffe08a;margin:10px 0 6px;">💍 可售出裝飾品 (${sellAccs.length})</div>
      ${sellAccs.length === 0 ? '<div class="card-item" style="font-size:11px;color:var(--muted);">沒有未裝備的裝飾品可售出。</div>' : `<div class="grid-2">${sellAccs.map(a => {
        const price = getAccSellPrice(a);
        const rCol = rarityByName(a.rarity).color;
        return `<div class="card-item" style="display:flex;gap:8px;align-items:center;">
          <input type="checkbox" class="sell-batch-chk" data-kind="acc" data-id="${a.id}" data-price="${price}" data-rar="${a.rarity}" style="width:18px;height:18px;accent-color:#f2b749;cursor:pointer;flex-shrink:0;">
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;color:${rCol};font-size:12px;">${a.name} <span class="badge">${a.rarity}</span></div>
            <div style="font-size:10px;color:var(--muted);margin:3px 0;">${a.affixes.map(f=>`${f.label}+${f.val}${f.unit}`).join('｜')}</div>
            <button class="dg-btn sell-acc-btn" data-id="${a.id}" style="background:#5c4318;border-color:var(--accent);color:#ffe6a3;">售出 +${price}</button>
          </div>
        </div>`;
      }).join('')}</div>`}
    `;
    const syncSellBatchBtn = () => {
      const chks = [...body.querySelectorAll('.sell-batch-chk:checked')];
      const total = chks.reduce((s, c) => s + Number(c.dataset.price || 0), 0);
      const b = $('btnBatchSellExec');
      if (b) { b.disabled = chks.length === 0; b.textContent = `💰 批量售出已選 (${chks.length}件｜+${total}金幣)`; }
    };
    body.querySelectorAll('.sell-batch-chk').forEach(c => c.onchange = syncSellBatchBtn);
    if ($('btnSellSelAll')) $('btnSellSelAll').onclick = () => {
      const chks = [...body.querySelectorAll('.sell-batch-chk')];
      const allChecked = chks.length > 0 && chks.every(c => c.checked);
      chks.forEach(c => c.checked = !allChecked);
      syncSellBatchBtn();
    };
    if ($('btnSellSelCommon')) $('btnSellSelCommon').onclick = () => {
      body.querySelectorAll('.sell-batch-chk').forEach(c => { c.checked = (c.dataset.rar === '普通'); });
      syncSellBatchBtn();
    };
    if ($('btnBatchSellExec')) $('btnBatchSellExec').onclick = () => {
      const chks = [...body.querySelectorAll('.sell-batch-chk:checked')];
      if (!chks.length) return;
      const wepIds = new Set(), armIds = new Set(), accIds = new Set();
      let earned = 0, soldCnt = 0;
      chks.forEach(c => {
        const id = c.dataset.id, k = c.dataset.kind;
        if (k === 'wep') {
          const w = G.weapons.find(x => x.id === id);
          if (w && id !== G.equippedWeaponId && !w.locked) { wepIds.add(id); earned += Number(c.dataset.price||0); soldCnt++; }
        }
        if (k === 'arm') {
          const a = G.armors.find(x => x.id === id);
          if (a && id !== G.equippedArmorId && !a.locked) { armIds.add(id); earned += Number(c.dataset.price||0); soldCnt++; }
        }
        if (k === 'acc') {
          const a = G.accessories.find(x => x.id === id);
          if (a && !G.equippedAccessories.includes(id) && !a.locked) { accIds.add(id); earned += Number(c.dataset.price||0); soldCnt++; }
        }
      });
      if (!soldCnt) return;
      G.weapons = G.weapons.filter(w => !wepIds.has(w.id));
      G.armors = G.armors.filter(a => !armIds.has(a.id));
      G.accessories = G.accessories.filter(a => !accIds.has(a.id));
      G.gold += earned;
      AudioSys.sfxChest(); persist();
      showToast(`💰 已批量售出 ${soldCnt} 件裝備，獲得 ${earned} 金幣！`);
      openShopModal('sell');
    };
    body.querySelectorAll('.sell-wep-btn').forEach(b => b.onclick = () => {
      const tw = G.weapons.find(x => x.id === b.dataset.id);
      if (!tw || tw.id === G.equippedWeaponId || tw.locked) return;
      const price = getWeaponSellPrice(tw);
      G.weapons = G.weapons.filter(x => x.id !== tw.id);
      G.gold += price;
      AudioSys.sfxChest(); persist();
      showToast(`已售出「${tw.name}」，獲得 ${price} 金幣！`);
      openShopModal('sell');
    });
    body.querySelectorAll('.sell-arm-btn').forEach(b => b.onclick = () => {
      const ta = G.armors.find(x => x.id === b.dataset.id);
      if (!ta || ta.id === G.equippedArmorId || ta.locked) return;
      const price = getArmorSellPrice(ta);
      G.armors = G.armors.filter(x => x.id !== ta.id);
      G.gold += price;
      AudioSys.sfxChest(); persist();
      showToast(`已售出「${ta.name}」，獲得 ${price} 金幣！`);
      openShopModal('sell');
    });
    body.querySelectorAll('.sell-acc-btn').forEach(b => b.onclick = () => {
      const ta = G.accessories.find(x => x.id === b.dataset.id);
      if (!ta || G.equippedAccessories.includes(ta.id) || ta.locked) return;
      const price = getAccSellPrice(ta);
      G.accessories = G.accessories.filter(x => x.id !== ta.id);
      G.gold += price;
      AudioSys.sfxChest(); persist();
      showToast(`已售出「${ta.name}」，獲得 ${price} 金幣！`);
      openShopModal('sell');
    });
  } else if (tab === 'wepGacha') {
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;border-color:var(--accent);background:#251d3d;">
        <strong>⚒️ 武器碎片星界鍛造池（目前等級 Lv.${G.level}）</strong>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.5;">
          消耗「<strong>武器碎片</strong>」抽取 21 款專屬像素武器（含 SSR 星界銀河法杖、熔岩龍鱗巨劍、虛空龍焰魔導砲、熾天使雙匕、日輪炎刀等）！<br>
          📊 機率公示：普通 60%｜精良 38%｜<strong style="color:#ffd859;">稀有以上合計 2%（稀有 1.3%｜史詩 0.5%｜傳說 0.2%）</strong>，並有 10% 機率觸發高階越級鍛造！<br>
          目前持有武器碎片：<strong style="color:#ffe066;font-size:13px;">${G.shards.weapon}</strong> 個
        </div>
      </div>
      <div class="grid-2">
        <div class="card-item">
          <strong>🎲 單次武器抽卡</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">消耗 5 個武器碎片，隨機鍛造 1 把武器。</div>
          <button class="btn btn-primary" id="btnShopWepPull1" ${G.shards.weapon < 5 ? 'disabled' : ''}>⚒️ 單抽 (5 武器碎片)</button>
        </div>
        <div class="card-item" style="border-color:#5dade2;">
          <strong>🌟 五連武器鍛造</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">消耗 22 個武器碎片，一次鍛造 5 把武器（省 3 碎片）！</div>
          <button class="btn btn-green" id="btnShopWepPull5" ${G.shards.weapon < 22 ? 'disabled' : ''}>🔥 五連抽 (22 武器碎片)</button>
        </div>
      </div>
    `;
    $('btnShopWepPull1').onclick = () => {
      if (G.shards.weapon < 5) return showToast('武器碎片不足！');
      G.shards.weapon -= 5;
      const res = [rollWeaponFromShards()];
      res.forEach(w => G.weapons.push(w));
      AudioSys.sfxWin(); persist();
      showWeaponGachaResultModal(res, () => openShopModal('wepGacha'));
    };
    $('btnShopWepPull5').onclick = () => {
      if (G.shards.weapon < 22) return showToast('武器碎片不足（需要 22 個）！');
      G.shards.weapon -= 22;
      const res = [0,1,2,3,4].map(() => rollWeaponFromShards());
      res.forEach(w => G.weapons.push(w));
      AudioSys.sfxWin(); persist();
      showWeaponGachaResultModal(res, () => openShopModal('wepGacha'));
    };
  } else if (tab === 'gacha') {
    const today = todayStr();
    const canFree = (!G.gacha || G.gacha.lastFreeDate !== today);
    const cycStep = (G.gacha && G.gacha.tenPullCycleCount) || 0;
    const cycSsr = (G.gacha && G.gacha.tenPullCycleSsr) || 0;
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;border-color:var(--accent);">
        <strong>✨ 隨從星界召喚祭壇（十連保底機制 ＋ 滿分限定 UR）</strong>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;">
          一般機率公示：<strong style="color:#fde047;">SSR 2%</strong>｜<strong style="color:#60a5fa;">R 20%</strong>｜<strong style="color:#cbd5e1;">N 78%</strong>（另有 <strong style="color:#ff7af6;">10 隻十連滿分限定 UR 隨從</strong>・重複自動轉化為結晶碎片）
        </div>
        <div style="font-size:11px;color:#fde047;margin-top:4px;font-weight:700;">
          🛡️ 十連保底規則：每 5 次十連召喚，至少出現 1 隻 SSR、最多不超過 2 隻 SSR（本輪進度：${cycStep} / 5 次十連｜已出 ${cycSsr} / 2 隻 SSR）
        </div>
        <div style="font-size:11px;color:#ff94f8;margin-top:3px;font-weight:800;">
          🌈 滿分奇蹟獎勵：十連抽測驗「10 / 10 題全對」時，該次十連必定保底獲得 1 隻限定 UR 隨從（優先給予未擁有 UR）！
        </div>
      </div>
      <div class="grid-2">
        <div class="card-item">
          <strong>🎲 每日免費單抽</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">每天可免費召喚 1 次隨從（凌晨 00:00 重置）。</div>
          <button class="btn btn-primary" id="btnGachaFree" ${canFree ? '' : 'disabled'}>${canFree ? '✨ 免費單抽 (1/1)' : '✅ 今日已抽取'}</button>
        </div>
        <div class="card-item" style="border-color:#56c2a5;">
          <strong>🧠 考題挑戰・十連抽！（10題全對保底 UR）</strong>
          <div style="font-size:11px;color:var(--muted);margin:4px 0;">答對 <strong>8 / 10 題</strong>可進行十連抽；<strong style="color:#ff94f8;">10 題全對必定保底 1 隻限定 UR 隨從</strong>！</div>
          <div style="margin-bottom:8px;">${buildQuestionBankPickerHtml('gachaSemSel', G.quizSem)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-green" id="btnGachaTenQuiz">${window._teacherModeUnlocked ? '🛠️ 教師模式：一般十連抽' : '📚 開始 10 題測驗抽十連（10題全對保底UR）'}</button>
            ${window._teacherModeUnlocked ? '<button class="btn" id="btnGachaTenUrTest" style="background:linear-gradient(135deg,#8f2882,#b87d18);border-color:#ffe066;color:#fff7df;">🌈 教師測試：滿分保底UR十連</button>' : ''}
          </div>
        </div>
      </div>
    `;
    $('btnGachaFree').onclick = () => {
      if (!canFree) return;
      G.gacha = G.gacha || {};
      G.gacha.lastFreeDate = today;
      const results = [rollOneCompanion()];
      applyCompanionPulls(results);
      showGachaResultModal(results, '🎲 每日免費單抽結果');
    };
    $('btnGachaTenQuiz').onclick = () => {
      G.quizSem = $('gachaSemSel').value;
      persist();
      if (window._teacherModeUnlocked) {
        const { pulls, pityTriggered } = rollTenCompanionsWithPity();
        applyCompanionPulls(pulls);
        showGachaResultModal(pulls, `🛠️ 教師測試模式（免答題）— 隨從十連抽結果！${pityTriggered ? ' 🌟 觸發五連保底 SSR！' : ''}`);
        return;
      }
      launchTenPullQuiz(G.quizSem);
    };
    if ($('btnGachaTenUrTest')) {
      $('btnGachaTenUrTest').onclick = () => {
        G.quizSem = $('gachaSemSel').value;
        persist();
        const { pulls, pityTriggered } = rollTenCompanionsWithPity({ guaranteeUr: true });
        applyCompanionPulls(pulls);
        showGachaResultModal(pulls, `🌈 教師測試（10/10 滿分保底 UR）— 隨從十連抽結果！${pityTriggered ? ' 🌟 觸發五連保底 SSR！' : ''}`);
      };
    }
  } else if (tab === 'potions') {
    const lv30 = G.level >= 30;
    const shopItems = [
      { id:'hpPot',     name:'❤️ 回復藥水',     reqLv:1,  price:60,  desc:'恢復 40% 最大 HP。' },
      { id:'mpPot',     name:'💙 魔力藥水',     reqLv:1,  price:120, desc:'恢復 40% 最大 MP。' },
      { id:'hiHpPot',   name:'💖 高級回復藥水', reqLv:30, price:200, desc:'恢復 80% 最大 HP（一般版兩倍）。' },
      { id:'hiMpPot',   name:'💎 高級魔力藥水', reqLv:30, price:400, desc:'恢復 80% 最大 MP（一般版兩倍）。' },
      { id:'atkElixir',   name:'⚔️ 攻擊強化道具', reqLv:30, price:200, desc:'戰鬥中攻擊力 +30% 三回合（不可疊加）。' },
      { id:'defElixir',   name:'🛡️ 防禦強化道具', reqLv:30, price:200, desc:'戰鬥中防禦力 +30% 三回合（不可疊加）。' },
      { id:'pocketWater', name:'💧 水口袋魔法',   reqLv:1,  price:100, desc:'造成水屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketFire',  name:'🔥 火口袋魔法',   reqLv:1,  price:100, desc:'造成火屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketGrass', name:'🌿 草口袋魔法',   reqLv:1,  price:100, desc:'造成草屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketLight',    name:'✨ 光口袋魔法',     reqLv:1,  price:100, desc:'造成光屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketDark',     name:'🌑 暗口袋魔法',     reqLv:1,  price:100, desc:'造成暗屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketAoeWater', name:'💧 水全體口袋魔法', reqLv:1,  price:250, desc:'全體水屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketAoeFire',  name:'🔥 火全體口袋魔法', reqLv:1,  price:250, desc:'全體火屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketAoeGrass', name:'🌿 草全體口袋魔法', reqLv:1,  price:250, desc:'全體草屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketAoeLight', name:'✨ 光全體口袋魔法', reqLv:1,  price:250, desc:'全體光屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
      { id:'pocketAoeDark',  name:'🌑 暗全體口袋魔法', reqLv:1,  price:250, desc:'全體暗屬性小幅傷害（主角攻擊力×0.2，無視防禦）。' },
    ];
    body.innerHTML = `<div style="font-size:11px;color:var(--muted);margin-bottom:6px;">💡 可自行輸入購買數量（<strong>1 ～ 99</strong>），系統會自動計算總價。</div><div class="grid-2">${shopItems.map(it => {
      const locked = G.level < it.reqLv;
      return `<div class="card-item" style="opacity:${locked?0.52:1};display:flex;gap:8px;align-items:flex-start;">
        ${equipIconHtml({ id: it.id, rarity: it.reqLv>=30?'稀有':'普通' }, 'potion', 38)}
        <div style="flex:1;min-width:0;">
          <strong>${it.name}（${G.items[it.id] || 0}）${it.reqLv>1 ? `<span class="badge">Lv.${it.reqLv}</span>` : ''}</strong>
          <div style="font-size:11px;color:var(--muted);margin:3px 0;">${it.desc}（單價 ${it.price}💰）</div>
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:4px;">
            <input type="number" min="1" max="99" value="1" class="pot-qty-input" data-id="${it.id}" data-price="${it.price}" aria-label="${it.name} 購買數量" ${locked?'disabled':''}
              style="width:54px;padding:4px 5px;font-size:14px;text-align:center;background:#21150e;color:#f7ebd8;border:1.5px solid #96682b;border-radius:6px;">
            <button class="btn btn-primary buy-pot-btn" style="padding:5px 9px;font-size:12px;" data-id="${it.id}" data-name="${it.name}" data-price="${it.price}" ${(locked || G.gold < it.price)?'disabled':''}>購買 ×1（${it.price}💰）</button>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
    const clampShopQty = raw => {
      const n = Math.floor(Number(raw));
      if (!Number.isFinite(n) || n < 1) return 1;
      return Math.min(99, n);
    };
    body.querySelectorAll('.pot-qty-input').forEach(inp => {
      const syncBtn = () => {
        const id = inp.dataset.id;
        const price = Number(inp.dataset.price);
        const qty = inp.value === '' ? 1 : clampShopQty(inp.value);
        if (inp.value !== '' && Number(inp.value) !== qty) inp.value = String(qty);
        const btn = body.querySelector(`.buy-pot-btn[data-id="${id}"]`);
        if (!btn) return;
        const total = price * qty;
        btn.textContent = `購買 ×${qty}（${total}💰）`;
        const itemDef = shopItems.find(x => x.id === id);
        const locked = itemDef ? G.level < itemDef.reqLv : false;
        btn.disabled = locked || G.gold < total;
      };
      inp.oninput = syncBtn;
      inp.onchange = syncBtn;
    });
    body.querySelectorAll('.buy-pot-btn').forEach(b => b.onclick = () => {
      const id = b.dataset.id, price = Number(b.dataset.price), name = b.dataset.name || id;
      const inp = body.querySelector(`.pot-qty-input[data-id="${id}"]`);
      const qty = clampShopQty(inp ? inp.value : 1);
      const total = price * qty;
      if (G.gold < total) return showToast(`💰 金幣不足！需要 ${total} 金幣（目前 ${G.gold}）。`);
      G.gold -= total;
      G.items[id] = (G.items[id] || 0) + qty;
      AudioSys.sfxChest();
      persist();
      if (typeof updateTopHud === 'function') updateTopHud();
      showToast(`🛒 已購買 ${name} ×${qty}（花費 ${total}💰）`);
      openShopModal('potions');
    });
  } else if (tab === 'weapons') {
    const curWep = getWeapon();
    const renderSetBadge = (item, kind) => {
      if (typeof getItemGearSets !== 'function') return '';
      const ms = getItemGearSets(item, kind).filter(m => m.set.id !== 'relicHunter' || kind === 'armor');
      if (!ms.length) return '';
      return ms.map(m => `<div style="font-size:10px;margin-top:2px;color:${m.active ? '#7ef2c8' : (m.set.color || '#ffe08a')};">${m.set.icon} <strong>${m.set.name}</strong> (${m.count}/2${m.active ? ' 已啟動' : ''})：${m.set.desc}</div>`).join('');
    };
    const renderCenteredBattleWeapon = (w, boxSize = 46) => {
      const rar = rarityByName(w.rarity || '普通');
      const wepKey = (typeof pickFrlgWeaponKey === 'function') ? pickFrlgWeaponKey(w) : (w.spriteKey || null);
      const uri = (wepKey && typeof FRLG_WEAPON_URIS !== 'undefined' && FRLG_WEAPON_URIS[wepKey]) ? FRLG_WEAPON_URIS[wepKey] : '';
      if (!uri) return equipIconHtml(w, 'weapon', boxSize);
      return `<div style="width:${boxSize}px;height:${boxSize}px;display:flex;align-items:center;justify-content:center;background:#1b1612;border:2px solid ${rar.color};box-shadow:inset 0 0 0 1px #0e0c0a;flex-shrink:0;overflow:hidden;">
        <canvas class="wep-center-cvs" data-wkey="${wepKey}" width="${boxSize}" height="${boxSize}" style="width:${boxSize}px;height:${boxSize}px;image-rendering:pixelated;display:block;"></canvas>
      </div>`;
    };
    const drawCenteredBattleWeapons = (container) => {
      if (!container) return;
      if (!window._wepBboxCache) window._wepBboxCache = {};
      container.querySelectorAll('canvas.wep-center-cvs').forEach(cvs => {
        const key = cvs.dataset.wkey;
        const uri = (typeof FRLG_WEAPON_URIS !== 'undefined' && FRLG_WEAPON_URIS[key]) ? FRLG_WEAPON_URIS[key] : '';
        if (!uri) return;
        const paint = (img) => {
          const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
          if (!nw || !nh) return;
          let bb = window._wepBboxCache[key];
          if (!bb) {
            const tmp = document.createElement('canvas');
            tmp.width = nw; tmp.height = nh;
            const tc = tmp.getContext('2d');
            tc.drawImage(img, 0, 0);
            const data = tc.getImageData(0, 0, nw, nh).data;
            let minX = nw, minY = nh, maxX = -1, maxY = -1;
            for (let y = 0; y < nh; y++) {
              for (let x = 0; x < nw; x++) {
                if (data[(y * nw + x) * 4 + 3] > 16) {
                  if (x < minX) minX = x;
                  if (y < minY) minY = y;
                  if (x > maxX) maxX = x;
                  if (y > maxY) maxY = y;
                }
              }
            }
            bb = (maxX >= minX && maxY >= minY)
              ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
              : { x: 0, y: 0, w: nw, h: nh };
            window._wepBboxCache[key] = bb;
          }
          const c = cvs.getContext('2d');
          const cw = cvs.width, ch = cvs.height;
          c.clearRect(0, 0, cw, ch);
          c.imageSmoothingEnabled = false;
          const pad = 4;
          const avail = Math.min(cw, ch) - pad * 2;
          const scale = Math.min(avail / bb.w, avail / bb.h);
          const dw = Math.round(bb.w * scale);
          const dh = Math.round(bb.h * scale);
          const dx = Math.round((cw - dw) / 2);
          const dy = Math.round((ch - dh) / 2);
          c.drawImage(img, bb.x, bb.y, bb.w, bb.h, dx, dy, dw, dh);
        };
        const img = new Image();
        img.onload = () => paint(img);
        img.src = uri;
        if (img.complete && img.naturalWidth) paint(img);
      });
    };
    body.innerHTML = `<div class="grid-2">${SHOP_WEAPONS.map(w => {
      const locked = G.level < w.reqLv;
      const rar = rarityByName(w.rarity);
      const haveShards = G.shardsByRarity[rar.id] || 0;
      return `<div class="card-item" style="opacity:${locked?0.5:1};display:flex;gap:8px;align-items:flex-start;">
        ${renderCenteredBattleWeapon(w, 48)}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:${rar.color}">${w.name} <span class="badge">${w.rarity}｜Lv.${w.reqLv}</span></div>
          <div style="font-size:11px;color:var(--muted);margin:3px 0;">攻+${w.atk}${equipCompareArrow(w.atk, curWep.atk)}｜${elemById(w.element).icon}${elemById(w.element).name}｜${effLabel(w.effect)}</div>
          ${renderSetBadge(w, 'weapon')}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            <button class="dg-btn buy-w-gold" data-id="${w.id}" ${locked || G.gold < w.gold ? 'disabled' : ''}><svg viewBox="0 0 16 16" width="15" height="15" style="vertical-align:-2px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg> ${w.gold}</button>
            <button class="dg-btn buy-w-shard" data-id="${w.id}" ${locked || haveShards < w.shardCost ? 'disabled' : ''} style="display:inline-flex;align-items:center;gap:3px;">${shardIconHtml(rar.id, 14)} ${w.rarity}碎片×${w.shardCost}</button>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
    const grantWep = (item) => {
      const nw = { id:'w_'+Date.now(), name:item.name, rarity:item.rarity, level:item.reqLv, upgLv:0, atk:item.atk, element:item.element, style:item.style, effect:item.effect, spriteKey:item.spriteKey };
      G.weapons.push(nw);
      const reason = getWeaponEquipBlockReason(nw);
      if (!reason) G.equippedWeaponId = nw.id;
      AudioSys.sfxWin(); persist();
      showToast(!reason ? `⚔️ 獲得並裝備了「${nw.name}」！` : `⚔️ 獲得「${nw.name}」並收入背包（${reason}）`);
      openBlacksmithShopModal('weapons');
    };
    body.querySelectorAll('.buy-w-gold').forEach(b => b.onclick = () => {
      const it = SHOP_WEAPONS.find(x => x.id === b.dataset.id);
      if (it && G.gold >= it.gold) { G.gold -= it.gold; grantWep(it); }
    });
    body.querySelectorAll('.buy-w-shard').forEach(b => b.onclick = () => {
      const it = SHOP_WEAPONS.find(x => x.id === b.dataset.id);
      const rid = rarityByName(it.rarity).id;
      if (it && (G.shardsByRarity[rid] || 0) >= it.shardCost) { G.shardsByRarity[rid] -= it.shardCost; grantWep(it); }
    });
    drawCenteredBattleWeapons(body);
  } else if (tab === 'armors') {
    const curArm = getArmor();
    const renderArmSetBadge = (item) => {
      if (typeof getItemGearSets !== 'function') return '';
      const ms = getItemGearSets(item, 'armor');
      if (!ms.length) return '';
      return ms.map(m => `<div style="font-size:10px;margin-top:2px;color:${m.active ? '#7ef2c8' : (m.set.color || '#ffe08a')};">${m.set.icon} <strong>${m.set.name}</strong> (${m.count}/2${m.active ? ' 已啟動' : ''})：${m.set.desc}</div>`).join('');
    };
    body.innerHTML = `<div class="grid-2">${SHOP_ARMORS.map(a => {
      const locked = G.level < a.reqLv;
      const rar = rarityByName(a.rarity);
      const haveShards = G.shardsByRarity[rar.id] || 0;
      return `<div class="card-item" style="opacity:${locked?0.5:1};display:flex;gap:8px;align-items:flex-start;">
        ${equipIconHtml(a, 'armor', 40)}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:${rar.color}">${a.name} <span class="badge">${a.rarity}｜Lv.${a.reqLv}</span></div>
          <div style="font-size:11px;color:var(--muted);margin:3px 0;">防+${a.def}${equipCompareArrow(a.def, curArm.def)}｜${bufLabel(a.defBuff)}</div>
          ${renderArmSetBadge(a)}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            <button class="dg-btn buy-a-gold" data-id="${a.id}" ${locked || G.gold < a.gold ? 'disabled' : ''}><svg viewBox="0 0 16 16" width="15" height="15" style="vertical-align:-2px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg> ${a.gold}</button>
            <button class="dg-btn buy-a-shard" data-id="${a.id}" ${locked || haveShards < a.shardCost ? 'disabled' : ''} style="display:inline-flex;align-items:center;gap:3px;">${shardIconHtml(rar.id, 14)} ${a.rarity}碎片×${a.shardCost}</button>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
    const grantArm = (item) => {
      const na = { id:'a_'+Date.now(), name:item.name, rarity:item.rarity, level:item.reqLv, def:item.def, style:item.style, defBuff:item.defBuff, spriteKey:item.spriteKey };
      G.armors.push(na); G.equippedArmorId = na.id;
      AudioSys.sfxWin(); persist(); showToast(`🛡️ 獲得並穿上了「${na.name}」！`); openShopModal('armors');
    };
    body.querySelectorAll('.buy-a-gold').forEach(b => b.onclick = () => {
      const it = SHOP_ARMORS.find(x => x.id === b.dataset.id);
      if (it && G.gold >= it.gold) { G.gold -= it.gold; grantArm(it); }
    });
    body.querySelectorAll('.buy-a-shard').forEach(b => b.onclick = () => {
      const it = SHOP_ARMORS.find(x => x.id === b.dataset.id);
      const rid = rarityByName(it.rarity).id;
      if (it && (G.shardsByRarity[rid] || 0) >= it.shardCost) { G.shardsByRarity[rid] -= it.shardCost; grantArm(it); }
    });
  } else if (tab === 'calamity') {
    const cores = (typeof getKillerCoreCount === 'function') ? getKillerCoreCount() : ((G.items && G.items.killerCore) || 0);
    const legShards = (G.shardsByRarity && G.shardsByRarity.legend) || 0;
    const setOn = (typeof hasCalamitySetBonus === 'function') && hasCalamitySetBonus();
    const calSpriteCenter = {
      Cal_Sword_Godslayer:      { cx: 47,   cy: 34.5, s: 1.05 },
      Cal_Daggers_AbyssFang:    { cx: 28.5, cy: 38.5, s: 0.78 },
      Cal_Staff_ElderSeal:      { cx: 49,   cy: 30.5, s: 0.98 },
      Cal_Gun_VoidTerminus:     { cx: 47,   cy: 36,   s: 1.12 },
      Cal_Armor_GodslayerPlate: { cx: 20.5, cy: 50,   s: 1.00 },
      Cal_Armor_ElderWardRobe:  { cx: 21.5, cy: 50.5, s: 1.05 }
    };
    const renderCalIcon = (imgSrc, spriteKey, alt, fallbackHtml) => {
      if (!imgSrc) return fallbackHtml;
      const box = 48, half = box / 2;
      const cfg = calSpriteCenter[spriteKey] || { cx: 32, cy: 32, s: 0.75 };
      const lx = Math.round(half - cfg.cx * cfg.s);
      const ty = Math.round(half - cfg.cy * cfg.s);
      const sz = Math.round(64 * cfg.s);
      return `<div style="position:relative;width:${box}px;height:${box}px;overflow:hidden;background:rgba(15,10,25,0.75);border:1.5px solid #e879f9;border-radius:8px;flex-shrink:0;">
        <img src="${imgSrc}" alt="${alt}" style="position:absolute;left:${lx}px;top:${ty}px;width:${sz}px;height:${sz}px;max-width:none;image-rendering:pixelated;pointer-events:none;">
      </div>`;
    };
    const wepCards = (typeof CALAMITY_CRAFT_WEAPONS !== 'undefined' ? CALAMITY_CRAFT_WEAPONS : []).map(w => {
      const e = elemById(w.element);
      const canCraft = cores >= w.coreCost && legShards >= w.shardCost && G.gold >= w.gold;
      const owned = G.weapons.some(x => x.spriteKey === w.spriteKey || x.name === w.name);
      const imgSrc = (typeof FRLG_WEAPON_URIS !== 'undefined' && FRLG_WEAPON_URIS[w.spriteKey]) ? FRLG_WEAPON_URIS[w.spriteKey] : '';
      return `<div class="card-item" style="display:flex;gap:8px;align-items:flex-start;border-color:#a855f7;background:rgba(44,18,58,0.55);">
        ${renderCalIcon(imgSrc, w.spriteKey, w.name, equipIconHtml(w, 'weapon', 48))}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:#f7c948;font-size:12px;">${w.name} <span class="badge" style="background:#581c87;color:#f5d0fe;">殺手限定</span>${owned ? ' <span style="color:#7ef2c8;font-size:10px;">(已持有)</span>' : ''}</div>
          <div style="font-size:10px;color:#e5d4f7;">需Lv.${w.reqLv}｜攻+${w.atk}｜${e.icon}${e.name}｜${weaponRangeLabel(w)}</div>
          <div style="font-size:10px;color:#ffd885;margin-top:2px;line-height:1.35;">${effLabel(w.effect)}</div>
          <div style="font-size:10px;color:#cbd5e1;margin-top:3px;">需求：☠️魔核 ${w.coreCost} ＋ 傳說碎片 ${w.shardCost} ＋ 💰${w.gold}</div>
          <button class="dg-btn craft-cal-w" data-id="${w.id}" ${canCraft ? '' : 'disabled'} style="margin-top:4px;background:#581c87;border-color:#e879f9;color:#fdf4ff;">⚒️ 鍛造武器</button>
        </div>
      </div>`;
    }).join('');
    const armCards = (typeof CALAMITY_CRAFT_ARMORS !== 'undefined' ? CALAMITY_CRAFT_ARMORS : []).map(a => {
      const canCraft = cores >= a.coreCost && legShards >= a.shardCost && G.gold >= a.gold;
      const owned = G.armors.some(x => x.spriteKey === a.spriteKey || x.name === a.name);
      const imgSrc = (typeof FRLG_ARMOR_URIS !== 'undefined' && FRLG_ARMOR_URIS[a.spriteKey]) ? FRLG_ARMOR_URIS[a.spriteKey] : '';
      return `<div class="card-item" style="display:flex;gap:8px;align-items:flex-start;border-color:#a855f7;background:rgba(44,18,58,0.55);">
        ${renderCalIcon(imgSrc, a.spriteKey, a.name, equipIconHtml(a, 'armor', 48))}
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:#f7c948;font-size:12px;">${a.name} <span class="badge" style="background:#581c87;color:#f5d0fe;">殺手限定</span>${owned ? ' <span style="color:#7ef2c8;font-size:10px;">(已持有)</span>' : ''}</div>
          <div style="font-size:10px;color:#e5d4f7;">需Lv.${a.reqLv}｜防+${a.def}</div>
          <div style="font-size:10px;color:#ffd885;margin-top:2px;line-height:1.35;">${bufLabel(a.defBuff)}</div>
          <div style="font-size:10px;color:#cbd5e1;margin-top:3px;">需求：☠️魔核 ${a.coreCost} ＋ 傳說碎片 ${a.shardCost} ＋ 💰${a.gold}</div>
          <button class="dg-btn craft-cal-a" data-id="${a.id}" ${canCraft ? '' : 'disabled'} style="margin-top:4px;background:#581c87;border-color:#e879f9;color:#fdf4ff;">⚒️ 鍛造防具</button>
        </div>
      </div>`;
    }).join('');
    body.innerHTML = `
      <div class="card-item" style="margin-bottom:8px;border-color:#e879f9;background:rgba(59,18,78,0.65);font-size:12px;line-height:1.55;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong style="color:#f5d0fe;">☠️ 殺手怪物討伐限定鍛造</strong>
          <span>持有暗夜魔核：<strong style="color:#e879f9;">☠️ ${cores}</strong>（討伐殺手怪物必掉 1～2 顆）</span>
        </div>
        <div style="margin-top:4px;font-size:11px;color:#fde68a;">
          ✦ <strong>2 件套共鳴【☠ 殺手剋星】</strong>（裝備任 1 把殺手武器 ＋ 任 1 件殺手防具）${setOn ? '<span style="color:#7ef2c8;font-weight:700;">【已啟動】</span>' : '<span style="color:#cbd5e1;">【未啟動】</span>'}：<br>
          ① 殺手位格壓制門檻放寬：<strong>同等級（主角等級 ≥ 殺手等級）即可完全解除壓制</strong>！<br>
          ② 即死技【暗夜詛咒】延後至 <strong>第 13 回合</strong> 才發動！
        </div>
      </div>
      <div style="font-weight:700;font-size:12px;color:#f5d0fe;margin:6px 0;">⚔️ 殺手限定武器（4 種・全職業對應）</div>
      <div class="grid-2">${wepCards}</div>
      <div style="font-weight:700;font-size:12px;color:#f5d0fe;margin:10px 0 6px;">🛡️ 殺手限定防具（2 種）</div>
      <div class="grid-2">${armCards}</div>
    `;
    body.querySelectorAll('.craft-cal-w').forEach(b => b.onclick = () => {
      const it = CALAMITY_CRAFT_WEAPONS.find(x => x.id === b.dataset.id);
      if (!it) return;
      if (!G.items) G.items = {};
      if ((G.items.killerCore || 0) < it.coreCost || (G.shardsByRarity.legend || 0) < it.shardCost || G.gold < it.gold) {
        AudioSys.sfxWrong(); return showToast('素材或金幣不足！');
      }
      G.items.killerCore -= it.coreCost;
      G.shardsByRarity.legend -= it.shardCost;
      G.gold -= it.gold;
      const nw = { id:'w_cal_'+Date.now(), name:it.name, rarity:it.rarity, level:it.reqLv, upgLv:0, atk:it.atk, element:it.element, style:it.style, effect:it.effect, setId:'calamity', spriteKey:it.spriteKey };
      G.weapons.push(nw);
      const canEq = canClassEquipWeapon(G.classId, nw) && G.level >= nw.level;
      if (canEq) G.equippedWeaponId = nw.id;
      AudioSys.sfxWin(); persist(); updateTopHud();
      showToast(canEq ? `⚒️ 鍛造並裝備了殺手限定武器「${nw.name}」！` : `⚒️ 鍛造成功！「${nw.name}」已存入背包。`);
      openBlacksmithShopModal('calamity');
    });
    body.querySelectorAll('.craft-cal-a').forEach(b => b.onclick = () => {
      const it = CALAMITY_CRAFT_ARMORS.find(x => x.id === b.dataset.id);
      if (!it) return;
      if (!G.items) G.items = {};
      if ((G.items.killerCore || 0) < it.coreCost || (G.shardsByRarity.legend || 0) < it.shardCost || G.gold < it.gold) {
        AudioSys.sfxWrong(); return showToast('素材或金幣不足！');
      }
      G.items.killerCore -= it.coreCost;
      G.shardsByRarity.legend -= it.shardCost;
      G.gold -= it.gold;
      const na = { id:'a_cal_'+Date.now(), name:it.name, rarity:it.rarity, level:it.reqLv, def:it.def, style:it.style, defBuff:it.defBuff, setId:'calamity', spriteKey:it.spriteKey };
      G.armors.push(na);
      if (G.level >= na.level) G.equippedArmorId = na.id;
      AudioSys.sfxWin(); persist(); updateTopHud();
      showToast(G.level >= na.level ? `⚒️ 鍛造並穿上了殺手限定防具「${na.name}」！` : `⚒️ 鍛造成功！「${na.name}」已存入背包。`);
      openBlacksmithShopModal('calamity');
    });
  }
}

function openCompModal(filter = 'owned') {
  const filtered = COMPANION_POOL.filter(c => {
    if (filter === 'owned') return G.companions.includes(c.id);
    if (filter === 'all') return true;
    return c.rarity === filter;
  });
  openModal(`
    <div class="modal-header">
      <h2>🐾 隨從圖鑑與編隊（已收集 ${G.companions.length} / ${COMPANION_POOL.length}｜最多出戰 2 名）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
      <div style="display:flex;gap:4px;flex-wrap:wrap;">
        ${[['owned',`已擁有(${G.companions.length})`],['all',`全部(${COMPANION_POOL.length})`],['N','N'],['R','R'],['SSR','SSR'],['UR','🌈 UR']].map(([k,l]) =>
          `<button class="skill-tab ${filter===k?'active':''} comp-flt" data-f="${k}">${l}</button>`
        ).join('')}
      </div>
      <div style="display:flex;gap:5px;">
        <button class="dg-btn" id="btnSummonTicket" ${(G.items.summonTicket||0)<=0?'disabled':''}>🎫 召喚券(${G.items.summonTicket||0})</button>
        <button class="dg-btn" id="btnGoShopGacha" style="background:#5c4318;border-color:var(--accent);color:#ffe6a3;">🌟 商店抽隨從</button>
      </div>
    </div>
    <div class="grid-2" style="max-height:290px;overflow-y:auto;">
      ${filtered.length ? filtered.map(c => {
        const owned = G.companions.includes(c.id);
        const active = G.activeCompanions.includes(c.id);
        const col = sgTierColor(c.rarity);
        return `<div class="card-item ${active ? 'selected' : ''}" style="opacity:${owned?1:0.55};display:flex;gap:8px;align-items:center;border-color:${active?'var(--accent)':col};">
          <canvas class="dex-comp-cvs" data-cid="${c.id}" width="64" height="64" style="width:56px;height:56px;image-rendering:pixelated;image-rendering:crisp-edges;background:#151126;border-radius:8px;flex-shrink:0;${owned?'':'filter:brightness(0.25) contrast(1.4);'}"></canvas>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:800;color:${col};font-size:12px;">${c.code} ${c.name} <span class="badge">${c.rarity}・${c.role}</span></div>
            <div style="font-size:10px;color:var(--muted);margin:2px 0;">${c.desc}</div>
            <div style="font-size:10px;color:#8be8cb;margin-bottom:4px;">${getCompanionRoleSkillText(c.role, c)}</div>
            <button class="dg-btn comp-toggle" data-id="${c.id}" ${owned?'':'disabled'}>${!owned?'尚未獲得':active?'✅ 出戰中(取消)':'派駐出戰'}</button>
          </div>
        </div>`;
      }).join('') : '<div class="card-item" style="grid-column:1/-1;text-align:center;color:var(--muted);">尚未收集任何隨從，請點擊右上角「商店抽隨從」或使用召喚券！</div>'}
    </div>
  `);
  startSgModalSpriteAnim('.dex-comp-cvs');
  $('mClose').onclick = closeModal;
  document.querySelectorAll('.comp-flt').forEach(b => b.onclick = () => openCompModal(b.dataset.f));
  $('btnGoShopGacha').onclick = () => {
    if (typeof openGuildGachaModal === 'function') openGuildGachaModal();
    else showToast('🌟 請前往城鎮「冒險者公會」開啟隨從召喚所！');
  };
  $('btnSummonTicket').onclick = () => {
    if ((G.items.summonTicket || 0) <= 0) return;
    G.items.summonTicket--;
    const res = [rollOneCompanion()];
    applyCompanionPulls(res);
    showGachaResultModal(res, '🎫 召喚券抽取結果');
  };
  document.querySelectorAll('.comp-toggle').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (G.activeCompanions.includes(id)) {
      G.activeCompanions = G.activeCompanions.filter(x => x !== id);
    } else {
      if (G.activeCompanions.length >= 2) G.activeCompanions.shift();
      G.activeCompanions.push(id);
    }
    persist(); openCompModal(filter);
  });
}

/* Quiz Preference Modal */
function openQuizPrefModal() {
  const rate = G.stats.quizTotal ? Math.round((G.stats.quizCorrect / G.stats.quizTotal) * 100) : 0;
  openModal(`
    <div class="modal-header">
      <h2>📚 題庫設定（國中・高中多科）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="card-item" style="margin-bottom:10px;">
      累積答題戰績：<strong>${G.stats.quizCorrect} / ${G.stats.quizTotal}</strong> 題（正確率 ${rate}%）
    </div>
    <div class="form-row">
      <label>選擇預設出題題庫（先選國中／高中，再選科目，可隨時切換）</label>
      ${buildQuestionBankPickerHtml('prefSemSel', G.quizSem)}
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;">
      <button class="btn btn-primary" id="btnSaveSem">儲存題庫設定</button>
    </div>
  `);
  $('mClose').onclick = closeModal;
  $('btnSaveSem').onclick = () => {
    G.quizSem = $('prefSemSel').value;
    persist();
    showToast(`📚 題庫已切換為：${QUESTION_BANK[G.quizSem].label}`);
    closeModal();
  };
}

function buildClassTriangleSvg(cls) {
  // Triangle Radar Chart: Top = 近戰, Bottom-Right = 遠程, Bottom-Left = 防禦 (range 0.4 ~ 1.4)
  const cx = 74, cy = 68, R = 44;
  const norm = v => Math.max(0.25, Math.min(1, (v - 0.35) / 1.0));
  const pt = (angDeg, ratio) => {
    const rad = (angDeg * Math.PI) / 180;
    return [+(cx + Math.cos(rad) * R * ratio).toFixed(1), +(cy + Math.sin(rad) * R * ratio).toFixed(1)];
  };
  const outer = [pt(-90, 1), pt(30, 1), pt(150, 1)].map(p => p.join(',')).join(' ');
  const mid   = [pt(-90, 0.65), pt(30, 0.65), pt(150, 0.65)].map(p => p.join(',')).join(' ');
  const inner = [pt(-90, 0.35), pt(30, 0.35), pt(150, 0.35)].map(p => p.join(',')).join(' ');
  const valPts = [pt(-90, norm(cls.meleeMul)), pt(30, norm(cls.rangedMul)), pt(150, norm(cls.defMul))];
  const valPoly = valPts.map(p => p.join(',')).join(' ');
  return `<svg width="148" height="128" viewBox="0 0 148 128" style="flex-shrink:0;" aria-label="職業能力三角圖">
    <polygon points="${outer}" fill="rgba(255,255,255,0.04)" stroke="#5a4d7a" stroke-width="1.2"/>
    <polygon points="${mid}" fill="none" stroke="rgba(140,128,175,0.45)" stroke-width="1" stroke-dasharray="2,2"/>
    <polygon points="${inner}" fill="none" stroke="rgba(140,128,175,0.3)" stroke-width="1"/>
    <line x1="${cx}" y1="${cy}" x2="${pt(-90,1)[0]}" y2="${pt(-90,1)[1]}" stroke="rgba(140,128,175,0.4)" stroke-width="1"/>
    <line x1="${cx}" y1="${cy}" x2="${pt(30,1)[0]}" y2="${pt(30,1)[1]}" stroke="rgba(140,128,175,0.4)" stroke-width="1"/>
    <line x1="${cx}" y1="${cy}" x2="${pt(150,1)[0]}" y2="${pt(150,1)[1]}" stroke="rgba(140,128,175,0.4)" stroke-width="1"/>
    <polygon points="${valPoly}" fill="rgba(242, 183, 73, 0.36)" stroke="#ffd859" stroke-width="2"/>
    ${valPts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#fff299" stroke="#d99626" stroke-width="1"/>`).join('')}
    <text x="${cx}" y="14" text-anchor="middle" fill="#ff9aa2" font-size="11" font-weight="700">⚔️近戰 ×${cls.meleeMul}</text>
    <text x="142" y="106" text-anchor="end" fill="#8ac6ff" font-size="11" font-weight="700">🏹遠程 ×${cls.rangedMul}</text>
    <text x="6" y="106" text-anchor="start" fill="#7ef2c8" font-size="11" font-weight="700">🛡️防禦 ×${cls.defMul}</text>
  </svg>`;
}

/* ============================================================
   家長計時器（Parental Timer）— 獨立存於 localStorage，重整或換帳號皆有效
   ============================================================ */
const ParentalTimer = {
  KEY: 'steam_rpg_parental_timer_v1',
  tickId: null,
  state: { enabled: false, limitMins: 30, endAt: 0, pin: '', warned5: false, warned1: false },

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY) || 'null');
      if (raw && typeof raw === 'object') {
        this.state = {
          enabled: !!raw.enabled,
          limitMins: Math.max(1, Math.min(240, Math.round(Number(raw.limitMins) || 30))),
          endAt: Number(raw.endAt) || 0,
          pin: String(raw.pin || '').trim(),
          warned5: !!raw.warned5,
          warned1: !!raw.warned1
        };
      }
    } catch {}
    return this.state;
  },

  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.state)); } catch {}
  },

  remainingMs() {
    if (!this.state.enabled || !this.state.endAt) return 0;
    return Math.max(0, this.state.endAt - Date.now());
  },

  formatMs(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  start(mins, pin = '') {
    const m = Math.max(1, Math.min(240, Math.round(Number(mins) || 30)));
    this.state.enabled = true;
    this.state.limitMins = m;
    this.state.endAt = Date.now() + m * 60 * 1000;
    this.state.pin = String(pin || '').trim();
    this.state.warned5 = m <= 5;
    this.state.warned1 = m <= 1;
    this.save();
    this.hideLock();
    this.ensureLoop();
    this.updateUI();
  },

  extend(extraMins) {
    const m = Math.max(1, Math.min(240, Math.round(Number(extraMins) || 15)));
    const base = Math.max(Date.now(), this.state.endAt || 0);
    this.state.enabled = true;
    this.state.endAt = base + m * 60 * 1000;
    const remMin = this.remainingMs() / 60000;
    if (remMin > 5) this.state.warned5 = false;
    if (remMin > 1) this.state.warned1 = false;
    this.save();
    this.hideLock();
    this.ensureLoop();
    this.updateUI();
  },

  stop() {
    this.state.enabled = false;
    this.state.endAt = 0;
    this.state.warned5 = false;
    this.state.warned1 = false;
    this.save();
    this.hideLock();
    this.updateUI();
  },

  verifyPin(input) {
    if (!this.state.pin) return true;
    return String(input || '').trim() === this.state.pin;
  },

  ensurePill() {
    let pill = document.getElementById('parentalTimerPill');
    if (!pill) {
      const right = document.querySelector('#topHud .hud-right');
      if (!right) return null;
      pill = document.createElement('div');
      pill.id = 'parentalTimerPill';
      pill.className = 'hud-pill';
      pill.title = '家長計時器剩餘時間（點擊開啟設定）';
      pill.style.cssText = 'cursor:pointer;display:none;color:#ffe6a3;border-color:#c9993f;';
      pill.onclick = () => {
        if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
        if (typeof openAccountModal === 'function') openAccountModal(false, 'timer');
      };
      right.insertBefore(pill, right.firstChild);
    }
    return pill;
  },

  updateUI() {
    const rem = this.remainingMs();
    const pill = this.ensurePill();
    if (pill) {
      if (!this.state.enabled) {
        pill.style.display = 'none';
      } else {
        pill.style.display = 'flex';
        pill.textContent = `⏱️ ${this.formatMs(rem)}`;
        if (rem <= 60000) {
          pill.style.color = '#ff8a93';
          pill.style.borderColor = '#ff5a67';
        } else if (rem <= 300000) {
          pill.style.color = '#ffd27a';
          pill.style.borderColor = '#e0a93c';
        } else {
          pill.style.color = '#d8ffe4';
          pill.style.borderColor = '#5fb8a0';
        }
      }
    }
    const modalClock = document.getElementById('ptLiveRemain');
    if (modalClock) modalClock.textContent = this.state.enabled ? this.formatMs(rem) : '未啟用';
  },

  showLock() {
    let ov = document.getElementById('parentalLockOverlay');
    if (ov) return;
    // 自動存檔避免孩子進度遺失
    try { if (typeof persist === 'function' && G && !G._isGuestPlaceholder) persist(true); } catch {}
    ov = document.createElement('div');
    ov.id = 'parentalLockOverlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9950;background:rgba(10,8,7,0.92);display:flex;align-items:center;justify-content:center;padding:16px;';
    const hasPin = !!this.state.pin;
    ov.innerHTML = `
      <div style="width:min(440px,92vw);background:linear-gradient(180deg,#2c2620 0%,#171411 100%);border:3px solid #c9993f;box-shadow:0 16px 48px rgba(0,0,0,0.85),inset 0 0 0 2px #0e0c0a;padding:22px 20px;text-align:center;color:#f2e8d5;font-family:'Noto Sans TC','Microsoft JhengHei',sans-serif;">
        <div style="font-size:44px;line-height:1.1;margin-bottom:8px;">⏱️</div>
        <h2 style="margin:0 0 8px;color:#ffe6a3;font-family:'Noto Serif TC','Noto Sans TC',serif;font-size:22px;">今天的遊玩時間到囉！</h2>
        <p style="margin:0 0 14px;font-size:13.5px;line-height:1.65;color:#dfd0b8;">
          遊戲進度已經自動幫你存檔完成。<br>站起來伸展一下、喝杯水，讓眼睛好好休息吧！
        </p>
        <div style="padding:12px;background:rgba(0,0,0,0.32);border:1.5px solid #6b4d1c;margin-bottom:12px;">
          <div style="font-size:12px;color:#c9993f;font-weight:700;margin-bottom:6px;">
            ${hasPin ? '🔒 家長驗證區（請輸入家長密碼以延長或解除）' : '家長操作區（目前未設定密碼）'}
          </div>
          ${hasPin ? `<input type="password" id="ptLockPin" inputmode="numeric" placeholder="請輸入家長密碼" style="width:100%;box-sizing:border-box;padding:8px 10px;font-size:16px;text-align:center;margin-bottom:8px;background:#14110e;color:#f2e8d5;border:2px solid #7d5a22;">` : ''}
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-green" id="ptLockExt15" style="padding:7px 12px;font-size:13px;">＋15 分鐘</button>
            <button type="button" class="btn btn-primary" id="ptLockExt30" style="padding:7px 12px;font-size:13px;">＋30 分鐘</button>
            <button type="button" class="btn btn-danger" id="ptLockStop" style="padding:7px 12px;font-size:13px;">解除計時</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    const check = (action) => {
      const val = document.getElementById('ptLockPin') ? document.getElementById('ptLockPin').value : '';
      if (!this.verifyPin(val)) {
        if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
        if (typeof showToast === 'function') showToast('❌ 家長密碼錯誤！');
        return;
      }
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      action();
    };
    document.getElementById('ptLockExt15').onclick = () => check(() => { this.extend(15); if (typeof showToast === 'function') showToast('⏱️ 已延長 15 分鐘遊玩時間'); });
    document.getElementById('ptLockExt30').onclick = () => check(() => { this.extend(30); if (typeof showToast === 'function') showToast('⏱️ 已延長 30 分鐘遊玩時間'); });
    document.getElementById('ptLockStop').onclick  = () => check(() => { this.stop(); if (typeof showToast === 'function') showToast('🔓 已解除家長計時器'); });
  },

  hideLock() {
    const ov = document.getElementById('parentalLockOverlay');
    if (ov) ov.remove();
  },

  tick() {
    if (!this.state.enabled) {
      this.updateUI();
      return;
    }
    const rem = this.remainingMs();
    this.updateUI();
    if (rem <= 0) {
      this.showLock();
      return;
    }
    if (!this.state.warned5 && rem <= 5 * 60 * 1000) {
      this.state.warned5 = true;
      this.save();
      if (typeof showToast === 'function') showToast('⏱️ 提醒：剩餘 5 分鐘遊玩時間，記得找地方存檔喔！');
    }
    if (!this.state.warned1 && rem <= 60 * 1000) {
      this.state.warned1 = true;
      this.save();
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
      if (typeof showToast === 'function') showToast('⏱️ 最後提醒：剩餘 1 分鐘！時間到會自動存檔。');
    }
  },

  ensureLoop() {
    if (this.tickId) return;
    this.tickId = setInterval(() => this.tick(), 1000);
  },

  init() {
    this.load();
    this.ensureLoop();
    this.tick();
  }
};
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ParentalTimer.init());
} else {
  setTimeout(() => ParentalTimer.init(), 0);
}

/* 左右手操作配置（預設 right = 右手搖桿 / 左手互動按鈕，獨立存於 localStorage） */
const HAND_MODE_KEY = 'steam_rpg_hand_mode_v1';
function getHandMode() {
  try {
    const v = localStorage.getItem(HAND_MODE_KEY);
    return (v === 'left' || v === 'right') ? v : 'right';
  } catch { return 'right'; }
}
function applyHandMode(mode) {
  const m = (mode === 'left') ? 'left' : 'right';
  try { localStorage.setItem(HAND_MODE_KEY, m); } catch {}
  if (document.body) document.body.setAttribute('data-hand', m);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => applyHandMode(getHandMode()));
} else {
  applyHandMode(getHandMode());
}

/* Account, Cross-Platform Save & Teacher Test Helper Modal */
function openAccountModal(isFirstRun = false, initialTab = 'sync') {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(G || createDefaultSave()))));
  openModal(`
    <div class="modal-header">
      <h2 id="accModalTitle">☁️ ${isFirstRun ? '冒險者登入' : '跨平台帳號與雲端存檔'}</h2>
      ${isFirstRun ? '' : '<button class="close-btn" id="mClose">✕</button>'}
    </div>
    ${isFirstRun ? '' : `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
      <button class="btn" id="tabLogin">🔑 切換 / 登入帳號</button>
      <button class="btn btn-primary" id="tabSync">☁️ 雲端同步與存檔碼</button>
      <button class="btn" id="tabStudy">📊 學習報表</button>
      <button class="btn" id="tabTimer">⏱️ 家長計時器</button>
      <button class="btn" id="tabSettings">⚙️ 設定</button>
    </div>`}
    <div id="accBody"></div>
  `);
  const setAccTabActive = (activeId) => {
    ['tabLogin', 'tabSync', 'tabStudy', 'tabTimer', 'tabSettings'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.classList.toggle('btn-primary', id === activeId);
    });
  };
  if (!isFirstRun) $('mClose').onclick = closeModal;

  // STEP 1: Minimal Entry Screen (ONLY Username, PIN, Login & Create New Account!)
  const renderLoginView = (prefillUser = '', prefillPin = '') => {
    if ($('accModalTitle')) $('accModalTitle').textContent = '☁️ 冒險者登入';
    $('accBody').innerHTML = `
      <div class="form-row">
        <label>學生帳號名稱</label>
        <input type="text" id="inUser" value="${prefillUser}" placeholder="請輸入帳號名稱（例如：小宇）">
      </div>
      <div class="form-row">
        <label>密碼 (4位數 PIN)</label>
        <input type="password" id="inPin" value="${prefillPin}" placeholder="請輸入密碼（例如：1234）">
      </div>
      <div class="grid-2" style="margin-top:14px;">
        <button class="btn btn-primary" id="btnLoginExisting" style="padding:11px;font-size:15px;">🔑 登入</button>
        <button class="btn btn-green" id="btnGoCreate" style="padding:11px;font-size:15px;">✨ 創建新帳號</button>
      </div>
    `;
    $('btnGoCreate').onclick = () => {
      AudioSys.sfxClick();
      renderCreateCharView($('inUser').value.trim(), $('inPin').value.trim());
    };
    $('btnLoginExisting').onclick = async () => {
      const uRaw = $('inUser').value.trim();
      const u = uRaw.toLowerCase();
      const p = $('inPin').value.trim();
      if (!u || !p) return showToast('請輸入帳號與密碼 (PIN)！');
      const btn = $('btnLoginExisting');
      btn.disabled = true; btn.textContent = '☁️ 驗證登入中...';
      const r = await SaveSystem.loadCloud(uRaw, p);
      if (r && r.ok && r.saveData) {
        G = migrateSave(r.saveData);
        delete G._isGuestPlaceholder;
        G.account.username = uRaw; G.account.pin = p;
        DG = null; BT = null; BATTLE_TRANSITION.active = false;
        persist(true);
        if (window.FRLGCompSprites && FRLGCompSprites.preloadActiveCompanions) FRLGCompSprites.preloadActiveCompanions();
        if ($('btnAccount') && $('btnAccount').querySelector('span')) $('btnAccount').querySelector('span').textContent = '存檔已同步';
        closeModal(); populateDungeonChips();
        if (typeof enterTown === 'function') enterTown({ silent: true });
        showToast(`☁️ 已從雲端載入 ${G.account.username}（Lv.${G.level}）的存檔！已返回城鎮。`);
        return;
      } else if (r && r.error && r.error.includes('密碼')) {
        btn.disabled = false; btn.textContent = '🔑 登入';
        return showToast('❌ ' + r.error);
      }
      const all = loadAllLocalAccounts();
      if (!all[u]) {
        btn.disabled = false; btn.textContent = '🔑 登入';
        return showToast('找不到此帳號，請點選「創建新帳號」！');
      }
      if (all[u].account.pin !== p) {
        btn.disabled = false; btn.textContent = '🔑 登入';
        return showToast('密碼 (PIN) 不正確！');
      }
      G = migrateSave(all[u]);
      delete G._isGuestPlaceholder;
      DG = null; BT = null; BATTLE_TRANSITION.active = false;
      persist();
      if (window.FRLGCompSprites && FRLGCompSprites.preloadActiveCompanions) FRLGCompSprites.preloadActiveCompanions();
      closeModal(); populateDungeonChips();
      if (typeof enterTown === 'function') enterTown({ silent: true });
      showToast(`✅ 歡迎回來，${G.account.username}！`);
    };
  };

  // STEP 2: Dedicated Character Creation Screen with Live Hero Preview + Triangle Stat Radar Chart!
  const renderCreateCharView = (initUser = '', initPin = '') => {
    if ($('accModalTitle')) $('accModalTitle').textContent = '✨ 創建新角色';
    $('accBody').innerHTML = `
      <div style="margin-bottom:8px;">
        <button class="dg-btn" id="btnBackLogin" type="button">← 返回登入頁面</button>
      </div>
      <div class="grid-2">
        <div class="form-row"><label>設定帳號名稱</label><input type="text" id="newUser" value="${initUser}" placeholder="例如：小宇"></div>
        <div class="form-row"><label>設定 4位數密碼 (PIN)</label><input type="password" id="newPin" value="${initPin}" placeholder="例如：1234"></div>
      </div>
      <div class="grid-2">
        <div class="form-row">
          <label>角色性別</label>
          <select id="inGender"><option value="male">男冒險者</option><option value="female">女冒險者</option></select>
        </div>
        <div class="form-row">
          <label>初始職業</label>
          <select id="inClass">
            <option value="explorer">探險家（均衡）</option>
            <option value="mage">法師（高遠程）</option>
            <option value="warrior">戰士（高防禦）</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <label>選擇預設題庫（先選國中／高中，再選科目）</label>
        ${buildQuestionBankPickerHtml('inSem', '7-1')}
      </div>
      <div class="card-item" style="display:flex;align-items:center;justify-content:space-around;gap:10px;margin-bottom:10px;flex-wrap:wrap;">
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
          <canvas id="charPrev" width="64" height="96" style="width:58px;height:87px;image-rendering:pixelated;background:#171326;border:1.5px solid var(--border);border-radius:8px;"></canvas>
          <div id="clsPrevName" style="font-size:12px;font-weight:800;color:var(--accent);"></div>
        </div>
        <div id="clsTriangleWrap"></div>
        <div id="clsPrevDesc" style="font-size:12px;color:var(--muted);flex:1 1 160px;line-height:1.45;"></div>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn btn-primary" id="btnCreateStart" style="width:100%;padding:11px;font-size:15px;">🚀 完成創建並開始冒險</button>
      </div>
    `;
    const drawPrev = () => {
      const clsObj = CLASSES[$('inClass').value];
      const pc = $('charPrev').getContext('2d');
      pc.clearRect(0, 0, 64, 96);
      drawHeroSprite(pc, 0, 0, 2, $('inGender').value, clsObj.id, 0, null, null, 'down');
      $('clsPrevName').textContent = clsObj.name;
      $('clsTriangleWrap').innerHTML = buildClassTriangleSvg(clsObj);
      $('clsPrevDesc').textContent = clsObj.desc;
    };
    drawPrev();
    $('inGender').onchange = $('inClass').onchange = drawPrev;
    $('btnBackLogin').onclick = () => { AudioSys.sfxClick(); renderLoginView($('newUser').value.trim(), $('newPin').value.trim()); };

    $('btnCreateStart').onclick = async () => {
      const u = $('newUser').value.trim();
      const p = $('newPin').value.trim();
      if (!u || !p) return showToast('請先輸入帳號名稱與密碼 (PIN)！');
      const btn = $('btnCreateStart');
      btn.disabled = true; btn.textContent = '☁️ 綁定雲端存檔中...';
      G = createDefaultSave(u, p, $('inGender').value, $('inClass').value, $('inSem').value);
      delete G._isGuestPlaceholder;
      DG = null; BT = null; BATTLE_TRANSITION.active = false;
      const r = await SaveSystem.upsertCloud();
      const cloudMsg = (r && r.ok) ? (r.opaque ? '（已送出雲端建檔！）' : '（已綁定雲端存檔！）') : '（已於本機建立）';
      persist(true);
      closeModal();
      populateDungeonChips();
      if (typeof enterTown === 'function') enterTown({ silent: true });
      showToast(`🎉 歡迎 ${u}！${cloudMsg}`);
      openDailyModal();
    };
  };

  // Cloud Sync & Save Code Manager (when already logged in)
  const renderSyncForm = () => {
    if ($('accModalTitle')) $('accModalTitle').textContent = '☁️ 跨平台帳號與雲端存檔';
    $('accBody').innerHTML = `
      <div class="card-item" style="margin-bottom:10px;font-size:12px;">
        目前帳號：<strong>${G.account.username}</strong>｜存檔版本：<strong>v${G.schemaVersion}</strong><br>
        <span style="color:var(--accent);">後台狀態：</span><span id="cloudStatusTxt">${SaveSystem.statusText}</span>
      </div>
      <div class="form-row">
        <label>跨裝置存檔碼（可複製到手機/平板/電腦無縫接續）</label>
        <textarea id="saveCodeArea" rows="3" style="font-size:12px;">${code}</textarea>
        <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">
          <button class="btn" id="btnCopyCode">📋 複製存檔碼</button>
          <button class="btn btn-green" id="btnImportCode">📥 匯入並載入存檔碼</button>
        </div>
      </div>
      <div class="form-row">
        <label>雲端文件存檔後台網址（對應「玩家存檔資料庫_Players」資料夾）</label>
        <input type="text" id="inGasUrl" value="${G.account.cloudUrl || DEFAULT_CLOUD_URL}" placeholder="https://script.google.com/macros/s/.../exec">
        <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btnCloudSave">☁️ 立即雲端備份</button>
          <button class="btn" id="btnCloudLoad">⬇️ 從雲端還原</button>
          <button class="btn btn-green" id="btnCloudDiag">🔌 測試後台連線</button>
          <a class="btn" href="${DEFAULT_CLOUD_URL}?test=1" target="_blank" rel="noopener" style="text-decoration:none;">🌐 開啟後台寫入測試</a>
        </div>
      </div>
      <details id="teacherDetails" style="margin-top:8px;font-size:12px;color:var(--muted);">
        <summary style="cursor:pointer;font-weight:700;color:var(--accent);">🛠️ 教師測試模式（需密碼啟用）</summary>
        <div id="teacherLockBox" style="display:${window._teacherModeUnlocked ? 'none' : 'flex'};gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;">
          <input type="password" id="inTeacherPwd" inputmode="numeric" placeholder="請輸入教師測試密碼" style="flex:1;min-width:140px;padding:7px 10px;font-size:16px;">
          <button class="dg-btn" id="btnUnlockTeacher" style="background:#5c4318;border-color:var(--accent);color:#ffe6a3;">🔓 啟用測試模式</button>
        </div>
        <div id="teacherToolsBox" style="display:${window._teacherModeUnlocked ? 'flex' : 'none'};gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center;">
          <button class="dg-btn" id="btnTestLv30">升至 Lv.30(測轉職)</button>
          <button class="dg-btn" id="btnTestLv80">升至 Lv.80(測最終關)</button>
          <button class="dg-btn" id="btnTestRes">補充體力與金幣</button>
          <button class="dg-btn" id="btnLockTeacher" style="background:#4a2030;border-color:#ff6b78;color:#ffd0d5;">🔒 鎖定</button>
        </div>
      </details>
    `;
    $('btnCopyCode').onclick = () => {
      const ta = $('saveCodeArea'); ta.select();
      try { navigator.clipboard.writeText(ta.value); } catch { document.execCommand('copy'); }
      showToast('📋 已複製跨裝置存檔碼！');
    };
    $('btnImportCode').onclick = () => {
      try {
        const parsed = JSON.parse(decodeURIComponent(escape(atob($('saveCodeArea').value.trim()))));
        G = migrateSave(parsed);
        delete G._isGuestPlaceholder;
        DG = null; BT = null; BATTLE_TRANSITION.active = false;
        persist(); populateDungeonChips(); closeModal();
        if (typeof enterTown === 'function') enterTown({ silent: true });
        showToast(`✅ 成功匯入 ${G.account.username} 的存檔！已返回城鎮。`);
      } catch { showToast('❌ 存檔碼格式不正確！'); }
    };
    $('btnCloudSave').onclick = async () => {
      const url = $('inGasUrl').value.trim() || DEFAULT_CLOUD_URL;
      G.account.cloudUrl = url; persist(true);
      if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = '⏳ 正在寫入雲端...';
      const j = await SaveSystem.upsertCloud();
      if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = SaveSystem.statusText;
      showToast(j.ok ? '🟢 雲端存檔同步完成！' : ('❌ ' + (j.error || '同步失敗')));
    };
    $('btnCloudDiag').onclick = async () => {
      const url = $('inGasUrl').value.trim() || DEFAULT_CLOUD_URL;
      G.account.cloudUrl = url; persist(true);
      if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = '🔌 正在測試後台連線...';
      const p = await SaveSystem.ping(url);
      SaveSystem.statusText = p.ok ? p.message : ('⚠️ ' + p.error);
      if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = SaveSystem.statusText;
      showToast(SaveSystem.statusText);
    };
    $('btnCloudLoad').onclick = async () => {
      const url = $('inGasUrl').value.trim() || DEFAULT_CLOUD_URL;
      G.account.cloudUrl = url; persist(true);
      if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = '⬇️ 正在從雲端讀取...';
      const j = await SaveSystem.loadCloud(G.account.username, G.account.pin);
      if (j.ok && j.saveData) {
        G = migrateSave(j.saveData); G.account.cloudUrl = url;
        delete G._isGuestPlaceholder;
        DG = null; BT = null; BATTLE_TRANSITION.active = false;
        persist(true); populateDungeonChips(); closeModal();
        if (typeof enterTown === 'function') enterTown({ silent: true });
        showToast('🟢 已從雲端還原最新存檔！已返回城鎮。');
      } else {
        SaveSystem.statusText = '🔴 讀取失敗：' + (j.error || '找不到存檔');
        if ($('cloudStatusTxt')) $('cloudStatusTxt').textContent = SaveSystem.statusText;
        showToast(SaveSystem.statusText);
      }
    };
    const tryUnlockTeacher = () => {
      const val = ($('inTeacherPwd') ? $('inTeacherPwd').value.trim() : '');
      if (val === '35263526') {
        window._teacherModeUnlocked = true;
        if ($('teacherLockBox')) $('teacherLockBox').style.display = 'none';
        if ($('teacherToolsBox')) $('teacherToolsBox').style.display = 'flex';
        if ($('inTeacherPwd')) $('inTeacherPwd').value = '';
        AudioSys.sfxWin();
        showToast('🔓 教師測試模式已啟用！');
      } else {
        AudioSys.sfxWrong();
        showToast('❌ 教師密碼錯誤，無法啟用測試模式！');
        if ($('inTeacherPwd')) { $('inTeacherPwd').value = ''; $('inTeacherPwd').focus(); }
      }
    };
    if ($('btnUnlockTeacher')) $('btnUnlockTeacher').onclick = tryUnlockTeacher;
    if ($('inTeacherPwd')) $('inTeacherPwd').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tryUnlockTeacher(); } });
    if ($('btnLockTeacher')) $('btnLockTeacher').onclick = () => {
      window._teacherModeUnlocked = false;
      if ($('teacherLockBox')) $('teacherLockBox').style.display = 'flex';
      if ($('teacherToolsBox')) $('teacherToolsBox').style.display = 'none';
      AudioSys.sfxClick();
      showToast('🔒 已鎖定教師測試模式');
    };
    $('btnTestLv30').onclick = () => { if (!window._teacherModeUnlocked) return; G.level = Math.max(G.level, 30); G.hp = maxHpForLv(G.level); G.mp = maxMpForLv(G.level); persist(); populateDungeonChips(); showToast('🛠️ 已升至 Lv.30，可至「角色轉職」測試！'); closeModal(); };
    $('btnTestLv80').onclick = () => { if (!window._teacherModeUnlocked) return; G.level = Math.max(G.level, 80); G.hp = maxHpForLv(G.level); G.mp = maxMpForLv(G.level); persist(); populateDungeonChips(); showToast('🛠️ 已升至 Lv.80，已解鎖第 20 關！'); closeModal(); };
    $('btnTestRes').onclick = () => { if (!window._teacherModeUnlocked) return; G.stamina = 5; G.gold += 3000; G.shards.weapon += 15; G.shards.armor += 15; RARITIES.forEach(r => G.shardsByRarity[r.id] = (G.shardsByRarity[r.id]||0) + 10); G.accessories.push(generateRandomAccessory(G.level, '史詩')); persist(); showToast('🛠️ 已補充體力、金幣與碎片！'); closeModal(); };
  };

  const renderTimerView = () => {
    setAccTabActive('tabTimer');
    ParentalTimer.load();
    const st = ParentalTimer.state;
    const isOn = !!st.enabled;
    const hasPin = !!st.pin;
    if ($('accModalTitle')) $('accModalTitle').textContent = '⏱️ 家長計時器';
    $('accBody').innerHTML = `
      <div class="card-item" style="margin-bottom:10px;text-align:center;border-color:${isOn ? '#5fb8a0' : '#6b4d1c'};">
        <div style="font-size:12px;color:var(--muted);margin-bottom:4px;">目前倒數狀態（重整網頁／切換帳號仍會持續計時）</div>
        <div id="ptLiveRemain" style="font-size:32px;font-weight:800;color:${isOn ? '#d8ffe4' : '#c9b99c'};letter-spacing:2px;font-variant-numeric:tabular-nums;">
          ${isOn ? ParentalTimer.formatMs(ParentalTimer.remainingMs()) : '未啟用'}
        </div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
          ${hasPin ? '🔒 已設定家長密碼保護' : '提示：可設定 4 位數密碼，防止小孩自行關閉或加時'}
        </div>
      </div>

      ${isOn ? `
        <div class="card-item" style="margin-bottom:10px;">
          <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:6px;">管理進行中的計時器</div>
          ${hasPin ? `<div class="form-row" style="margin-bottom:8px;"><label>家長密碼（修改／延長／關閉前請先輸入）</label><input type="password" id="ptVerifyPin" inputmode="numeric" placeholder="請輸入已設定的家長密碼"></div>` : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-green" id="ptExt15">＋15 分鐘</button>
            <button type="button" class="btn btn-primary" id="ptExt30">＋30 分鐘</button>
            <button type="button" class="btn btn-danger" id="ptStop">停止並解除</button>
          </div>
        </div>
      ` : `
        <div class="card-item" style="margin-bottom:10px;">
          <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:6px;">快速設定遊玩時間</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            ${[15, 30, 45, 60, 90].map(m => `<button type="button" class="btn pt-preset" data-min="${m}">${m} 分鐘</button>`).join('')}
          </div>
          <div class="grid-2">
            <div class="form-row">
              <label>自訂分鐘數（1～240）</label>
              <input type="number" id="ptMins" min="1" max="240" value="${st.limitMins || 30}">
            </div>
            <div class="form-row">
              <label>家長密碼（選填，建議 4 位數）</label>
              <input type="password" id="ptNewPin" inputmode="numeric" placeholder="留空表示不鎖密碼" value="${hasPin ? st.pin : ''}">
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="ptStart" style="width:100%;padding:10px;font-size:15px;margin-top:6px;">▶️ 啟動家長計時器</button>
        </div>
      `}
      <div style="font-size:11.5px;color:var(--muted);line-height:1.55;">
        ・倒數剩餘 <strong>5 分鐘</strong> 與 <strong>1 分鐘</strong> 時會在畫面提示。<br>
        ・時間歸零時會<strong>自動存檔</strong>並顯示休息鎖定畫面，輸入家長密碼後可延長或解除。
      </div>
    `;

    $('accBody').querySelectorAll('.pt-preset').forEach(btn => {
      btn.onclick = () => {
        if ($('ptMins')) $('ptMins').value = btn.dataset.min;
        AudioSys.sfxClick();
      };
    });
    if ($('ptStart')) {
      $('ptStart').onclick = () => {
        const m = Math.max(1, Math.min(240, Math.round(Number($('ptMins') ? $('ptMins').value : 30) || 30)));
        const p = $('ptNewPin') ? $('ptNewPin').value.trim() : '';
        ParentalTimer.start(m, p);
        AudioSys.sfxChest();
        showToast(`⏱️ 已啟動家長計時器：${m} 分鐘${p ? '（已鎖定家長密碼）' : ''}`);
        renderTimerView();
      };
    }
    const guardManage = (fn) => {
      const inp = $('ptVerifyPin') ? $('ptVerifyPin').value : '';
      if (!ParentalTimer.verifyPin(inp)) {
        AudioSys.sfxWrong();
        return showToast('❌ 家長密碼錯誤！');
      }
      fn();
    };
    if ($('ptExt15')) $('ptExt15').onclick = () => guardManage(() => {
      ParentalTimer.extend(15); AudioSys.sfxClick();
      showToast('⏱️ 已延長 15 分鐘'); renderTimerView();
    });
    if ($('ptExt30')) $('ptExt30').onclick = () => guardManage(() => {
      ParentalTimer.extend(30); AudioSys.sfxClick();
      showToast('⏱️ 已延長 30 分鐘'); renderTimerView();
    });
    if ($('ptStop')) $('ptStop').onclick = () => guardManage(() => {
      ParentalTimer.stop(); AudioSys.sfxClick();
      showToast('🔓 已停止並解除家長計時器'); renderTimerView();
    });
  };

  const renderSettingsView = () => {
    setAccTabActive('tabSettings');
    if ($('accModalTitle')) $('accModalTitle').textContent = '⚙️ 遊戲設定';
    const curHand = getHandMode();
    const curVol = (typeof AudioSys !== 'undefined' && typeof AudioSys.bgmVol === 'number') ? Math.round(AudioSys.bgmVol * 100) : 10;
    const isMuted = (typeof AudioSys !== 'undefined') ? !!AudioSys.muted : true;
    $('accBody').innerHTML = `
      <div class="card-item" style="margin-bottom:10px;">
        <div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:8px;">🔊 音量設定</div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:4px;">
          <span>背景音樂音量</span>
          <strong id="setVolLbl">${curVol}%</strong>
        </div>
        <input id="setVolSlider" type="range" min="0" max="100" step="1" value="${curVol}" style="width:100%;margin-bottom:8px;">
        <button type="button" class="btn ${isMuted ? 'btn-green' : ''}" id="setBtnMute" style="width:100%;">
          ${isMuted ? '🔈 目前已靜音（點此開啟聲音）' : '🔊 目前開啟聲音（點此靜音）'}
        </button>
      </div>
      <div class="card-item" style="margin-bottom:10px;">
        <div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:8px;">🎮 左右手操作配置</div>
        <div class="grid-2">
          <button type="button" class="btn ${curHand === 'right' ? 'btn-primary' : ''}" id="setHandRight" style="padding:10px;">右手搖桿（預設）<br><span style="font-size:11px;opacity:0.85;">互動鍵在左手邊</span></button>
          <button type="button" class="btn ${curHand === 'left' ? 'btn-primary' : ''}" id="setHandLeft" style="padding:10px;">左手搖桿<br><span style="font-size:11px;opacity:0.85;">互動鍵在右手邊</span></button>
        </div>
      </div>
      <div class="card-item">
        <div style="font-size:13px;font-weight:700;color:#ff8a93;margin-bottom:8px;">🚪 帳號登出</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">登出後會自動保存進度並將畫面移回城鎮登入頁。</div>
        <button type="button" class="btn btn-danger" id="setBtnLogout" style="width:100%;padding:10px;font-size:14px;">登出目前帳號（${G && G.account ? G.account.username : ''}）</button>
      </div>
    `;
    const syncTopSoundIcon = () => {
      const btnSound = $('btnSound');
      const pct = (typeof AudioSys !== 'undefined' && typeof AudioSys.bgmVol === 'number') ? Math.round(AudioSys.bgmVol * 100) : 10;
      if (btnSound && typeof pxIcon === 'function') {
        btnSound.innerHTML = (AudioSys.muted) ? pxIcon('sound_off') : (pct === 0 ? pxIcon('sound_low') : pxIcon('sound_on'));
      }
      if ($('bgmVolSlider')) $('bgmVolSlider').value = String(pct);
      if ($('bgmVolLabel')) $('bgmVolLabel').textContent = `${pct}%`;
    };
    if ($('setVolSlider')) {
      $('setVolSlider').oninput = () => {
        const v = Number($('setVolSlider').value) || 0;
        if ($('setVolLbl')) $('setVolLbl').textContent = `${v}%`;
        if (typeof AudioSys !== 'undefined' && typeof AudioSys.setBgmVolume === 'function') {
          AudioSys.setBgmVolume(v / 100);
        }
        syncTopSoundIcon();
      };
    }
    if ($('setBtnMute')) {
      $('setBtnMute').onclick = () => {
        if (typeof AudioSys !== 'undefined' && typeof AudioSys.setMuted === 'function') {
          AudioSys.setMuted(!AudioSys.muted);
        }
        syncTopSoundIcon();
        renderSettingsView();
      };
    }
    if ($('setHandRight')) $('setHandRight').onclick = () => {
      applyHandMode('right');
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      showToast('🎮 已切換為：右手搖桿／左手互動');
      renderSettingsView();
    };
    if ($('setHandLeft')) $('setHandLeft').onclick = () => {
      applyHandMode('left');
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      showToast('🎮 已切換為：左手搖桿／右手互動');
      renderSettingsView();
    };
    if ($('setBtnLogout')) $('setBtnLogout').onclick = () => {
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
      closeModal();
      if (typeof logoutAccount === 'function') logoutAccount();
    };
  };

  const renderStudyView = () => {
    setAccTabActive('tabStudy');
    if ($('accModalTitle')) $('accModalTitle').textContent = '📊 學習報表與錯題本';
    const sl = ensureStudyLog();
    const total = (G && G.stats && G.stats.quizTotal) || 0;
    const correct = (G && G.stats && G.stats.quizCorrect) || 0;
    const rate = total > 0 ? Math.round((correct / total) * 100) : 0;
    const wrongEntries = Object.entries(sl.wrongBook || {})
      .map(([k, v]) => ({ key: k, ...v }))
      .sort((a, b) => (b.wrongCount || 0) - (a.wrongCount || 0) || (b.lastAt || 0) - (a.lastAt || 0));

    const subjRows = Object.entries(sl.bySubject || {}).map(([code, st]) => {
      const lbl = (QUESTION_BANK[code] && QUESTION_BANK[code].label) ? QUESTION_BANK[code].label : code;
      const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
      const col = pct >= 80 ? '#7ef2c8' : pct >= 60 ? '#ffe08a' : '#ff8a93';
      return `
        <div style="margin-bottom:6px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:6px;">
            <span>${escHtml(lbl)}</span>
            <strong style="color:${col};">${st.correct}/${st.total}（${pct}%）</strong>
          </div>
          <div style="height:6px;background:#14110e;border:1px solid #5a4322;margin-top:2px;">
            <div style="height:100%;width:${pct}%;background:${col};"></div>
          </div>
        </div>`;
    }).join('');

    const topWrongHtml = wrongEntries.slice(0, 5).map(w => `
      <div style="padding:6px 8px;background:rgba(92,32,40,0.35);border:1px solid #a84a55;margin-bottom:5px;font-size:11.5px;line-height:1.45;">
        <div style="display:flex;justify-content:space-between;gap:6px;">
          <strong style="color:#ffd4d8;">${escHtml(w.q || '（無題幹）')}</strong>
          <span class="badge" style="flex-shrink:0;background:#4f1e22;color:#ff9aa2;">錯 ${w.wrongCount || 1} 次</span>
        </div>
        ${w.exp ? `<div style="color:#cbbba0;font-size:11px;margin-top:2px;">詳解：${escHtml(w.exp)}</div>` : ''}
      </div>`).join('');

    const masteryRows = Object.entries(QUESTION_BANK)
      .filter(([code, b]) => b && !b.isCombined && Array.isArray(b.qs) && b.qs.length > 0)
      .map(([code, b]) => {
        const doneCnt = Array.isArray(sl.mastered[code]) ? sl.mastered[code].length : 0;
        const pct = Math.min(100, Math.floor((doneCnt / b.qs.length) * 100));
        const medals = MASTERY_TIERS.map(t => `<span style="opacity:${pct >= t.pct ? 1 : 0.22};" title="${t.pct}% ${t.title}">${t.medal}</span>`).join('');
        return `
          <div style="margin-bottom:6px;font-size:11.5px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(b.label)}</span>
              <span style="flex-shrink:0;">${medals} <strong style="color:#ffe6a3;">${doneCnt}/${b.qs.length}（${pct}%）</strong></span>
            </div>
            <div style="height:5px;background:#14110e;border:1px solid #5a4322;margin-top:2px;">
              <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#e0b04a,#7ef2c8);"></div>
            </div>
          </div>`;
      }).join('');

    $('accBody').innerHTML = `
      <div class="grid-3" style="margin-bottom:10px;text-align:center;">
        <div class="card-item" style="padding:8px;">
          <div style="font-size:11px;color:var(--muted);">累積答題</div>
          <strong style="font-size:18px;color:#ffe6a3;">${total}</strong>
        </div>
        <div class="card-item" style="padding:8px;">
          <div style="font-size:11px;color:var(--muted);">總正確率</div>
          <strong style="font-size:18px;color:#7ef2c8;">${rate}%</strong>
        </div>
        <div class="card-item" style="padding:8px;">
          <div style="font-size:11px;color:var(--muted);">最高連對</div>
          <strong style="font-size:18px;color:#82d0f5;">${sl.bestStreak || 0} 題</strong>
        </div>
      </div>

      <div class="card-item" style="margin-bottom:10px;">
        <div style="font-size:12.5px;font-weight:800;color:var(--accent);margin-bottom:4px;">🏅 單元精熟度與徽章獎勵（30% 🥉 / 60% 🥈 / 100% 🥇）</div>
        <div style="font-size:10.5px;color:var(--muted);margin-bottom:6px;">達標自動發放金幣、體力與召喚券（綜合總複習答對亦同步累計至原單元！）</div>
        <div style="max-height:140px;overflow-y:auto;padding-right:2px;">${masteryRows}</div>
      </div>

      <div class="card-item" style="margin-bottom:10px;">
        <div style="font-size:12.5px;font-weight:800;color:var(--accent);margin-bottom:6px;">📚 各科目作答正確率</div>
        ${subjRows || '<div style="font-size:12px;color:var(--muted);">尚未有分科作答紀錄（答題後自動統計）。</div>'}
      </div>

      <div class="card-item" style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <strong style="font-size:12.5px;color:#ff9aa2;">📕 錯題本（待複習 ${wrongEntries.length} 題）</strong>
          <button type="button" class="btn btn-green" id="btnStartWrongDrill" ${wrongEntries.length ? '' : 'disabled'} style="padding:5px 12px;font-size:12px;">📕 錯題特訓（每對 +20 金）</button>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:6px;">※ 寶箱／追擊答題有 28% 機率優先回抽錯題；同題連續答對 2 次即自動移出錯題本！</div>
        <div style="max-height:175px;overflow-y:auto;">
          ${topWrongHtml || '<div style="font-size:12px;color:#7ef2c8;">🎉 目前沒有待複習的錯題，表現超棒！</div>'}
        </div>
      </div>
    `;
    if ($('btnStartWrongDrill')) {
      $('btnStartWrongDrill').onclick = () => {
        AudioSys.sfxClick();
        openWrongBookPracticeModal();
      };
    }
  };

  if ($('tabLogin'))    $('tabLogin').onclick    = () => { setAccTabActive('tabLogin'); renderLoginView(); };
  if ($('tabSync'))     $('tabSync').onclick     = () => { setAccTabActive('tabSync'); renderSyncForm(); };
  if ($('tabStudy'))    $('tabStudy').onclick    = () => { AudioSys.sfxClick(); renderStudyView(); };
  if ($('tabTimer'))    $('tabTimer').onclick    = () => { AudioSys.sfxClick(); renderTimerView(); };
  if ($('tabSettings')) $('tabSettings').onclick = () => { AudioSys.sfxClick(); renderSettingsView(); };
  if (isFirstRun) renderLoginView();
  else if (initialTab === 'study') renderStudyView();
  else if (initialTab === 'timer') renderTimerView();
  else if (initialTab === 'settings') renderSettingsView();
  else { setAccTabActive('tabSync'); renderSyncForm(); }
}

function openWrongBookPracticeModal() {
  const sl = ensureStudyLog();
  const keys = Object.keys(sl.wrongBook || {});
  if (!keys.length) {
    showToast('🎉 錯題本已經清空囉！');
    return openAccountModal(false, 'study');
  }
  const pickKey = keys[Math.floor(Math.random() * keys.length)];
  const entry = sl.wrongBook[pickKey];
  const bank = QUESTION_BANK[entry.sem];
  const rawQ = (bank && Array.isArray(bank.qs) && entry.idx >= 0) ? bank.qs[entry.idx] : null;
  if (!rawQ) {
    delete sl.wrongBook[pickKey];
    if (typeof persist === 'function') persist();
    return openWrongBookPracticeModal();
  }
  const q = shuffleQuestionOptions(rawQ);
  q._qbKey = pickKey; q._semKey = entry.sem; q._qbIdx = entry.idx; q._isReview = true;

  openModal(`
    <div class="modal-header">
      <h2>📕 錯題特訓（剩餘 ${keys.length} 題）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="font-size:11.5px;color:#ffe08a;margin-bottom:8px;">連續答對 2 次即移出錯題本（目前連對：${entry.rightStreak || 0}/2）｜每答對 1 題獎勵 💰20 金幣</div>
    ${renderQuizPassageHtml(q)}
    <div style="font-size:15px;font-weight:700;margin-bottom:12px;line-height:1.5;">${escHtml(q.q)}</div>
    <div id="wbOpts"></div>
    <div id="wbRes" style="display:none;margin-top:10px;" class="card-item"></div>
  `);
  $('mClose').onclick = () => openAccountModal(false, 'study');
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'quiz-opt-btn';
    b.textContent = `${['A','B','C','D'][i]}. ${opt}`;
    b.onclick = () => {
      G.stats.quizTotal++;
      const ok = (i === q.ans);
      recordStudyOutcome(q, ok);
      if (ok) {
        G.stats.quizCorrect++;
        G.gold = (G.gold || 0) + 20;
        if (typeof updateTopHud === 'function') updateTopHud();
        AudioSys.sfxWin();
      } else {
        AudioSys.sfxWrong();
      }
      if (typeof persist === 'function') persist();
      $('wbOpts').querySelectorAll('button').forEach((bb, j) => {
        bb.disabled = true;
        if (j === q.ans) bb.classList.add('correct');
        else if (j === i && !ok) bb.classList.add('wrong');
      });
      const res = $('wbRes');
      res.style.display = 'block';
      res.innerHTML = `
        <strong style="color:${ok ? '#7ef2c8' : '#ff8a93'}">${ok ? '✅ 答對了！獲得 💰20 金幣！' : `❌ 答錯了！正確答案：${['A','B','C','D'][q.ans]}. ${escHtml(q.opts[q.ans] || '')}`}</strong>
        <div style="margin:6px 0;font-size:12px;color:#e6dcc8;line-height:1.55;">詳解：${escHtml(q.exp || '（無詳解）')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="wbNext" ${ok ? '' : 'disabled'}>${ok ? '下一題 ▶' : '請先閱讀詳解 (1.5s)...'}</button>
          <button type="button" class="btn" id="wbBack">返回學習報表</button>
        </div>
      `;
      $('wbNext').onclick = () => { AudioSys.sfxClick(); openWrongBookPracticeModal(); };
      $('wbBack').onclick = () => { AudioSys.sfxClick(); openAccountModal(false, 'study'); };
      if (!ok) {
        setTimeout(() => {
          const nb = $('wbNext');
          if (nb) { nb.disabled = false; nb.textContent = '下一題 ▶'; }
        }, 1500);
      }
    };
    $('wbOpts').appendChild(b);
  });
}

/* ============================================================
   13. RIGHT-SIDE VIRTUAL JOYSTICK + KEYBOARD + HUD BINDINGS
   ============================================================ */
function initJoystick() {
  // 全域防止手機／平板長按觸發瀏覽器複製、選字、右鍵選單或圖片拖曳
  if (!window._touchGuardInstalled) {
    window._touchGuardInstalled = true;
    const isTextInput = (el) => el && el.closest && el.closest('input, textarea, select');
    document.addEventListener('contextmenu', (e) => {
      if (!isTextInput(e.target)) e.preventDefault();
    });
    document.addEventListener('selectstart', (e) => {
      if (!isTextInput(e.target)) e.preventDefault();
    });
    document.addEventListener('dragstart', (e) => {
      if (!isTextInput(e.target)) e.preventDefault();
    });
  }

  ['joystickZone', 'worldJoystickZone'].forEach(zoneId => {
    const zone = $(zoneId);
    if (!zone) return;
    const base = zone.querySelector('.vjoy-base');
    const knob = zone.querySelector('.vjoy-knob');
    if (!base || !knob) return;

    let activePointerId = null;
    let cachedCx = 0, cachedCy = 0, cachedMax = 30;
    let isSprinting = false;

    const resetStick = () => {
      activePointerId = null;
      isSprinting = false;
      base.classList.remove('dragging', 'sprinting');
      knob.style.transform = 'translate3d(0, 0, 0)';
      INPUT.dx = 0;
      INPUT.dy = 0;
      INPUT.joyActive = false;
      INPUT.joySprint = false;
    };

    const cacheGeom = () => {
      const rect = base.getBoundingClientRect();
      cachedCx = rect.left + rect.width / 2;
      cachedCy = rect.top + rect.height / 2;
      cachedMax = Math.max(18, rect.width * 0.34);
    };

    const updateStick = (clientX, clientY) => {
      if (cachedMax <= 0) cacheGeom();
      let dx = clientX - cachedCx;
      let dy = clientY - cachedCy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, cachedMax);
      const drawDx = dist > 0.001 ? (dx / dist) * clampedDist : 0;
      const drawDy = dist > 0.001 ? (dy / dist) * clampedDist : 0;
      knob.style.transform = `translate3d(${drawDx.toFixed(1)}px, ${drawDy.toFixed(1)}px, 0)`;

      const pullRatio = dist / cachedMax;
      if (pullRatio < 0.14 || dist < 0.001) {
        isSprinting = false;
        base.classList.remove('sprinting');
        INPUT.dx = 0;
        INPUT.dy = 0;
        INPUT.joyActive = false;
        INPUT.joySprint = false;
      } else {
        // 遲滯區間（拉至 86% 以上進入奔跑，退至 74% 以下恢復走路），避免拇指微震造成速度閃爍
        if (!isSprinting && pullRatio >= 0.86) isSprinting = true;
        else if (isSprinting && pullRatio < 0.74) isSprinting = false;
        base.classList.toggle('sprinting', isSprinting);
        // 輸出單位方向向量，確保觸控移動全程穩定不因手指偏離邊緣而驟降速度
        INPUT.dx = dx / dist;
        INPUT.dy = dy / dist;
        INPUT.joyActive = true;
        INPUT.joySprint = isSprinting;
      }
    };

    // 阻斷長按選單與原生捲動／縮放，避免拖曳時誤觸其他按鈕
    base.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
    base.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
    base.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      cacheGeom();
      base.classList.add('dragging');
      try { base.setPointerCapture(e.pointerId); } catch {}
      updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    const endStick = (e) => {
      if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      resetStick();
    };
    base.addEventListener('pointerup', endStick);
    base.addEventListener('pointercancel', endStick);
    base.addEventListener('lostpointercapture', endStick);

    window.addEventListener('blur', resetStick);
  });
}

function triggerDungeonInteract() {
  if (MODE !== 'dungeon' || !DG || !DG.nearbyInteract || $('modalBackdrop').classList.contains('open')) return;
  const it = DG.nearbyInteract;
  if (it.type === 'shop') {
    AudioSys.sfxClick();
    if (typeof openDungeonMiliaDialogue === 'function' && DG && DG.dungeon) {
      openDungeonMiliaDialogue(DG.dungeon.id, () => openShopModal('hub'));
    } else {
      openShopModal('hub');
    }
  } else if (it.type === 'chest') {
    if (it.locked) {
      AudioSys.sfxWrong();
      showToast('🔒 需先擊敗最終大 Boss 才能開啟稀有武器寶箱！');
      return;
    }
    openChestModal(it.target);
  } else if (it.type === 'pot') {
    const pot = it.target;
    if (!pot || pot.broken) return;
    pot.broken = true;
    AudioSys.sfxHit();
    // Spawn terracotta shatter particles!
    DG.potParticles = DG.potParticles || [];
    const cols = ['#b8623d', '#e68e63', '#7d3c22', '#f2c94c'];
    for (let k = 0; k < 10; k++) {
      const ang = (Math.PI * 2 * k) / 10 + Math.random() * 0.4;
      DG.potParticles.push({
        x: pot.x, y: pot.y,
        vx: Math.cos(ang) * (1.2 + Math.random() * 1.6),
        vy: Math.sin(ang) * (1.2 + Math.random() * 1.4) - 1.5,
        sz: 3, col: cols[k % cols.length], life: 18 + Math.floor(Math.random() * 10)
      });
    }
    const roll = Math.random();
    if (roll < 0.30) {
      const mhp = maxHpForLv(G.level);
      const heal = Math.max(3, Math.round(mhp * (0.12 + Math.random() * 0.08)));
      G.hp = Math.min(mhp, G.hp + heal);
      AudioSys.sfxHeal();
      persist();
      showToast(`🏺 打破小陶罐！發現治療草藥，直接回復 ${heal} HP！`);
    } else if (roll < 0.48) {
      G.shards.weapon += 1;
      persist();
      showToast('🏺 打破小陶罐！獲得 武器碎片 ×1！');
    } else if (roll < 0.63) {
      G.shards.armor += 1;
      persist();
      showToast('🏺 打破小陶罐！獲得 裝備碎片 ×1！');
    } else if (roll < 0.78) {
      const buffPick = Math.random();
      if (buffPick < 0.38) {
        G.items.atkElixir = (G.items.atkElixir || 0) + 1;
        persist();
        showToast('🏺 打破小陶罐！獲得增益道具「⚔️ 攻擊強化 ×1」！');
      } else if (buffPick < 0.76) {
        G.items.defElixir = (G.items.defElixir || 0) + 1;
        persist();
        showToast('🏺 打破小陶罐！獲得增益道具「🛡️ 防禦強化 ×1」！');
      } else {
        G.items.hpPot = (G.items.hpPot || 0) + 1;
        persist();
        showToast('🏺 打破小陶罐！獲得補給道具「❤️ 回復藥水 ×1」！');
      }
    } else if (roll < 0.90) {
      const gAdd = Math.max(5, Math.min(120, 5 + Math.floor(Math.random() * 31)));
      G.gold += gAdd;
      persist();
      showToast(`🏺 打破小陶罐！撿到 ${gAdd} 金幣！`);
    }
  } else if (it.type === 'key') {
    const ky = it.target;
    if (!ky || ky.collected) return;
    ky.collected = true;
    G.items.smallKey = (G.items.smallKey || 0) + 1;
    AudioSys.sfxChest();
    persist();
    updateDungeonHeader();
    showToast('🔑 拾取了「小鑰匙」×1！可用於開啟迷宮中鎖上的鐵欄杆。');
  } else if (it.type === 'gate') {
    const gt = it.target;
    if (!gt || gt.opened) return;
    if ((G.items.smallKey || 0) <= 0) {
      AudioSys.sfxWrong();
      showToast('🔒 需要「小鑰匙」才能打開這道鐵欄杆！請先在迷宮中尋找小鑰匙。');
      return;
    }
    G.items.smallKey -= 1;
    gt.opened = true;
    gt.tiles.forEach(([gx, gy]) => { DG.grid[gy][gx] = 0; });
    AudioSys.sfxChest();
    persist();
    updateDungeonHeader();
    showToast(`🔓 使用了 1 把小鑰匙，打開了鎖上的鐵欄杆！（剩餘 ${G.items.smallKey} 把）`);
  } else if (it.type === 'stairs') {
    if (it.locked) {
      AudioSys.sfxWrong();
      showToast('🔒 請先擊敗本層中 Boss，再前往下一層！');
      return;
    }
    AudioSys.sfxChest();
    generateFloor(DG.floor + 1);
    showToast(`🪜 進入第 ${DG.floor} 層！`);
  }
}
if ($('btnDgInteract')) $('btnDgInteract').onclick = (e) => { e.stopPropagation(); triggerDungeonInteract(); };
if ($('btnDgRun')) {
  const stopOnly = (e) => { e.stopPropagation(); };
  $('btnDgRun').addEventListener('pointerdown', stopOnly);
  $('btnDgRun').addEventListener('touchstart', stopOnly, { passive: true });
  $('btnDgRun').addEventListener('mousedown', stopOnly);
  $('btnDgRun').onclick = (e) => { e.stopPropagation(); toggleDungeonRun(); };
}

window._kbDungeonIdx = 0;
function syncKbDungeonChip() {
  const chips = Array.from(document.querySelectorAll('#dungeonChipBar .dungeon-chip'));
  chips.forEach((c, i) => c.classList.toggle('kb-selected', i === window._kbDungeonIdx));
  if (chips[window._kbDungeonIdx]) chips[window._kbDungeonIdx].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function moveKbFocusIn(containerSel, step) {
  const root = document.querySelector(containerSel);
  if (!root) return;
  const items = Array.from(root.querySelectorAll('button:not([disabled]), a.btn, select, input:not([type="hidden"]), textarea')).filter(el => el.offsetParent !== null);
  if (!items.length) return;
  const cur = items.indexOf(document.activeElement);
  const next = cur === -1 ? 0 : (cur + step + items.length) % items.length;
  items[next].focus();
}
window.addEventListener('keydown', e => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  const isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');
  const modalOpen = $('modalBackdrop').classList.contains('open');
  const menuOpen = $('mainMenuDropdown').classList.contains('open');

  if (isTyping) {
    if (e.code === 'Escape') { document.activeElement.blur(); if (modalOpen) closeModal(); }
    return;
  }

  // 1) Modal Navigation (Quizzes, Dungeon Entry, Bag, Shop, Class, Companions, Account)
  if (modalOpen) {
    if (e.code === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (['Digit1','Digit2','Digit3','Digit4'].includes(e.code)) {
      const qOpts = Array.from(document.querySelectorAll('#modalCard .quiz-opt:not([disabled])'));
      const qi = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (qOpts[qi]) { e.preventDefault(); qOpts[qi].click(); return; }
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight') { e.preventDefault(); moveKbFocusIn('#modalCard', 1); return; }
    if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') { e.preventDefault(); moveKbFocusIn('#modalCard', -1); return; }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
      const card = $('modalCard');
      if (card && card.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') {
        e.preventDefault(); document.activeElement.click(); return;
      }
      const defBtn = $('btnEnterDg') || $('btnNextFloor') || card.querySelector('button.btn-green:not([disabled]), button.btn-primary:not([disabled]), button:not([disabled])');
      if (defBtn) { e.preventDefault(); defBtn.click(); }
      return;
    }
    return;
  }

  // 2) Main Menu Dropdown Navigation
  if (menuOpen) {
    if (e.code === 'Escape' || e.code === 'KeyM') { e.preventDefault(); closeMenu(); return; }
    if (e.code === 'ArrowRight' || e.code === 'ArrowDown') { e.preventDefault(); moveKbFocusIn('#mainMenuDropdown', 1); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') { e.preventDefault(); moveKbFocusIn('#mainMenuDropdown', -1); return; }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      if ($('mainMenuDropdown').contains(document.activeElement)) {
        document.activeElement.click();
      } else {
        const firstMenuBtn = $('mainMenuDropdown').querySelector('.menu-grid-btn:not([disabled]), button:not([disabled])');
        if (firstMenuBtn) firstMenuBtn.click();
      }
      return;
    }
    return;
  }

  // Global Main Menu shortcut
  if (e.code === 'KeyM') {
    e.preventDefault();
    if (MODE === 'battle' || BATTLE_TRANSITION.active) {
      closeMenu();
      showToast('⚔️ 戰鬥中無法開啟主選單！');
      return;
    }
    $('btnMainMenu').click();
    moveKbFocusIn('#mainMenuDropdown', 1);
    return;
  }

 // 3) World Map Mode (Free Exploration)
  if (MODE === 'world') {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
      INPUT.keys[e.code] = true;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat && typeof toggleWorldRun === 'function') toggleWorldRun();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (WM && WM.nearbyInteract) { e.preventDefault(); triggerWorldInteract(); }
    } else if (e.code === 'KeyQ' && $('btnStaminaQuiz')) {
      e.preventDefault(); $('btnStaminaQuiz').click();
    }
    return;
  }

  // 4) Dungeon Mode (WASD/Arrows Move, Space Toggle Run, E/Enter Interact, 1 Exit, 2 PrevFloor)
  if (MODE === 'dungeon') {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
      INPUT.keys[e.code] = true;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) toggleDungeonRun();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (DG && DG.nearbyInteract) { e.preventDefault(); triggerDungeonInteract(); }
    } else if (e.code === 'Digit1' && $('btnExitDungeon')) {
      e.preventDefault(); $('btnExitDungeon').click();
    } else if (e.code === 'Digit2' && $('btnPrevFloor') && $('btnPrevFloor').style.display !== 'none') {
      e.preventDefault(); $('btnPrevFloor').click();
    }
    return;
  }

  // 5) Battle Mode (1-9 Direct Action/Skill, Arrows+Enter Navigate, Esc/Backspace Back, A Auto)
  if (MODE === 'battle') {
    const btns = Array.from(document.querySelectorAll('#battleCmdPanel button:not([disabled])')).filter(b => b.offsetParent !== null);
    if (e.code.startsWith('Digit')) {
      const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (idx >= 0 && btns[idx]) { e.preventDefault(); btns[idx].click(); return; }
    }
    if (e.code === 'ArrowRight' || e.code === 'ArrowDown') { e.preventDefault(); moveKbFocusIn('#battleCmdPanel', 1); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') { e.preventDefault(); moveKbFocusIn('#battleCmdPanel', -1); return; }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
      if ($('battleCmdPanel').contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') {
        e.preventDefault(); document.activeElement.click();
      } else if (btns[0]) { e.preventDefault(); btns[0].click(); }
      return;
    }
    if ((e.code === 'Escape' || e.code === 'Backspace') && BT && BT.menuView !== 'main') {
      e.preventDefault(); BT.menuView = 'main'; renderBattleUI(); return;
    }
    if (e.code === 'KeyA' && $('btnAutoBattle')) { e.preventDefault(); $('btnAutoBattle').click(); return; }
  }
});
window.addEventListener('keyup', e => { INPUT.keys[e.code] = false; });

function setMode(m) {
  const prevMode = MODE;
  MODE = m;
  if (document.body) document.body.dataset.mode = m;
  if ($('worldMapImg')) $('worldMapImg').style.display = m === 'world' ? 'block' : 'none';
  if ($('mapLabelsLayer')) $('mapLabelsLayer').style.display = m === 'world' ? 'block' : 'none';
  if ($('worldMapUI')) $('worldMapUI').style.display = m === 'world' ? 'flex' : 'none';
  if ($('townUI')) $('townUI').style.display = m === 'town' ? 'block' : 'none';
  if ($('homesteadUI')) $('homesteadUI').style.display = (m === 'homestead' || m === 'home') ? 'block' : 'none';
  if ($('dungeonUI')) $('dungeonUI').style.display = m === 'dungeon' ? 'block' : 'none';
  if ($('battleUI')) $('battleUI').style.display = m === 'battle' ? 'flex' : 'none';
  if (m === 'battle' && typeof closeMenu === 'function') closeMenu();
  if (typeof AudioSys !== 'undefined' && typeof AudioSys.playBgm === 'function') {
    if (m === 'world') AudioSys.playBgm('world');
    else if (m === 'town' || m === 'homestead' || m === 'home') AudioSys.playBgm('town');
    else if (m === 'dungeon') AudioSys.playBgm('dungeon');
  }
  if (m === 'world') {
    if ((prevMode === 'town' || prevMode === 'dungeon') && typeof refreshWorldBushes === 'function') {
      refreshWorldBushes();
    }
    populateDungeonChips();
    setTimeout(() => {
      if (MODE === 'world' && typeof maybeTriggerContextualGuide === 'function') {
        maybeTriggerContextualGuide('worldMapFirst');
      }
    }, 320);
  }
  updateTopHud();
}

function updateTopHud() {
  if (!G) return;
  $('hudName').textContent = G.account.username;
  $('hudClass').textContent = getClass().name;
  $('hudLv').textContent = `Lv.${G.level}`;
  const mhp = maxHpForLv(G.level), mmp = maxMpForLv(G.level);
  $('hudHpFill').style.width = `${Math.max(0, Math.min(100, (G.hp / mhp) * 100))}%`;
  $('hudMpFill').style.width = `${Math.max(0, Math.min(100, (G.mp / mmp) * 100))}%`;
  $('hudHpTxt').textContent = `${G.hp}/${mhp}`;
  $('hudMpTxt').textContent = `${G.mp}/${mmp}`;
  const mealPill = $('hudMealPill');
  if (mealPill) mealPill.style.display = 'none';
  $('hudStamina').textContent = `${G.stamina}/${G.maxStamina}`;
  $('hudGold').textContent = G.gold;
  const hasDaily = G.daily.lastClaimDate !== todayStr();
  const menuLocked = (MODE === 'battle' || (typeof BATTLE_TRANSITION !== 'undefined' && BATTLE_TRANSITION.active));
  $('btnDaily').classList.toggle('alert', hasDaily);
  $('btnMainMenu').classList.toggle('alert', hasDaily && !menuLocked);
  $('btnMainMenu').classList.toggle('battle-locked', menuLocked);
  $('btnMainMenu').title = menuLocked ? '戰鬥中無法開啟主選單' : '開啟冒險者主選單';
  updateFairyGuidance();
  const shopOk = canUseShop();
  // $('btnShop').onclick = () => { closeMenu(); AudioSys.sfxClick(); openShopModal('hub'); };
  // $('btnShop').onclick = () => { closeMenu(); AudioSys.sfxClick(); openShopModal('hub'); };$('btnShop').title = shopOk ? '前往蜜莉亞的商店' : '商店僅限大地圖或地下城 1F 使用';

  hudAvatarCtx.clearRect(0, 0, 32, 32);
  drawHeroSprite(hudAvatarCtx, 0, 0, 1, G.gender, G.classId, 0, null, null, 'down', true);
}
// （主迴圈 loop() 與啟動初始化已統一移至 06b_fairy_hud_events.js，避免重複定義與雙倍執行）