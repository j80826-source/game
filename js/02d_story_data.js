// === [模組 2D] 主線輕量敘事、專屬 NPC 對話框與觀測檔案簿 ===
// 所有劇情文本集中在 window.STORY_DATA，方便日後直接修改台詞、新增 NPC 或擴充「世界裂縫」章節。
'use strict';

window.STORY_DATA = {
  // === 1. 八座地下城：1F 調查備忘 & 8F「不存在的房間」觀測日誌 ===
  dungeons: {
    1: {
      name: '翠綠試煉洞窟',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '這裡原本只是新手試煉用的 7 層洞窟，但最近魔物變得異常躁動。測繪隊說最底層好像多了一扇不在圖上的門……小心一點，查完就回來。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・翠綠洞窟', icon: '📜', text: '洞窟盡頭的岩壁被切出一道過於平整的黃銅門框，門後空氣帶著一股刺鼻的臭氧味。' },
        { speaker: '殘頁 #1', role: '署名不明', icon: '📄', text: '「……溫度計的指針突然往反方向轉了一格。這裡原本不該存在。」' }
      ]
    },
    2: {
      name: '迷霧叢林遺跡',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '叢林這幾天整日大霧不散，連鳥類都不敢靠近遺跡。如果有發現和翠綠洞窟類似的黃銅門框，請務必記下它的特徵。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・迷霧遺跡', icon: '📜', text: '第 8 層的石壁內側嵌著生鏽的細銅管，表面爬滿了會隨呼吸明滅的發光菌類。' },
        { speaker: '殘頁 #2', role: '署名不明', icon: '📄', text: '「魔物不是從外面跑進來的……牠們是被什麼東西，從牆縫裡『擠』出來的。」' }
      ]
    },
    3: {
      name: '珊瑚深海神殿',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '沿岸潮汐突然紊亂了三天，港口漁船全部停擺。神殿深處的水壓似乎很不正常，多帶點回復藥水吧。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・深海神殿', icon: '📜', text: '這間本應乾燥的密室不斷滲出冰冷鹹水，牆面嵌著一排被刻意磨去大半的眼狀黃銅壓力閥。' },
        { speaker: '觀測紀錄', role: '銅製水壓計', icon: '⏱️', text: '水壓計的指針依然在跳動——數值起伏的頻率，正好與外海失常的巨浪完全一致。' }
      ]
    },
    4: {
      name: '熾熱流沙金字塔',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '沙漠邊境出現了不合季節的熱浪與靜止沙暴。我私下調了舊檔案……但那幾頁剛好被人撕走了。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・流沙金字塔', icon: '📜', text: '踏入這層的瞬間，外頭呼嘯的沙暴聲突然完全歸零，只剩耳膜裡嗡嗡作響的低頻震動。' },
        { speaker: '發現物', role: '舊版公會封條', icon: '🛡️', text: '角落的沙堆裡埋著一塊刻有舊版公會印記的鏽鐵封條——數十年前，早就有人來過並刻意抹去了這裡的紀錄。' }
      ]
    },
    5: {
      name: '齒輪蒸氣工坊',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '這座廢棄工坊曾經供應整個艾瑟利亞的蒸氣動力。布隆以前在這裡當過學徒……他只說，如果有什麼奇怪的聲音，千萬別停下來聽。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '世界調壓樞紐', icon: '⚙️', text: '這裡不是普通倉庫，而是一座名為「世界調壓樞紐」的地下控制室。碎裂的操作台上留著一本緊急停機日誌——' },
        { speaker: '緊急停機日誌', role: '前代大技師', icon: '📕', text: '「我們以為自己找到了永動的蒸氣心臟——只要把那道裂口的脈動導進管線，城市就永遠不會熄燈。……閥門爆裂前，另一側的『某種東西』睜開了一條縫。」' },
        { speaker: '緊急停機日誌', role: '管線匯流圖', icon: '🧭', text: '「所有排壓管線都已失控，匯流座標指向：冰晶冷卻井、火山洩壓爐、虛空終焉神殿。」' }
      ]
    },
    6: {
      name: '霜雪冰晶洞穴',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '確認了，最近的反常寒流是從冰洞深處溢出來的。你帶回來的工坊日誌……我已經不敢再往上呈報給高層了。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '冷卻深井', icon: '❄️', text: '冰層深處封著巨大的冷卻閥與半截碎裂的黃銅觀測儀，玻璃鏡面留著由內而外抓出的細微裂痕。' },
        { speaker: '日誌殘頁', role: '冷卻班紀錄', icon: '📄', text: '「冷卻系統停擺。每到整點，冰壁裡就會傳來極緩慢的……敲擊聲，像是某種東西正在適應這個世界的溫度。」' }
      ]
    },
    7: {
      name: '熔岩火山鍛爐',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '最後一個洩壓口就在火山底部。只要查明管線源頭，我們就知道異常的真正重心在哪裡了……拜託你一定要平安回來。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '洩壓爐心', icon: '🌋', text: '熔岩之上懸著一座早已變形的黃銅爐心，粗大管線發出沉重而規律的轟鳴，像是整座大地都在喘氣。' },
        { speaker: '最終紀錄', role: '前代大技師', icon: '📕', text: '「七個第 8 層都不是獨立房間——它們只是同一個裂縫系統在不同地脈上的洩壓閥。真正的主裂口，就在『虛空終焉神殿』。」' }
      ]
    },
    8: {
      name: '虛空終焉神殿',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '所有線索都收束到這裡了。你不是什麼預言裡的勇者，只是一個接下委託的冒險者……所以我不能命令你。但如果你決定進去，艾瑟利亞的大家都等著你回來。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '主裂口核心', icon: '👁️', text: '這裡沒有神像，也沒有祭壇。只有一座正在緩慢「呼吸」的巨大黃銅心臟，無數管線直接沒入後方一道扭曲、難以直視的細縫之中。' },
        { speaker: '異常感知', role: '？？？？', icon: '🫀', staticFlash: true, heartbeat: true, text: '耳邊的所有風聲都消失了——只剩下一下、又一下，沉重的心跳聲。' }
      ]
    }
  },

  // === 2. 主線結局演出（方案 A：裂縫只能縫合，無法殺死） ===
  ending: [
    { speaker: '結案紀錄', role: '虛空終焉神殿', icon: '⚙️', text: '守門節點崩解的瞬間，所有失控的黃銅壓力閥重新咬合。刺耳的蜂鳴逐漸退去，地脈深處那股令人窒息的壓迫感也緩緩沉寂。' },
    { speaker: '艾瑟利亞城鎮', role: '數日後', icon: '☀️', text: '異常風雨終於散去，久違的暖陽重新灑在中央噴水池與西邊的莊園農田上。公會公告欄貼出了結案告示：「八大遺跡異變調查完畢，世界氣候已恢復穩定。」' },
    { speaker: '異常紀錄', role: '黃銅懷錶', icon: '⏱️', staticFlash: true, heartbeat: true, text: '……然而就在你轉身準備回莊園休息時，口袋裡的黃銅懷錶指針，靜靜往反方向跳了一格。' },
    { speaker: '艾莉', role: '冒險者公會（低語）', npcId: 'npc_guild', text: '……抱歉，公告是寫給鎮民看的。你帶回來的數據顯示，主裂口沒有完全合上，只是縮成了一道針孔大的縫。' },
    { speaker: '艾莉', role: '冒險者公會（低語）', npcId: 'npc_guild', text: '有時候還會有危險的東西從裡面滲出來……之後我們會把那裡封鎖成「世界裂縫」。如果你還願意幫忙的話，報酬和稀有物資，公會一定不會虧待你。' }
  ],

  // === 3. 城鎮 NPC 隨主線進度變化的專屬對話（預留未來新 NPC 直接新增 key 即可！） ===
  // stage: 0 = 過 0~2 關 | 1 = 過 3~4 關 | 2 = 過 5~7 關 | 3 = 過 8 關結局後
  npcs: {
    npc_alchemist: [
      { text: '歡迎光臨～進地下城前要把藥水補齊喔。對了，最近草藥的味道好像有點怪怪的，不過應該沒關係吧？' },
      { text: '你帶回來的素材……我用放大鏡看過了，裡面的結晶紋路好像會跟著海潮一起閃光。別告訴大家，我偷偷把解毒劑配方加強了。' },
      { text: '連蒸氣工坊都出事了啊……難怪我配藥的蒸餾瓶最近總會自己共振。拜託你，一定要把身體照顧好。' },
      { text: '天氣總算放晴了！謝謝你喔，冒險者。……不過要是你還打算去「那個裂縫」，我的藥水永遠替你留著最濃的！' }
    ],
    npc_chef: [
      { text: '歡迎光臨黃銅小館！本店只供應現做內用戰前餐、不能外帶喔。吃飽再進地下城才不容易被嚇到腿軟！' },
      { text: '哎呀，最近冷藏庫的冰塊明明沒退冰，湯鍋卻常常自己冒出微弱的震動……算了，趁熱吃比較重要！' },
      { text: '聽布隆說你進過蒸氣工坊第 8 層了？吃點熱食暖暖身吧……你臉色白得跟沒發酵的麵團一樣。' },
      { text: '鎮上的天氣總算恢復正常啦！以後如果想去巡檢「世界裂縫」，出門前一定要先來吃飽喔！' }
    ],
    npc_smith: [
      { text: '要打裝備嗎？最近鐵砧旁的蒸氣壓力不太穩，搞得我敲鐵都要盯著儀表板看。' },
      { text: '哈，你找到舊版公會的封條啦？……看來有些老傢伙當年沒把事情交代乾淨。這把武器我多幫你淬一遍火。' },
      { text: '……我以前在齒輪蒸氣工坊當過學徒。師父臨走前只說過一句話：「千萬別去第 8 層。」你竟然活著回來了。' },
      { text: '雖然鎮上的鍋爐安靜多了，但我知道還沒完全結束。要進那個「世界裂縫」的話，記得先來把裝備鍛到最頂！' }
    ],
    npc_guild: [
      { text: '歡迎來到冒險者公會。這只是普通的調查委託，查完多出來的樓層就好，不用勉強自己喔。' },
      { text: '……其實有幾份舊檔案是被上層抽走的。我知道不該讓你一個人面對這些，但現在能信任的，也只有你了。' },
      { text: '對不起，當初把你派去蒸氣工坊……原來他們早就知道下面連著什麼。接下來不管你決定繼續調查或停下來，我都支持你。' },
      { text: '辛苦了！今天鎮上真的很平靜呢。……如果準備好要巡檢「世界裂縫」，隨時來櫃台找我。' }
    ],
    // 奇奇：表層愛鬧、底層詭異恐怖感更濃烈！
    npc_jester: [
      { eerie: false, text: '嘿嘿～來玩 60 秒科學搶答吧！別分心喔，如果眼睛一直往角落飄……答題時計時器會數到不該存在的數字。' },
      { eerie: true,  staticFlash: false, text: '嘻嘻，你的反應速度還是很標準呢。我每天都把鎮上每個人的停頓秒數記下來——上週有一個人多停了三秒，昨天晚上，他說他看見噴水池底在對他眨眼。' },
      { eerie: true,  staticFlash: true,  heartbeat: true, text: '工坊的管線早就傳到遊樂場底下了。你聽見了嗎？答錯的時候，那個「喀啦、喀啦」的聲音……不是我的機關在響喔。是它在學你思考。' },
      { eerie: true,  staticFlash: true,  heartbeat: true, text: '恭喜恭喜，全鎮最清醒的冒險者……奇怪，怎麼只剩下你答對的頻率跟表上對得起來了？下次去那個裂縫前，記得別照鏡子，它喜歡笑得太標準的臉。' }
    ]
  },

  // === 4. 地下城 1F 蜜莉亞專屬隨進度對話（隨 1～8 關逐步察覺世界異變） ===
  dungeonMilia: {
    1: { text: '呀呼～我搶在你前面把攤位擺好啦！聽說這裡只是多了一層，應該不會有什麼可怕的東西吧？藥水備足再下去喔！' },
    2: { text: '這片霧……聞起來好像不是樹林的味道，反而有一股鐵鏽混著臭氧的氣味。我的玻璃藥瓶剛剛一直在輕輕互相敲響……應該是濕氣太重吧？' },
    3: { text: '唔……剛才我調配藍藥水的時候，試管裡的水面自己往反方向起了波紋。這間神殿的空氣跟外面的海浪好像在同一個節奏上……你往下走要特別小心喔。' },
    4: { text: '剛才在牆角撿到一張被沙埋住的舊藥方……上面的公會印章跟現在不一樣，關鍵的名字全都被刮掉了。你覺得，公會高層以前是不是也來過這裡？' },
    5: { eerie: true, text: '……對不起，剛才差點把藥水箱打翻了。我本來只是想跟來做生意，可是底下傳上來的低頻震動，跟布隆哥說的一模一樣……這裡根本不是普通遺址，對不對？你看完第 8 層一定要上來告訴我。' },
    6: { text: '冷、冷到連紅藥水都快結霜了……其實我本來想回鎮上的，但總覺得如果連我也走了，你上來時就沒人等你了。對了，剛才我在冰縫裡好像看見一瞬間的反光在眨眼……應該是我看錯了吧？' },
    7: { eerie: true, staticFlash: true, text: '外面的天空……北方真的裂開了一道像黑紅蠟筆劃出來的縫。……我終於明白為什麼每個地下城最底層都會多出那個房間了。我們接下來面對的，真的還只是一個普通委託嗎？' },
    8: { text: '……連我都不知道自己怎麼還有勇氣跟到這裡來。藥水、強化劑、口袋魔法——我把店裡最好的全都搬來了。只要你一出來，我就還在這裡等你。一定要平安回來喔，冒險者。' },
    post: { text: '……呼，外面的天空總算慢慢放晴了呢！不過……以後如果你再去「那個裂縫」，記得還是要來找我拿藥水喔！' }
  }
};

