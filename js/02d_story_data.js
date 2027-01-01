// === [模組 2D] 主線輕量敘事、專屬 NPC 對話框與觀測檔案簿 ===
// 所有劇情文本集中在 window.STORY_DATA，方便日後直接修改台詞、新增 NPC 或擴充「世界裂縫」章節。
'use strict';

window.STORY_DATA = {
  // === 1. 八座地下城：1F 調查備忘 & 8F「不存在的房間」觀測日誌 ===
  dungeons: {
    1: {
      name: '翠綠試煉洞窟',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '這裡原本只是新手試煉用的 7 層洞窟，但最近魔物變得異常躁動。測繪隊說最底層好像多了一扇不在圖上的門……別太勉強，查完就回來。' }
      ],
      midBossDefeat: [
        { speaker: '導航妖精・露娜', role: '深層異樣感應', portraitType: 'fairy', icon: '🧚‍♀️', eerie: true, text: '呼，幹得好！不過……你有沒有聞到空氣裡有一股金屬發熱的味道？越往深層走，牆面好像開始滲出怪異的氣息了，接下來一定要多留意四周喔！' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・翠綠洞窟', icon: '📜', text: '洞窟盡頭的岩壁被切出一道過於平整的黃銅門框，門後空氣帶著一股刺鼻的臭氧味。' },
        { speaker: '殘頁 #1', role: '署名不明', icon: '📄', text: '「……溫度計的指針突然往反方向轉了一格。這裡原本不該存在。」' }
      ],
      clearReport: [
        { speaker: '接待員・艾莉', role: '第一章・調查回報', npcId: 'npc_guild', icon: '📜', text: '辛苦你平安歸來了！……咦？你說洞窟最底下真的出現了黃銅門框，還有署名不明的觀測殘頁？看來這絕不是普通的地層坍塌……' }
      ]
    },
    2: {
      name: '迷霧叢林遺跡',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '叢林這幾天整日大霧不散，連鳥類都不敢靠近遺跡。霧氣裡魔物的警覺性很高，多利用屬性弱點壓制牠們。如果有發現和翠綠洞窟類似的黃銅門框，請務必記下它的特徵。' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '第 8 層・迷霧遺跡', icon: '📜', text: '第 8 層的石壁內側嵌著生鏽的細銅管，表面爬滿了會隨呼吸節奏明滅的發光菌類。' },
        { speaker: '殘頁 #2', role: '署名不明', icon: '📄', text: '「魔物不是從外面跑進來的……牠們是被什麼東西，從牆縫裡『擠』出來的。」' }
      ],
      clearReport: [
        { speaker: '接待員・艾莉', role: '第二章・調查回報', npcId: 'npc_guild', icon: '📜', text: '……從牆縫裡被「擠」出來的？這句話到底是什麼意思……我去翻翻公會地下書庫的舊卷宗，總覺得這件事以前發生過。' }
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
      ],
      clearReport: [
        { speaker: '鐵匠・布隆', role: '蒸氣打鐵舖', npcId: 'npc_smith', icon: '⚒️', text: '哈，你找到舊版公會的封條啦？……看來有些老傢伙當年沒把事情交代乾淨。這把武器我多幫你淬一遍火，接下來不會只是單純的調查了。' },
        { speaker: '接待員・艾莉', role: '第四章・調查回報', npcId: 'npc_guild', icon: '📜', text: '對不起，我原本以為這只是單純的自然異變……既然連公會高層都在隱瞞，現在能信任的，也只有你了。' }
      ]
    },
    5: {
      name: '齒輪蒸氣工坊',
      f1: [
        { speaker: '艾莉', role: '冒險者公會', npcId: 'npc_guild', text: '這座廢棄工坊曾經供應整個艾瑟利亞的蒸氣動力。布隆以前在這裡當過學徒……他只說，如果有什麼奇怪的聲音，千萬別停下來聽。' },
        { speaker: '鐵匠・布隆', role: '行前叮囑回想', npcId: 'npc_smith', icon: '⚒️', text: '……師父臨走前只對我說過一句話：「如果有什麼奇怪的聲音，千萬別停下來聽，更千萬別去第 8 層。」' }
      ],
      f8: [
        { speaker: '觀測日誌', role: '世界調壓樞紐', icon: '⚙️', text: '這裡不是普通倉庫，而是一座名為「世界調壓樞紐」的地下控制室。碎裂的操作台上留著一本緊急停機日誌——' },
        { speaker: '緊急停機日誌', role: '前代大技師', icon: '📕', text: '「我們以為自己找到了永動的蒸氣心臟——只要把那道裂口的脈動導進管線，城市就永遠不會熄燈。……閥門爆裂前，另一側的『某種東西』睜開了一條縫。」' },
        { speaker: '緊急停機日誌', role: '管線匯流圖', icon: '🧭', text: '「所有排壓管線都已失控，匯流座標指向：冰晶冷卻井、火山洩壓爐、虛空終焉神殿。」' }
      ],
      clearReport: [
        { speaker: '接待員・艾莉', role: '第五章・真相揭露', npcId: 'npc_guild', icon: '📜', text: '原來如此……前代大技師企圖抽取裂口的能量來供應整個世界，卻意外打開了另一側的門，公會高層則把整場事故封存了數十年……' },
        { speaker: '接待員・艾莉', role: '第五章・真相揭露', npcId: 'npc_guild', icon: '📜', text: '對不起，把你捲進這麼危險的事。接下來不管你決定繼續追查源頭，或是停下來休息，我都支持你。' },
        { speaker: '鐵匠・布隆', role: '蒸氣打鐵舖', npcId: 'npc_smith', icon: '⚒️', text: '……你竟然活著從工坊第 8 層回來了。既然已經知道管線指向北方，那我就陪你把裝備打到最頂！' }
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
        { speaker: '最終紀錄', role: '前代大技師', icon: '📕', text: '「七個第 8 層都不是獨立房間——它們只是同一個裂縫系統在不同地脈上的洩壓閥。真正的主裂口，就在『虛空終焉神殿』。」' },
        { speaker: '導航妖精・露娜', role: '決戰前的心聲', portraitType: 'fairy', icon: '🧚‍♀️', text: '……其實剛才我的翅膀一直在發抖。連我這個只懂導航的小妖精都感覺得到，東北方那座高台上，有一股龐大到難以形容的東西正盯著這裡。不管最後一步有多可怕，我都陪你走完！' }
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
    { speaker: '艾莉', role: '冒險者公會（低語）', npcId: 'npc_guild', text: '有時候還會有危險的東西從裡面滲出來……之後我們會把那裡封鎖成「世界裂縫」。如果你還願意幫忙的話，報酬和稀有物資，公會一定不會虧待你。' },
    { speaker: '導航妖精・露娜', role: '冒險引路人', portraitType: 'fairy', icon: '🧚‍♀️', text: '看來我們的冒險還沒結束呢！無論是去莊園種田、帶隨從遠征，還是再次踏進深處巡檢裂縫，隨時叫我一聲就好囉♪' }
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
  },

  // 導航妖精（露娜）初入遊戲世界觀介紹與公會引導（序章）
  fairyWorldIntro: [
    {
      speaker: '導航妖精・露娜',
      role: '序章・冒險引路人',
      portraitType: 'fairy',
      icon: '🧚‍♀️',
      text: '嗨！你終於醒啦～我是負責協助新進冒險者的導航妖精「露娜」！歡迎來到綠意與蒸氣齒輪共存的邊境重鎮——「艾瑟利亞」。'
    },
    {
      speaker: '導航妖精・露娜',
      role: '序章・世界異變簡報',
      portraitType: 'fairy',
      icon: '🧚‍♀️',
      text: '這座城鎮仰賴地脈蒸氣與黃銅機關運轉，原本既平靜又熱鬧……但從不久前開始，各地的氣候突然出現反常劇變，野外的魔物也變得異常躁動。'
    },
    {
      speaker: '導航妖精・露娜',
      role: '序章・不存在的第 8 層',
      portraitType: 'fairy',
      icon: '🧚‍♀️',
      text: '更奇怪的是，測繪隊回報說——周邊八座原本只有 7 層的地下城，最深處竟然全都不約而同多出了「不存在的第 8 層」。'
    },
    {
      speaker: '導航妖精・露娜',
      role: '序章・下一步指引',
      portraitType: 'fairy',
      icon: '🧚‍♀️',
      text: '冒險者公會正在緊急召集人手調查真相！先往城鎮左下方走，到藍色屋頂的「冒險者公會」找門口的「接待員・艾莉」報到並接下第一份主線委託吧！'
    }
  ],

  // 情境式「適時登場」漸進導覽（初次進入對應情境時觸發一次，零後端用語）
  guides: {
    townFacilities: [
      {
        speaker: '導航妖精・露娜',
        role: '城鎮設施導覽',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '順帶一提，出城前別忘了善用鎮上的好幫手：打鐵舖的布隆能鍛造強化裝備、藥師蜜莉亞提供藥水與技能卡、黃銅小館的蘿莎能做暖呼呼的戰前餐，往西走還能進入專屬莊園種田與照顧隨從喔！'
      }
    ],
    worldMapFirst: [
      {
        speaker: '導航妖精・露娜',
        role: '大地圖導覽 1/2',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '哇，我們踏出城門了！照著公會告訴你的方位往外探索，就能找到各座地下城的入口。'
      },
      {
        speaker: '導航妖精・露娜',
        role: '大地圖導覽 2/2',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '每次挑戰地下城會消耗 1 點體力；如果體力用完了，點下方「補體力」答題就能立刻恢復！已探索過的區域也能透過「快速移動」省下趕路時間喔♪'
      }
    ],
    dungeon1F: [
      {
        speaker: '導航妖精・露娜',
        role: '地下城探索導覽 1/2',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '進入地下城了！一樓入口旁都有蜜莉亞的補給攤位，出發前記得確認藥水是否帶夠。每條支線死胡同裡都藏著寶箱——答題升級寶箱，能開出珍貴的結晶碎片與飾品喔！'
      },
      {
        speaker: '導航妖精・露娜',
        role: '地下城探索導覽 2/2',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '找到灰色的岩石樓梯就能往更深層前進。如果中途想先回城鎮整頓，離開時會自動記住目前所在樓層，下次再回來接續挑戰！（擊敗大首領後離開才會重新從一樓開始）'
      }
    ],
    deepAnomaly: [
      {
        speaker: '導航妖精・露娜',
        role: '深層異變警告',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        eerie: true,
        text: '小心！越過中層之後，牆面偶爾會突然伸出詭異的觸手，碰到會損失體力，走過轉角時一定要看準時機！另外，如果背景音樂突然消失並傳來雜訊與心跳聲，代表極度危險的「殺手怪物」正在逼近，沒把握時千萬別硬拚，立刻撤退保命！'
      }
    ],
    skillSlotFull: [
      {
        speaker: '導航妖精・露娜',
        role: '技能配置提點',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '你的招式越來越豐富囉！主角最多能同時攜帶 8 個主動或被動技能（普通攻擊不佔格子），多出來的招式都會妥善收在技能庫裡，隨時都能打開「背包 → 技能調整」自由替換！'
      }
    ],
    lv30JobChange: [
      {
        speaker: '導航妖精・露娜',
        role: '進階轉職祝賀',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '恭喜你達成 Lv.30！你已經獲得唯一一次「進階轉職」的資格囉！回到城鎮後打開右上角主選單的「角色與轉職」，就能選擇成為高爆擊的盜賊、擅長守護回復的牧師，或火力強大的砲師！'
      }
    ],
    expeditionUnlock: [
      {
        speaker: '導航妖精・露娜',
        role: '遠征隊擴編通知',
        portraitType: 'fairy',
        icon: '🧚‍♀️',
        text: '太棒了！隨著你在流沙金字塔的調查告一段落，冒險者公會的「隨從遠征隊」已經開放擴編第二支隊伍囉！記得找艾莉看看，讓更多夥伴幫忙帶回稀有素材吧♪'
      }
    ]
  },

  // 導航妖精（露娜）第一次進入戰鬥的畫面功能導覽（含聚光燈高亮・零後端用語）
  battleTutorial: [
    {
      target: null,
      role: '新手戰鬥導覽 1/6',
      text: '第一次進入戰鬥別緊張！我是導航妖精「露娜」～在開打前，讓我花幾秒鐘帶你認識戰鬥畫面上的每個區域吧！（隨時可點右上角跳過）'
    },
    {
      target: '#btPlayerCard',
      role: '我方狀態與隨從欄 2/6',
      text: '左上角顯示你的生命值、魔力值、目前生效的強化或異常狀態，以及並肩作戰的隨從夥伴。記得隨時留意血量，別讓生命歸零囉！'
    },
    {
      target: '#btEnemyCard',
      role: '敵方情報與弱點 3/6',
      text: '右上角是敵人的等級、類型與「屬性弱點／抗性」。打中弱點不但更痛、有機會震懾敵人，還能開啟綠色的「追擊良機」（答題直接終結一般怪，或重創大首領）！首領還擁有黃銅護盾，擊破就能讓牠暫時無法行動。'
    },
    {
      target: '#battleLogPanel',
      role: '戰鬥過程紀錄 4/6',
      text: '這裡會即時記下每一回合的傷害、治療、弱點提示、異常狀態與敵人動向。如果剛才沒看清楚發生什麼事，往這裡回顧就對了！'
    },
    {
      target: '#battleCmdPanel',
      role: '戰鬥指令操作區 5/6',
      text: '下方就是你出招的地方！「攻擊」會揮舞武器進攻；「技能」消耗魔力或體力施放屬性招式打弱點；「道具」分為「回復類」與「攻擊類（口袋魔法）」兩層選單；遇到強敵或殺手怪物時也能選擇「逃跑」暫避鋒芒。'
    },
    {
      target: null,
      role: '準備開戰 6/6',
      text: '都記住了嗎？接下來就靠你的智慧與勇氣贏得勝利吧！之後隨時點右上角的我，都能再次查看冒險指南或重播這段教學喔♪'
    }
  ],

  // 八大地下城出城鎮（南門）後的實際方位與路線指引（嚴格對齊 02_world_map.js WM_SECTORS_DEF）
  dungeonDirections: {
    1: {
      dgId: 1, name: '翠綠試煉洞窟', minLv: 1, dirShort: '西南方', region: '微風草原村郊',
      routeText: '走出城鎮南門後，沿著大路往「西南方」前進，穿過翡翠平原湖畔就能在「微風草原村郊」找到入口！'
    },
    2: {
      dgId: 2, name: '迷霧叢林遺跡', minLv: 6, dirShort: '正西方', region: '迷霧沼澤林',
      routeText: '走出城鎮後順著橫向大道一路往「正西方」直走，穿過古林遺跡高地即可抵達西側盡頭的「迷霧沼澤林」！'
    },
    3: {
      dgId: 3, name: '珊瑚深海神殿', minLv: 12, dirShort: '西南方最南端海岸', region: '陽光棕櫚海濱',
      routeText: '出城後往「西南方」一路南下直抵大陸最南端海邊，神殿入口就在西南角的「陽光棕櫚海濱」！'
    },
    4: {
      dgId: 4, name: '熾熱流沙金字塔', minLv: 20, dirShort: '東南方沙漠', region: '熾熱流沙沙漠',
      routeText: '出城後往南再轉向「東南方」，穿越黃沙遺跡峽谷到底部東南角的「熾熱流沙沙漠」就能看見金字塔！'
    },
    5: {
      dgId: 5, name: '齒輪蒸氣工坊', minLv: 28, dirShort: '正東方', region: '急流蒸氣溪谷',
      routeText: '這座工坊離城鎮很近！出城後沿著大道往「正東方」走一小段，就在城鎮東側緊鄰的「急流蒸氣溪谷」！'
    },
    6: {
      dgId: 6, name: '霜雪冰晶洞穴', minLv: 38, dirShort: '西北方雪山', region: '霜雪山嶺',
      routeText: '出城後先往西行，再一路朝北攀登至大陸最左上角（西北方）的「霜雪山嶺」，記得備妥補給再上山！'
    },
    7: {
      dgId: 7, name: '熔岩火山鍛爐', minLv: 50, dirShort: '北偏西方高地', region: '熔岩火山脊',
      routeText: '出城後往西走一區、再直接往北上山，目標就在城鎮西北上方的「熔岩火山脊」，那裡的地脈壓力極高，請務必小心！'
    },
    8: {
      dgId: 8, name: '虛空終焉神殿', minLv: 64, dirShort: '東北方高台', region: '虛空終焉高台',
      routeText: '出城後往東再往北，登上大陸右上角（東北方）黑紅裂縫籠罩的「虛空終焉高台」——所有異變的源頭就在那裡！'
    }
  },

  // 公會八個主線任務【探索地下城】接取時的專屬漸進對話（每次接取皆不同）
  mainQuestAccept: {
    1: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第一章', npcId: 'npc_guild', icon: '📜',
        text: '歡迎加入本次特別調查行動！最近艾瑟利亞周邊的氣壓計接連失靈，原本溫馴的野外魔物也變得異常躁動，連商隊都不敢隨意出城了。'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第一章', npcId: 'npc_guild', icon: '🧭',
        text: '第一份主線任務，請你先前往城鎮出城後「西南方」微風草原上的【#1 翠綠試煉洞窟】，掃蕩盤踞最深處的首領並確認洞窟底層是否有異狀吧！'
      }
    ],
    2: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第二章', npcId: 'npc_guild', icon: '📜',
        text: '辛苦你平安歸來了！……咦？你說翠綠試煉洞窟底下竟然出現了舊地圖上沒有的「第 8 層」與黃銅管線？這和我們剛收到的西方林區報告不謀而合……'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第二章', npcId: 'npc_guild', icon: '🧭',
        text: '城鎮「正西方」盡頭的迷霧沼澤林最近終日籠罩在散不開的怪霧裡。請前往【#2 迷霧叢林遺跡】深入最底層調查，看看那裡是否也出現了同樣的異常結構！'
      }
    ],
    3: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第三章', npcId: 'npc_guild', icon: '📜',
        text: '連叢林遺跡最深處也多出了一模一樣的「第 8 層」……這絕對不是自然坍塌。我昨晚翻遍公會地下書庫，發現西南海岸的潮汐紀錄也出現了反常的共振波形。'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第三章', npcId: 'npc_guild', icon: '🧭',
        text: '下一站請往「西南方最南端海岸」出發，前往陽光棕櫚海濱的【#3 珊瑚深海神殿】。海水壓力與魔物強度都會明顯提升，出發前別忘了先整理好裝備與藥水喔！'
      }
    ],
    4: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第四章', npcId: 'npc_guild', icon: '📜',
        text: '……我得偷偷告訴你一件事。在整理你帶回來的三份測繪紀錄時，我在舊檔案夾層發現幾頁被塗黑的公會先遣隊日誌，上面提到的座標正好指向東南方的沙漠。'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第四章', npcId: 'npc_guild', icon: '🧭',
        text: '出城後往南再轉往「東南方沙漠」，就能抵達【#4 熾熱流沙金字塔】。那裡最近颳起了逆向旋轉的沙暴，請幫我查清楚先遣隊當年究竟在最底層封存了什麼！'
      }
    ],
    5: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第五章', npcId: 'npc_guild', icon: '📜',
        text: '不好了，冒險者！就在你從沙漠回來的路上，城鎮「正東方」緊鄰的廢棄蒸氣工坊突然在無人點火的狀態下自行運轉起來，連公會牆上的黃銅鐘擺都開始忽快忽慢！'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第五章', npcId: 'npc_guild', icon: '🧭',
        text: '鐵匠布隆說工坊地底的管線根本不是通往城鎮鍋爐，而是往更深的地脈延伸……請出城往「正東方」急流蒸氣溪谷趕往【#5 齒輪蒸氣工坊】，阻止裡頭失控的機械巨神！'
      }
    ],
    6: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第六章', npcId: 'npc_guild', icon: '📜',
        text: '原來如此……五座地下城底層的黃銅管線與裂隙，全部像縫線一樣朝著「北方山脈」匯聚！難怪越往北走，氣候扭曲與殺手怪物的氣息就越強烈。'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第六章', npcId: 'npc_guild', icon: '🧭',
        text: '我們必須鎖定源頭的座標。請出城後往西再一路北上，前往大陸左上角「西北方雪山」的【#6 霜雪冰晶洞穴】，調查極寒冰層底下被凍結的觀測核心！'
      }
    ],
    7: [
      {
        speaker: '接待員・艾莉', role: '主線委託・第七章', npcId: 'npc_guild', icon: '📜', eerie: true,
        text: '……你聽見了嗎？連城鎮地底都開始傳來像是心跳一樣的低鳴了。公會本部的緊急密令剛剛送達——北方地脈的壓力閥已經瀕臨極限。'
      },
      {
        speaker: '接待員・艾莉', role: '主線委託・第七章', npcId: 'npc_guild', icon: '🧭',
        text: '請出城往西一區再往北登山，前往城鎮「北偏西方高地」熔岩火山脊的【#7 熔岩火山鍛爐】。一旦踏入那裡，真正的裂縫恐怕就會顯露出來……請務必萬分小心！'
      }
    ],
    8: [
      {
        speaker: '接待員・艾莉', role: '最終主線委託・第八章', npcId: 'npc_guild', icon: '📜', eerie: true, staticFlash: true,
        text: '北方天空那道黑紅色的巨大裂縫……全鎮的人都看見了。原來這世界異常的氣候、湧現的魔物，還有所有地下城多出來的第 8 層，全都是從那道主裂口滲出來的。'
      },
      {
        speaker: '接待員・艾莉', role: '最終主線委託・第八章', npcId: 'npc_guild', icon: '🧭',
        text: '這是公會最後、也是最高等級的主線委託——請出城往「東北方高台」前往【#8 虛空終焉神殿】，在最深處重新啟動縫合錨點。艾瑟利亞的大家都會在這裡等你平安回來！'
      }
    ]
  }
};

