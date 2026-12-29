// === [模組 0D] 自製 16×16 像素圖示庫（取代系統 Emoji，與遊戲像素畫風一致） ===
(function () {
  'use strict';
  const PAL = {
    o: '#1c1209', b: '#e0a93c', h: '#ffe6a0', d: '#8a5a1c',
    r: '#d9503f', R: '#8f2a22', u: '#4aa3e8', g: '#5fc58a',
    w: '#f4ecd8', s: '#b4bfcb', S: '#6b7683', x: '#e8584a'
  };

  const MAPS = {
    bolt: [
      '................',
      '........oo......',
      '.......ohbo.....',
      '......ohbo......',
      '.....ohbo.......',
      '....ohbbbbbo....',
      '.....oooohbo....',
      '........ohbo....',
      '.......ohbo.....',
      '......ohbo......',
      '.....ohbo.......',
      '.....obo........',
      '......oo........'
    ],
    sound_on: [
      '................',
      '................',
      '.......o........',
      '......oo....h...',
      '.....obo.....h..',
      '..ooobbo..h...h.',
      '..obbhbo...h..h.',
      '..obbhbo...h..h.',
      '..ooobbo..h...h.',
      '.....obo.....h..',
      '......oo....h...',
      '.......o........'
    ],
    sound_low: [
      '................',
      '................',
      '.......o........',
      '......oo....h...',
      '.....obo.....h..',
      '..ooobbo..h...h.',
      '..obbhbo...h..h.',
      '..obbhbo...h..h.',
      '..ooobbo..h...h.',
      '.....obo.....h..',
      '......oo....h...',
      '.......o........'
    ].map((r, i) => (i >= 3 && i <= 10) ? r.slice(0, 10).padEnd(16, '.') : r),
    sound_off: [
      '................',
      '................',
      '.......o........',
      '......oo..x...x.',
      '.....obo...x.x..',
      '..ooobbo....x...',
      '..obbhbo...x.x..',
      '..obbhbo..x...x.',
      '..ooobbo........',
      '.....obo........',
      '......oo........',
      '.......o........'
    ],
    menu: [
      '................',
      '................',
      '..oooooooooooo..',
      '..obbbbbbbbbbo..',
      '..oooooooooooo..',
      '................',
      '..oooooooooooo..',
      '..obbbbbbbbbbo..',
      '..oooooooooooo..',
      '................',
      '..oooooooooooo..',
      '..obbbbbbbbbbo..',
      '..oooooooooooo..'
    ],
    sword: [
      '..............oo',
      '.............oso',
      '............osso',
      '...........osswo',
      '..........osswo.',
      '.........osswo..',
      '.o......osswo...',
      'oboo...osswo....',
      '.obbo.osswo.....',
      '..obbosswo......',
      '...obbwo........',
      '....obbo........',
      '...ooboo........',
      '..obo.obo.......',
      '..oo...oo.......'
    ],
    star: [
      '.......oo.......',
      '.......oho......',
      '......obbho.....',
      '......obbbo.....',
      '..oooobbhbbooo..',
      '.obbhhhhhhhhbbo.',
      '..oooobbhbbooo..',
      '......obbbo.....',
      '......obbho.....',
      '.......oho......',
      '.......oo.......'
    ],
    potion: [
      '......oooo......',
      '......owwo......',
      '......owwo......',
      '.....oowwoo.....',
      '....orrrrrro....',
      '...orhrrrrrro...',
      '...orhrrrrrro...',
      '...orrrrrrrro...',
      '...orrrrrrrro...',
      '....orrrrrro....',
      '.....oooooo.....'
    ],
    run: [
      '................',
      '..o....o........',
      '..oo...oo.......',
      '..obo..obo......',
      '..obbo.obbo.....',
      '..obbbooobbbo...',
      '..obbo.obbo.....',
      '..obo..obo......',
      '..oo...oo.......',
      '..o....o........'
    ],
    gear: [
      '.......oo.......',
      '..oo..obbo..oo..',
      '.obbooobbooobbo.',
      '..obbbbbbbbbbo..',
      '...obbooooobo...',
      '..obboo..oobbo..',
      'oobbbo....obbboo',
      'obbbbo....obbbbo',
      'oobbbo....obbboo',
      '..obboo..oobbo..',
      '...obbooooobo...',
      '..obbbbbbbbbbo..',
      '.obbooobbooobbo.',
      '..oo..obbo..oo..',
      '.......oo.......'
    ],
    heart: [
      '..oooo..oooo....',
      '.orrrroorrrro...',
      'orhhrrrrrrrrro..',
      'orhrrrrrrrrrro..',
      'orrrrrrrrrrrro..',
      '.orrrrrrrrrro...',
      '..orrrrrrrro....',
      '...orrrrrro.....',
      '....orrrro......',
      '.....orro.......',
      '......oo........'
    ],
    scroll: [
      '..ooooooooooo...',
      '.ohwwwwwwwwwbo..',
      '.owwbbbbbbbwbo..',
      '.owwwwwwwwwwbo..',
      '.owwddddddddbo..',
      '.owwwwwwwwwwbo..',
      '.owwdddddddwbo..',
      '.owwwwwwwwwwbo..',
      '.owwddddddddbo..',
      '.owwwwwwwwwwbo..',
      '.obbbbbbbbbbbo..',
      '..ooooooooooo...'
    ]
  };

  function build(name) {
    const rows = MAPS[name] || MAPS.star;
    let rects = '';
    rows.forEach((raw, y) => {
      const row = String(raw).padEnd(16, '.').slice(0, 16);
      let x = 0;
      while (x < 16) {
        const ch = row[x];
        if (ch === '.') { x++; continue; }
        let e = x;
        while (e < 16 && row[e] === ch) e++;
        rects += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${PAL[ch] || '#fff'}"/>`;
        x = e;
      }
    });
    return rects;
  }

  window.pxIcon = function (name, size = 16, extraStyle = '') {
    return `<svg class="pxi" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges" style="vertical-align:-3px;image-rendering:pixelated;flex-shrink:0;${extraStyle}" aria-hidden="true">${build(name)}</svg>`;
  };

  window.hydratePxIcons = function (root) {
    (root || document).querySelectorAll('[data-pxi]').forEach(el => {
      if (el.dataset.pxiDone) return;
      el.innerHTML = window.pxIcon(el.dataset.pxi, Number(el.dataset.pxiSize) || 16);
      el.dataset.pxiDone = '1';
    });
    (root || document).querySelectorAll('[data-uii]').forEach(el => {
      if (el.dataset.uiiDone) return;
      el.innerHTML = window.uiIconHtml(el.dataset.uii, Number(el.dataset.uiiSize) || 28);
      el.dataset.uiiDone = '1';
    });
  };

  /* =====================================================================
     蒸氣龐克 16 格獨立 UI 圖示系統（路徑二插槽）
     - 預設使用風格統一的黃銅＋琺瑯向量圖示（零外部載入延遲）
     - 待 Gemini 4×4 PNG 圖組嵌入 assets/ui/icons/<key>.png 後，
       將 UI_ICON_USE_PNG 設為 true 即可全遊戲一鍵切換！
     ===================================================================== */
  window.UI_ICON_USE_PNG = true;
  window.UI_ICON_BASE = './assets/ui/icons';
  const UI_ICON_PNG_KEYS = new Set([
    'daily', 'bag', 'job', 'comp',
    'quest', 'account', 'heal', 'logout',
    'alchemy', 'magic', 'restaurant', 'anvil',
    'shield', 'calamity', 'compass', 'homestead'
  ]);

  const UI_BADGE_SVGS = {
    // 主選單 8 顆
    daily:      { bg: '#5a3b14', rim: '#f0cf86', glyph: '<rect x="5" y="7" width="14" height="12" fill="#f5e6c4" stroke="#1c1209" stroke-width="1.6"/><rect x="5" y="7" width="14" height="4" fill="#c9543e" stroke="#1c1209" stroke-width="1.2"/><rect x="8" y="4" width="2.5" height="4" fill="#e0b04a" stroke="#1c1209" stroke-width="1"/><rect x="13.5" y="4" width="2.5" height="4" fill="#e0b04a" stroke="#1c1209" stroke-width="1"/><circle cx="12" cy="15" r="2.2" fill="#e0b04a" stroke="#1c1209" stroke-width="1"/>' },
    bag:        { bg: '#4a3019', rim: '#d9a441', glyph: '<rect x="6" y="8" width="12" height="11" rx="1" fill="#9c6234" stroke="#1c1209" stroke-width="1.6"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="#e0b04a" stroke-width="2"/><rect x="6" y="12" width="12" height="2.4" fill="#e0b04a"/><rect x="10.5" y="11" width="3" height="4.5" fill="#fff0b8" stroke="#1c1209" stroke-width="1"/>' },
    job:        { bg: '#213a54', rim: '#7cc0ff', glyph: '<polygon points="12,3 19,6.5 18,15 12,20 6,15 5,6.5" fill="#4a8bc2" stroke="#1c1209" stroke-width="1.6"/><polygon points="12,5.5 16.5,8 15.8,14 12,17.5 8.2,14 7.5,8" fill="#d8eeff"/><rect x="11" y="7.5" width="2" height="8" fill="#e0b04a"/><rect x="8.5" y="10.5" width="7" height="2" fill="#e0b04a"/>' },
    comp:       { bg: '#204a3d', rim: '#65d6b1', glyph: '<circle cx="12" cy="14.5" r="4.2" fill="#5fc58a" stroke="#1c1209" stroke-width="1.4"/><circle cx="6.5" cy="10.5" r="2.2" fill="#7be0a6" stroke="#1c1209" stroke-width="1.2"/><circle cx="10" cy="6.5" r="2.2" fill="#7be0a6" stroke="#1c1209" stroke-width="1.2"/><circle cx="14.5" cy="6.5" r="2.2" fill="#7be0a6" stroke="#1c1209" stroke-width="1.2"/><circle cx="17.5" cy="10.5" r="2.2" fill="#7be0a6" stroke="#1c1209" stroke-width="1.2"/>' },
    quest:      { bg: '#4e3717', rim: '#f0cf86', glyph: '<rect x="6" y="4" width="12" height="16" fill="#f3e3bf" stroke="#1c1209" stroke-width="1.6"/><line x1="8.5" y1="8.5" x2="15.5" y2="8.5" stroke="#6b4b24" stroke-width="1.6"/><line x1="8.5" y1="12" x2="15.5" y2="12" stroke="#6b4b24" stroke-width="1.6"/><circle cx="14.5" cy="16.5" r="2.5" fill="#c93e32" stroke="#1c1209" stroke-width="1"/>' },
    account:    { bg: '#1e354d', rim: '#82d0f5', glyph: '<circle cx="12" cy="12" r="7" fill="#59b8e6" stroke="#1c1209" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#d8f5ff"/><rect x="11" y="2.5" width="2" height="3" fill="#e0b04a"/><rect x="11" y="18.5" width="2" height="3" fill="#e0b04a"/><rect x="2.5" y="11" width="3" height="2" fill="#e0b04a"/><rect x="18.5" y="11" width="3" height="2" fill="#e0b04a"/>' },
    heal:       { bg: '#1b4738', rim: '#7ef2c8', glyph: '<rect x="9" y="4" width="6" height="4" fill="#d9c3a3" stroke="#1c1209" stroke-width="1.4"/><path d="M8 8h8l2.5 9a2 2 0 0 1-2 2.5h-9a2 2 0 0 1-2-2.5z" fill="#46bd86" stroke="#1c1209" stroke-width="1.6"/><rect x="11" y="10.5" width="2" height="6" fill="#e8fff5"/><rect x="9" y="12.5" width="6" height="2" fill="#e8fff5"/>' },
    logout:     { bg: '#4f1e22', rim: '#e8727e', glyph: '<rect x="5" y="4" width="9" height="16" fill="#3a231c" stroke="#1c1209" stroke-width="1.6"/><path d="M12 12h7M16.5 9l3 3-3 3" fill="none" stroke="#ff9aa2" stroke-width="2.2" stroke-linecap="square"/><circle cx="10.5" cy="12" r="1.4" fill="#e0b04a"/>' },
    // 五大商店／功能 8 顆
    alchemy:    { bg: '#19453e', rim: '#67d1b6', glyph: '<rect x="9.5" y="3.5" width="5" height="3.5" fill="#d9c3a3" stroke="#1c1209" stroke-width="1.4"/><path d="M9.5 7L5 18a2 2 0 0 0 1.8 2.8h10.4A2 2 0 0 0 19 18L14.5 7z" fill="#3eb5a3" stroke="#1c1209" stroke-width="1.6"/><circle cx="11" cy="15" r="1.4" fill="#d4fff7"/><circle cx="14" cy="12.5" r="1" fill="#d4fff7"/>' },
    magic:      { bg: '#4d2336', rim: '#ff94b8', glyph: '<line x1="6" y1="18" x2="17" y2="7" stroke="#c9993f" stroke-width="2.6"/><polygon points="17.5,3 19,6.5 22.5,7 19.5,9 20.5,12.5 17.5,10 14.5,12.5 15.5,9 12.5,7 16,6.5" fill="#ffe066" stroke="#1c1209" stroke-width="1.1"/>' },
    restaurant: { bg: '#5a3316', rim: '#f5be6b', glyph: '<rect x="4" y="10" width="16" height="9" rx="2" fill="#b86b2b" stroke="#1c1209" stroke-width="1.6"/><rect x="3" y="9" width="18" height="2.6" fill="#e0b04a" stroke="#1c1209" stroke-width="1.2"/><path d="M9 7c0-2 1.2-2 1.2-3.5M13 7c0-2 1.2-2 1.2-3.5" fill="none" stroke="#fff4d6" stroke-width="1.6"/>' },
    anvil:      { bg: '#3e211b', rim: '#e08b63', glyph: '<path d="M4 9h16l-2 4h-4l2 5H8l2-5H5z" fill="#6b7480" stroke="#1c1209" stroke-width="1.6"/><rect x="5" y="18" width="14" height="2.5" fill="#424852" stroke="#1c1209" stroke-width="1.2"/><line x1="9" y1="6" x2="15" y2="6" stroke="#ff9a52" stroke-width="2.2"/>' },
    shield:     { bg: '#1e324d', rim: '#78b4e8', glyph: '<polygon points="12,3 19,6 18,14 12,20 6,14 5,6" fill="#4b7aa8" stroke="#1c1209" stroke-width="1.6"/><polygon points="12,5.5 16.5,7.5 15.8,13 12,17.2 8.2,13 7.5,7.5" fill="#a8d1f5"/><circle cx="12" cy="11" r="2.2" fill="#e0b04a" stroke="#1c1209" stroke-width="1"/>' },
    calamity:   { bg: '#361a42', rim: '#d988ff', glyph: '<circle cx="12" cy="12" r="7.5" fill="#5b2873" stroke="#1c1209" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#ff7af6"/><path d="M12 4.5v15M4.5 12h15" stroke="#ffe066" stroke-width="1.2" opacity="0.65"/>' },
    compass:    { bg: '#3f3016', rim: '#ffe066', glyph: '<circle cx="12" cy="12" r="8" fill="#2c2216" stroke="#e0b04a" stroke-width="1.8"/><polygon points="12,5.5 14.5,12 12,18.5 9.5,12" fill="#c94b3b" stroke="#1c1209" stroke-width="0.9"/><polygon points="12,5.5 14.5,12 12,12" fill="#fff0cc"/><circle cx="12" cy="12" r="1.4" fill="#ffe066"/>' },
    homestead:  { bg: '#2f4520', rim: '#b8e080', glyph: '<polygon points="12,4 20,10.5 4,10.5" fill="#b85a32" stroke="#1c1209" stroke-width="1.6"/><rect x="6" y="10.5" width="12" height="9" fill="#e6cfa3" stroke="#1c1209" stroke-width="1.6"/><rect x="10" y="13.5" width="4" height="6" fill="#6e4824" stroke="#1c1209" stroke-width="1.2"/>' },
    gearbox:    { bg: '#342447', rim: '#d9b0ff', glyph: '<circle cx="12" cy="12" r="6.5" fill="#e0b04a" stroke="#1c1209" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#2c2216"/><rect x="10.5" y="2.5" width="3" height="3.2" fill="#e0b04a"/><rect x="10.5" y="18.3" width="3" height="3.2" fill="#e0b04a"/><rect x="2.5" y="10.5" width="3.2" height="3" fill="#e0b04a"/><rect x="18.3" y="10.5" width="3.2" height="3" fill="#e0b04a"/>' },
    sell:       { bg: '#4e3b14', rim: '#ffe066', glyph: '<circle cx="12" cy="12" r="7.5" fill="#e0b04a" stroke="#1c1209" stroke-width="1.6"/><circle cx="12" cy="12" r="5" fill="#ffe699"/><rect x="11" y="8" width="2" height="8" fill="#8a5a1c"/>' },
    summon:     { bg: '#1d3e57', rim: '#82d0f5', glyph: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="#82d0f5" stroke-width="1.8"/><polygon points="12,5 14,10 19,12 14,14 12,19 10,14 5,12 10,10" fill="#ffe066" stroke="#1c1209" stroke-width="1"/>' }
  };

  window.uiIconHtml = function (key, size = 28) {
    const k = UI_BADGE_SVGS[key] ? key : 'gearbox';
    if (window.UI_ICON_USE_PNG && UI_ICON_PNG_KEYS.has(k)) {
      return `<img class="uii-img" src="${window.UI_ICON_BASE}/${k}.png" width="${size}" height="${size}" alt="" style="width:${size}px;height:${size}px;object-fit:contain;image-rendering:auto;flex-shrink:0;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.45));">`;
    }
    const d = UI_BADGE_SVGS[k];
    return `<svg class="uii-svg" viewBox="0 0 24 24" width="${size}" height="${size}" style="width:${size}px;height:${size}px;flex-shrink:0;" aria-hidden="true">
      <polygon points="4,1 20,1 23,4 23,20 20,23 4,23 1,20 1,4" fill="${d.bg}" stroke="${d.rim}" stroke-width="1.6"/>
      ${d.glyph}
    </svg>`;
  };

  window.hydratePxIcons(document);
  document.addEventListener('DOMContentLoaded', () => window.hydratePxIcons(document));
})();