/* ============================================================
   進度狀態存取
   ============================================================ */
function ensureStoryState() {
  if (!G) return { seenF1: [], seenF8: [], seenEnding: false, pendingEnding: false, enteredD7: false };
  if (!G.story || typeof G.story !== 'object') {
    G.story = { seenF1: [], seenF8: [], seenEnding: false, pendingEnding: false, enteredD7: false };
  }
  if (!Array.isArray(G.story.seenF1)) G.story.seenF1 = [];
  if (!Array.isArray(G.story.seenF8)) G.story.seenF8 = [];
  G.story.seenEnding = !!G.story.seenEnding;
  G.story.pendingEnding = !!G.story.pendingEnding;
  G.story.enteredD7 = !!G.story.enteredD7;
  return G.story;
}

function getStoryStage() {
  const cleared = (G && Array.isArray(G.clearedDungeons)) ? G.clearedDungeons : [];
  const cnt = cleared.length;
  if (cleared.includes(8) || cnt >= 8) return 3;
  if (cnt >= 5 || cleared.includes(5)) return 2;
  if (cnt >= 3) return 1;
  return 0;
}

/* ============================================================
   專屬 RPG 底部 NPC 對話框引擎（支援打字機逐字、點擊跳過、白雜訊閃爍）
   ============================================================ */
