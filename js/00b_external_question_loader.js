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
        if (!d || !Array.isArray(d.qs) || d.qs.length === 0) return null;
        return { code: d.code || u.code, label: d.label || u.label || u.code, qs: d.qs };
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
    if (loadedCount > 0 && typeof G !== 'undefined' && G && typeof restoreCustomQuestionBanks === 'function') {
      restoreCustomQuestionBanks(G);
    }
    return loadedCount > 0;
  } catch (e) {
    console.warn('[QuestionLoader] 使用內建題庫備援：', e);
    return false;
  }
}
