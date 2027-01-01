// === [模組 0B] 外掛題庫 JSON 載入器 (External Question Bank Loader) ===
// 部署於 GitHub Pages 或本機伺服器時，自動讀取 ./data/questions/index.json
// 並載入／更新各單元題庫；若直接雙擊本機 HTML（file://）遇到 CORS，則自動退回內建題庫。
async function loadExternalQuestionBanks() {
  if (typeof fetch !== 'function' || location.protocol === 'file:') return false;
  try {
    const idxRes = await fetch('./data/questions/index.json', { cache: 'no-cache' });
    if (!idxRes.ok) return false;
    const idxData = await idxRes.json();
    const units = Array.isArray(idxData.units) ? idxData.units : [];
    const results = await Promise.all(units.map(async (u) => {
      try {
        const r = await fetch(u.file, { cache: 'no-cache' });
        if (!r.ok) return null;
        const d = await r.json();
        if (!d) return null;
        // 支援標準格式 { code, label, qs: [{ q, opts, ans, exp }] }
        // 以及擴充格式 { metadata: { title }, questions: [{ question, options, answer_index, explanation }] }
        let normalizedQs = null;
        if (Array.isArray(d.qs) && d.qs.length > 0) {
          normalizedQs = d.qs;
        } else if (Array.isArray(d.questions) && d.questions.length > 0) {
          normalizedQs = d.questions
            .filter(item => item && item.question && Array.isArray(item.options) && item.options.length >= 2)
            .map(item => {
              const ansIdx = (typeof item.answer_index === 'number')
                ? item.answer_index
                : (typeof item.ans === 'number' ? item.ans : Math.max(0, item.options.indexOf(item.answer_text)));
              return {
                q: item.question,
                opts: item.options,
                ans: (ansIdx >= 0 && ansIdx < item.options.length) ? ansIdx : 0,
                exp: item.explanation || item.exp || ''
              };
            });
        }
        if (!normalizedQs || normalizedQs.length === 0) return null;
        const label = d.label || (d.metadata && d.metadata.title) || u.label || u.code;
        return { code: d.code || u.code, label, qs: normalizedQs };
      } catch {
        return null;
      }
    }));
    let loadedCount = 0;
    for (const item of results) {
      if (!item) continue;
      QUESTION_BANK[item.code] = { label: item.label, qs: [...item.qs] };
      BUILTIN_QB_SNAPSHOT[item.code] = { label: item.label, qs: [...item.qs] };
      loadedCount++;
    }
    if (loadedCount > 0 && typeof rebuildCombinedQuestionBanks === 'function') {
      rebuildCombinedQuestionBanks();
    }
    if (loadedCount > 0 && typeof G !== 'undefined' && G && typeof restoreCustomQuestionBanks === 'function') {
      restoreCustomQuestionBanks(G);
    }
    return loadedCount > 0;
  } catch (e) {
    console.warn('[QuestionLoader] 使用內建題庫備援：', e);
    return false;
  }
}