const _storyDlg = {
  open: false,
  pages: [],
  idx: 0,
  charIdx: 0,
  timer: null,
  typing: false,
  onDone: null
};

function isStoryDialogueOpen() {
  return _storyDlg.open;
}

function _ensureStoryDialogueDom() {
  let el = document.getElementById('storyDialogueOverlay');
  if (el) return el;
  const host = document.getElementById('stage') || document.body;
  el = document.createElement('div');
  el.id = 'storyDialogueOverlay';
  el.innerHTML = `
    <div id="storyStaticOverlay" aria-hidden="true"></div>
    <div id="storyDlgBox" class="story-dlg-box" role="dialog" aria-live="polite">
      <div class="story-dlg-portrait" id="storyDlgPortrait"></div>
      <div class="story-dlg-main">
        <div class="story-dlg-head">
          <div class="story-dlg-speaker-wrap">
            <span class="story-dlg-name" id="storyDlgName"></span>
            <span class="story-dlg-role" id="storyDlgRole"></span>
          </div>
          <button type="button" class="story-dlg-skip" id="storyDlgSkip">⏭️ 跳過</button>
        </div>
        <div class="story-dlg-text" id="storyDlgText"></div>
        <div class="story-dlg-foot">
          <span class="story-dlg-page" id="storyDlgPage"></span>
          <span class="story-dlg-next" id="storyDlgNext">點擊繼續 ▸</span>
        </div>
      </div>
    </div>
  `;
  host.appendChild(el);

  el.querySelector('#storyDlgSkip').addEventListener('click', (e) => {
    e.stopPropagation();
    closeStoryDialogue(true);
  });
  el.addEventListener('click', () => {
    if (!_storyDlg.open) return;
    if (_storyDlg.typing) {
      _finishCurrentStoryLine();
    } else {
      _advanceStoryPage();
    }
  });
  return el;
}

