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
  };

  window.hydratePxIcons(document);
  document.addEventListener('DOMContentLoaded', () => window.hydratePxIcons(document));
})();
