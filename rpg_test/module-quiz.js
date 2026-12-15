(function () {
  const cssText = `
    .quiz-opt-btn {
      width: 100%; text-align: left; background: #422b1d; color: var(--text);
      border: 1.5px solid #9c6d2c; border-radius: 8px; padding: 9px 12px;
      font-size: 14px; font-family: var(--font); cursor: pointer; margin-bottom: 6px;
    }
    .quiz-opt-btn:hover:not(:disabled) { background: #593a26; border-color: var(--brass-light); }
    .quiz-opt-btn.correct { background: #1f5c47; border-color: #56c2a5; }
    .quiz-opt-btn.wrong { background: #6b232c; border-color: #e85d68; }
  `;

  const fallbackQuestions = [
    {
      id: "bio_01",
      subject: "生物",
      prompt: "植物細胞與動物細胞相比，下列哪一組構造是植物細胞特有的？",
      options: ["細胞核、粒線體", "細胞壁、葉綠體", "細胞膜、細胞質", "粒線體、液胞"],
      answer: 1,
      explain: "植物細胞具有細胞壁保護構造，並有葉綠體可行光合作用。"
    },
    {
      id: "phys_01",
      subject: "理化",
      prompt: "物體受到合力作用而產生加速度時，加速度方向恆與下列何者相同？",
      options: ["物體運動速度方向", "所受合力方向", "重力方向", "摩擦力反方向"],
      answer: 1,
      explain: "依據牛頓第二運動定律，加速度方向與合力方向相同。"
    },
    {
      id: "earth_01",
      subject: "地科",
      prompt: "臺灣山脈隆起與地震頻繁，主要與哪一地質作用有關？",
      options: ["板塊聚合碰撞", "板塊張裂分離", "洋流侵蝕作用", "風化沉積作用"],
      answer: 0,
      explain: "菲律賓海板塊向西北與歐亞板塊碰撞，推升山脈並引發地震。"
    }
  ];

  function resolveCloudQuizUrl() {
    if (typeof window.RPGCloudQuizUrl === "string" && window.RPGCloudQuizUrl.trim()) {
      return window.RPGCloudQuizUrl.trim();
    }
    const meta = document.querySelector('meta[name="rpg-cloud-quiz-url"]');
    if (meta && meta.content && meta.content.trim()) {
      return meta.content.trim();
    }
    return "";
  }

  async function loadCloudQuestions() {
    const url = resolveCloudQuizUrl();
    if (!url) {
      return { source: "built-in-fallback", questions: fallbackQuestions };
    }
    try {
      const resp = await fetch(url, { cache: "no-cache" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : null);
      if (list && list.length > 0) {
        return { source: url, questions: list };
      }
      throw new Error("Empty question list");
    } catch (_) {
      return { source: "built-in-fallback", questions: fallbackQuestions };
    }
  }

  const quizModule = {
    name: "quiz",
    questions: fallbackQuestions,
    source: "built-in-fallback",
    init() {
      if (!document.getElementById("style-mod-quiz")) {
        const st = document.createElement("style");
        st.id = "style-mod-quiz";
        st.textContent = cssText;
        document.head.appendChild(st);
      }
    },
    async integrate(registry) {
      this.init();
      this.peers = {
        map: registry.map || null,
        shop: registry.shop || null,
        battle: registry.battle || null
      };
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