function _triggerStoryStaticFlash(withHeartbeat = false) {
  const ov = document.getElementById('storyStaticOverlay');
  if (ov) {
    ov.classList.remove('active');
    void ov.offsetWidth;
    ov.classList.add('active');
    setTimeout(() => { if (ov) ov.classList.remove('active'); }, 340);
  }
  if (typeof AudioSys !== 'undefined') {
    if (typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(0.30, 0.45);
    if (withHeartbeat && typeof AudioSys.playHeartbeat === 'function') AudioSys.playHeartbeat(0.55);
  }
}

function _finishCurrentStoryLine() {
  if (_storyDlg.timer) { clearInterval(_storyDlg.timer); _storyDlg.timer = null; }
  const page = _storyDlg.pages[_storyDlg.idx];
  const txtEl = document.getElementById('storyDlgText');
  if (txtEl && page) txtEl.textContent = page.text || '';
  _storyDlg.typing = false;
  const nextEl = document.getElementById('storyDlgNext');
  if (nextEl) {
    const isLast = _storyDlg.idx >= _storyDlg.pages.length - 1;
    nextEl.textContent = isLast ? '點擊確認 ▾' : '點擊繼續 ▸';
  }
}

function _renderCurrentStoryPage() {
  const page = _storyDlg.pages[_storyDlg.idx];
  if (!page) return closeStoryDialogue(true);

  const box = document.getElementById('storyDlgBox');
  const portrait = document.getElementById('storyDlgPortrait');
  const nameEl = document.getElementById('storyDlgName');
  const roleEl = document.getElementById('storyDlgRole');
  const txtEl = document.getElementById('storyDlgText');
  const pageEl = document.getElementById('storyDlgPage');
  const nextEl = document.getElementById('storyDlgNext');

  if (box) box.classList.toggle('eerie', !!page.eerie);
  if (nameEl) nameEl.textContent = page.speaker || '';
  if (roleEl) roleEl.textContent = page.role || '';
  if (pageEl) pageEl.textContent = _storyDlg.pages.length > 1 ? `${_storyDlg.idx + 1} / ${_storyDlg.pages.length}` : '';

  if (portrait) {
    if (page.npcId && typeof TOWN_NPCS !== 'undefined' && typeof getNpcPortraitHtml === 'function') {
      const npc = TOWN_NPCS.find(n => n.id === page.npcId);
      portrait.innerHTML = npc ? getNpcPortraitHtml(npc) : `<div class="story-dlg-icon">${page.icon || '💬'}</div>`;
    } else {
      portrait.innerHTML = `<div class="story-dlg-icon">${page.icon || '📜'}</div>`;
    }
  }

  if (page.staticFlash) _triggerStoryStaticFlash(!!page.heartbeat);

  // 打字機逐字播放
  if (_storyDlg.timer) { clearInterval(_storyDlg.timer); _storyDlg.timer = null; }
  const full = String(page.text || '');
  _storyDlg.charIdx = 0;
  _storyDlg.typing = true;
  if (txtEl) txtEl.textContent = '';
  if (nextEl) nextEl.textContent = '…';
  const stepMs = page.eerie ? 34 : 24;
  _storyDlg.timer = setInterval(() => {
    _storyDlg.charIdx++;
    if (txtEl) txtEl.textContent = full.slice(0, _storyDlg.charIdx);
    if (_storyDlg.charIdx >= full.length) {
      _finishCurrentStoryLine();
    }
  }, stepMs);
}

function _advanceStoryPage() {
  if (_storyDlg.idx < _storyDlg.pages.length - 1) {
    _storyDlg.idx++;
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
    _renderCurrentStoryPage();
  } else {
    closeStoryDialogue(false);
  }
}

function closeStoryDialogue() {
  if (_storyDlg.timer) { clearInterval(_storyDlg.timer); _storyDlg.timer = null; }
  _storyDlg.typing = false;
  _storyDlg.open = false;
  const el = document.getElementById('storyDialogueOverlay');
  if (el) el.classList.remove('open');
  const cb = _storyDlg.onDone;
  _storyDlg.onDone = null;
  _storyDlg.pages = [];
  if (typeof cb === 'function') cb();
}

function openStoryDialogue(pages, onDone) {
  if (!Array.isArray(pages) || pages.length === 0) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  const el = _ensureStoryDialogueDom();
  _storyDlg.pages = pages;
  _storyDlg.idx = 0;
  _storyDlg.onDone = onDone || null;
  _storyDlg.open = true;
  // 清空移動按鍵，避免讀劇情時角色自動走動
  if (typeof townKeys !== 'undefined') for (const k in townKeys) delete townKeys[k];
  if (typeof INPUT !== 'undefined' && INPUT.keys) INPUT.keys = {};
  el.classList.add('open');
  _renderCurrentStoryPage();
}

// 鍵盤 Enter / Space / Escape 操作對話框
document.addEventListener('keydown', (e) => {
  if (!_storyDlg.open) return;
  if (e.code === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    closeStoryDialogue(true);
  } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
    e.preventDefault();
    e.stopPropagation();
    if (_storyDlg.typing) _finishCurrentStoryLine();
    else _advanceStoryPage();
  }
}, true);