/* ============================================================
   進度狀態存取
   ============================================================ */
function ensureStoryState() {
  if (!G) return { seenF1: [], seenF8: [], seenGuides: [], seenReports: [], seenMidBoss: [], seenEnding: false, pendingEnding: false, enteredD7: false, seenFairyIntro: false, seenBattleIntro: false, lastGuidedDepartureDgId: 0 };
  if (!G.story || typeof G.story !== 'object') {
    G.story = { seenF1: [], seenF8: [], seenGuides: [], seenReports: [], seenMidBoss: [], seenEnding: false, pendingEnding: false, enteredD7: false, seenFairyIntro: false, seenBattleIntro: false, lastGuidedDepartureDgId: 0 };
  }
  if (!Array.isArray(G.story.seenF1)) G.story.seenF1 = [];
  if (!Array.isArray(G.story.seenF8)) G.story.seenF8 = [];
  if (!Array.isArray(G.story.seenGuides)) G.story.seenGuides = [];
  if (!Array.isArray(G.story.seenReports)) G.story.seenReports = [];
  if (!Array.isArray(G.story.seenMidBoss)) G.story.seenMidBoss = [];
  G.story.seenEnding = !!G.story.seenEnding;
  G.story.pendingEnding = !!G.story.pendingEnding;
  G.story.enteredD7 = !!G.story.enteredD7;
  G.story.seenFairyIntro = !!G.story.seenFairyIntro;
  G.story.seenBattleIntro = !!G.story.seenBattleIntro;
  G.story.lastGuidedDepartureDgId = Number(G.story.lastGuidedDepartureDgId || 0);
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
    if (page.portraitType === 'fairy') {
      portrait.innerHTML = `<canvas id="storyDlgFairyCvs" width="64" height="64" style="width:100%;height:100%;"></canvas>`;
      const fCvs = document.getElementById('storyDlgFairyCvs');
      const srcFairy = document.getElementById('fairyCanvas');
      if (fCvs && fCvs.getContext) {
        const fCtx = fCvs.getContext('2d');
        if (typeof drawGuideFairy === 'function' && srcFairy) {
          drawGuideFairy(typeof animTick === 'number' ? animTick : 0);
          fCtx.clearRect(0, 0, 64, 64);
          fCtx.drawImage(srcFairy, 0, 0, 64, 64);
        } else {
          portrait.innerHTML = `<div class="story-dlg-icon">🧚‍♀️</div>`;
        }
      }
    } else if (page.npcId && typeof TOWN_NPCS !== 'undefined' && typeof getNpcPortraitHtml === 'function') {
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

function maybeTriggerContextualGuide(guideKey, onDone = null, force = false) {
  if (!G || G._isGuestPlaceholder || !G.account || !G.account.username) return false;
  const guides = (window.STORY_DATA && window.STORY_DATA.guides) || {};
  const pages = guides[guideKey];
  if (!Array.isArray(pages) || !pages.length) return false;
  const st = ensureStoryState();
  if (!force) {
    if (st.seenGuides.includes(guideKey)) return false;
    const bd = document.getElementById('modalBackdrop');
    if (bd && bd.classList.contains('open')) return false;
    if (isStoryDialogueOpen()) return false;
  }
  if (!st.seenGuides.includes(guideKey)) st.seenGuides.push(guideKey);
  if (typeof persist === 'function') persist();
  openStoryDialogue(pages, onDone);
  return true;
}

function maybeTriggerDungeonMidBossStory(dgId, onDone = null) {
  if (!G || !dgId) return false;
  const numId = Number(dgId);
  const st = ensureStoryState();
  const dgData = window.STORY_DATA.dungeons && window.STORY_DATA.dungeons[numId];
  const pages = (dgData && Array.isArray(dgData.midBossDefeat) && !st.seenMidBoss.includes(numId))
    ? dgData.midBossDefeat
    : null;
  if (pages && pages.length) {
    st.seenMidBoss.push(numId);
    if (typeof persist === 'function') persist();
    openStoryDialogue(pages, () => {
      if (!maybeTriggerContextualGuide('deepAnomaly', onDone)) {
        if (typeof onDone === 'function') onDone();
      }
    });
    return true;
  }
  return maybeTriggerContextualGuide('deepAnomaly', onDone);
}

function maybeTriggerMainQuestReportStory(dgId, onDone = null) {
  if (!G || !dgId) return false;
  const numId = Number(dgId);
  const st = ensureStoryState();
  const dgData = window.STORY_DATA.dungeons && window.STORY_DATA.dungeons[numId];
  const pages = (dgData && Array.isArray(dgData.clearReport) && !st.seenReports.includes(numId))
    ? dgData.clearReport
    : null;
  const afterReport = () => {
    if (numId === 4 && !st.seenGuides.includes('expeditionUnlock')) {
      maybeTriggerContextualGuide('expeditionUnlock', onDone, true);
      return;
    }
    if (typeof onDone === 'function') onDone();
  };
  if (pages && pages.length) {
    st.seenReports.push(numId);
    if (typeof persist === 'function') persist();
    openStoryDialogue(pages, afterReport);
    return true;
  }
  if (numId === 4 && !st.seenGuides.includes('expeditionUnlock')) {
    return maybeTriggerContextualGuide('expeditionUnlock', onDone, true);
  }
  return false;
}

function maybeTriggerDungeonStory(dgId, floorNum) {
  if (!G || !dgId) return;
  const dgData = window.STORY_DATA.dungeons && window.STORY_DATA.dungeons[dgId];
  const st = ensureStoryState();
  const isF1 = floorNum === 1;
  const isF5 = floorNum === 5;
  const isF8 = floorNum === 8;

  if (isF5 && !st.seenGuides.includes('deepAnomaly')) {
    setTimeout(() => {
      if (typeof MODE !== 'undefined' && MODE !== 'dungeon') return;
      maybeTriggerContextualGuide('deepAnomaly');
    }, 260);
    return;
  }

  if (!dgData || (!isF1 && !isF8)) return;
  const hasF1Story = isF1 && !st.seenF1.includes(dgId) && Array.isArray(dgData.f1) && dgData.f1.length > 0;
  const hasF8Story = isF8 && !st.seenF8.includes(dgId) && Array.isArray(dgData.f8) && dgData.f8.length > 0;
  const needD1Guide = isF1 && !st.seenGuides.includes('dungeon1F');

  if (!hasF1Story && !hasF8Story && !needD1Guide) return;

  if (hasF1Story) st.seenF1.push(dgId);
  if (hasF8Story) st.seenF8.push(dgId);
  if (typeof persist === 'function') persist();

  setTimeout(() => {
    if (typeof MODE !== 'undefined' && MODE !== 'dungeon') return;
    if (hasF1Story) {
      openStoryDialogue(dgData.f1, () => {
        if (needD1Guide && typeof MODE !== 'undefined' && MODE === 'dungeon') {
          maybeTriggerContextualGuide('dungeon1F', null, true);
        }
      });
    } else if (needD1Guide) {
      maybeTriggerContextualGuide('dungeon1F');
    } else if (hasF8Story) {
      openStoryDialogue(dgData.f8);
    }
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
    const hasRep = st.seenReports.includes(numId) && Array.isArray(dg.clearReport) && dg.clearReport.length > 0;
    const f1Txt = hasF1 ? dg.f1.map(p => p.text).join(' ') : '（尚未調查該地下城 1F）';
    const f8Txt = hasF8 ? dg.f8.map(p => p.text).join('<br>') : '（尚未抵達第 8 層「不存在的房間」）';
    const repHtml = hasRep
      ? `<div style="color:#d6f5e3;margin-top:3px;"><strong style="color:#7ef2c8;">回報紀錄：</strong>${dg.clearReport.map(p => `${p.speaker}：「${p.text}」`).join('<br>')}</div>`
      : '';
    return `<div style="background:rgba(28,18,12,0.82);border:1px solid ${hasF8 ? '#e5b24c' : '#59442d'};border-radius:8px;padding:9px;margin-bottom:7px;font-size:11.5px;line-height:1.55;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <strong style="color:${hasF8 ? '#ffe49e' : '#c4b49a'};">#${id} ${dg.name}</strong>
        <span style="font-size:10.5px;color:${hasF8 ? '#7ef2c8' : '#96897d'};">${hasF1 ? '1F✓' : '1F－'} ｜ ${hasF8 ? '8F✓' : '8F－'}</span>
      </div>
      <div style="color:${hasF1 ? '#dfd0b8' : '#7a6f62'};margin-bottom:3px;"><strong style="color:#a8d8ff;">1F 備忘：</strong>${f1Txt}</div>
      <div style="color:${hasF8 ? '#f2dfbd' : '#6e6357'};"><strong style="color:#ffd885;">8F 日誌：</strong>${f8Txt}</div>
      ${repHtml}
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

// --- 導航妖精初入遊戲世界觀介紹（新建角色或尚未看過的新手進入城鎮且無其他彈窗時自動觸發，亦可手動重播） ---
function maybeTriggerFairyWorldIntro(force = false, onDone = null) {
  if (!G || G._isGuestPlaceholder || !G.account || !G.account.username) return false;
  const st = ensureStoryState();
  if (!force) {
    if (st.seenFairyIntro) return false;
    if (st.pendingEnding) return false;
    if (typeof MODE !== 'undefined' && MODE !== 'town') return false;
    const bd = document.getElementById('modalBackdrop');
    if (bd && bd.classList.contains('open')) return false;
    if (isStoryDialogueOpen()) return false;
  }
  const pages = (window.STORY_DATA && window.STORY_DATA.fairyWorldIntro) || [];
  if (!pages.length) return false;
  st.seenFairyIntro = true;
  if (typeof persist === 'function') persist();
  openStoryDialogue(pages, onDone);
  return true;
}

// --- 計算玩家下一個目標地下城與主線任務狀態 ---
function getNextTargetDungeonInfo() {
  if (!G) return null;
  const dirs = (window.STORY_DATA && window.STORY_DATA.dungeonDirections) || {};
  const cleared = Array.isArray(G.clearedDungeons) ? G.clearedDungeons : [];
  const activeQ = (G.quests && G.quests.active) ? G.quests.active : {};
  const doneQ = (G.quests && Array.isArray(G.quests.completed)) ? G.quests.completed : [];

  // 1. 優先以玩家目前「已接取且尚未完成」的主線探索任務為準
  for (let i = 1; i <= 8; i++) {
    const qId = `mq_explore_${i}`;
    if (activeQ[qId] !== undefined && activeQ[qId] < 1 && dirs[i]) {
      return { ...dirs[i], questId: qId, questState: 'active' };
    }
  }
  // 2. 其次找第一座尚未通關的地下城
  for (let i = 1; i <= 8; i++) {
    if (!cleared.includes(i) && dirs[i]) {
      const qId = `mq_explore_${i}`;
      const qState = activeQ[qId] !== undefined ? 'claimable' : (doneQ.includes(qId) ? 'completed' : 'unaccepted');
      return { ...dirs[i], questId: qId, questState: qState };
    }
  }
  return null; // 8 座地下城已全數通關
}

// --- 公會出發探險方向指引對話（以專屬 RPG 對話框呈現） ---
function openGuildDirectionDialogue(onDone = null, isDepartureGate = false) {
  const info = getNextTargetDungeonInfo();
  if (!info) {
    openStoryDialogue([{
      speaker: '接待員・艾莉',
      role: '冒險者公會・探險指引',
      npcId: 'npc_guild',
      icon: '🧭',
      text: '你已經將八座地下城的最深處全數調查完畢了！現在出城後，你可以自由前往各地城刷取稀有素材與裝備，或為日後的深層裂縫挑戰做準備，一路順風喔！'
    }], onDone);
    return;
  }

  const questRemind = info.questState === 'unaccepted'
    ? `（提醒：公會任務板上有對應的主線委託【探索地下城・#${info.dgId}】，記得先接取再出發領取豐厚經驗與賞金喔！）`
    : '';
  const prefix = isDepartureGate
    ? `準備出城探險了嗎？你接下來的目標【#${info.dgId} ${info.name}】（建議 Lv.${info.minLv}）就在出城鎮大門後的「${info.dirShort}」！`
    : `準備出發探險了嗎？你目前的下一個目標是【#${info.dgId} ${info.name}】（建議 Lv.${info.minLv}），位置在出城鎮後的「${info.dirShort}」！`;

  openStoryDialogue([
    {
      speaker: '接待員・艾莉',
      role: `出發方向指引｜目標：${info.dirShort}`,
      npcId: 'npc_guild',
      icon: '🧭',
      text: `${prefix}${info.routeText}${questRemind}`
    }
  ], onDone);
}

// --- 導航妖精（露娜）首次進入戰鬥的聚光燈畫面教學 ---
function maybeTriggerBattleTutorial(force = false, onDone = null) {
  if (!G || G._isGuestPlaceholder || !G.account || !G.account.username) return false;
  const st = ensureStoryState();
  if (!force && st.seenBattleIntro) return false;
  const steps = (window.STORY_DATA && window.STORY_DATA.battleTutorial) || [];
  if (!steps.length) return false;
  const existing = document.getElementById('btTutOverlay');
  if (existing) existing.remove();

  st.seenBattleIntro = true;
  if (typeof persist === 'function') persist();

  let idx = 0;
  const overlay = document.createElement('div');
  overlay.id = 'btTutOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9600;pointer-events:auto;';

  const spot = document.createElement('div');
  spot.id = 'btTutSpot';
  spot.style.cssText = 'position:fixed;pointer-events:none;border:3px solid #f0cf86;box-shadow:0 0 0 9999px rgba(8,6,5,0.68),0 0 18px rgba(240,207,134,0.65);transition:all 0.22s ease;display:none;';

  const card = document.createElement('div');
  card.id = 'btTutCard';
  card.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);width:min(540px,92vw);background:linear-gradient(180deg,#2c2620 0%,#171411 100%);border:2px solid #c9993f;box-shadow:0 8px 28px rgba(0,0,0,0.72),inset 0 0 0 2px #0e0c0a;padding:12px 14px;color:#f2e8d5;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;';

  const dimFull = document.createElement('div');
  dimFull.id = 'btTutDim';
  dimFull.style.cssText = 'position:fixed;inset:0;background:rgba(8,6,5,0.68);pointer-events:none;';

  overlay.appendChild(dimFull);
  overlay.appendChild(spot);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const finish = () => {
    window.removeEventListener('resize', renderStep);
    window.removeEventListener('keydown', onKey);
    overlay.remove();
    if (typeof onDone === 'function') onDone();
  };

  const onKey = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      nextStep();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      finish();
    }
  };

  const nextStep = () => {
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
    idx++;
    if (idx >= steps.length) finish();
    else renderStep();
  };

  function renderStep() {
    const s = steps[idx];
    const el = s.target ? document.querySelector(s.target) : null;
    const rect = el ? el.getBoundingClientRect() : null;
    const hasRect = rect && rect.width > 8 && rect.height > 8;
    const vw = window.innerWidth, vh = window.innerHeight;

    if (hasRect) {
      const pad = 6;
      const sx = Math.max(2, rect.left - pad);
      const sy = Math.max(2, rect.top - pad);
      const sw = Math.min(vw - sx - 2, rect.width + pad * 2);
      const sh = Math.min(vh - sy - 2, rect.height + pad * 2);
      dimFull.style.display = 'none';
      spot.style.display = 'block';
      spot.style.left = `${sx}px`;
      spot.style.top = `${sy}px`;
      spot.style.width = `${sw}px`;
      spot.style.height = `${sh}px`;
      // 把對話框放在不會遮住高亮區域的那一側
      const midY = sy + sh / 2;
      if (midY < vh * 0.5) {
        card.style.top = '';
        card.style.bottom = `${Math.max(14, Math.min(vh - 200, vh - (sy + sh) > 210 ? 18 : 14))}px`;
      } else {
        card.style.bottom = '';
        card.style.top = `${Math.max(14, sy > 190 ? 18 : 14)}px`;
      }
    } else {
      dimFull.style.display = 'block';
      spot.style.display = 'none';
      card.style.bottom = '18px';
      card.style.top = '';
    }

    const isLast = idx === steps.length - 1;
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <canvas id="btTutFairyCvs" width="64" height="64" style="width:40px;height:40px;display:inline-block;background:#16283a;border:2px solid #6cd4fa;flex-shrink:0;filter:drop-shadow(0 0 4px rgba(124,192,255,0.65));"></canvas>
          <div style="min-width:0;">
            <div style="font-weight:800;color:#ffe6a3;font-size:13.5px;font-family:'Noto Serif TC','Noto Sans TC',serif;">導航妖精・露娜</div>
            <div style="font-size:11px;color:#82d0f5;">${s.role}</div>
          </div>
        </div>
        <button type="button" id="btTutSkip" class="btn" style="padding:4px 10px;font-size:11.5px;flex-shrink:0;">跳過教學</button>
      </div>
      <div style="font-size:13px;line-height:1.65;color:#f4ecdc;margin-bottom:10px;">${s.text}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="display:flex;gap:4px;">
          ${steps.map((_, i) => `<span style="width:${i === idx ? 16 : 6}px;height:6px;background:${i === idx ? '#f0cf86' : (i < idx ? '#8a6528' : '#3d3328')};display:inline-block;"></span>`).join('')}
        </div>
        <button type="button" id="btTutNext" class="btn btn-primary" style="padding:6px 16px;font-size:13px;font-weight:700;">${isLast ? '開始戰鬥！' : '下一步 ▶'}</button>
      </div>
    `;
    const skipBtn = document.getElementById('btTutSkip');
    const nextBtn = document.getElementById('btTutNext');
    const fCvs = document.getElementById('btTutFairyCvs');
    const srcFairy = document.getElementById('fairyCanvas');
    if (fCvs && fCvs.getContext && srcFairy) {
      if (typeof drawGuideFairy === 'function') drawGuideFairy(typeof animTick === 'number' ? animTick : 0);
      const fCtx = fCvs.getContext('2d');
      fCtx.clearRect(0, 0, 64, 64);
      fCtx.drawImage(srcFairy, 0, 0, 64, 64);
    }
    if (skipBtn) skipBtn.onclick = finish;
    if (nextBtn) nextBtn.onclick = nextStep;
  }

  window.addEventListener('resize', renderStep);
  window.addEventListener('keydown', onKey);
  renderStep();
  return true;
}
