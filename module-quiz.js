(function () {
  const cssText = `
    .quiz-opt-btn {
      width: 100%; text-align: left; background: #422b1d; color: var(--text);
      border: 1.5px solid #9c6d2c; border-radius: 8px; padding: 9px 12px;
      font-size: 14px; font-family: var(--font); cursor: pointer; margin-bottom: 7px;
      transition: background 0.15s, border-color 0.15s;
    }
    .quiz-opt-btn:hover:not(:disabled) { background: #593a26; border-color: var(--brass-light); }
    .quiz-opt-btn.correct { background: #1f5c47; border-color: #56c2a5; color: #eafff8; font-weight: 700; }
    .quiz-opt-btn.wrong { background: #6b232c; border-color: #e85d68; color: #ffe5e8; }
    .quiz-explain {
      margin-top: 8px; background: #21150e; border: 1px solid #8c5f26;
      border-radius: 8px; padding: 9px 11px; font-size: 13px; line-height: 1.5;
    }
  `;

  const fallbackQuestions = [
    {
      id: "bio_01",
      subject: "生物",
      prompt: "植物細胞與動物細胞相比，下列哪一組構造是植物細胞特有的？",
      options: ["細胞核、粒線體", "細胞壁、葉綠體", "細胞膜、細胞質", "粒線體、液胞"],
      answer: 1,
      explain: "植物細胞具有細胞壁支持與保護構造，並有葉綠體可進行光合作用。"
    },
    {
      id: "bio_02",
      subject: "生物",
      prompt: "人體血液中負責攜帶氧氣的主要血球是哪一種？",
      options: ["白血球", "血小板", "紅血球", "淋巴球"],
      answer: 2,
      explain: "紅血球內含血紅素，能在肺部與氧氣結合並運送至全身細胞。"
    },
    {
      id: "bio_03",
      subject: "生物",
      prompt: "綠色植物行光合作用時，主要從氣孔吸收哪一種氣體作為原料？",
      options: ["氧氣", "氮氣", "二氧化碳", "氫氣"],
      answer: 2,
      explain: "葉片表皮的氣孔可讓二氧化碳進入葉肉細胞參與光合作用。"
    },
    {
      id: "phys_01",
      subject: "理化",
      prompt: "物體受到合力作用而產生加速度時，加速度的方向恆與下列何者相同？",
      options: ["物體運動速度方向", "所受合力方向", "重力方向", "摩擦力反方向"],
      answer: 1,
      explain: "依據牛頓第二運動定律（F = ma），加速度方向與所受合力方向相同。"
    },
    {
      id: "phys_02",
      subject: "理化",
      prompt: "小蘇打（碳酸氫鈉）受熱分解產生二氧化碳、水與碳酸鈉，此變化屬於？",
      options: ["物理變化", "化學變化", "昇華現象", "潮解現象"],
      answer: 1,
      explain: "加熱後產生了不同性質的新物質，因此屬於化學變化。"
    },
    {
      id: "phys_03",
      subject: "理化",
      prompt: "光線由空氣斜向射入水中時，折射線會如何偏折？",
      options: ["偏向法線", "偏離法線", "沿原方向直線前進", "完全反射回空氣"],
      answer: 0,
      explain: "光在空氣中的傳播速率大於在水中，進入水中速率變慢，折射線偏向法線。"
    },
    {
      id: "earth_01",
      subject: "地科",
      prompt: "臺灣山脈隆起與地震頻繁，主要與哪一地質作用有關？",
      options: ["板塊聚合碰撞", "板塊張裂分離", "洋流侵蝕作用", "風化沉積作用"],
      answer: 0,
      explain: "菲律賓海板塊向西北與歐亞板塊聚合碰撞，推升山脈並引發頻繁地震。"
    },
    {
      id: "earth_02",
      subject: "地科",
      prompt: "在地面天氣圖上，等壓線愈密集的地區，通常代表該處的風速如何？",
      options: ["風速愈大", "風速愈小", "完全無風", "氣壓一定最低"],
      answer: 0,
      explain: "等壓線愈密集代表氣壓梯度愈大，空氣流動加快，風速愈強。"
    },
    {
      id: "earth_03",
      subject: "地科",
      prompt: "地球晝夜交替現象的主要成因為何？",
      options: ["地球繞太陽公轉", "地球自轉", "月球繞地球公轉", "地軸傾斜 23.5 度"],
      answer: 1,
      explain: "地球由西向東自轉一週約 24 小時，造成面向太陽與背向太陽的晝夜交替。"
    }
  ];

  let busRef = null;

  function resolveCloudQuizUrl() {
    if (typeof window.RPGCloudQuizUrl === "string" && window.RPGCloudQuizUrl.trim()) {
      return window.RPGCloudQuizUrl.trim();
    }
    const meta = document.querySelector('meta[name="rpg-cloud-quiz-url"]');
    if (meta && meta.content && meta.content.trim()) return meta.content.trim();
    return "";
  }

  async function loadCloudQuestions() {
    const url = resolveCloudQuizUrl();
    if (!url) return { source: "built-in-fallback", questions: fallbackQuestions };
    try {
      const resp = await fetch(url, { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : null);
      if (list && list.length > 0) return { source: url, questions: list };
      throw new Error("Empty list");
    } catch (_) {
      return { source: "built-in-fallback", questions: fallbackQuestions };
    }
  }

  function openStandaloneQuiz(preferredSubject = "ALL", onComplete = null) {
    if (!busRef) return;
    const pool = (!preferredSubject || preferredSubject === "ALL")
      ? quizModule.questions
      : quizModule.questions.filter(q => q.subject === preferredSubject);
    const list = pool.length > 0 ? pool : quizModule.questions;
    const q = list[Math.floor(Math.random() * list.length)];

    const optsHtml = q.options.map((opt, idx) =>
      `<button class="quiz-opt-btn" data-opt-idx="${idx}" type="button">${String.fromCharCode(65 + idx)}. ${opt}</button>`
    ).join("");

    const bodyHtml = `
      <div style="font-size:12px;color:var(--muted);margin-bottom:6px">領域：<strong style="color:#ffe680">${q.subject}</strong> ｜ 題號：${q.id}</div>
      <div style="font-size:15px;font-weight:800;line-height:1.5;margin-bottom:12px">${q.prompt}</div>
      <div id="quizOptList">${optsHtml}</div>
      <div id="quizFeedbackArea" style="display:none">
        <div class="quiz-explain" id="quizExplainText"></div>
        <div style="margin-top:10px;text-align:right">
          <button id="btnQuizDone" class="hud-btn accent" type="button">確認並繼續 →</button>
        </div>
      </div>
    `;

    busRef.openModal(`📚 國中自然科挑戰（${q.subject}）`, bodyHtml);

    let answered = false;
    let isCorrect = false;
    document.querySelectorAll("[data-opt-idx]").forEach(btn => {
      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const chosen = Number(btn.getAttribute("data-opt-idx"));
        isCorrect = chosen === q.answer;

        busRef.state.quizTotal += 1;
        if (isCorrect) busRef.state.quizCorrect += 1;
        busRef.saveState();

        document.querySelectorAll("[data-opt-idx]").forEach(b => {
          b.disabled = true;
          const idx = Number(b.getAttribute("data-opt-idx"));
          if (idx === q.answer) b.classList.add("correct");
          else if (idx === chosen && !isCorrect) b.classList.add("wrong");
        });

        const fb = document.getElementById("quizFeedbackArea");
        const exp = document.getElementById("quizExplainText");
        exp.innerHTML = `<strong>${isCorrect ? "✅ 回答正確！" : "❌ 回答錯誤！"}</strong><br>${q.explain}`;
        fb.style.display = "block";

        document.getElementById("btnQuizDone").onclick = () => {
          busRef.closeModal();
          if (typeof onComplete === "function") onComplete(isCorrect);
        };
      };
    });
  }

  const quizModule = {
    name: "quiz",
    questions: fallbackQuestions,
    source: "built-in-fallback",
    openStandaloneQuiz,
    init() {
      if (!document.getElementById("style-mod-quiz")) {
        const st = document.createElement("style");
        st.id = "style-mod-quiz";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
    },
    async integrate(registry, runtimeBus) {
      this.init();
      busRef = runtimeBus || window.RPGRuntimeBus;
      const loaded = await loadCloudQuestions();
      this.questions = loaded.questions;
      this.source = loaded.source;
    }
  };

  if (window.RPGRuntimeBus) {
    window.RPGRuntimeBus.register("quiz", quizModule);
  } else {
    window.RPGOriginalModules = window.RPGOriginalModules || {};
    window.RPGOriginalModules.quiz = quizModule;
  }
})();