/* ============================================================
   對話觸發入口：NPC、地下城 1F/8F、結局、公會觀測檔案簿
   ============================================================ */
function openNpcStoryDialogue(npc, onDone) {
  if (!npc) { if (onDone) onDone(); return; }
  const lines = (window.STORY_DATA.npcs && window.STORY_DATA.npcs[npc.id]) || null;
  const stage = getStoryStage();
  let entry = null;
  if (Array.isArray(lines) && lines.length > 0) {
    entry = lines[Math.min(stage, lines.length - 1)];
  }
  const text = (entry && entry.text) ? entry.text : (npc.greeting || '……');
  openStoryDialogue([{
    speaker: npc.name,
    role: npc.role || '',
    npcId: npc.id,
    icon: npc.icon,
    text,
    eerie: !!(entry && entry.eerie),
    staticFlash: !!(entry && entry.staticFlash),
    heartbeat: !!(entry && entry.heartbeat)
  }], onDone);
}

function getDungeonMiliaEntry(dgId) {
  const map = (window.STORY_DATA && window.STORY_DATA.dungeonMilia) || {};
  const cleared = (G && Array.isArray(G.clearedDungeons)) ? G.clearedDungeons : [];
  if (Number(dgId) === 8 && cleared.includes(8) && map.post) return map.post;
  return map[Number(dgId)] || map[1] || { text: '呼～我在地下城一樓入口等你喔！往深層前進前記得補滿藥水！' };
}

function openDungeonMiliaDialogue(dgId, onDone) {
  const entry = getDungeonMiliaEntry(dgId);
  const dgName = (window.STORY_DATA.dungeons && window.STORY_DATA.dungeons[Number(dgId)])
    ? window.STORY_DATA.dungeons[Number(dgId)].name
    : '地下城入口';
  openStoryDialogue([{
    speaker: '藥師・蜜莉亞',
    role: `${dgName} 1F`,
    npcId: 'npc_alchemist',
    icon: '🔔',
    text: entry.text,
    eerie: !!entry.eerie,
    staticFlash: !!entry.staticFlash,
    heartbeat: !!entry.heartbeat
  }], onDone);
}

function maybeTriggerDungeonStory(dgId, floorNum) {
  if (!G || !dgId) return;
  const dgData = window.STORY_DATA.dungeons && window.STORY_DATA.dungeons[dgId];
  if (!dgData) return;
  const st = ensureStoryState();
  const isF1 = floorNum === 1;
  const isF8 = floorNum === 8;
  if (!isF1 && !isF8) return;
  if (isF1 && st.seenF1.includes(dgId)) return;
  if (isF8 && st.seenF8.includes(dgId)) return;

  const pages = isF1 ? dgData.f1 : dgData.f8;
  if (!Array.isArray(pages) || pages.length === 0) return;

  if (isF1) st.seenF1.push(dgId);
  if (isF8) st.seenF8.push(dgId);
  if (typeof persist === 'function') persist();

  setTimeout(() => {
    if (typeof MODE !== 'undefined' && MODE !== 'dungeon') return;
    openStoryDialogue(pages);
  }, 260);
}

function maybeTriggerEndingStory() {
  if (!G || G._isGuestPlaceholder) return;
  const st = ensureStoryState();
  if (!st.pendingEnding || st.seenEnding) return;
  st.pendingEnding = false;
  st.seenEnding = true;
  if (typeof persist === 'function') persist();
  setTimeout(() => {
    if (typeof MODE !== 'undefined' && MODE !== 'town') return;
    openStoryDialogue(window.STORY_DATA.ending);
  }, 380);
}

function openStoryCodexModal() {
  const st = ensureStoryState();
  const entries = Object.entries(window.STORY_DATA.dungeons || {});
  const totalLogs = entries.length * 2 + 1;
  const unlockedLogs = entries.reduce((sum, [id]) => {
    const numId = Number(id);
    return sum + (st.seenF1.includes(numId) ? 1 : 0) + (st.seenF8.includes(numId) ? 1 : 0);
  }, 0) + (st.seenEnding ? 1 : 0);

  const cardsHtml = entries.map(([id, dg]) => {
    const numId = Number(id);
    const hasF1 = st.seenF1.includes(numId);
    const hasF8 = st.seenF8.includes(numId);
    const f1Txt = hasF1 ? dg.f1.map(p => p.text).join(' ') : '（尚未調查該地下城 1F）';
    const f8Txt = hasF8 ? dg.f8.map(p => p.text).join('<br>') : '（尚未抵達第 8 層「不存在的房間」）';
    return `<div style="background:rgba(28,18,12,0.82);border:1px solid ${hasF8 ? '#e5b24c' : '#59442d'};border-radius:8px;padding:9px;margin-bottom:7px;font-size:11.5px;line-height:1.55;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <strong style="color:${hasF8 ? '#ffe49e' : '#c4b49a'};">#${id} ${dg.name}</strong>
        <span style="font-size:10.5px;color:${hasF8 ? '#7ef2c8' : '#96897d'};">${hasF1 ? '1F✓' : '1F－'} ｜ ${hasF8 ? '8F✓' : '8F－'}</span>
      </div>
      <div style="color:${hasF1 ? '#dfd0b8' : '#7a6f62'};margin-bottom:3px;"><strong style="color:#a8d8ff;">1F 備忘：</strong>${f1Txt}</div>
      <div style="color:${hasF8 ? '#f2dfbd' : '#6e6357'};"><strong style="color:#ffd885;">8F 日誌：</strong>${f8Txt}</div>
    </div>`;
  }).join('');

  const endHtml = st.seenEnding
    ? `<div style="background:rgba(20,12,26,0.88);border:1.5px solid #c9933b;border-radius:8px;padding:9px;margin-bottom:7px;font-size:11.5px;line-height:1.55;">
        <strong style="color:#ffe066;">🏁 結案紀錄：主裂口縫合與《世界裂縫》</strong>
        <div style="color:#e6d5b8;margin-top:3px;">${window.STORY_DATA.ending.map(p => p.text).join('<br>')}</div>
      </div>`
    : `<div style="background:rgba(24,18,14,0.65);border:1px dashed #6b5640;border-radius:8px;padding:9px;margin-bottom:7px;font-size:11.5px;color:#8c7f72;">🔒 結案紀錄：通關「虛空終焉神殿」後解鎖</div>`;

  const body = `
    <div class="modal-header">
      <h2>📖 觀測檔案簿（${unlockedLogs} / ${totalLogs}）</h2>
      <button class="close-btn" onclick="openGuildModal(TOWN_NPCS.find(n=>n.id==='npc_guild'))">返回公會</button>
    </div>
    <div style="font-size:11.5px;color:#cbb18e;margin-bottom:8px;">記錄各地城「第 8 層」異常房間的調查日誌。</div>
    <div style="max-height:360px;overflow-y:auto;padding-right:2px;">
      ${endHtml}
      ${cardsHtml}
    </div>
  `;
  if (typeof showTownModal === 'function') showTownModal(body);
  else if (typeof openModal === 'function') openModal(body);
}
