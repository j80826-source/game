// === [模組 0] 核心資料、音效引擎、題庫與存檔系統 — 原 script L1-L2985 ===
'use strict';

/* ============================================================
   1. AUDIO ENGINE (16-bit External BGM + Web Audio SFX & Fallback)
   ============================================================ */
const BGM_EXTERNAL_FILES = {
  baseDir: './assets/bgm/',
  world: 'world_theme.mp3',
  town: 'town_theme.mp3',
  dungeon: 'dungeon_theme.mp3',
  battle: 'battle_theme.mp3',
  boss: 'boss_theme.mp3'
};

const _BGM_FALLBACK_PATTERNS = {
  world:   { tempo: 240, wave: 'triangle', notes: [262, 330, 392, 523, 392, 330, 294, 392] },
  town:    { tempo: 340, wave: 'sine',     notes: [262, 330, 392, 440, 392, 330, 247, 294] },
  dungeon: { tempo: 280, wave: 'square',   notes: [147, 156, 147, 131, 147, 175, 165, 139] },
  battle:  { tempo: 155, wave: 'sawtooth', notes: [220, 262, 330, 220, 294, 349, 392, 330] },
  boss:    { tempo: 130, wave: 'sawtooth', notes: [147, 147, 220, 175, 156, 147, 233, 220] }
};

const _BGM_RESUME_TRACKS = new Set(['world', 'town', 'dungeon']);

const _loadSavedBgmVol = () => {
  try {
    const raw = localStorage.getItem('game_bgm_vol_v2');
    if (raw !== null) {
      const v = Number(raw);
      if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
    }
  } catch {}
  return 0.10;
};

const AudioSys = {
  ctx: null,
  muted: true,
  bgmMuted: false,
  bgmVol: _loadSavedBgmVol(),
  currentBgm: null,
  _pendingBgm: null,
  _extAudio: null,
  _bgmTracks: {},
  _bgmFallbackTimer: null,
  _bgmFallbackSteps: {},
  _proximityDuck: 1.0,
  _dreadActive: false,
  _dreadTimer: null,
  _dreadNodes: null,
  _unlockBound: false,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch {}
    }
    this._bindUnlock();
  },
  _bindUnlock() {
    if (this._unlockBound || typeof window === 'undefined') return;
    this._unlockBound = true;
    const onFirstGesture = () => {
      try {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      } catch {}
      // 若正在殺手怪物戰（靜音＋心跳狀態），絕不重新喚醒任何背景音樂
      if (this._dreadActive || (typeof MODE !== 'undefined' && MODE === 'battle' && typeof BT !== 'undefined' && BT && BT.calamity && BT.calamity.active)) {
        this._pendingBgm = null;
        return;
      }
      const track = this._pendingBgm || this.currentBgm;
      if (track && !this.muted && !this.bgmMuted) {
        this._pendingBgm = null;
        const el = this._bgmTracks[track];
        if (el) {
          if (el.paused) {
            el.volume = this.bgmVol * this._proximityDuck;
            this._extAudio = el;
            el.play().catch(() => { this._pendingBgm = track; });
          }
        } else {
          this.playBgm(track);
        }
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
  },
  _playFallbackBgm(trackName) {
    this._stopFallbackBgm();
    const pat = _BGM_FALLBACK_PATTERNS[trackName] || _BGM_FALLBACK_PATTERNS.world;
    if (typeof this._bgmFallbackSteps[trackName] !== 'number') this._bgmFallbackSteps[trackName] = 0;
    const stepFn = () => {
      if (this.muted || this.bgmMuted || this.currentBgm !== trackName) return;
      const idx = this._bgmFallbackSteps[trackName] % pat.notes.length;
      const freq = pat.notes[idx];
      const duck = (typeof this._proximityDuck === 'number') ? this._proximityDuck : 1.0;
      if (duck > 0.01) {
        this.tone(freq, pat.tempo * 0.00075, pat.wave, Math.max(0.001, 0.06 * this.bgmVol * duck));
      }
      this._bgmFallbackSteps[trackName]++;
    };
    stepFn();
    this._bgmFallbackTimer = setInterval(stepFn, pat.tempo);
  },
  _stopFallbackBgm() {
    if (this._bgmFallbackTimer) {
      clearInterval(this._bgmFallbackTimer);
      this._bgmFallbackTimer = null;
    }
  },
  pauseBgm() {
    this._stopFallbackBgm();
    if (this._extAudio) {
      try { this._extAudio.pause(); } catch {}
    }
  },
  stopBgm(resetTime = false) {
    this._stopFallbackBgm();
    if (this._extAudio) {
      try {
        this._extAudio.pause();
        if (resetTime) this._extAudio.currentTime = 0;
      } catch {}
    }
  },
  playHeartbeat(intensity = 0.8) {
    if (this.muted || this.bgmMuted) return;
    this.init();
    if (!this.ctx) return;
    const effInt = Math.max(0.20, Math.min(1.6, intensity));
    const baseVol = Math.max(0.55, Math.min(1.0, this.bgmVol * 1.8));
    const scale = effInt * baseVol;
    const t = this.ctx.currentTime;
    const thump = (offset, fStart, fEnd, dur, vol) => {
      const peak = Math.min(0.88, vol * scale);
      // 深沉低頻主體
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fStart, t + offset);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + offset + dur);
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(peak, t + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + offset); osc.stop(t + offset + dur + 0.02);
      // 補強中低頻泛音，讓手機／筆電喇叭也能清楚聽見厚重鼓動
      const body = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(fStart * 1.75, t + offset);
      body.frequency.exponentialRampToValueAtTime(fEnd * 1.65, t + offset + dur * 0.72);
      bg.gain.setValueAtTime(0.001, t + offset);
      bg.gain.linearRampToValueAtTime(Math.min(0.42, peak * 0.34), t + offset + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.001, t + offset + dur * 0.78);
      body.connect(bg); bg.connect(this.ctx.destination);
      body.start(t + offset); body.stop(t + offset + dur + 0.02);
    };
    thump(0,    88, 42, 0.16, 0.68); // lub
    thump(0.18, 72, 36, 0.19, 0.50); // dub
  },
  playTvStatic(durSec = 1.4, intensity = 0.75) {
    if (this.muted || this.bgmMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const sr = this.ctx.sampleRate || 44100;
      const len = Math.max(1, Math.floor(sr * Math.max(0.15, durSec)));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      // 產生帶輕微爆裂感（斷續雜訊）的老電視白雜訊
      for (let i = 0; i < len; i++) {
        const crackle = (i % 1400 < 90) ? 1.35 : 1.0;
        data[i] = (Math.random() * 2 - 1) * crackle;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1950, this.ctx.currentTime);
      filter.Q.setValueAtTime(0.65, this.ctx.currentTime);
      const gain = this.ctx.createGain();
      const peak = Math.max(0.004, Math.min(0.30, 0.22 * intensity * Math.max(0.15, this.bgmVol)));
      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.03);
      gain.gain.setValueAtTime(peak * 0.65, t + durSec * 0.28);
      gain.gain.linearRampToValueAtTime(peak * 0.95, t + durSec * 0.42);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durSec);
      src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + durSec + 0.04);
    } catch {}
  },
  setProximityDuck(factor = 1.0) {
    const f = Math.max(0, Math.min(1, Number(factor)));
    if (!Number.isFinite(f)) return;
    this._proximityDuck = f;
    if (this._extAudio && !this._dreadActive) {
      try { this._extAudio.volume = this.bgmVol * f; } catch {}
    }
  },
  startKillerDread() {
    this._bindUnlock();
    this.stopKillerDread();
    this._stopFallbackBgm();
    this._pendingBgm = null;
    this._dreadActive = true;
    this._proximityDuck = 1.0;
    // 強制暫停所有已載入的 BGM 音軌（保留場地進度以便戰後無縫接續），確保完全無背景音樂
    Object.values(this._bgmTracks).forEach(el => {
      try { el.pause(); } catch {}
    });
    if (this._extAudio) {
      try { this._extAudio.pause(); } catch {}
    }
    if (this.muted || this.bgmMuted) return;
    this.init();
    // 純靜音＋清晰沉重雙拍心跳聲（無背景音樂、無嗡鳴長音）
    this.playHeartbeat(1.6);
    this._dreadTimer = setInterval(() => {
      if (!this._dreadActive || this.muted || this.bgmMuted) return;
      this.playHeartbeat(1.6);
    }, 980);
  },
  stopKillerDread() {
    this._dreadActive = false;
    if (this._dreadTimer) {
      clearInterval(this._dreadTimer);
      this._dreadTimer = null;
    }
    if (this._dreadNodes) {
      try { this._dreadNodes.o1.stop(); this._dreadNodes.o2.stop(); this._dreadNodes.gain.disconnect(); } catch {}
      this._dreadNodes = null;
    }
  },
  setBgmVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)));
    if (!Number.isFinite(clamped)) return;
    this.bgmVol = clamped;
    Object.values(this._bgmTracks).forEach(el => {
      try { el.volume = clamped * (el === this._extAudio ? this._proximityDuck : 1); } catch {}
    });
    if (this._extAudio) {
      try { this._extAudio.volume = clamped * this._proximityDuck; } catch {}
    }
    if (this._dreadNodes && this.ctx) {
      try { this._dreadNodes.gain.gain.setValueAtTime(Math.max(0.001, 0.09 * clamped), this.ctx.currentTime); } catch {}
    }
    try { localStorage.setItem('game_bgm_vol_v2', String(clamped.toFixed(2))); } catch {}
  },
  playBgm(trackName, forceRestart = false) {
    if (!trackName) return;
    this._bindUnlock();
    this.stopKillerDread();
    this._proximityDuck = 1.0;
    const isFieldResume = _BGM_RESUME_TRACKS.has(trackName);
    if (!forceRestart && this.currentBgm === trackName) {
      if (this.muted || this.bgmMuted) {
        this._pendingBgm = trackName;
        return;
      }
      const curEl = this._bgmTracks[trackName];
      if (curEl) {
        curEl.volume = this.bgmVol * this._proximityDuck;
        this._extAudio = curEl;
        if (curEl.paused) {
          curEl.play().catch(() => { this._pendingBgm = trackName; });
        }
        return;
      }
      if (this._bgmFallbackTimer && !BGM_EXTERNAL_FILES[trackName]) {
        return;
      }
      // curEl 尚未建立（例如剛登入時預設靜音跳過了音軌建立）→ 繼續往下建立並播放！
    }
    // 切換曲目前：場地音樂只 pause() 保留進度；戰鬥音樂可重設回開頭
    if (this.currentBgm && this.currentBgm !== trackName) {
      const prevShouldReset = !_BGM_RESUME_TRACKS.has(this.currentBgm);
      this.stopBgm(prevShouldReset);
    }
    this.currentBgm = trackName;
    if (this.muted || this.bgmMuted) {
      this._pendingBgm = trackName;
      return;
    }
    const extFile = BGM_EXTERNAL_FILES[trackName];
    if (!extFile) {
      if (!isFieldResume || forceRestart) this._bgmFallbackSteps[trackName] = 0;
      this._playFallbackBgm(trackName);
      return;
    }
    let audio = this._bgmTracks[trackName];
    if (!audio) {
      const src = BGM_EXTERNAL_FILES.baseDir + extFile;
      try {
        audio = new Audio(src);
        audio.loop = true;
        audio.preload = 'metadata';
        audio.volume = this.bgmVol;
        audio.onerror = () => {
          if (this._bgmTracks[trackName] === audio) {
            delete this._bgmTracks[trackName];
            if (this.currentBgm === trackName) {
              this._extAudio = null;
              this._playFallbackBgm(trackName);
            }
          }
        };
        this._bgmTracks[trackName] = audio;
      } catch {
        this._playFallbackBgm(trackName);
        return;
      }
    }
    audio.volume = this.bgmVol;
    if (forceRestart || !isFieldResume) {
      try { audio.currentTime = 0; } catch {}
    }
    this._extAudio = audio;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        if (this._pendingBgm === trackName) this._pendingBgm = null;
      }).catch(() => {
        if (this._extAudio === audio) this._pendingBgm = trackName;
      });
    }
  },
  toggleBgmMute() {
    this.bgmMuted = !this.bgmMuted;
    if (this.bgmMuted || this.muted) {
      this.pauseBgm();
      this.stopKillerDread();
    } else if (typeof BT !== 'undefined' && BT && BT.calamity && BT.calamity.active) {
      this.init();
      this.startKillerDread();
    } else {
      this.init();
      const target = this.currentBgm || this._pendingBgm || (typeof MODE !== 'undefined' && MODE === 'dungeon' ? 'dungeon' : 'town');
      if (target) this.playBgm(target, false);
    }
    return this.bgmMuted;
  },
  setMuted(flag) {
    this.muted = !!flag;
    if (this.muted) {
      this.pauseBgm();
      this.stopKillerDread();
    } else if (!this.bgmMuted) {
      this.init();
      if (typeof BT !== 'undefined' && BT && BT.calamity && BT.calamity.active) {
        this.startKillerDread();
      } else {
        const target = this.currentBgm || this._pendingBgm || (typeof MODE !== 'undefined' && MODE === 'dungeon' ? 'dungeon' : 'town');
        if (target) this.playBgm(target, false);
      }
    }
  },
  tone(freq, dur = 0.1, type = 'square', vol = 0.08, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur);
  },
  sfxClick() { this.tone(520, 0.05, 'square', 0.05); },
  sfxHit() { this.tone(180, 0.09, 'sawtooth', 0.09); this.tone(110, 0.1, 'square', 0.07, 0.05); },
  sfxCrit() { this.tone(660, 0.07, 'square', 0.09); this.tone(880, 0.12, 'sawtooth', 0.09, 0.06); },
  sfxHeal() { this.tone(440, 0.08, 'triangle', 0.09); this.tone(554, 0.08, 'triangle', 0.09, 0.07); this.tone(659, 0.14, 'triangle', 0.09, 0.14); },
  sfxChest() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.1, 'square', 0.07, i * 0.07)); },
  sfxEncounter() { [587, 740, 880, 1175, 880, 1175].forEach((f, i) => this.tone(f, 0.065, 'square', 0.08, i * 0.055)); },
  sfxWin() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.08, i * 0.08)); },
  sfxGachaCharge(isWeapon = false) {
    const freqs = isWeapon ? [220, 294, 370, 440, 587, 740] : [330, 392, 494, 587, 784, 988];
    freqs.forEach((f, i) => this.tone(f, 0.18, isWeapon ? 'sawtooth' : 'sine', 0.055, i * 0.15));
  },
  sfxGachaReveal(tier = 0) {
    if (tier >= 3) {
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.09, i * 0.065));
    } else if (tier >= 2) {
      [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.08, i * 0.07));
    } else {
      [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.07, i * 0.075));
    }
  },
  sfxWrong() { this.tone(220, 0.12, 'sawtooth', 0.08); this.tone(165, 0.18, 'sawtooth', 0.08, 0.1); }
};

/* ============================================================
   2. CORE GAME DATA: CLASSES, SKILLS, ELEMENTS, COMPANIONS, 20 DUNGEONS
   ============================================================ */
const SCHEMA_VERSION = 6;

const RARITIES = [
  { id: 'common', name: '普通', color: '#cfd4e0', mult: 1.0, affixes: 1 },
  { id: 'fine',   name: '精良', color: '#58d68d', mult: 1.15, affixes: 1 },
  { id: 'rare',   name: '稀有', color: '#5dade2', mult: 1.32, affixes: 2 },
  { id: 'epic',   name: '史詩', color: '#bb8fce', mult: 1.55, affixes: 2 },
  { id: 'legend', name: '傳說', color: '#f7c948', mult: 1.85, affixes: 3 }
];
const RIFT_MYTHIC_RARITY = { id: 'mythic', name: '裂縫', color: '#ff6ce6', mult: 2.35, affixes: 4 };
const rarityByName = n => {
  if (n === '裂縫' || n === '神話' || n === 'mythic') return RIFT_MYTHIC_RARITY;
  return RARITIES.find(r => r.name === n || r.id === n) || RARITIES[0];
};

function shardIconHtml(rarityKey, size = 18) {
  const r = rarityByName(rarityKey);
  const palettes = {
    common: { dark:'#7a8294', mid:'#cfd4e0', hi:'#f5f8ff', star:'#ffffff' },
    fine:   { dark:'#1f7a4c', mid:'#4cd68a', hi:'#b8ffda', star:'#e8fff2' },
    rare:   { dark:'#1f5c99', mid:'#4ea8f0', hi:'#bce3ff', star:'#e8f6ff' },
    epic:   { dark:'#632c8c', mid:'#b56ef0', hi:'#e7c9ff', star:'#fff0ff' },
    legend: { dark:'#a86414', mid:'#f7c948', hi:'#fff6b3', star:'#ffffff' }
  };
  const p = palettes[r.id] || palettes.common;
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" style="vertical-align:middle;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true">
    <polygon points="8,1 13,6 11,14 5,14 3,6" fill="#14101c"/>
    <polygon points="8,2 12,6 10,13 6,13 4,6" fill="${p.mid}"/>
    <polygon points="8,2 12,6 8,8 4,6" fill="${p.hi}"/>
    <polygon points="8,8 12,6 10,13 8,13" fill="${p.dark}"/>
    <rect x="6" y="4" width="2" height="2" fill="${p.star}"/>
    ${r.id === 'legend' ? '<rect x="12" y="2" width="2" height="2" fill="#fff7b2"/><rect x="2" y="11" width="2" height="2" fill="#fff7b2"/>' : ''}
  </svg>`;
}

function equipIconHtml(item, kind, size = 44) {
  const rar = rarityByName(item.rarity || '普通');
  const elemCol = item.element ? elemById(item.element).color : '#7cc0ff';
  const bg = 'radial-gradient(circle at 30% 25%, #2a2245 0%, #141024 100%)';
  if (kind === 'weapon' || kind === 'armor') {
    let iconKey = item && item.spriteKey ? item.spriteKey : null;
    if (!iconKey && kind === 'weapon' && typeof pickFrlgWeaponKey === 'function') iconKey = pickFrlgWeaponKey(item);
    if (!iconKey && kind === 'armor' && typeof pickFrlgArmorKey === 'function') iconKey = pickFrlgArmorKey(item);
    if (iconKey && !String(iconKey).startsWith('Rift_')) {
      const borderCol = (item && item.setId === 'calamity') ? '#e879f9' : rar.color;
      return `<div style="width:${size}px;height:${size}px;background:${bg};border:1.5px solid ${borderCol};border-radius:8px;padding:2px;box-sizing:border-box;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 4px rgba(255,255,255,0.12), 0 2px 6px rgba(0,0,0,0.4);" aria-hidden="true"><img src="./assets/ui/equip_icons/${iconKey}.png" alt="" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;pointer-events:none;"></div>`;
    }
  }
  const out = '#1c1429';
  let inner = `<ellipse cx="16" cy="28" rx="10" ry="2.6" fill="rgba(0,0,0,0.45)"/>`;
  if (kind === 'weapon') {
    const st = item.style || 'sword';
    if (st === 'sword') {
      // Moonlighter Diagonal Beveled Broadsword with fuller, sunlit edge, winged guard & jeweled pommel
      inner += `
        <path d="M27,4 L28,8 L14,22 L10,18 L24,4 Z" fill="#b8c9dc" stroke="${out}" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M27,4 L24,4 L10,18 L12,20 L26,6 Z" fill="#f2f7fc"/>
        <path d="M25.5,6.5 L13.5,18.5" stroke="${elemCol}" stroke-width="2" stroke-linecap="round"/>
        <path d="M26,5.5 L18,13.5" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M8,16 L16,24 L14,26 L6,18 Z" fill="#d99f2b" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M8,16 L12,20 L10.5,21.5 L6.5,17.5 Z" fill="#fff099"/>
        <path d="M9.5,22.5 L6,26 L7.5,27.5 L11,24 Z" fill="#6b3e22" stroke="${out}" stroke-width="1.2"/>
        <circle cx="5.5" cy="26.8" r="2.2" fill="#f2c94c" stroke="${out}" stroke-width="1.2"/>
        <circle cx="5.2" cy="26.4" r="0.9" fill="${elemCol}"/>`;
    } else if (st === 'staff') {
      // Moonlighter Sculpted Arcane Staff with golden cradle prongs, faceted glowing crystal & floating glints
      inner += `
        <path d="M6,28 L20,13" stroke="${out}" stroke-width="5" stroke-linecap="round"/>
        <path d="M6,28 L20,13" stroke="#7d4f28" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M6.5,27.2 L19.5,13.2" stroke="#c48a47" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M16,13 C16,7 22,4 27,7 C24,9 24,14 21,16 Z" fill="#d99f2b" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M17,11 C18,7.5 22,6 25.5,7.5" stroke="#fff3a8" stroke-width="1.2" fill="none"/>
        <polygon points="22,5 26.5,9.5 22,14 17.5,9.5" fill="${elemCol}" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <polygon points="22,6.2 24.8,9.2 22,10.5 19.2,9.2" fill="#ffffff" opacity="0.72"/>
        <rect x="26" y="4" width="2" height="2" fill="#fff7b8"/>
        <rect x="14" y="6" width="1.6" height="1.6" fill="#ffffff"/>`;
    } else if (st === 'axe') {
      // Moonlighter Sweeping Curved Crescent Battle-Axe (razor-sharp sweeping crescent blade, NEVER a blocky hammer!)
      inner += `
        <path d="M6,28 L22,9" stroke="${out}" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M6,28 L22,9" stroke="#6e4324" stroke-width="3" stroke-linecap="round"/>
        <path d="M6.5,27.2 L21.5,9.5" stroke="#b57a45" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M18,12 C23,8 28,9 29,15 C28,21 23,24 17,22 C20,19 20,15 18,12 Z" fill="#8b9db0" stroke="${out}" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M23,10 C27,10.5 28.5,14.5 27.5,19 C25.8,22.2 22.5,23 19.2,22 C23.5,21.5 26,18.2 26,14.5 C26,12 24.5,10.8 23,10 Z" fill="#eef6ff"/>
        <path d="M25.5,11 C27.8,13 28.2,17.5 26,20.5" stroke="${elemCol}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M18,12 L13,8 L16,14 Z" fill="#c7d6e6" stroke="${out}" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="19" cy="13.5" r="1.8" fill="#f2c94c" stroke="${out}" stroke-width="1"/>`;
    } else if (st === 'dagger') {
      // Moonlighter Crossed Twin Curved Assassin Daggers with 3D bevels & elemental gleam
      inner += `
        <path d="M6,6 C10,7 15,12 19,18 L15,20 C11,15 8,11 6,6 Z" fill="#b8c9dc" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M7.5,7.5 C11,9 14.5,13 17.5,17.5" stroke="#ffffff" stroke-width="1.2" fill="none"/>
        <path d="M15,20 L21,26" stroke="#6e4324" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M26,6 C22,7 17,12 13,18 L17,20 C21,15 24,11 26,6 Z" fill="#dce7f2" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M24.5,7.5 C21,9 17.5,13 14.5,17.5" stroke="${elemCol}" stroke-width="1.6" fill="none"/>
        <path d="M17,20 L11,26" stroke="#6e4324" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="16" cy="19.5" r="2.2" fill="#f2c94c" stroke="${out}" stroke-width="1.1"/>`;
    } else if (st === 'cannon') {
      // Moonlighter Steampunk/Sci-Fi Heavy Plasma Cannon with brass rings, glowing chamber & 3D barrel shading
      inner += `
        <path d="M5,18 L22,9 L26,16 L9,25 Z" fill="#465463" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M6,18 L21.5,10 L23,12.5 L7.5,20.5 Z" fill="#899cb0"/>
        <path d="M11,15 L14.5,21.5 M16,12.5 L19.5,19" stroke="#f2c94c" stroke-width="2.2"/>
        <ellipse cx="24" cy="12.5" rx="2.8" ry="4.2" transform="rotate(-28 24 12.5)" fill="${elemCol}" stroke="${out}" stroke-width="1.2"/>
        <circle cx="24" cy="12.5" r="1.4" fill="#ffffff"/>
        <rect x="8" y="21" width="5" height="6" rx="1" fill="#5e3a22" stroke="${out}" stroke-width="1.2"/>
        <circle cx="15" cy="16.5" r="2.2" fill="${elemCol}" stroke="${out}" stroke-width="1"/>`;
    } else {
      // Moonlighter Spiral Dragon Lance with vamplate cone guard & waving elemental pennant
      inner += `
        <path d="M5,27 L26,6" stroke="${out}" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M5,27 L26,6" stroke="#d9a441" stroke-width="2.4" stroke-linecap="round"/>
        <polygon points="28,4 25,13 19,7" fill="#eef6ff" stroke="${out}" stroke-width="1.3" stroke-linejoin="round"/>
        <polygon points="28,4 23,9 19,7" fill="#ffffff"/>
        <path d="M21,11 L29,14 L23,17 Z" fill="${elemCol}" stroke="${out}" stroke-width="1.1" stroke-linejoin="round"/>
        <polygon points="10,22 15,17 17,22 12,24" fill="#b8c9dc" stroke="${out}" stroke-width="1.2" stroke-linejoin="round"/>`;
    }
  } else if (kind === 'armor') {
    const st = item.style || 'leather';
    if (st === 'cloth') {
      inner += `
        <path d="M9,7 L23,7 L27,27 L5,27 Z" fill="#3a53bd" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M9,7 L15,7 L11,27 L5,27 Z" fill="#5c78f0"/>
        <path d="M13,7 L19,7 L18,27 L14,27 Z" fill="#f7f0dc" stroke="${out}" stroke-width="1"/>
        <rect x="6" y="24" width="20" height="2.6" fill="#f2c94c"/>
        <circle cx="16" cy="11" r="2.2" fill="#ffe066" stroke="${out}" stroke-width="1"/>`;
    } else if (st === 'chain') {
      inner += `
        <path d="M8,7 L24,7 L25,26 L7,26 Z" fill="#7a8899" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M8,7 L16,7 L16,25 L7,25 Z" fill="#a8b8c9"/>
        <path d="M4,8 L9,7 L9,15 L4,14 Z M28,8 L23,7 L23,15 L28,14 Z" fill="#cfdbe8" stroke="${out}" stroke-width="1.3"/>
        <path d="M11,11 h3 v2 h-3 z M18,11 h3 v2 h-3 z M14,15 h4 v2 h-4 z M11,19 h3 v2 h-3 z M18,19 h3 v2 h-3 z" fill="#475361"/>`;
    } else if (st === 'plate') {
      inner += `
        <path d="M8,8 L24,8 L23,25 L16,27 L9,25 Z" fill="#9fb2c7" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M9,9 L16,9 L16,25 L10,24 Z" fill="#eef6ff"/>
        <path d="M3,7 L10,6 L10,15 L4,14 Z M29,7 L22,6 L22,15 L28,14 Z" fill="#cfdbe8" stroke="${out}" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M16,9 L16,26" stroke="#5b6d82" stroke-width="1.2"/>
        <polygon points="16,12 19,16 16,20 13,16" fill="#f2c94c" stroke="${out}" stroke-width="1"/>`;
    } else if (st === 'steam') {
      inner += `
        <path d="M8,8 L24,8 L24,26 L8,26 Z" fill="#7d4a26" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M9,9 L16,9 L16,24 L9,24 Z" fill="#c48243"/>
        <path d="M4,7 L9,7 L9,16 L4,15 Z M28,7 L23,7 L23,16 L28,15 Z" fill="#e6a84c" stroke="${out}" stroke-width="1.3"/>
        <circle cx="16" cy="16" r="4.2" fill="#1e2a38" stroke="#f2c94c" stroke-width="1.4"/>
        <circle cx="16" cy="16" r="2.6" fill="#4ef2f2"/><circle cx="15" cy="15" r="1" fill="#ffffff"/>`;
    } else if (st === 'astral') {
      inner += `
        <polygon points="2,6 10,10 8,18 2,13" fill="#ffe066" stroke="${out}" stroke-width="1.2"/>
        <polygon points="30,6 22,10 24,18 30,13" fill="#ffe066" stroke="${out}" stroke-width="1.2"/>
        <path d="M9,8 L23,8 L24,26 L16,28 L8,26 Z" fill="#442170" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M10,9 L16,9 L16,26 L9,25 Z" fill="#7648c4"/>
        <polygon points="16,11 20,16 16,21 12,16" fill="#ffe066" stroke="${out}" stroke-width="1.1"/>
        <polygon points="16,13 18,16 16,19 14,16" fill="#ff5983"/>`;
    } else {
      inner += `
        <path d="M8,8 L24,8 L24,26 L8,26 Z" fill="#6e4429" stroke="${out}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M9,9 L16,9 L16,25 L9,25 Z" fill="#9c653e"/>
        <path d="M5,8 L9,8 L9,15 L5,14 Z M27,8 L23,8 L23,15 L27,14 Z" fill="#875534" stroke="${out}" stroke-width="1.2"/>
        <line x1="9" y1="9" x2="23" y2="23" stroke="#f2c94c" stroke-width="2.6"/>
        <rect x="8" y="21" width="16" height="3" fill="#3d2415"/><rect x="14" y="20.5" width="4" height="4" fill="#f2c94c"/>`;
    }
  } else if (item.id === 'atkElixir') {
    // Brass Clockwork Battle Gear + Crossed Blades Emblem (Not a potion bottle)
    inner += `
      <circle cx="16" cy="16" r="10.5" fill="#7a2428" stroke="#e5b24c" stroke-width="2"/>
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="#f5d487" stroke-width="1.2" stroke-dasharray="3 2"/>
      <path d="M9,23 L23,9 M23,23 L9,9" stroke="#f2f6fa" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M10,22 L13,19 M22,22 L19,19" stroke="#e5b24c" stroke-width="3" stroke-linecap="round"/>
      <polygon points="16,10 19,16 16,22 13,16" fill="#ff9e3d" stroke="${out}" stroke-width="1.1"/>`;
  } else if (item.id === 'defElixir') {
    // Riveted Steampunk Brass Aegis Shield Emblem (Not a potion bottle)
    inner += `
      <path d="M7,7 L25,7 L24,18 C24,23 16,27 16,27 C16,27 8,23 8,18 Z" fill="#234d6e" stroke="#e5b24c" stroke-width="2" stroke-linejoin="round"/>
      <path d="M16,9 L16,25 M9,14 L23,14" stroke="#f5d487" stroke-width="1.6"/>
      <circle cx="16" cy="15" r="3.4" fill="#5fb890" stroke="${out}" stroke-width="1.2"/>
      <circle cx="10" cy="9.5" r="1" fill="#ffe49e"/><circle cx="22" cy="9.5" r="1" fill="#ffe49e"/>`;
  } else {
    // 32x32 3D Alchemy Potion Flask with glass rim, meniscus, specular highlight & bubbles
    const cols = { hpPot:'#e64955', mpPot:'#3a96f2', hiHpPot:'#ff4785', hiMpPot:'#29d6f5' };
    const col = cols[item.id] || '#e64955';
    inner += `
      <rect x="13" y="4" width="6" height="4" rx="1" fill="#9c6633" stroke="${out}" stroke-width="1.2"/>
      <rect x="12" y="8" width="8" height="3" rx="1" fill="#dce8f5" stroke="${out}" stroke-width="1.2"/>
      <circle cx="16" cy="19" r="8.5" fill="${col}" stroke="${out}" stroke-width="1.5"/>
      <path d="M9.5,21 A8,8 0 0,0 22.5,21" fill="rgba(20,10,35,0.28)"/>
      <path d="M11,15 C11,12.5 13,11.5 15,11.5" stroke="rgba(255,255,255,0.82)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="19" cy="18" r="1.4" fill="rgba(255,255,255,0.55)"/>
      <circle cx="17" cy="22" r="1" fill="rgba(255,255,255,0.45)"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" style="background:${bg};border:1.5px solid ${rar.color};border-radius:8px;padding:2px;flex-shrink:0;box-shadow:inset 0 1px 4px rgba(255,255,255,0.12), 0 2px 6px rgba(0,0,0,0.4);" aria-hidden="true">${inner}</svg>`;
}

let lootTimer = null;
function showLootBanner(title, chips) {
  const el = $('lootBanner');
  if (!el || !chips || !chips.length) return;
  const bigChips = chips.filter(c => c.big);
  const subChips = chips.filter(c => !c.big);
  const renderChip = (c, isBig) => isBig
    ? `<span class="loot-chip" style="padding:6px 14px;font-size:15px;font-weight:900;background:${c.bg || '#261e12'};border:2px solid ${c.border || '#e0b04a'};color:${c.color || '#fff3c4'};letter-spacing:0.4px;box-shadow:inset 0 1px 0 rgba(255,240,190,0.28),0 2px 0 #000;">${c.icon || ''}<span>${c.text}</span></span>`
    : `<span class="loot-chip" style="${c.border?`border-color:${c.border};`:''}">${c.icon || ''}<span>${c.text}</span></span>`;
  el.innerHTML = `<div class="loot-title">${title}</div>`
    + (bigChips.length ? `<div class="loot-row" style="gap:10px;margin:2px 0;">${bigChips.map(c => renderChip(c, true)).join('')}</div>` : '')
    + (subChips.length ? `<div class="loot-row">${subChips.map(c => renderChip(c, false)).join('')}</div>` : '');
  el.classList.add('show');
  clearTimeout(lootTimer);
  lootTimer = setTimeout(() => el.classList.remove('show'), 3600);
}

const WEAPON_EFFECTS = [
  { id: 'none',          label: '無附加效果' },
  { id: 'lifesteal',     label: '吸血：造成傷害 12% 轉為 HP' },
  { id: 'crit',          label: '銳利：爆擊率 +12%' },
  { id: 'pen',           label: '破甲：無視敵人 20% 防禦' },
  { id: 'mpLeech',       label: '聚魔：攻擊額外回復 4 MP' },
  { id: 'burn',          label: '元素灼燒：額外 +15% 傷害' },
  { id: 'calamityBreak', label: '破界裁決：對護盾/減傷傷害 +40%，對殺手怪物額外 +25%（可破聖盾）' },
  { id: 'abyssalBite',   label: '深淵噬咬：爆擊 +15%、吸血 15%，對 HP<50% 敵人傷害 +25%' },
  { id: 'sealResonance', label: '破印共鳴：攻擊回 6 MP，目標每有 1 種異常/殺手狀態傷害 +15%' },
  { id: 'voidOverload',  label: '虛空過載：無視 30% 防禦，每第 3 次攻擊必爆且傷害 +30%' }
];
const ARMOR_BUFFS = [
  { id: 'none',        label: '基礎防護' },
  { id: 'dmgReduce',   label: '堅韌：受到傷害減少 12%' },
  { id: 'regen',       label: '再生：每回合回復 6% HP' },
  { id: 'thorns',      label: '荊棘：反彈 15% 所受傷害' },
  { id: 'mpRegen',     label: '魔力護盾：每回合回復 5% MP' },
  { id: 'evade',       label: '靈巧：12% 機率完全閃避' },
  { id: 'gutsWard',    label: '不屈暗甲：受傷 -15%；每戰 1 次致命傷保留 1 HP 並反彈 25% 傷害' },
  { id: 'sanityCloak', label: '清明結界：每回合回 6% HP/MP、免疫混亂，古神理智動搖累積減半' }
];

// 殺手怪物討伐限定裝備（消耗【暗夜魔核】＋傳說碎片＋金幣於打鐵舖鍛造；2 件套觸發【☠ 殺手剋星】共鳴）
const CALAMITY_CRAFT_WEAPONS = [
  { id:'cal_w_sword',  reqLv:70, name:'弑神裁決大劍',   rarity:'傳說', style:'sword',  element:'light', atk:285, effect:'calamityBreak', coreCost:2, shardCost:8, gold:4500, setId:'calamity', spriteKey:'Cal_Sword_Godslayer' },
  { id:'cal_w_dagger', reqLv:70, name:'深淵噬魂雙牙',   rarity:'傳說', style:'dagger', element:'dark',  atk:278, effect:'abyssalBite',   coreCost:2, shardCost:8, gold:4500, setId:'calamity', spriteKey:'Cal_Daggers_AbyssFang' },
  { id:'cal_w_staff',  reqLv:70, name:'古神破印星杖',   rarity:'傳說', style:'staff',  element:'dark',  atk:280, effect:'sealResonance', coreCost:2, shardCost:8, gold:4500, setId:'calamity', spriteKey:'Cal_Staff_ElderSeal' },
  { id:'cal_w_gun',    reqLv:70, name:'虛空終焉魔導砲', rarity:'傳說', style:'cannon', element:'fire',  atk:292, effect:'voidOverload',  coreCost:2, shardCost:8, gold:4500, setId:'calamity', spriteKey:'Cal_Gun_VoidTerminus' }
];
const CALAMITY_CRAFT_ARMORS = [
  { id:'cal_a_plate',  reqLv:70, name:'暗夜弑神戰甲',   rarity:'傳說', style:'plate',  def:235, defBuff:'gutsWard',    coreCost:2, shardCost:8, gold:4200, setId:'calamity', spriteKey:'Cal_Armor_GodslayerPlate' },
  { id:'cal_a_robe',   reqLv:70, name:'破印清明星袍',   rarity:'傳說', style:'astral', def:215, defBuff:'sanityCloak', coreCost:2, shardCost:8, gold:4200, setId:'calamity', spriteKey:'Cal_Armor_ElderWardRobe' }
];
function isCalamityGear(item) {
  if (!item) return false;
  if (item.setId === 'calamity') return true;
  if (item.spriteKey && String(item.spriteKey).startsWith('Cal_')) return true;
  return /弑神裁決|深淵噬魂|古神破印|虛空終焉|暗夜弑神|破印清明/.test(item.name || '');
}
function hasCalamitySetBonus() {
  if (typeof getWeapon !== 'function' || typeof getArmor !== 'function') return false;
  const w = getWeapon();
  const a = getArmor();
  return !!(w && !w.unequipped && isCalamityGear(w) && a && isCalamityGear(a));
}
function getKillerCoreCount() {
  return (typeof G !== 'undefined' && G && G.items && G.items.killerCore) ? G.items.killerCore : 0;
}

// ============================================================
// 破關後終局要素：次元裂縫（Dimensional Rift）與專屬神話裝備池
// ============================================================
const RIFT_DAILY_LIMIT = 2;
const RIFT_DUNGEON = {
  id: 99,
  name: '次元裂縫',
  theme: '混亂蠟筆裂隙',
  minLv: 68,
  floors: 3,
  isRift: true,
  floorCol: '#18141f',
  wallCol: '#09070d',
  wallFace: '#23192d',
  accentCol: '#ff6ce6',
  midBoss: '裂縫凝視者',
  bigBoss: '混沌原初之眼',
  mobs: []
};

const RIFT_MYTHIC_REWARDS = {
  weapons: [
    { id: 'rift_w_sword',  kind: 'weapon', name: '裂縫斷界大劍',   rarity: '裂縫', style: 'sword',  element: 'light', atk: 342, effect: 'calamityBreak', setId: 'calamity', spriteKey: 'Rift_Sword_Cleaver' },
    { id: 'rift_w_dagger', kind: 'weapon', name: '混沌眼眸雙刃',   rarity: '裂縫', style: 'dagger', element: 'dark',  atk: 334, effect: 'abyssalBite',   setId: 'calamity', spriteKey: 'Rift_Daggers_ChaosEye' },
    { id: 'rift_w_staff',  kind: 'weapon', name: '終焉蠟筆星杖',   rarity: '裂縫', style: 'staff',  element: 'dark',  atk: 338, effect: 'sealResonance', setId: 'calamity', spriteKey: 'Rift_Staff_Terminus' },
    { id: 'rift_w_gun',    kind: 'weapon', name: '次元崩壞重砲',   rarity: '裂縫', style: 'cannon', element: 'fire',  atk: 348, effect: 'voidOverload',  setId: 'calamity', spriteKey: 'Rift_Gun_Collapse' }
  ],
  armors: [
    { id: 'rift_a_plate',  kind: 'armor',  name: '混沌誓約神甲',   rarity: '裂縫', style: 'plate',  def: 282, defBuff: 'gutsWard',    setId: 'calamity', spriteKey: 'Rift_Armor_ChaosPlate' },
    { id: 'rift_a_robe',   kind: 'armor',  name: '萬象裂隙星袍',   rarity: '裂縫', style: 'astral', def: 262, defBuff: 'sanityCloak', setId: 'calamity', spriteKey: 'Rift_Armor_MyriadRobe' }
  ],
  accessories: [
    { id: 'rift_acc_eye',   kind: 'accessory', name: '凝視者之瞳',   rarity: '裂縫', affixes: [{ key:'atkPct', label:'攻擊力', unit:'%', val:42 }, { key:'critBonus', label:'爆擊率', unit:'%', val:24 }, { key:'hpBonus', label:'最大HP', unit:'', val:145 }, { key:'defPct', label:'防禦力', unit:'%', val:24 }] },
    { id: 'rift_acc_heart', kind: 'accessory', name: '失控黃銅心核', rarity: '裂縫', affixes: [{ key:'hpBonus', label:'最大HP', unit:'', val:185 }, { key:'mpBonus', label:'最大MP', unit:'', val:110 }, { key:'defPct', label:'防禦力', unit:'%', val:36 }, { key:'atkPct', label:'攻擊力', unit:'%', val:28 }] },
    { id: 'rift_acc_chalk', kind: 'accessory', name: '混沌蠟筆徽印', rarity: '裂縫', affixes: [{ key:'atkPct', label:'攻擊力', unit:'%', val:46 }, { key:'mpBonus', label:'最大MP', unit:'', val:125 }, { key:'critBonus', label:'爆擊率', unit:'%', val:20 }, { key:'expBonus', label:'經驗加成', unit:'%', val:35 }] },
    { id: 'rift_acc_crown', kind: 'accessory', name: '萬界縫合指環', rarity: '裂縫', affixes: [{ key:'atkPct', label:'攻擊力', unit:'%', val:38 }, { key:'defPct', label:'防禦力', unit:'%', val:34 }, { key:'critBonus', label:'爆擊率', unit:'%', val:22 }, { key:'goldBonus', label:'金幣加成', unit:'%', val:45 }] }
  ]
};

function isRiftUnlocked() {
  return !!(typeof G !== 'undefined' && G && Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(8));
}

function getRiftDailyRemaining() {
  if (typeof G === 'undefined' || !G) return 0;
  const today = (typeof todayStr === 'function') ? todayStr() : '';
  if (!G.riftDaily || typeof G.riftDaily !== 'object') G.riftDaily = { date: today, used: 0 };
  if (G.riftDaily.date !== today) {
    G.riftDaily.date = today;
    G.riftDaily.used = 0;
  }
  return Math.max(0, RIFT_DAILY_LIMIT - (Number(G.riftDaily.used) || 0));
}

function consumeRiftDailyAttempt() {
  if (getRiftDailyRemaining() <= 0) return false;
  G.riftDaily.used = (Number(G.riftDaily.used) || 0) + 1;
  if (typeof persist === 'function') persist();
  return true;
}

function rollRiftMythicReward() {
  const pool = [
    ...RIFT_MYTHIC_REWARDS.weapons,
    ...RIFT_MYTHIC_REWARDS.armors,
    ...RIFT_MYTHIC_REWARDS.accessories
  ];
  const ownedNames = new Set([
    ...((G && Array.isArray(G.weapons)) ? G.weapons.map(x => x.name) : []),
    ...((G && Array.isArray(G.armors)) ? G.armors.map(x => x.name) : []),
    ...((G && Array.isArray(G.accessories)) ? G.accessories.map(x => x.name) : [])
  ]);
  const unowned = pool.filter(x => !ownedNames.has(x.name));
  const pickPool = unowned.length ? unowned : pool;
  const tpl = pickPool[Math.floor(Math.random() * pickPool.length)];
  const uid = `${tpl.id}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  if (tpl.kind === 'weapon') {
    const item = {
      id: uid, name: tpl.name, rarity: tpl.rarity, level: Math.max(70, (G && G.level) || 70),
      style: tpl.style, element: tpl.element, atk: tpl.atk, effect: tpl.effect, setId: tpl.setId,
      spriteKey: tpl.spriteKey, upgLv: 0, locked: true, isRiftMythic: true
    };
    if (!Array.isArray(G.weapons)) G.weapons = [];
    G.weapons.push(item);
    return { kind: 'weapon', item };
  }
  if (tpl.kind === 'armor') {
    const item = {
      id: uid, name: tpl.name, rarity: tpl.rarity, level: Math.max(70, (G && G.level) || 70),
      style: tpl.style, def: tpl.def, defBuff: tpl.defBuff, setId: tpl.setId,
      spriteKey: tpl.spriteKey, upgLv: 0, locked: true, isRiftMythic: true
    };
    if (!Array.isArray(G.armors)) G.armors = [];
    G.armors.push(item);
    return { kind: 'armor', item };
  }
  const item = {
    id: uid, name: tpl.name, rarity: tpl.rarity, level: Math.max(70, G.level || 70),
    affixes: tpl.affixes.map(a => ({ ...a })), isRiftMythic: true
  };
  if (!Array.isArray(G.accessories)) G.accessories = [];
  G.accessories.push(item);
  return { kind: 'accessory', item };
}

// 統一 2 件套共鳴表（1 武器 ＋ 1 防具）：6 大後期職業畢業套裝 ＋ 殺手限定套裝
const GEAR_SET_BONUSES = [
  {
    id: 'calamity', name: '殺手剋星', icon: '☠️', color: '#e879f9', roleTag: '全職業・殺手限定',
    weaponKeys: ['Cal_Sword_Godslayer', 'Cal_Daggers_AbyssFang', 'Cal_Staff_ElderSeal', 'Cal_Gun_VoidTerminus'],
    weaponNames: ['弑神裁決大劍', '深淵噬魂雙牙', '古神破印星杖', '虛空終焉魔導砲'],
    armorKeys: ['Cal_Armor_GodslayerPlate', 'Cal_Armor_ElderWardRobe'],
    armorNames: ['暗夜弑神戰甲', '破印清明星袍'],
    desc: '同等級即解除殺手位格壓制；暗夜詛咒延後至第 13 回合'
  },
  {
    id: 'dragonlord', name: '龍王焚炎', icon: '🔥', color: '#ff7b54', roleTag: '戰士畢業',
    weaponKeys: ['SSR_02_Sword_MagmaDragon', 'SSR_05_Katana_SolarFlame', 'W10_Katana_CrimsonGuren'],
    weaponNames: ['熔岩龍鱗巨劍', '日輪炎刀', '紅蓮太刀'],
    armorKeys: ['Warrior_SSR_DragonlordArmor'],
    armorNames: ['龍王戰神鎧甲'],
    desc: '荊棘反傷翻倍（30%）；受擊後下回合自身攻擊力 +20%'
  },
  {
    id: 'astralMage', name: '星界大魔導', icon: '🌌', color: '#7cc0ff', roleTag: '法師畢業',
    weaponKeys: ['SSR_01_Staff_AstralGalaxy'],
    weaponNames: ['星界銀河法杖'],
    armorKeys: ['Mage_SSR_AstralArchmageRobe'],
    armorNames: ['星界大魔導袍'],
    desc: '魔法技能 MP 消耗 -20%；魔法爆擊時回復 12% 最大 MP'
  },
  {
    id: 'royalSteam', name: '皇家蒸氣', icon: '⚙️', color: '#f5b041', roleTag: '砲師畢業',
    weaponKeys: ['SSR_08_Gun_SolarCannon', 'W19_Gun_AzureArcCannon', 'SSR_03_Gun_VoidDragon'],
    weaponNames: ['熾焰星辰加農砲', '蒼穹電磁魔砲', '虛空龍焰魔導砲'],
    armorKeys: ['Gunner_SSR_RoyalSteamArmor'],
    armorNames: ['皇家蒸氣重甲'],
    desc: '科技技能 25% 機率觸發過載：免消耗 MP 且傷害 +15%'
  },
  {
    id: 'oniShadow', name: '鬼神緋影', icon: '👹', color: '#ff5e78', roleTag: '盜賊畢業',
    weaponKeys: ['SSR_06_Daggers_StarShadow', 'SSR_04_Daggers_SeraphRune_PixelFix'],
    weaponNames: ['星影雙刃匕', '熾天使符文雙匕'],
    armorKeys: ['Rogue_SSR_OniCrimsonGarb'],
    armorNames: ['鬼神緋紅忍裝'],
    desc: '近戰技能 HP 消耗 -25%；閃避成功時自動發動 60% 影襲反擊'
  },
  {
    id: 'seraphLight', name: '熾天使聖光', icon: '✨', color: '#ffe066', roleTag: '牧師畢業',
    weaponKeys: ['W02_Staff_CelestialRuby', 'SSR_07_Sword_Dawnbreaker'],
    weaponNames: ['創世蒼穹聖杖', '天界紅寶石法杖', '聖耀光紋巨劍'],
    armorKeys: ['Cleric_SSR_SeraphArchbishopRobe'],
    armorNames: ['熾天使大主教袍'],
    desc: '施放回復/輔助技獲得 1 回合 20% 聖光減傷；隨從觸發率 +15%'
  },
  {
    id: 'relicHunter', name: '遺跡獵人', icon: '🧭', color: '#58d68d', roleTag: '探險家畢業',
    weaponRarities: ['史詩', '傳說'],
    armorKeys: ['Adventurer_SSR_RelicHunterArmor', 'Universal_SSR_MorningstarMantle'],
    armorNames: ['遺跡獵人聖甲', '晨星王者披風'],
    desc: '解除探險家武器 ×0.9 懲罰（回到 100%）；戰後經驗與金幣 +15%'
  },
  // 中前期過渡套裝（Lv.1～58）
  {
    id: 'forestTraveler', name: '森語旅人', icon: '🌿', color: '#68d391', roleTag: '新手續航',
    weaponKeys: ['Common_01_Staff_ForestWood', 'W13_Sword_SylvanKnight'],
    weaponNames: ['森木法杖', '微光見習杖', '森木魔導杖', '翠林騎士劍'],
    armorKeys: ['Adventurer_Common_ScoutVest', 'Adventurer_Rare_RangerMantle'],
    armorNames: ['斥候輕皮甲', '遊俠獵手披風'],
    desc: '戰鬥勝利後自動回復 15% HP 與 15% MP（提升探索續航）'
  },
  {
    id: 'brassSteam', name: '黃銅蒸氣', icon: '💨', color: '#f6ad55', roleTag: '中期砲師',
    weaponKeys: ['W05_Gun_BrassFlintlock', 'W18_Gun_SteamRepeater'],
    weaponNames: ['黃銅燧發槍', '鐵管短火銃', '青銅連射銃', '蒸氣連發火銃'],
    armorKeys: ['Gunner_Rare_BrassBandolierCoat'],
    armorNames: ['黃銅彈袋外套'],
    desc: '開戰前 2 回合自動獲得 15% 減傷護盾；槍械攻擊額外破甲 10%'
  },
  {
    id: 'frostGale', name: '寒霜疾風', icon: '❄️', color: '#63b3ed', roleTag: '中期通用',
    weaponKeys: ['Rare_02_Sword_FrostRune', 'W12_Daggers_FrostCrystal', 'W16_Staff_FrostGlass'],
    weaponNames: ['霜紋符文劍', '寒霜晶牙匕', '冰霜琉璃法杖'],
    armorKeys: ['Universal_Rare_GaleCloak'],
    armorNames: ['疾風旅人斗篷'],
    desc: '攻擊命中 25% 施加寒霜遲緩（敵人下回合傷害 -20%）'
  },
  {
    id: 'steelKnight', name: '鋼鐵騎士', icon: '🛡️', color: '#90cdf4', roleTag: '中後期坦',
    weaponKeys: ['W04_Sword_MithrilRune', 'W14_Sword_TideAzure'],
    weaponNames: ['秘銀符文劍', '潮汐蔚藍聖劍'],
    armorKeys: ['Warrior_Rare_SteelKnightPlate'],
    armorNames: ['鋼鐵騎士板甲'],
    desc: '施放輔助技能（攻/防/爆/激勵/護盾）持續時間 +1 回合（3→4回合）'
  }
];

function _matchSetWeapon(s, w) {
  if (!w || w.unequipped) return false;
  if (s.id === 'calamity') return isCalamityGear(w);
  if (s.weaponRarities && s.weaponRarities.includes(w.rarity)) return true;
  if (w.spriteKey && s.weaponKeys && s.weaponKeys.includes(w.spriteKey)) return true;
  if (w.name && s.weaponNames && s.weaponNames.includes(w.name)) return true;
  return false;
}
function _matchSetArmor(s, a) {
  if (!a) return false;
  if (s.id === 'calamity') return isCalamityGear(a);
  if (a.spriteKey && s.armorKeys && s.armorKeys.includes(a.spriteKey)) return true;
  if (a.name && s.armorNames && s.armorNames.includes(a.name)) return true;
  return false;
}
function getActiveGearSets() {
  if (typeof getWeapon !== 'function' || typeof getArmor !== 'function') return [];
  const w = getWeapon();
  const a = getArmor();
  return GEAR_SET_BONUSES.filter(s => _matchSetWeapon(s, w) && _matchSetArmor(s, a));
}
function hasGearSet(setId) {
  return getActiveGearSets().some(s => s.id === setId);
}
function getItemGearSets(item, kind) {
  if (!item) return [];
  const w = (typeof getWeapon === 'function') ? getWeapon() : null;
  const a = (typeof getArmor === 'function') ? getArmor() : null;
  return GEAR_SET_BONUSES.filter(s => kind === 'weapon' ? _matchSetWeapon(s, item) : _matchSetArmor(s, item)).map(s => {
    const active = _matchSetWeapon(s, w) && _matchSetArmor(s, a);
    const hasPiece = kind === 'weapon' ? _matchSetWeapon(s, w) : _matchSetArmor(s, a);
    const hasOther = kind === 'weapon' ? _matchSetArmor(s, a) : _matchSetWeapon(s, w);
    const count = (active ? 2 : ((hasPiece || hasOther) ? 1 : 0));
    return { set: s, active, count };
  });
}

// 精良以上武器與防具價格：以 500 金幣為基準，按需求等級等差遞增（每 +1 級 +100 金幣，即 500 + (Lv-5)×100 = Lv×100）
const SHOP_WEAPONS = [
  { id:'sw_1',  reqLv:1,  name:'鐵製闊劍',       rarity:'普通', style:'sword',  element:'water', atk:10,  effect:'none',      gold:120,  shardCost:4,  spriteKey:'Common_02_Sword_IronBroad' },
  { id:'sw_2',  reqLv:4,  name:'森木法杖',       rarity:'普通', style:'staff',  element:'grass', atk:18,  effect:'mpLeech',   gold:400,  shardCost:4,  spriteKey:'Common_01_Staff_ForestWood' },
  { id:'sw_3',  reqLv:8,  name:'雙鐵匕首',       rarity:'普通', style:'dagger', element:'dark',  atk:28,  effect:'crit',      gold:800,  shardCost:5,  spriteKey:'Common_04_Daggers_IronTwin' },
  { id:'sw_4',  reqLv:12, name:'黃銅燧發槍',     rarity:'精良', style:'cannon', element:'fire',  atk:38,  effect:'pen',       gold:1200, shardCost:5,  spriteKey:'W05_Gun_BrassFlintlock' },
  { id:'sw_5',  reqLv:16, name:'精鋼武士刀',     rarity:'精良', style:'sword',  element:'fire',  atk:50,  effect:'burn',      gold:1600, shardCost:6,  spriteKey:'Common_05_Katana_SteelBlade' },
  { id:'sw_6',  reqLv:24, name:'潮汐珍珠法杖',   rarity:'稀有', style:'staff',  element:'water', atk:72,  effect:'mpLeech',   gold:2400, shardCost:7,  spriteKey:'Rare_01_Staff_TidePearl' },
  { id:'sw_7',  reqLv:32, name:'霜紋符文劍',     rarity:'稀有', style:'sword',  element:'water', atk:96,  effect:'crit',      gold:3200, shardCost:7,  spriteKey:'Rare_02_Sword_FrostRune' },
  { id:'sw_8',  reqLv:40, name:'劇毒雙牙匕',     rarity:'稀有', style:'dagger', element:'grass', atk:120, effect:'crit',      gold:4000, shardCost:8,  spriteKey:'Rare_04_Daggers_VenomFang' },
  { id:'sw_9',  reqLv:48, name:'秘銀左輪銃',     rarity:'稀有', style:'cannon', element:'light', atk:144, effect:'pen',       gold:4800, shardCost:8,  spriteKey:'W06_Gun_MithrilRevolver' },
  { id:'sw_10', reqLv:56, name:'天界紅寶石法杖', rarity:'史詩', style:'staff',  element:'fire',  atk:172, effect:'mpLeech',   gold:5600, shardCost:10, spriteKey:'W02_Staff_CelestialRuby' },
  { id:'sw_11', reqLv:65, name:'白銀打刀',       rarity:'史詩', style:'sword',  element:'light', atk:205, effect:'lifesteal', gold:6500, shardCost:11, spriteKey:'W09_Katana_SilverUchigatana' },
  { id:'sw_12', reqLv:75, name:'熔岩龍鱗巨劍',   rarity:'傳說', style:'sword',  element:'fire',  atk:250, effect:'burn',      gold:7500, shardCost:13, spriteKey:'SSR_02_Sword_MagmaDragon' },
  { id:'sw_13', reqLv:85, name:'虛空龍焰魔導砲', rarity:'傳說', style:'cannon', element:'dark',  atk:295, effect:'pen',       gold:8500, shardCost:15, spriteKey:'SSR_03_Gun_VoidDragon' },
  // 補充法杖（法師／牧師共用，維持 6 把可用武器）— 獨立新貼圖
  { id:'sw_14', reqLv:14, name:'奧術藤蔓法杖',   rarity:'精良', style:'staff',  element:'light', atk:44,  effect:'mpLeech',   gold:1400, shardCost:6,  spriteKey:'W15_Staff_ArcaneVine' },
  { id:'sw_15', reqLv:40, name:'冰霜琉璃法杖',   rarity:'稀有', style:'staff',  element:'water', atk:120, effect:'mpLeech',   gold:4000, shardCost:8,  spriteKey:'W16_Staff_FrostGlass' },
  { id:'sw_16', reqLv:80, name:'星界銀河法杖',   rarity:'傳說', style:'staff',  element:'light', atk:272, effect:'mpLeech',   gold:8000, shardCost:14, spriteKey:'SSR_01_Staff_AstralGalaxy' },
  // 補充槍械（砲師專用，維持 6 把可用武器）— 獨立新貼圖
  { id:'sw_17', reqLv:28, name:'蒸氣連發火銃',   rarity:'稀有', style:'cannon', element:'fire',  atk:84,  effect:'pen',       gold:2800, shardCost:7,  spriteKey:'W18_Gun_SteamRepeater' },
  { id:'sw_18', reqLv:62, name:'蒼穹電磁魔砲',   rarity:'史詩', style:'cannon', element:'water', atk:194, effect:'pen',       gold:6200, shardCost:11, spriteKey:'W19_Gun_AzureArcCannon' },
  { id:'sw_19', reqLv:72, name:'熾焰星辰加農砲', rarity:'傳說', style:'cannon', element:'fire',  atk:238, effect:'pen',       gold:7200, shardCost:13, spriteKey:'SSR_08_Gun_SolarCannon' },
  // 新增雙匕首與劍類（獨立新貼圖）
  { id:'sw_20', reqLv:20, name:'緋月彎匕',       rarity:'精良', style:'dagger', element:'fire',  atk:62,  effect:'crit',      gold:2000, shardCost:6,  spriteKey:'W11_Daggers_CrimsonMoon' },
  { id:'sw_21', reqLv:44, name:'寒霜晶牙匕',     rarity:'稀有', style:'dagger', element:'water', atk:132, effect:'crit',      gold:4400, shardCost:8,  spriteKey:'W12_Daggers_FrostCrystal' },
  { id:'sw_22', reqLv:88, name:'星影雙刃匕',     rarity:'傳說', style:'dagger', element:'dark',  atk:305, effect:'crit',      gold:8800, shardCost:15, spriteKey:'SSR_06_Daggers_StarShadow' },
  { id:'sw_23', reqLv:18, name:'翠林騎士劍',     rarity:'精良', style:'sword',  element:'grass', atk:56,  effect:'lifesteal', gold:1800, shardCost:6,  spriteKey:'W13_Sword_SylvanKnight' },
  { id:'sw_24', reqLv:58, name:'潮汐蔚藍聖劍',   rarity:'史詩', style:'sword',  element:'water', atk:180, effect:'pen',       gold:5800, shardCost:10, spriteKey:'W14_Sword_TideAzure' },
  { id:'sw_25', reqLv:90, name:'聖耀光紋巨劍',   rarity:'傳說', style:'sword',  element:'light', atk:318, effect:'lifesteal', gold:9000, shardCost:16, spriteKey:'SSR_07_Sword_Dawnbreaker' }
];

const WEAPON_GACHA_POOL = {
  common: [
    { name:'森木法杖',   style:'staff',  element:'grass', effect:'mpLeech', spriteKey:'Common_01_Staff_ForestWood' },
    { name:'微光見習杖', style:'staff',  element:'light', effect:'mpLeech', spriteKey:'Common_01_Staff_ForestWood' },
    { name:'鐵製闊劍',   style:'sword',  element:'water', effect:'none',    spriteKey:'Common_02_Sword_IronBroad' },
    { name:'雙鐵匕首',   style:'dagger', element:'dark',  effect:'crit',    spriteKey:'Common_04_Daggers_IronTwin' },
    { name:'精鋼武士刀', style:'sword',  element:'fire',  effect:'none',    spriteKey:'Common_05_Katana_SteelBlade' },
    { name:'黃銅燧發槍', style:'cannon', element:'fire',  effect:'pen',     spriteKey:'W05_Gun_BrassFlintlock' },
    { name:'鐵管短火銃', style:'cannon', element:'water', effect:'pen',     spriteKey:'W05_Gun_BrassFlintlock' }
  ],
  fine: [
    { name:'精鋼武士刀', style:'sword',  element:'fire',  effect:'burn',    spriteKey:'Common_05_Katana_SteelBlade' },
    { name:'黃銅燧發槍', style:'cannon', element:'fire',  effect:'pen',     spriteKey:'W05_Gun_BrassFlintlock' },
    { name:'青銅連射銃', style:'cannon', element:'grass', effect:'pen',     spriteKey:'W05_Gun_BrassFlintlock' },
    { name:'暗影鋼雙匕', style:'dagger', element:'dark',  effect:'crit',    spriteKey:'W07_Daggers_ShadowSteel' },
    { name:'秘銀符文劍', style:'sword',  element:'light', effect:'pen',     spriteKey:'W04_Sword_MithrilRune' },
    { name:'森木魔導杖', style:'staff',  element:'grass', effect:'mpLeech', spriteKey:'Common_01_Staff_ForestWood' },
    { name:'奧術藤蔓杖', style:'staff',  element:'light', effect:'mpLeech', spriteKey:'W15_Staff_ArcaneVine' },
    { name:'緋月彎匕',   style:'dagger', element:'fire',  effect:'crit',    spriteKey:'W11_Daggers_CrimsonMoon' },
    { name:'翠林騎士劍', style:'sword',  element:'grass', effect:'lifesteal', spriteKey:'W13_Sword_SylvanKnight' }
  ],
  rare: [
    { name:'潮汐珍珠法杖', style:'staff',  element:'water', effect:'mpLeech', spriteKey:'Rare_01_Staff_TidePearl' },
    { name:'冰霜琉璃法杖', style:'staff',  element:'water', effect:'mpLeech', spriteKey:'W16_Staff_FrostGlass' },
    { name:'霜紋符文劍',   style:'sword',  element:'water', effect:'crit',    spriteKey:'Rare_02_Sword_FrostRune' },
    { name:'劇毒雙牙匕',   style:'dagger', element:'grass', effect:'crit',    spriteKey:'Rare_04_Daggers_VenomFang' },
    { name:'寒霜晶牙匕',   style:'dagger', element:'water', effect:'crit',    spriteKey:'W12_Daggers_FrostCrystal' },
    { name:'雷紫太刀',     style:'sword',  element:'light', effect:'burn',    spriteKey:'Rare_05_Katana_ThunderViolet' },
    { name:'秘銀左輪銃',   style:'cannon', element:'light', effect:'pen',     spriteKey:'W06_Gun_MithrilRevolver' },
    { name:'蒸氣連發火銃', style:'cannon', element:'fire',  effect:'pen',     spriteKey:'W18_Gun_SteamRepeater' }
  ],
  epic: [
    { name:'天界紅寶石法杖', style:'staff',  element:'fire',  effect:'mpLeech',   spriteKey:'W02_Staff_CelestialRuby' },
    { name:'幽影水晶法杖',   style:'staff',  element:'dark',  effect:'mpLeech',   spriteKey:'W17_Staff_ShadowCrystal' },
    { name:'翡翠毒牙雙匕',   style:'dagger', element:'grass', effect:'crit',      spriteKey:'W08_Daggers_EmeraldFang' },
    { name:'白銀打刀',       style:'sword',  element:'light', effect:'lifesteal', spriteKey:'W09_Katana_SilverUchigatana' },
    { name:'潮汐蔚藍聖劍',   style:'sword',  element:'water', effect:'pen',       spriteKey:'W14_Sword_TideAzure' },
    { name:'秘銀左輪銃',     style:'cannon', element:'light', effect:'pen',       spriteKey:'W06_Gun_MithrilRevolver' },
    { name:'蒼穹電磁魔砲',   style:'cannon', element:'water', effect:'pen',       spriteKey:'W19_Gun_AzureArcCannon' },
    { name:'霜紋符文劍',     style:'sword',  element:'water', effect:'crit',      spriteKey:'Rare_02_Sword_FrostRune' }
  ],
  legend: [
    { name:'星界銀河法杖',   style:'staff',  element:'light', effect:'mpLeech',   spriteKey:'SSR_01_Staff_AstralGalaxy' },
    { name:'創世蒼穹聖杖',   style:'staff',  element:'water', effect:'mpLeech',   spriteKey:'W02_Staff_CelestialRuby' },
    { name:'熔岩龍鱗巨劍',   style:'sword',  element:'fire',  effect:'burn',      spriteKey:'SSR_02_Sword_MagmaDragon' },
    { name:'聖耀光紋巨劍',   style:'sword',  element:'light', effect:'lifesteal', spriteKey:'SSR_07_Sword_Dawnbreaker' },
    { name:'虛空龍焰魔導砲', style:'cannon', element:'dark',  effect:'pen',       spriteKey:'SSR_03_Gun_VoidDragon' },
    { name:'熾焰星辰加農砲', style:'cannon', element:'fire',  effect:'pen',       spriteKey:'SSR_08_Gun_SolarCannon' },
    { name:'熾天使符文雙匕', style:'dagger', element:'light', effect:'crit',      spriteKey:'SSR_04_Daggers_SeraphRune_PixelFix' },
    { name:'星影雙刃匕',     style:'dagger', element:'dark',  effect:'crit',      spriteKey:'SSR_06_Daggers_StarShadow' },
    { name:'日輪炎刀',       style:'sword',  element:'fire',  effect:'lifesteal', spriteKey:'SSR_05_Katana_SolarFlame' },
    { name:'紅蓮太刀',       style:'sword',  element:'fire',  effect:'lifesteal', spriteKey:'W10_Katana_CrimsonGuren' }
  ]
};

const SHOP_ARMORS = [
  { id:'sa_1',  reqLv:1,  name:'斥候輕皮甲',     rarity:'普通', style:'leather', def:6,   defBuff:'none',      gold:120,  shardCost:4,  spriteKey:'Adventurer_Common_ScoutVest' },
  { id:'sa_2',  reqLv:5,  name:'見習神官袍',     rarity:'普通', style:'cloth',   def:12,  defBuff:'mpRegen',   gold:500,  shardCost:4,  spriteKey:'Cleric_Common_NoviceRobe' },
  { id:'sa_3',  reqLv:8,  name:'學徒魔導袍',     rarity:'普通', style:'cloth',   def:18,  defBuff:'mpRegen',   gold:800,  shardCost:5,  spriteKey:'Mage_Common_ApprenticeRobe' },
  { id:'sa_4',  reqLv:12, name:'暗影夜行衣',     rarity:'普通', style:'leather', def:24,  defBuff:'evade',     gold:1200, shardCost:5,  spriteKey:'Rogue_Common_ShadowGarb' },
  { id:'sa_5',  reqLv:16, name:'鐵環鎖子甲',     rarity:'精良', style:'chain',   def:32,  defBuff:'dmgReduce', gold:1600, shardCost:6,  spriteKey:'Warrior_Common_IronChainmail' },
  { id:'sa_6',  reqLv:22, name:'疾風旅人斗篷',   rarity:'稀有', style:'leather', def:46,  defBuff:'evade',     gold:2200, shardCost:7,  spriteKey:'Universal_Rare_GaleCloak' },
  { id:'sa_7',  reqLv:28, name:'遊俠獵手披風',   rarity:'稀有', style:'leather', def:58,  defBuff:'evade',     gold:2800, shardCost:7,  spriteKey:'Adventurer_Rare_RangerMantle' },
  { id:'sa_8',  reqLv:34, name:'秘法紫晶法袍',   rarity:'稀有', style:'cloth',   def:70,  defBuff:'mpRegen',   gold:3400, shardCost:8,  spriteKey:'Mage_Rare_ArcanePurpleRobe' },
  { id:'sa_9',  reqLv:40, name:'聖職祝禱祭袍',   rarity:'稀有', style:'cloth',   def:82,  defBuff:'regen',     gold:4000, shardCost:8,  spriteKey:'Cleric_Rare_HolyVestment' },
  { id:'sa_10', reqLv:46, name:'鎖甲忍裝・影',   rarity:'稀有', style:'chain',   def:96,  defBuff:'evade',     gold:4600, shardCost:9,  spriteKey:'Rogue_Rare_ChainShinobi' },
  { id:'sa_11', reqLv:52, name:'黃銅彈袋外套',   rarity:'稀有', style:'steam',   def:110, defBuff:'dmgReduce', gold:5200, shardCost:9,  spriteKey:'Gunner_Rare_BrassBandolierCoat' },
  { id:'sa_12', reqLv:58, name:'鋼鐵騎士板甲',   rarity:'稀有', style:'plate',   def:124, defBuff:'thorns',    gold:5800, shardCost:10, spriteKey:'Warrior_Rare_SteelKnightPlate' },
  { id:'sa_13', reqLv:66, name:'晨星王者披風',   rarity:'傳說', style:'astral',  def:150, defBuff:'regen',     gold:6600, shardCost:12, spriteKey:'Universal_SSR_MorningstarMantle' },
  { id:'sa_14', reqLv:72, name:'星界大魔導袍',   rarity:'傳說', style:'astral',  def:168, defBuff:'mpRegen',   gold:7200, shardCost:13, spriteKey:'Mage_SSR_AstralArchmageRobe' },
  { id:'sa_15', reqLv:76, name:'鬼神緋紅忍裝',   rarity:'傳說', style:'leather', def:180, defBuff:'evade',     gold:7600, shardCost:13, spriteKey:'Rogue_SSR_OniCrimsonGarb' },
  { id:'sa_16', reqLv:80, name:'皇家蒸氣重甲',   rarity:'傳說', style:'steam',   def:194, defBuff:'dmgReduce', gold:8000, shardCost:14, spriteKey:'Gunner_SSR_RoyalSteamArmor' },
  { id:'sa_17', reqLv:85, name:'遺跡獵人聖甲',   rarity:'傳說', style:'astral',  def:210, defBuff:'regen',     gold:8500, shardCost:14, spriteKey:'Adventurer_SSR_RelicHunterArmor' },
  { id:'sa_18', reqLv:90, name:'熾天使大主教袍', rarity:'傳說', style:'astral',  def:228, defBuff:'regen',     gold:9000, shardCost:15, spriteKey:'Cleric_SSR_SeraphArchbishopRobe' },
  { id:'sa_19', reqLv:95, name:'龍王戰神鎧甲',   rarity:'傳說', style:'plate',   def:248, defBuff:'thorns',    gold:9500, shardCost:16, spriteKey:'Warrior_SSR_DragonlordArmor' }
];

function generateRandomAccessory(lv, forcedRarityName = null, dgMinLv = null) {
  const isStarterZone = (dgMinLv !== null ? dgMinLv <= 5 : lv <= 5);
  const rRoll = Math.random();
  // 五個稀有度配置：普通(1詞條 1~3%)、精良(1詞條 3~5%)、稀有(2詞條可重複 3~5%)、傳說(2詞條可重複 7~10%)、史詩(3詞條可重複 8~10%)
  const accTierCfg = {
    common: { count: 1, min: 1, max: 3 },
    fine:   { count: 1, min: 3, max: 5 },
    rare:   { count: 2, min: 3, max: 5 },
    legend: { count: 2, min: 7, max: 10 },
    epic:   { count: 3, min: 8, max: 10 }
  };
  let rar = isStarterZone
    ? RARITIES[0] // 初始地下城強制普通稀有度
    : (forcedRarityName ? rarityByName(forcedRarityName)
      : (rRoll < 0.06 ? rarityByName('epic')
        : rRoll < 0.18 ? rarityByName('legend')
        : rRoll < 0.42 ? rarityByName('rare')
        : rRoll < 0.72 ? rarityByName('fine')
        : rarityByName('common')));
  const cfg = accTierCfg[rar.id] || accTierCfg.common;
  const types = ['戒指','項鍊','護符','徽章','耳環','懷錶'];
  const prefixes = isStarterZone ? ['見習','木製','粗糙','旅人'] : ['星光','翡翠','熔岩','寒霜','齒輪','暗影','聖潔','風暴'];
  const t = types[Math.floor(Math.random() * types.length)];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  // 5 種詞條（每次獨立隨機抽取，允許重複詞條，同名裝飾品也能有完全不同詞條）
  const baseAffixPool = [
    { key: 'hpPct',     label: '最大HP', unit: '%' },
    { key: 'mpPct',     label: '最大MP', unit: '%' },
    { key: 'atkPct',    label: '攻擊力', unit: '%' },
    { key: 'defPct',    label: '防禦力', unit: '%' },
    { key: 'critBonus', label: '爆擊率', unit: '%' }
  ];
  const affixes = [];
  for (let i = 0; i < cfg.count; i++) {
    const picked = baseAffixPool[Math.floor(Math.random() * baseAffixPool.length)];
    const val = cfg.min + Math.floor(Math.random() * (cfg.max - cfg.min + 1));
    affixes.push({ ...picked, val });
  }
  return {
    id: 'acc_' + Date.now() + '_' + Math.floor(Math.random() * 99999),
    name: `${p}${t}`,
    rarity: rar.name,
    level: isStarterZone ? 1 : lv,
    affixes
  };
}
const DEFAULT_CLOUD_URL = 'https://script.google.com/macros/s/AKfycbzCM4LVw0vCKfKxlBKis00aTueZJJ1Q0ZtWpeOEAjjENhjbGBRdZUnFhA3hQg1DI15dVA/exec';
const ELEMENTS = [
  { id: 'water', name: '水', color: '#4cb5f5', icon: '💧' },
  { id: 'fire',  name: '火', color: '#f26444', icon: '🔥' },
  { id: 'grass', name: '草', color: '#58c973', icon: '🌿' },
  { id: 'light', name: '光', color: '#ffd859', icon: '✨' },
  { id: 'dark',  name: '暗', color: '#b06ef3', icon: '🌑' }
];
const elemById = id => ELEMENTS.find(e => e.id === id) || ELEMENTS[0];

const CLASSES = {
  explorer: {
    id: 'explorer', name: '探險家', tier: 1, minLv: 1,
    desc: '均衡型（近戰×1.0、遠程×1.0、防禦×1.0），可使用所有武器（全武器傷害×0.9）。',
    meleeMul: 1.0, rangedMul: 1.0, defMul: 1.0, critBase: 0.05,
    color: '#4ea86d', hat: '#8f6237',
    skills: ['normal','m_strike','mag_beam','sup_atk','sup_def','heal_basic','m_smash','mag_strong','sup_crit','m_pierce','pas_def_master','mag_death','m_aoe_mid','pas_heal_master','m_finisher','mag_hyper','pas_regen_hp','m_aoe_high']
  },
  mage: {
    id: 'mage', name: '法師', tier: 1, minLv: 1,
    desc: '遠程控場型（近戰×0.7、遠程×1.3、防禦×1.0），僅限裝備法杖。精通所有異常狀態魔法與無屬性範圍技能，並可使用「小幅回復」。',
    meleeMul: 0.7, rangedMul: 1.3, defMul: 1.0, critBase: 0.05,
    color: '#4e6de8', hat: '#2c3d8f',
    skills: ['normal','mag_beam','mag_paralyze','mag_poison','mag_confuse','mag_strong','heal_minor','mag_death','mag_aoe_mid','m_strike','m_smash','pas_regen_mp','mag_aoe_paralyze','mag_aoe_poison','mag_aoe_confuse','mag_storm','pas_magic_prodigy','mag_aoe_high']
  },
  warrior: {
    id: 'warrior', name: '戰士', tier: 1, minLv: 1,
    desc: '防禦型（近戰×1.0、遠程×0.7、防禦×1.3），精通所有輔助招式。',
    meleeMul: 1.0, rangedMul: 0.7, defMul: 1.3, critBase: 0.05,
    color: '#d9534f', hat: '#7d8794',
    skills: ['normal','m_strike','sup_def','sup_atk','m_smash','sup_crit','mag_beam','m_pierce','pas_def_master','sup_rally','m_aoe_mid','mag_strong','pas_atk_master','sup_aegis','pas_martial_prodigy','pas_regen_hp','m_aoe_high']
  },
  rogue: {
    id: 'rogue', name: '盜賊', tier: 2, minLv: 30,
    desc: '爆發近戰（近戰×1.3、遠程×0.7、防禦×0.7，爆擊率 20%），必定先手攻擊！精通所有近戰招式。',
    meleeMul: 1.3, rangedMul: 0.7, defMul: 0.7, critBase: 0.20,
    color: '#6b4799', hat: '#2c1e40',
    skills: ['normal','m_strike','m_smash','m_pierce','m_assassinate','m_whirl','m_aoe_mid','m_finisher','pas_atk_master','m_aoe_high','pas_martial_prodigy','m_judgment']
  },
  cleric: {
    id: 'cleric', name: '牧師', tier: 2, minLv: 30,
    desc: '守護治癒（近戰×0.7、遠程×1.0、防禦×1.3），僅限裝備法杖。精通所有回復與魔法招式。',
    meleeMul: 0.7, rangedMul: 1.0, defMul: 1.3, critBase: 0.05,
    color: '#f0e6c8', hat: '#d9a441',
    skills: ['normal','mag_beam','mag_strong','heal_basic','heal_meditate','heal_mid','mag_death','pas_def_master','mag_aoe_paralyze','mag_aoe_poison','mag_storm','pas_regen_mp','heal_mega','pas_heal_master','mag_nova','mag_aoe_high']
  },
  gunner: {
    id: 'gunner', name: '砲師', tier: 2, minLv: 30,
    desc: '高火力重砲（近戰×0.7、遠程×1.3、防禦×0.7），僅限裝備槍械類。精通單體各屬性與高火力科技重砲（無視防禦）。',
    meleeMul: 0.7, rangedMul: 1.3, defMul: 0.7, critBase: 0.05,
    color: '#d9822b', hat: '#47525e',
    skills: ['normal','tech_beam','tech_strong','tech_death','tech_hyper','tech_fire_blast','tech_water_blast','tech_grass_blast','tech_light_blast','pas_atk_master','tech_dark_blast','pas_magic_prodigy','tech_aoe_fire','tech_aoe_water','tech_aoe_grass','tech_aoe_light','tech_aoe_dark','tech_orbital']
  }
};

// 全職業 8 格技能習得等級表（Lv.1～Lv.68，普通攻擊永遠可用且不佔 8 格槽位）
const MAX_EQUIPPED_SKILLS = 8;
const SKILL_UNLOCK_SCHEDULE = {
  explorer: {
    m_strike: 1, mag_beam: 1, sup_atk: 4, sup_def: 8, heal_basic: 12,
    m_smash: 16, mag_strong: 20, sup_crit: 24, m_pierce: 28,
    pas_def_master: 32, mag_death: 36, m_aoe_mid: 40, pas_heal_master: 42,
    pas_regen_hp: 48, m_finisher: 52, mag_hyper: 56, m_aoe_high: 65
  },
  mage: {
    mag_beam: 1, mag_paralyze: 4, mag_poison: 8, mag_confuse: 12,
    mag_strong: 16, heal_minor: 20, mag_death: 24, mag_aoe_mid: 28,
    m_strike: 32, m_smash: 32, pas_regen_mp: 36, mag_aoe_paralyze: 40,
    pas_magic_prodigy: 44, mag_aoe_poison: 48, mag_aoe_confuse: 52, mag_storm: 56, mag_aoe_high: 66
  },
  warrior: {
    m_strike: 1, sup_def: 4, sup_atk: 8, m_smash: 12, sup_crit: 16,
    mag_beam: 20, m_pierce: 24, pas_def_master: 28, sup_rally: 32,
    m_aoe_mid: 36, mag_strong: 40, pas_martial_prodigy: 42, pas_atk_master: 45,
    pas_regen_hp: 48, sup_aegis: 52, m_aoe_high: 65
  },
  rogue: {
    m_strike: 30, m_smash: 30, m_pierce: 30, m_assassinate: 30,
    m_whirl: 34, m_aoe_mid: 38, m_finisher: 42, pas_martial_prodigy: 44,
    pas_atk_master: 48, m_aoe_high: 54, m_judgment: 64
  },
  cleric: {
    mag_beam: 30, mag_strong: 30, heal_basic: 30, heal_meditate: 30,
    heal_mid: 34, mag_death: 38, pas_def_master: 42, pas_heal_master: 45,
    mag_aoe_paralyze: 48, mag_aoe_poison: 48, pas_regen_mp: 52, mag_storm: 56,
    heal_mega: 60, mag_nova: 66, mag_aoe_high: 66
  },
  gunner: {
    tech_beam: 30, tech_strong: 30, tech_death: 30, tech_hyper: 34,
    tech_fire_blast: 38, tech_water_blast: 38, tech_grass_blast: 42, tech_light_blast: 42,
    pas_magic_prodigy: 45, pas_atk_master: 48, tech_dark_blast: 53,
    tech_aoe_fire: 60, tech_aoe_water: 60, tech_aoe_grass: 60, tech_aoe_light: 60, tech_aoe_dark: 60,
    tech_orbital: 68
  }
};

const SKILL_CATS = [
  { id: 'normal', label: '普攻' },
  { id: 'melee',  label: '近戰(HP)' },
  { id: 'magic',  label: '魔法(MP)' },
  { id: 'tech',   label: '科技(MP)' },
  { id: 'support',label: '輔助(MP)' },
  { id: 'heal',   label: '回復(MP)' },
  { id: 'item',   label: '道具' }
];

const SKILLS = {
  normal:      { id:'normal',      cat:'normal',  name:'普通攻擊',     power:0,   costType:'none', cost:0,   reqLv:1,  effect:'依武器等級攻擊' },
  // Melee (HP cost: 5% to 20% of MaxHP, floored to integer)
  m_strike:    { id:'m_strike',    cat:'melee',   name:'打擊',         power:5,   costType:'hp',   costPct:0.05, cost:1, reqLv:1,  effect:'無' },
  m_smash:     { id:'m_smash',     cat:'melee',   name:'重捶',         power:20,  costType:'hp',   costPct:0.08, cost:2, reqLv:5,  effect:'無' },
  m_pierce:    { id:'m_pierce',    cat:'melee',   name:'穿心一擊',     power:20,  costType:'hp',   costPct:0.12, cost:3, reqLv:12, effect:'高爆擊率(+30%)', bonusCrit:0.30 },
  m_whirl:     { id:'m_whirl',     cat:'melee',   name:'旋風連斬',     power:65,  costType:'hp',   costPct:0.15, cost:4, reqLv:30, effect:'破防20%', armorBreak:0.2 },
  m_finisher:  { id:'m_finisher',  cat:'melee',   name:'必殺攻擊',     power:100, costType:'hp',   costPct:0.17, cost:5, reqLv:22, effect:'無' },
  m_assassinate:{ id:'m_assassinate',cat:'melee',   name:'暗殺',         power:45,  costType:'hp',   costPct:0.32, cost:5, reqLv:18, assassinateChance:0.50, effect:'消耗大量HP，50%機率秒殺非Boss敵人（對Boss無效）' },
  m_judgment:  { id:'m_judgment',  cat:'melee',   name:'蒼穹斷罪斬',   power:160, costType:'hp',   costPct:0.20, cost:6, reqLv:48, effect:'高爆擊(+25%)', bonusCrit:0.25 },
  // 近戰範圍（2種：消耗高比例 HP）
  m_aoe_mid:   { id:'m_aoe_mid',   cat:'melee',   name:'裂地橫掃',     power:75,  costType:'hp',   costPct:0.22, cost:5, reqLv:20, aoe:true, effect:'範圍攻擊・中威力（全體敵人）' },
  m_aoe_high:  { id:'m_aoe_high',  cat:'melee',   name:'崩天滅世斬',   power:145, costType:'hp',   costPct:0.35, cost:8, reqLv:42, aoe:true, bonusCrit:0.20, effect:'範圍攻擊・高威力・爆擊+20%（全體敵人）' },
  // Magic Ranged (MP cost: fixed 10~90, does NOT scale with level; uses Weapon Element)
  mag_beam:    { id:'mag_beam',    cat:'magic',   name:'光束',         power:5,   costType:'mp',   cost:10,  reqLv:1,  effect:'依武器屬性' },
  mag_strong:  { id:'mag_strong',  cat:'magic',   name:'強力光束',     power:20,  costType:'mp',   cost:17,  reqLv:6,  effect:'依武器屬性' },
  mag_death:   { id:'mag_death',   cat:'magic',   name:'死亡射線',     power:50,  costType:'mp',   cost:31,  reqLv:16, effect:'依武器屬性' },
  mag_hyper:   { id:'mag_hyper',   cat:'magic',   name:'破壞死光',     power:100, costType:'mp',   cost:55,  reqLv:26, effect:'高爆擊(+25%)', bonusCrit:0.25 },
  mag_storm:   { id:'mag_storm',   cat:'magic',   name:'元素風暴',     power:75,  costType:'mp',   cost:43,  reqLv:34, effect:'降敵防20%三回合', debuffDef:true },
  mag_nova:    { id:'mag_nova',    cat:'magic',   name:'星辰毀滅砲',   power:165, costType:'mp',   cost:85,  reqLv:52, effect:'高爆擊(+30%)', bonusCrit:0.30 },
  // Mage-Exclusive Status Ailment Magic (異常狀態技能)
  mag_paralyze:{ id:'mag_paralyze',cat:'magic',   name:'雷霆麻痺術',   power:12,  costType:'mp',   cost:13,  reqLv:3,  effect:'使敵人麻痺1回合(無法行動・不可疊加)', applyStatus:'paralyze' },
  mag_poison:  { id:'mag_poison',  cat:'magic',   name:'劇毒侵蝕術',   power:10,  costType:'mp',   cost:12,  reqLv:5,  effect:'使敵人中毒持續扣血3回合(可疊加)',     applyStatus:'poison' },
  mag_confuse: { id:'mag_confuse', cat:'magic',   name:'幻影混亂術',   power:10,  costType:'mp',   cost:12,  reqLv:8,  effect:'使敵人混亂3回合(50%自傷20HP且失敗)', applyStatus:'confuse' },
  // 遠程魔法範圍（法師專屬無屬性範圍 ＋ 異常狀態範圍）
  mag_aoe_mid:      { id:'mag_aoe_mid',      cat:'magic', name:'奧術衝擊波',   power:75,  costType:'mp', cost:43, reqLv:22, aoe:true, noElem:true, effect:'範圍攻擊・中威力（無屬性）' },
  mag_aoe_high:     { id:'mag_aoe_high',     cat:'magic', name:'末日星隕',     power:140, costType:'mp', cost:74, reqLv:44, aoe:true, noElem:true, bonusCrit:0.20, effect:'範圍攻擊・高威力・爆擊+20%（無屬性）' },
  mag_aoe_paralyze: { id:'mag_aoe_paralyze', cat:'magic', name:'雷暴麻痺網',   power:35,  costType:'mp', cost:24, reqLv:26, aoe:true, applyStatus:'paralyze', effect:'範圍攻擊・全體陷入麻痺1回合（不可疊加）' },
  mag_aoe_poison:   { id:'mag_aoe_poison',   cat:'magic', name:'劇毒瘴氣領域', power:30,  costType:'mp', cost:22, reqLv:28, aoe:true, applyStatus:'poison',   effect:'範圍攻擊・全體陷入中毒3回合（可疊加）' },
  mag_aoe_confuse:  { id:'mag_aoe_confuse',  cat:'magic', name:'群體幻影混亂', power:30,  costType:'mp', cost:22, reqLv:30, aoe:true, applyStatus:'confuse',  effect:'範圍攻擊・全體陷入混亂3回合' },
  // Tech Ranged (MP cost: fixed 10~90, does NOT scale with level; ignores DEF & elemental weakness/resist)
  tech_beam:   { id:'tech_beam',   cat:'tech',    name:'科技光束',     power:6,   costType:'mp',   cost:10,  reqLv:1,  effect:'無視防禦與屬性' },
  tech_strong: { id:'tech_strong', cat:'tech',    name:'強力電漿束',   power:22,  costType:'mp',   cost:18,  reqLv:8,  effect:'無視防禦與屬性' },
  tech_death:  { id:'tech_death',  cat:'tech',    name:'粒子死亡射線', power:54,  costType:'mp',   cost:33,  reqLv:18, effect:'無視防禦與屬性' },
  tech_hyper:  { id:'tech_hyper',  cat:'tech',    name:'超載破壞死光', power:108, costType:'mp',   cost:58,  reqLv:30, effect:'高爆擊+無視防禦', bonusCrit:0.25 },
  tech_orbital:{ id:'tech_orbital',cat:'tech',    name:'軌道雷射轟炸', power:175, costType:'mp',   cost:90,  reqLv:50, effect:'高爆擊+無視防禦', bonusCrit:0.30 },
  // 砲師單體高火力屬性重砲（5 種屬性各 1 種，無視防禦並套用屬性剋制）
  tech_fire_blast:  { id:'tech_fire_blast',  cat:'tech', name:'爆炎穿甲砲',   power:115, costType:'mp', cost:62, reqLv:36, fixedElem:'fire',  bonusCrit:0.20, effect:'單體高火力・🔥火屬性・爆擊+20%（無視防禦）' },
  tech_water_blast: { id:'tech_water_blast', cat:'tech', name:'海嘯高壓砲',   power:115, costType:'mp', cost:62, reqLv:36, fixedElem:'water', bonusCrit:0.20, effect:'單體高火力・💧水屬性・爆擊+20%（無視防禦）' },
  tech_grass_blast: { id:'tech_grass_blast', cat:'tech', name:'荊棘裂解砲',   power:115, costType:'mp', cost:62, reqLv:36, fixedElem:'grass', bonusCrit:0.20, effect:'單體高火力・🌿草屬性・爆擊+20%（無視防禦）' },
  tech_light_blast: { id:'tech_light_blast', cat:'tech', name:'極光審判砲',   power:115, costType:'mp', cost:62, reqLv:36, fixedElem:'light', bonusCrit:0.20, effect:'單體高火力・✨光屬性・爆擊+20%（無視防禦）' },
  tech_dark_blast:  { id:'tech_dark_blast',  cat:'tech', name:'黑洞崩滅砲',   power:115, costType:'mp', cost:62, reqLv:36, fixedElem:'dark',  bonusCrit:0.20, effect:'單體高火力・🌑暗屬性・爆擊+20%（無視防禦）' },
  // 砲師科技範圍（5 種屬性各 1 種，皆為中威力、無視防禦並套用對應屬性剋制）
  tech_aoe_fire:  { id:'tech_aoe_fire',  cat:'tech', name:'烈焰集束砲',   power:82, costType:'mp', cost:46, reqLv:32, aoe:true, fixedElem:'fire',  effect:'範圍中威力・🔥火屬性（無視防禦）' },
  tech_aoe_water: { id:'tech_aoe_water', cat:'tech', name:'高壓水柱砲',   power:82, costType:'mp', cost:46, reqLv:32, aoe:true, fixedElem:'water', effect:'範圍中威力・💧水屬性（無視防禦）' },
  tech_aoe_grass: { id:'tech_aoe_grass', cat:'tech', name:'劇毒孢子砲',   power:82, costType:'mp', cost:46, reqLv:32, aoe:true, fixedElem:'grass', effect:'範圍中威力・🌿草屬性（無視防禦）' },
  tech_aoe_light: { id:'tech_aoe_light', cat:'tech', name:'耀光粒子砲',   power:82, costType:'mp', cost:46, reqLv:32, aoe:true, fixedElem:'light', effect:'範圍中威力・✨光屬性（無視防禦）' },
  tech_aoe_dark:  { id:'tech_aoe_dark',  cat:'tech', name:'虛空暗物質砲', power:82, costType:'mp', cost:46, reqLv:32, aoe:true, fixedElem:'dark',  effect:'範圍中威力・🌑暗屬性（無視防禦）' },
  // Support (MP cost: fixed, minimum 10)
  sup_atk:     { id:'sup_atk',     cat:'support', name:'攻擊強化',     power:0,   costType:'mp',   cost:10,  reqLv:1,  effect:'攻擊×1.5(3回合)', buff:'atk' },
  sup_def:     { id:'sup_def',     cat:'support', name:'防禦強化',     power:0,   costType:'mp',   cost:10,  reqLv:1,  effect:'防禦×1.5(3回合)', buff:'def' },
  sup_crit:    { id:'sup_crit',    cat:'support', name:'爆擊增強',     power:0,   costType:'mp',   cost:15,  reqLv:10, effect:'爆擊率+20%(3回合)', buff:'crit' },
  sup_rally:   { id:'sup_rally',   cat:'support', name:'全軍激勵',     power:0,   costType:'mp',   cost:28,  reqLv:28, effect:'全體攻防×1.35(3回合)', buff:'rally' },
  sup_aegis:   { id:'sup_aegis',   cat:'support', name:'絕對護盾',     power:0,   costType:'mp',   cost:35,  reqLv:40, effect:'減傷40%(3回合)', buff:'aegis' },
  // Heal (MP cost)
  heal_basic:  { id:'heal_basic',  cat:'heal',    name:'回血',         power:0,   costType:'mp',   cost:10,  reqLv:1,  effect:'回復20% HP', healPct:0.20 },
  heal_minor:  { id:'heal_minor',  cat:'heal',    name:'小幅回復',     power:0,   costType:'mp',   cost:14,  reqLv:1,  effect:'回復30% HP', healPct:0.30 },
  heal_mid:    { id:'heal_mid',    cat:'heal',    name:'中級治癒',     power:0,   costType:'mp',   cost:24,  reqLv:24, effect:'回復45% HP', healPct:0.45 },
  heal_mega:   { id:'heal_mega',   cat:'heal',    name:'聖光大治癒',   power:0,   costType:'mp',   cost:48,  reqLv:38, effect:'全體回復60% HP', healPct:0.60, aoe:true },
  heal_meditate:{ id:'heal_meditate',cat:'heal',  name:'魔力冥想',     power:0,   costType:'mp',   cost:0,   reqLv:30, effect:'回復30% MP', restoreMp:0.30 },
  // 7 大被動技能（需佔 1 格技能槽，戰鬥中自動生效）
  pas_atk_master:     { id:'pas_atk_master',     cat:'passive', passive:true, name:'攻擊大師', power:0, costType:'none', cost:0, reqLv:30, effect:'被動：開戰時自動提升攻擊力 3 回合' },
  pas_def_master:     { id:'pas_def_master',     cat:'passive', passive:true, name:'防禦大師', power:0, costType:'none', cost:0, reqLv:28, effect:'被動：開戰時自動提升防禦力 3 回合' },
  pas_heal_master:    { id:'pas_heal_master',    cat:'passive', passive:true, name:'回復大師', power:0, costType:'none', cost:0, reqLv:42, effect:'被動：回復道具、回復技能與再生類被動效果 ×1.5' },
  pas_martial_prodigy:{ id:'pas_martial_prodigy',cat:'passive', passive:true, name:'武學奇才', power:0, costType:'none', cost:0, reqLv:42, effect:'被動：物理（HP消耗）攻擊消耗減半' },
  pas_magic_prodigy:  { id:'pas_magic_prodigy',  cat:'passive', passive:true, name:'魔法奇才', power:0, costType:'none', cost:0, reqLv:44, effect:'被動：魔法／科技（MP消耗）攻擊消耗減半' },
  pas_regen_hp:       { id:'pas_regen_hp',       cat:'passive', passive:true, name:'再生力',   power:0, costType:'none', cost:0, reqLv:48, effect:'被動：每回合回復最大生命值的 5%（受回復大師加成）' },
  pas_regen_mp:       { id:'pas_regen_mp',       cat:'passive', passive:true, name:'魔導再生', power:0, costType:'none', cost:0, reqLv:36, effect:'被動：每回合回復最大 MP 的 5%' },
  // === 藥師限定「技能卡片」（限購 1 次・不可出售・向上進位 Math.ceil） ===
  // Lv.1~29（1,000 金幣）
  sc_lucky_stab:    { id:'sc_lucky_stab',    cat:'melee',   isCard:true, cardPrice:1000,  cardMinLv:1,  name:'幸運刺擊', power:55,  costType:'hp', costPct:0.18, cost:4,  reqLv:1,  bonusCrit:0.60, effect:'高爆擊近戰（爆擊率 60%），爆擊時返還一半消耗' },
  sc_lucky_shot:    { id:'sc_lucky_shot',    cat:'magic',   isCard:true, cardPrice:1000,  cardMinLv:1,  name:'幸運射擊', power:55,  costType:'mp', cost:35,             reqLv:1,  bonusCrit:0.60, effect:'高爆擊遠程（爆擊率 60%），爆擊時返還一半消耗' },
  sc_lucky:         { id:'sc_lucky',         cat:'passive', passive:true, isCard:true, cardPrice:1000,  cardMinLv:1,  name:'幸運',     power:0, costType:'none', cost:0, reqLv:1,  effect:'被動：主角爆擊率 +15%' },
  sc_scatter_gold:  { id:'sc_scatter_gold',  cat:'passive', passive:true, isCard:true, cardPrice:1000,  cardMinLv:1,  name:'散落金幣', power:0, costType:'none', cost:0, reqLv:1,  effect:'被動：戰鬥報酬金幣 +30%' },
  // Lv.30+（5,000 金幣）
  sc_mini_regen:    { id:'sc_mini_regen',    cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'小再生',     power:0, costType:'none', cost:0, reqLv:30, effect:'被動：每回合回復最大 HP 的 3%（受回復大師加成）' },
  sc_mini_mp_regen: { id:'sc_mini_mp_regen', cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'小魔導再生', power:0, costType:'none', cost:0, reqLv:30, effect:'被動：每回合回復最大 MP 的 3%' },
  sc_elem_fire:     { id:'sc_elem_fire',     cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'火焰強化',   power:0, costType:'none', cost:0, reqLv:30, elemBoost:'fire',  effect:'被動：主角／隨從火屬性技能威力 ×1.5' },
  sc_elem_water:    { id:'sc_elem_water',    cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'激流強化',   power:0, costType:'none', cost:0, reqLv:30, elemBoost:'water', effect:'被動：主角／隨從水屬性技能威力 ×1.5' },
  sc_elem_grass:    { id:'sc_elem_grass',    cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'綠葉強化',   power:0, costType:'none', cost:0, reqLv:30, elemBoost:'grass', effect:'被動：主角／隨從草屬性技能威力 ×1.5' },
  sc_elem_light:    { id:'sc_elem_light',    cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'聖光強化',   power:0, costType:'none', cost:0, reqLv:30, elemBoost:'light', effect:'被動：主角／隨從光屬性技能威力 ×1.5' },
  sc_elem_dark:     { id:'sc_elem_dark',     cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'暗影強化',   power:0, costType:'none', cost:0, reqLv:30, elemBoost:'dark',  effect:'被動：主角／隨從暗屬性技能威力 ×1.5' },
  sc_wisdom:        { id:'sc_wisdom',        cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'博學之眼',   power:0, costType:'none', cost:0, reqLv:30, effect:'被動：戰鬥獲得 EXP +25%' },
  sc_iron_will:     { id:'sc_iron_will',     cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'堅毅之心',   power:0, costType:'none', cost:0, reqLv:30, effect:'被動：每場戰鬥首次受致命傷時保留 1 HP 並淨化中毒' },
  sc_treasure_sense:{ id:'sc_treasure_sense',cat:'passive', passive:true, isCard:true, cardPrice:5000,  cardMinLv:30, name:'尋寶直覺',   power:0, costType:'none', cost:0, reqLv:30, effect:'被動：莊園收集物掉落率 +20%，且勝戰 20% 額外掉 1 裝備碎片' },
  // Lv.50+（10,000 金幣）
  sc_neutron_blast: { id:'sc_neutron_blast', cat:'magic',   isCard:true, cardPrice:10000, cardMinLv:50, name:'中子爆破', power:170, costType:'mp', cost:85,             reqLv:50, ignoreResist:true, effect:'高消耗高威力遠程，無視所有屬性抗性' },
  sc_neutron_rush:  { id:'sc_neutron_rush',  cat:'melee',   isCard:true, cardPrice:10000, cardMinLv:50, name:'中子突進', power:170, costType:'hp', costPct:0.26, cost:8,  reqLv:50, ignoreResist:true, effect:'高消耗高威力近戰，無視所有屬性抗性' },
  sc_abyss_gaze:    { id:'sc_abyss_gaze',    cat:'passive', passive:true, isCard:true, cardPrice:10000, cardMinLv:50, name:'深淵凝視', power:0, costType:'none', cost:0, reqLv:50, effect:'被動：主角與隨從所有技能傷害 ×2，每次施放主動攻擊技能後立即損失 15% 最大 HP' },
  sc_abyss_call:    { id:'sc_abyss_call',    cat:'passive', passive:true, isCard:true, cardPrice:10000, cardMinLv:50, name:'深淵呼喚', power:0, costType:'none', cost:0, reqLv:50, effect:'被動：無視殺手怪物的異常與回合限制，但一般戰鬥承受傷害 ×1.5' },
  sc_soul_siphon:   { id:'sc_soul_siphon',   cat:'passive', passive:true, isCard:true, cardPrice:10000, cardMinLv:50, name:'靈魂汲取', power:0, costType:'none', cost:0, reqLv:50, allowedClasses:['warrior','rogue','explorer'], effect:'被動（僅限近戰職業）：造成傷害回復 10% HP（單次行動上限為最大 HP 的 15%）' },
  sc_chronos_echo:  { id:'sc_chronos_echo',  cat:'passive', passive:true, isCard:true, cardPrice:10000, cardMinLv:50, name:'時光迴響', power:0, costType:'none', cost:0, reqLv:50, allowedClasses:['mage','cleric','gunner'], effect:'被動（僅限遠程職業）：主動攻擊技能 50% 機率額外追擊 50% 威力並回復 10% 最大 MP' },
  sc_overload:      { id:'sc_overload',      cat:'passive', passive:true, isCard:true, cardPrice:10000, cardMinLv:50, name:'爆擊超載', power:0, costType:'none', cost:0, reqLv:50, effect:'被動：爆擊傷害由 1.5× 提升至 2.0×，但技能消耗 +25%' }
};

const SKILL_CARD_SHOP_IDS = [
  'sc_lucky_stab','sc_lucky_shot','sc_lucky','sc_scatter_gold',
  'sc_mini_regen','sc_mini_mp_regen','sc_elem_fire','sc_elem_water','sc_elem_grass','sc_elem_light','sc_elem_dark',
  'sc_wisdom','sc_iron_will','sc_treasure_sense',
  'sc_neutron_blast','sc_neutron_rush','sc_abyss_gaze','sc_abyss_call','sc_soul_siphon','sc_chronos_echo','sc_overload'
];

/**
 * ============================================================================
 * NDS Companion Sprite Engine (nds_companion_engine.js) — 45+ Edition
 * ----------------------------------------------------------------------------
 * 零外部依賴、可獨立內嵌的復古掌機（GBA 紅藍寶石 / NDS 鑽石珍珠風格）隨從精靈引擎
 *
 * 【核心規格】
 * - 戰鬥形象：64×64 透明畫布、Pivot (32, 58)、支援正面 (front) 與右前 45° 背影 (back_45)
 * - 地圖跟隨：16×16 透明畫布、Pivot (8, 15)、支援前/後/左/右四向與 3 幀行走循環
 * - 風格演算法：方向性柔和選擇性外框 (Directional Soft Sel-Out) + 球面立體賽璐珞陰影
 * - 內建內容：9 種幻想隨從 × 5 大屬性色盤 × 3 級稀有度 (N/R/SSR) = 45 隻預設圖鑑 (135 變體)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    root.NDSCompanionEngine = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const ELEMENT_PALETTES = {
    fire:  { id: 'fire',  label: '火', prefix: '熾焰', outline: '#3B1117', softOutline: '#8C2318', dark: '#B02514', primary: '#D9381E', accent: '#FF7A14', highlight: '#FFBF5E', cream: '#F7E9C6' },
    water: { id: 'water', label: '水', prefix: '蒼瀾', outline: '#142A52', softOutline: '#1E5299', dark: '#1D5AA8', primary: '#2B8AE2', accent: '#7CE0FF', highlight: '#D8F7FF', cream: '#F7E9C6' },
    grass: { id: 'grass', label: '草', prefix: '森語', outline: '#153A24', softOutline: '#2B6E35', dark: '#2C7531', primary: '#47A844', accent: '#A8E252', highlight: '#E5F9A8', cream: '#F7E9C6' },
    light: { id: 'light', label: '光', prefix: '聖輝', outline: '#6E3E14', softOutline: '#B37424', dark: '#C98A2E', primary: '#F8D456', accent: '#FFF1A6', highlight: '#FFFBF0', cream: '#FFFBF0' },
    dark:  { id: 'dark',  label: '暗', prefix: '幽影', outline: '#190E29', softOutline: '#4A2470', dark: '#3A1E57', primary: '#5E3385', accent: '#B84ED9', highlight: '#F0CCFF', cream: '#F7E9C6' }
  };

  const SPECIES_LIST = [
    { id: 'slime',  name: '小史萊姆', en: 'Mini Slime',       archetype: 'Gelatinous Elemental Slime', baseStats: { hp: 58, atk: 42, def: 52, spd: 48 } },
    { id: 'golem',  name: '小魔像',   en: 'Mini Golem',       archetype: 'Runic Stone Construct',      baseStats: { hp: 78, atk: 58, def: 82, spd: 32 } },
    { id: 'fairy',  name: '小妖精',   en: 'Mini Fairy',       archetype: 'Butterfly-Winged Light Orb', baseStats: { hp: 46, atk: 55, def: 44, spd: 78 } },
    { id: 'lizard', name: '小蜥蜴',   en: 'Mini Lizard',      archetype: 'Winged Dragon Hatchling',    baseStats: { hp: 60, atk: 64, def: 54, spd: 62 } },
    { id: 'cat',    name: '貓咪',     en: 'Mystic Cat',       archetype: 'Arcane Familiar Cat',        baseStats: { hp: 54, atk: 62, def: 46, spd: 80 } },
    { id: 'dog',    name: '小狗',     en: 'Guardian Pup',     archetype: 'Fluffy Mane Hound',          baseStats: { hp: 66, atk: 60, def: 58, spd: 66 } },
    { id: 'snake',  name: '小蛇',     en: 'Coiled Serpent',   archetype: 'Coiled Elemental Viper',     baseStats: { hp: 52, atk: 68, def: 48, spd: 74 } },
    { id: 'demon',  name: '小惡魔',   en: 'Mini Imp',         archetype: 'Horned Caped Mini Imp',      baseStats: { hp: 56, atk: 72, def: 48, spd: 72 } },
    { id: 'spirit', name: '元素精靈', en: 'Elemental Spirit', archetype: 'Pure Floating Mana Wisp',    baseStats: { hp: 50, atk: 70, def: 50, spd: 76 } }
  ];

  const RARITY_TIERS = {
    common: { id: 'common', code: 'N',   label: '普通 (N)',       multiplier: 1.00 },
    rare:   { id: 'rare',   code: 'R',   label: '稀有 (R)',       multiplier: 1.25 },
    ssr:    { id: 'ssr',    code: 'SSR', label: '超級稀有 (SSR)', multiplier: 1.55 },
    ur:     { id: 'ur',     code: 'UR',  label: '究極稀有 (UR・十連滿分限定)', multiplier: 1.90 }
  };

  const ELEMENT_KEYS = ['fire', 'water', 'grass', 'light', 'dark'];
  const RARITY_KEYS = ['common', 'rare', 'ssr'];

  /** 預設 45 隻隨從圖鑑陣容（9 種族 × 5 屬性，均衡分配三級稀有度） */
  const COMPANION_ROSTER_50 = [];
  (function buildRoster() {
    let seq = 1;
    SPECIES_LIST.forEach((sp, sIdx) => {
      ELEMENT_KEYS.forEach((elKey, eIdx) => {
        const rarity = RARITY_KEYS[(sIdx + eIdx) % 3];
        const pal = ELEMENT_PALETTES[elKey];
        const idNum = String(seq).padStart(2, '0');
        COMPANION_ROSTER_50.push({
          index: seq++,
          id: `${elKey}_${sp.id}_${idNum}`,
          species: sp.id,
          element: elKey,
          rarity: rarity,
          name: `${pal.prefix}${sp.name}`,
          name_en: `${elKey.charAt(0).toUpperCase() + elKey.slice(1)} ${sp.en}`
        });
      });
    });
  })();

  function createOffscreenCanvas(w, h) {
    if (typeof document === 'undefined') {
      throw new Error('NDSCompanionEngine 需要瀏覽器環境或支援 document.createElement("canvas") 的 Canvas 實作。');
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  class NDSCompanion64Generator {
    constructor() {
      this.width = 64;
      this.height = 64;
      this.offscreen = createOffscreenCanvas(64, 64);
      this.octx = this.offscreen.getContext('2d');
      this.octx.imageSmoothingEnabled = false;
    }

    createLayer() {
      return Array.from({ length: 64 }, () => new Array(64).fill(null));
    }

    px(buf, x, y, color) {
      const ix = Math.round(x), iy = Math.round(y);
      if (ix >= 0 && ix < 64 && iy >= 0 && iy < 64) buf[iy][ix] = color;
    }

    rect(buf, x, y, w, h, color) {
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++)
          this.px(buf, x + dx, y + dy, color);
    }

    ellipse(buf, cx, cy, rx, ry, color) {
      const minX = Math.floor(cx - rx - 1), maxX = Math.ceil(cx + rx + 1);
      const minY = Math.floor(cy - ry - 1), maxY = Math.ceil(cy + ry + 1);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          if (nx * nx + ny * ny <= 1.0) this.px(buf, x, y, color);
        }
      }
    }

    fillPolygon(buf, points, color) {
      if (!points || points.length < 3) return;
      let minY = 63, maxY = 0;
      for (let i = 0; i < points.length; i++) {
        if (points[i][1] < minY) minY = Math.floor(points[i][1]);
        if (points[i][1] > maxY) maxY = Math.ceil(points[i][1]);
      }
      minY = Math.max(0, minY);
      maxY = Math.min(63, maxY);

      for (let y = minY; y <= maxY; y++) {
        const nodes = [];
        let j = points.length - 1;
        for (let i = 0; i < points.length; i++) {
          const yi = points[i][1], yj = points[j][1];
          const xi = points[i][0], xj = points[j][0];
          if ((yi < y && yj >= y) || (yj < y && yi >= y)) {
            nodes.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
          }
          j = i;
        }
        nodes.sort((a, b) => a - b);
        for (let k = 0; k < nodes.length; k += 2) {
          if (k + 1 >= nodes.length) break;
          const xStart = Math.max(0, Math.round(nodes[k]));
          const xEnd = Math.min(63, Math.round(nodes[k + 1]));
          for (let x = xStart; x <= xEnd; x++) {
            buf[y][x] = color;
          }
        }
      }
    }

    shadedEllipse(buf, cx, cy, rx, ry, pal, customTones = null) {
      const t = customTones || {
        hi: pal.highlight,
        lit: pal.accent,
        mid: pal.primary,
        shd: pal.dark
      };
      const minX = Math.floor(cx - rx - 1), maxX = Math.ceil(cx + rx + 1);
      const minY = Math.floor(cy - ry - 1), maxY = Math.ceil(cy + ry + 1);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          const d2 = nx * nx + ny * ny;
          if (d2 <= 1.0) {
            const nz = Math.sqrt(Math.max(0, 1.0 - d2));
            const light = nx * -0.52 + ny * -0.58 + nz * 0.62;
            let col = t.mid;
            if (light > 0.72) col = t.hi;
            else if (light > 0.34) col = t.lit;
            else if (light < -0.08) col = t.shd;
            if (light < -0.18 && d2 > 0.72 && (nx > 0.25 || ny > 0.25)) col = t.mid;
            this.px(buf, x, y, col);
          }
        }
      }
    }

    line(buf, x0, y0, x1, y1, color, thickness = 1) {
      x0 = Math.round(x0); y0 = Math.round(y0);
      x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      while (true) {
        this.rect(buf, x0, y0, thickness, thickness, color);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }

    applyOutline(buf, outlineColor) {
      const copy = buf.map(r => r.slice());
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          if (copy[y][x] === null) {
            for (const [dx, dy] of dirs) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < 64 && ny >= 0 && ny < 64 && copy[ny][nx] !== null) {
                buf[y][x] = outlineColor;
                break;
              }
            }
          }
        }
      }
    }

    applySoftOutline(buf, pal, darkCol = null, softCol = null) {
      const copy = buf.map(r => r.slice());
      const dCol = darkCol || pal.outline;
      const sCol = softCol || pal.softOutline;
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          if (copy[y][x] === null) {
            let hasNeighbor = false;
            let litSide = false;
            for (const [dx, dy] of dirs) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < 64 && ny >= 0 && ny < 64 && copy[ny][nx] !== null) {
                hasNeighbor = true;
                if (dx > 0 || dy > 0) litSide = true;
              }
            }
            if (hasNeighbor) {
              buf[y][x] = litSide ? sCol : dCol;
            }
          }
        }
      }
    }

    drawBufferToCtx(ctx, buf, dx = 0, dy = 0) {
      for (let y = 0; y < 64; y++) {
        const ty = y + dy;
        if (ty < 0 || ty >= 64) continue;
        for (let x = 0; x < 64; x++) {
          const tx = x + dx;
          if (tx < 0 || tx >= 64) continue;
          const c = buf[y][x];
          if (c) {
            ctx.fillStyle = c;
            ctx.fillRect(tx, ty, 1, 1);
          }
        }
      }
    }

    drawFairyButterflyWings(wingFlap, pose = 'front') {
      const w = this.createLayer();
      const fillTrans = 'rgba(208, 246, 255, 0.72)';
      const tintTrans = 'rgba(156, 232, 255, 0.62)';
      const veinTrans = 'rgba(110, 178, 224, 0.80)';
      const edgeTrans = 'rgba(72, 118, 172, 0.88)';
      const f = wingFlap;

      if (pose === 'back_45') {
        this.fillPolygon(w, [[26, 33], [16, 21 + f], [5, 11 + f], [5, 22 + f], [11, 31 + f], [24, 37]], fillTrans);
        this.fillPolygon(w, [[24, 38], [13, 41 - f], [11, 46 - f], [18, 52 - f], [24, 46]], tintTrans);
        this.line(w, 24, 33, 9, 19 + f, veinTrans, 1);
        this.line(w, 16, 25 + f, 7, 22 + f, veinTrans, 1);
        this.line(w, 18, 29 + f, 10, 29 + f, veinTrans, 1);
        this.line(w, 22, 41, 14, 46 - f, veinTrans, 1);

        this.fillPolygon(w, [[38, 31], [46, 20 + f], [56, 12 + f], [55, 21 + f], [49, 29 + f], [39, 34]], fillTrans);
        this.fillPolygon(w, [[39, 37], [48, 39 - f], [50, 44 - f], [44, 49 - f], [39, 44]], tintTrans);
        this.line(w, 40, 31, 52, 19 + f, veinTrans, 1);
        this.line(w, 46, 24 + f, 53, 21 + f, veinTrans, 1);
        this.line(w, 41, 40, 47, 44 - f, veinTrans, 1);
      } else {
        this.fillPolygon(w, [[25, 32], [16, 20 + f], [5, 11 + f], [5, 23 + f], [12, 32 + f], [24, 36]], fillTrans);
        this.fillPolygon(w, [[39, 32], [48, 20 + f], [59, 11 + f], [59, 23 + f], [52, 32 + f], [40, 36]], fillTrans);
        this.fillPolygon(w, [[25, 39], [14, 41 - f], [12, 46 - f], [19, 53 - f], [25, 46]], tintTrans);
        this.fillPolygon(w, [[39, 39], [50, 41 - f], [52, 46 - f], [45, 53 - f], [39, 46]], tintTrans);

        this.line(w, 24, 32, 9, 18 + f, veinTrans, 1);
        this.line(w, 16, 24 + f, 7, 23 + f, veinTrans, 1);
        this.line(w, 18, 28 + f, 10, 29 + f, veinTrans, 1);
        this.line(w, 23, 42, 15, 47 - f, veinTrans, 1);

        this.line(w, 40, 32, 55, 18 + f, veinTrans, 1);
        this.line(w, 48, 24 + f, 57, 23 + f, veinTrans, 1);
        this.line(w, 46, 28 + f, 54, 29 + f, veinTrans, 1);
        this.line(w, 41, 42, 49, 47 - f, veinTrans, 1);
      }

      this.applyOutline(w, edgeTrans);
      return w;
    }

    drawSpeciesBody(species, pal, rarity, frameTick, pose = 'back_45') {
      const b = this.createLayer();
      const wingFlap = frameTick > 0 ? (Math.floor(frameTick / 12) % 2 === 0 ? 0 : -2) : 0;
      const eyeCol = '#181425';
      const white = '#FFFBF0';
      const gold = '#F6C945';
      const strapHi = '#DFAA54', strapMid = '#B57B2E', strapDark = '#784814';
      const runeGlow = '#FFF1A6';

      let crownY = 16;
      let translucentWings = null;

      if (pose === 'front') {
        switch (species) {
          case 'slime': {
            crownY = 23;
            this.ellipse(b, 32, 43, 17, 14, pal.primary);
            this.rect(b, 16, 44, 32, 10, pal.primary);
            this.rect(b, 17, 51, 30, 3, pal.dark);
            this.rect(b, 16, 48, 4, 4, pal.dark);
            this.rect(b, 44, 48, 4, 4, pal.dark);
            this.rect(b, 26, 30, 11, 2, pal.accent);
            this.rect(b, 24, 32, 7, 3, pal.accent);
            this.rect(b, 22, 35, 3, 2, pal.accent);
            this.rect(b, 34, 33, 3, 3, pal.accent);
            this.rect(b, 44, 37, 2, 4, pal.accent);
            this.px(b, 26, 31, pal.highlight);
            this.rect(b, 28, 42, 3, 4, eyeCol);
            this.rect(b, 37, 42, 3, 4, eyeCol);
            this.rect(b, 27, 46, 3, 1, pal.accent);
            this.rect(b, 38, 46, 3, 1, pal.accent);
            if (rarity !== 'common') {
              this.rect(b, 30, 32, 3, 2, gold);
              this.px(b, 31, 32, white);
            }
            this.applySoftOutline(b, pal);
            break;
          }

          case 'golem': {
            crownY = 12;
            this.shadedEllipse(b, 22, 51, 6, 5.5, pal);
            this.rect(b, 16, 51, 12, 6, pal.primary);
            this.rect(b, 17, 51, 4, 5, pal.accent);
            this.rect(b, 16, 52, 12, 2, strapMid);
            this.rect(b, 17, 52, 4, 1, strapHi);

            this.shadedEllipse(b, 42, 51, 6, 5.5, pal);
            this.rect(b, 36, 51, 12, 6, pal.primary);
            this.rect(b, 37, 51, 4, 5, pal.accent);
            this.rect(b, 36, 52, 12, 2, strapMid);
            this.rect(b, 37, 52, 4, 1, strapHi);

            this.shadedEllipse(b, 32, 36, 13.5, 12.5, pal);
            this.rect(b, 20, 42, 24, 3, strapMid);
            this.rect(b, 21, 42, 22, 1, strapHi);
            this.rect(b, 20, 44, 24, 1, strapDark);
            this.px(b, 24, 43, pal.highlight); this.px(b, 32, 43, runeGlow); this.px(b, 40, 43, pal.highlight);

            this.fillPolygon(b, [[14, 27], [22, 23], [25, 29], [16, 32]], pal.accent);
            this.line(b, 15, 29, 24, 26, strapMid, 1);
            this.fillPolygon(b, [[50, 27], [42, 23], [39, 29], [48, 32]], pal.primary);
            this.line(b, 40, 26, 49, 29, strapDark, 1);

            this.fillPolygon(b, [[32, 27], [38, 30], [38, 37], [32, 40], [26, 37], [26, 30]], pal.dark);
            this.fillPolygon(b, [[32, 29], [36, 31], [36, 36], [32, 38], [28, 36], [28, 31]], runeGlow);
            this.rect(b, 30, 32, 3, 3, white);
            this.line(b, 21, 33, 25, 33, pal.highlight, 1);
            this.line(b, 39, 33, 43, 33, pal.highlight, 1);
            this.px(b, 32, 25, pal.highlight);

            this.fillPolygon(b, [[25, 15], [39, 15], [41, 22], [38, 25], [26, 25], [23, 22]], pal.primary);
            this.rect(b, 25, 15, 14, 2, pal.accent);
            this.rect(b, 27, 15, 10, 1, pal.highlight);
            this.rect(b, 25, 19, 14, 4, pal.dark);
            this.rect(b, 27, 20, 3, 2, runeGlow); this.px(b, 27, 20, white);
            this.rect(b, 31, 20, 2, 2, pal.accent);
            this.rect(b, 34, 20, 3, 2, runeGlow); this.px(b, 34, 20, white);

            this.shadedEllipse(b, 14, 38, 5.5, 8.5, pal);
            this.line(b, 12, 32, 12, 43, pal.accent, 2);
            this.rect(b, 9, 36, 10, 2, strapMid); this.rect(b, 10, 36, 5, 1, strapHi);
            this.rect(b, 10, 44, 8, 3, pal.dark);
            this.px(b, 12, 45, runeGlow); this.px(b, 15, 45, runeGlow);

            this.shadedEllipse(b, 48, 35, 6, 8.5, pal);
            this.line(b, 46, 29, 46, 40, pal.accent, 2);
            this.rect(b, 43, 33, 10, 2, strapMid); this.rect(b, 44, 33, 5, 1, strapHi);
            this.line(b, 49, 29, 49, 40, pal.dark, 1);
            this.rect(b, 45, 41, 7, 3, pal.dark);
            this.px(b, 47, 42, runeGlow); this.px(b, 50, 42, runeGlow);

            this.applySoftOutline(b, pal);
            break;
          }

          case 'fairy': {
            crownY = 21;
            translucentWings = this.drawFairyButterflyWings(wingFlap, 'front');
            const orbTones = { hi: white, lit: pal.highlight, mid: pal.accent, shd: pal.primary };
            this.shadedEllipse(b, 32, 37, 10, 10, pal, orbTones);
            this.ellipse(b, 30, 35, 5.5, 5.5, pal.highlight);
            this.ellipse(b, 28, 33, 2.8, 2.5, white);
            this.px(b, 26, 35, pal.cream);
            this.px(b, 37, 42, white);
            if (rarity !== 'common') {
              this.ellipse(b, 32, 23, 6, 1.5, gold);
              this.ellipse(b, 32, 23, 3.5, 0.8, null);
            }
            this.applySoftOutline(b, pal, pal.outline, pal.softOutline);
            break;
          }

          case 'lizard': {
            crownY = 12;
            this.fillPolygon(b, [[34, 29], [42, 18 + wingFlap], [50, 24 + wingFlap], [53, 35 + wingFlap], [49, 41 + wingFlap], [44, 37 + wingFlap], [36, 36]], pal.primary);
            this.fillPolygon(b, [[35, 31], [42, 22 + wingFlap], [48, 28 + wingFlap], [48, 36 + wingFlap], [42, 34 + wingFlap], [36, 35]], pal.cream);

            this.fillPolygon(b, [[36, 46], [49, 47], [56, 42], [54, 48], [47, 52], [36, 52]], pal.primary);
            this.line(b, 42, 50, 53, 46, pal.dark, 2);

            this.shadedEllipse(b, 29, 42, 11.5, 11, pal);
            this.fillPolygon(b, [[21, 32], [28, 32], [30, 52], [21, 52], [20, 42]], pal.cream);
            this.line(b, 21, 36, 28, 36, pal.primary, 1);
            this.line(b, 20, 40, 29, 40, pal.primary, 1);
            this.line(b, 20, 44, 29, 44, pal.primary, 1);
            this.line(b, 21, 48, 29, 48, pal.primary, 1);

            this.shadedEllipse(b, 20, 48, 5, 5, pal);
            this.rect(b, 15, 51, 7, 3, pal.primary);
            this.px(b, 15, 53, white); this.px(b, 18, 53, white);
            this.shadedEllipse(b, 35, 48, 6.5, 5.5, pal);
            this.rect(b, 29, 51, 10, 3, pal.primary);
            this.px(b, 30, 53, white); this.px(b, 33, 53, white);

            this.rect(b, 17, 38, 5, 4, pal.primary); this.px(b, 17, 41, white);
            this.rect(b, 27, 38, 5, 4, pal.primary); this.px(b, 27, 41, white);

            this.fillPolygon(b, [[30, 22], [36, 26], [36, 34], [32, 34]], pal.dark);

            this.shadedEllipse(b, 26, 25, 8.5, 7, pal);
            this.rect(b, 14, 24, 9, 6, pal.primary);
            this.rect(b, 15, 24, 7, 2, pal.accent);
            this.px(b, 16, 26, pal.dark); this.px(b, 19, 26, pal.dark);
            this.line(b, 15, 29, 23, 29, pal.outline, 1);
            this.px(b, 24, 28, pal.outline);

            this.fillPolygon(b, [[20, 19], [19, 13], [24, 17]], pal.cream);
            this.px(b, 20, 15, white);
            this.fillPolygon(b, [[29, 19], [33, 13], [33, 20]], white);
            this.px(b, 31, 17, pal.cream);

            this.rect(b, 22, 22, 3, 3, eyeCol);
            this.px(b, 22, 23, white); this.px(b, 24, 22, white);

            this.applySoftOutline(b, pal);
            break;
          }

          case 'cat': {
            crownY = 15;
            this.line(b, 39, 48, 49, 43, pal.primary, 3);
            this.line(b, 49, 43, 51, 32, pal.primary, 3);
            this.line(b, 51, 32, 47, 26, pal.accent, 3);
            this.ellipse(b, 46, 25, 3, 3, pal.highlight);

            this.shadedEllipse(b, 35, 45, 9, 8.5, pal);
            this.shadedEllipse(b, 30, 42, 8.5, 9.5, pal);
            this.fillPolygon(b, [[25, 36], [35, 36], [33, 44], [30, 46], [27, 44]], pal.cream);
            this.rect(b, 25, 45, 3, 8, pal.primary); this.ellipse(b, 26, 53, 2.5, 2, pal.cream);
            this.rect(b, 32, 45, 3, 8, pal.dark); this.ellipse(b, 33, 53, 2.5, 2, pal.cream);

            this.shadedEllipse(b, 30, 28, 9.5, 8, pal);
            this.fillPolygon(b, [[20, 28], [18, 30], [22, 32]], pal.accent);
            this.fillPolygon(b, [[40, 28], [42, 30], [38, 32]], pal.dark);
            this.fillPolygon(b, [[21, 24], [19, 14], [28, 21]], pal.primary);
            this.fillPolygon(b, [[22, 22], [21, 17], [26, 21]], pal.highlight);
            this.fillPolygon(b, [[39, 24], [41, 14], [32, 21]], pal.dark);
            this.fillPolygon(b, [[38, 22], [39, 17], [34, 21]], pal.highlight);

            this.rect(b, 24, 27, 3, 4, eyeCol); this.px(b, 25, 27, white); this.px(b, 24, 30, pal.accent);
            this.rect(b, 33, 27, 3, 4, eyeCol); this.px(b, 34, 27, white); this.px(b, 35, 30, pal.accent);
            this.px(b, 30, 31, '#F472B6');
            this.px(b, 29, 32, pal.outline); this.px(b, 31, 32, pal.outline);
            if (rarity !== 'common') {
              this.fillPolygon(b, [[30, 21], [32, 24], [30, 26], [28, 24]], gold);
              this.px(b, 30, 23, white);
            }
            this.applySoftOutline(b, pal);
            break;
          }

          case 'dog': {
            crownY = 12;
            this.fillPolygon(b, [[40, 39], [46, 23], [54, 22], [58, 28], [55, 36], [57, 39], [49, 43], [42, 46]], pal.cream);
            this.ellipse(b, 48, 30, 5.5, 5, white);
            this.fillPolygon(b, [[47, 36], [55, 34], [55, 39], [46, 43]], '#DFC496');

            this.fillPolygon(b, [[21, 32], [32, 32], [39, 37], [44, 45], [42, 52], [32, 52], [24, 48], [20, 42]], pal.primary);
            this.fillPolygon(b, [[23, 32], [31, 32], [36, 36], [33, 40], [23, 39]], pal.accent);
            this.fillPolygon(b, [[33, 43], [42, 43], [42, 52], [32, 52], [30, 47]], pal.dark);

            this.fillPolygon(b, [[33, 44], [41, 43], [44, 48], [41, 53], [32, 53], [31, 49]], pal.primary);
            this.rect(b, 32, 50, 7, 3, pal.dark);
            this.px(b, 32, 52, white); this.px(b, 35, 52, white);

            this.rect(b, 19, 43, 4, 9, pal.accent);
            this.rect(b, 18, 50, 5, 3, pal.primary);
            this.px(b, 18, 52, white); this.px(b, 21, 52, white);

            this.rect(b, 25, 42, 5, 11, pal.primary);
            this.rect(b, 24, 51, 6, 3, pal.primary);
            this.px(b, 24, 53, white); this.px(b, 27, 53, white);

            this.fillPolygon(b, [[16, 36], [28, 36], [29, 44], [22, 46], [16, 42]], pal.cream);
            this.ellipse(b, 22, 40, 4.5, 3.8, white);

            this.shadedEllipse(b, 23, 27, 9.5, 8.5, pal);
            this.fillPolygon(b, [[14, 24], [16, 16], [24, 14], [30, 18], [28, 23], [18, 24]], pal.cream);
            this.fillPolygon(b, [[16, 21], [19, 16], [26, 16], [23, 21]], white);
            this.ellipse(b, 31, 25, 3.8, 4.2, pal.dark);
            this.ellipse(b, 31, 25, 2.2, 2.5, pal.primary);

            this.rect(b, 12, 28, 8, 5, pal.cream);
            this.rect(b, 12, 28, 3, 2, eyeCol);
            this.rect(b, 15, 32, 7, 5, '#5A1B1E');
            this.rect(b, 17, 34, 4, 2, '#FB7185');
            this.px(b, 16, 32, white); this.px(b, 20, 32, white);

            this.rect(b, 20, 26, 4, 4, eyeCol);
            this.px(b, 20, 26, white); this.px(b, 23, 27, white);

            if (rarity !== 'common') {
              this.rect(b, 18, 36, 10, 2, gold);
              this.px(b, 22, 37, white);
            }
            this.applySoftOutline(b, pal);
            break;
          }

          case 'snake': {
            crownY = 10;
            this.shadedEllipse(b, 35, 44, 14, 8.5, pal);
            this.shadedEllipse(b, 24, 44, 10, 9, pal);
            this.line(b, 28, 42, 43, 42, pal.outline, 1);
            this.fillPolygon(b, [[16, 47], [24, 52], [35, 53], [38, 55], [30, 56], [20, 54], [14, 49]], pal.primary);
            this.line(b, 20, 53, 35, 54, pal.dark, 1);

            this.rect(b, 26, 25, 11, 23, pal.primary);
            this.rect(b, 33, 25, 4, 22, pal.accent);
            this.fillPolygon(b, [[27, 25], [33, 25], [31, 47], [24, 47], [26, 35]], pal.cream);
            this.line(b, 26, 29, 32, 29, pal.outline, 1);
            this.line(b, 26, 33, 32, 33, pal.outline, 1);
            this.line(b, 25, 37, 31, 37, pal.outline, 1);
            this.line(b, 25, 41, 31, 41, pal.outline, 1);
            this.line(b, 24, 45, 30, 45, pal.outline, 1);

            this.rect(b, 38, 40, 2, 2, pal.dark);
            this.rect(b, 43, 44, 2, 2, pal.dark);
            this.rect(b, 19, 43, 2, 2, pal.dark);

            this.fillPolygon(b, [[26, 12], [38, 12], [44, 18], [41, 25], [23, 25], [20, 18]], pal.primary);
            this.fillPolygon(b, [[27, 13], [37, 13], [40, 17], [24, 17]], pal.accent);
            this.rect(b, 27, 13, 4, 2, pal.highlight);

            this.line(b, 23, 17, 27, 19, eyeCol, 1);
            this.line(b, 41, 17, 37, 19, eyeCol, 1);
            this.px(b, 30, 19, eyeCol); this.px(b, 34, 19, eyeCol);
            this.line(b, 26, 22, 38, 22, eyeCol, 1);
            this.line(b, 32, 22, 27, 27, '#D9381E', 2);
            this.px(b, 25, 29, '#F43F5E'); this.px(b, 29, 29, '#F43F5E');

            this.applySoftOutline(b, pal);
            break;
          }

          case 'demon': {
            crownY = 14;
            const bodyWhite = '#FFFBF0';
            const bodyShade = '#D7C7DC';

            this.fillPolygon(b, [[23, 33], [41, 33], [48, 49], [40, 51], [24, 51], [16, 49]], pal.dark);
            this.fillPolygon(b, [[22, 33], [27, 33], [22, 50], [16, 48]], pal.primary);
            this.fillPolygon(b, [[37, 33], [42, 33], [48, 48], [42, 50]], pal.primary);
            this.line(b, 17, 48, 22, 49, gold, 1);
            this.line(b, 42, 49, 47, 48, gold, 1);

            this.rect(b, 24, 48, 5, 2, gold);
            this.rect(b, 34, 48, 5, 2, gold);
            this.rect(b, 19, 50, 11, 6, pal.primary);
            this.rect(b, 19, 54, 11, 2, pal.dark);
            this.rect(b, 21, 51, 2, 2, pal.highlight);
            this.rect(b, 33, 50, 11, 6, pal.primary);
            this.rect(b, 33, 54, 11, 2, pal.dark);
            this.rect(b, 35, 51, 2, 2, pal.highlight);

            this.ellipse(b, 31, 42, 10, 8.5, bodyWhite);
            this.ellipse(b, 33, 44, 8, 6.5, bodyShade);
            this.ellipse(b, 29, 41, 7.5, 6.5, bodyWhite);

            this.fillPolygon(b, [[22, 34], [14, 31], [11, 27], [14, 24], [18, 25], [22, 29]], bodyWhite);
            this.rect(b, 13, 31, 6, 2, bodyShade);
            this.fillPolygon(b, [[40, 36], [47, 40], [49, 44], [45, 46], [40, 42]], bodyWhite);
            this.rect(b, 41, 41, 5, 2, bodyShade);

            this.rect(b, 23, 33, 18, 3, pal.primary);
            this.rect(b, 23, 35, 18, 1, pal.dark);
            this.rect(b, 30, 33, 4, 3, gold);
            this.px(b, 31, 34, bodyWhite);

            this.ellipse(b, 32, 25, 10, 9, bodyWhite);
            this.ellipse(b, 33, 30, 8, 4, bodyShade);
            this.ellipse(b, 32, 24, 9, 7.5, bodyWhite);

            this.fillPolygon(b, [[25, 19], [22, 14], [16, 14], [13, 19], [15, 24], [19, 24], [19, 21], [17, 20], [18, 17], [21, 17], [23, 21]], pal.primary);
            this.line(b, 17, 15, 22, 15, pal.accent, 1);
            this.px(b, 15, 19, pal.dark); this.px(b, 16, 22, pal.dark); this.px(b, 21, 18, pal.dark);

            this.fillPolygon(b, [[39, 19], [42, 14], [48, 14], [51, 19], [49, 24], [45, 24], [45, 21], [47, 20], [46, 17], [43, 17], [41, 21]], pal.primary);
            this.line(b, 42, 15, 47, 15, pal.accent, 1);
            this.px(b, 49, 19, pal.dark); this.px(b, 48, 22, pal.dark); this.px(b, 43, 18, pal.dark);

            this.rect(b, 27, 21, 3, 4, eyeCol);
            this.rect(b, 35, 21, 3, 4, eyeCol);
            this.rect(b, 27, 27, 11, 4, eyeCol);
            this.rect(b, 29, 31, 7, 1, eyeCol);
            this.px(b, 26, 27, eyeCol); this.px(b, 38, 27, eyeCol);
            this.px(b, 29, 27, bodyWhite); this.px(b, 35, 27, bodyWhite);

            this.applyOutline(b, eyeCol);
            break;
          }

          case 'spirit': {
            crownY = 12;
            this.fillPolygon(b, [[24, 37], [40, 37], [36, 50], [31, 56], [28, 49]], pal.primary);
            this.fillPolygon(b, [[27, 38], [36, 38], [32, 52]], pal.accent);
            this.line(b, 16, 42, 32, 47, pal.highlight, 2);
            this.line(b, 32, 47, 48, 38, pal.accent, 2);
            this.shadedEllipse(b, 32, 31, 12, 11.5, pal);
            this.fillPolygon(b, [[25, 22], [32, 12], [39, 22]], pal.accent);
            this.fillPolygon(b, [[29, 21], [32, 15], [35, 21]], pal.highlight);
            this.ellipse(b, 15, 32 + wingFlap, 3.5, 4, pal.accent); this.px(b, 15, 31 + wingFlap, white);
            this.ellipse(b, 49, 32 - wingFlap, 3.5, 4, pal.accent); this.px(b, 49, 31 - wingFlap, white);
            this.rect(b, 25, 29, 3, 4, white); this.px(b, 26, 29, pal.highlight);
            this.rect(b, 36, 29, 3, 4, white); this.px(b, 37, 29, pal.highlight);
            this.applySoftOutline(b, pal, pal.softOutline, pal.accent);
            break;
          }
        }
      } else {
        switch (species) {
          case 'slime': {
            crownY = 23;
            this.ellipse(b, 32, 43, 17, 14, pal.primary);
            this.rect(b, 16, 44, 32, 10, pal.primary);
            this.rect(b, 17, 51, 30, 3, pal.dark);
            this.rect(b, 16, 48, 4, 4, pal.dark);
            this.rect(b, 44, 48, 4, 4, pal.dark);
            this.rect(b, 25, 30, 12, 2, pal.accent);
            this.rect(b, 23, 32, 8, 3, pal.accent);
            this.rect(b, 34, 33, 3, 3, pal.accent);
            this.px(b, 26, 31, pal.highlight);
            this.rect(b, 44, 42, 2, 4, eyeCol);
            this.px(b, 44, 46, pal.accent);
            if (rarity !== 'common') {
              this.rect(b, 31, 32, 3, 2, gold);
              this.px(b, 32, 32, white);
            }
            this.applySoftOutline(b, pal);
            break;
          }

          case 'golem': {
            crownY = 12;
            this.shadedEllipse(b, 21, 51, 6, 5.5, pal);
            this.rect(b, 15, 51, 11, 5, pal.primary);
            this.rect(b, 15, 52, 11, 2, strapMid);

            this.shadedEllipse(b, 40, 52, 6.5, 5.5, pal);
            this.rect(b, 34, 52, 12, 5, pal.primary);
            this.rect(b, 35, 52, 4, 4, pal.accent);
            this.rect(b, 34, 53, 12, 2, strapMid);

            this.shadedEllipse(b, 31, 36, 14, 13, pal);
            this.line(b, 20, 31, 42, 31, pal.dark, 1);
            this.line(b, 19, 37, 43, 37, pal.dark, 1);
            this.rect(b, 20, 42, 22, 3, strapMid);
            this.rect(b, 21, 42, 20, 1, strapHi);

            this.rect(b, 29, 26, 4, 15, pal.dark);
            this.rect(b, 30, 27, 2, 13, runeGlow);
            this.ellipse(b, 31, 34, 3.2, 3.2, pal.dark);
            this.ellipse(b, 31, 34, 2, 2, runeGlow);
            this.px(b, 31, 33, white);

            this.fillPolygon(b, [[14, 27], [22, 23], [24, 30], [16, 32]], pal.accent);
            this.line(b, 15, 29, 23, 26, strapMid, 1);
            this.fillPolygon(b, [[48, 26], [40, 23], [38, 29], [46, 31]], pal.primary);
            this.line(b, 39, 26, 47, 28, strapDark, 1);

            this.fillPolygon(b, [[24, 15], [38, 15], [40, 21], [37, 24], [25, 24], [22, 21]], pal.primary);
            this.rect(b, 24, 15, 14, 2, pal.accent);
            this.rect(b, 26, 15, 9, 1, pal.highlight);
            this.rect(b, 29, 20, 4, 2, pal.dark);
            this.rect(b, 30, 20, 2, 1, runeGlow);

            this.shadedEllipse(b, 14, 38, 5.5, 8.5, pal);
            this.line(b, 12, 32, 12, 43, pal.accent, 2);
            this.rect(b, 9, 36, 10, 2, strapMid); this.rect(b, 10, 36, 5, 1, strapHi);
            this.rect(b, 11, 44, 7, 3, pal.dark);
            this.px(b, 13, 45, runeGlow);

            this.line(b, 41, 33, 46, 32, pal.dark, 4);
            this.shadedEllipse(b, 49, 33, 6.5, 7.5, pal);
            this.line(b, 47, 28, 47, 38, pal.accent, 2);
            this.rect(b, 44, 32, 10, 2, strapMid);
            this.rect(b, 51, 29, 4, 7, pal.dark);
            this.px(b, 52, 31, runeGlow); this.px(b, 52, 34, runeGlow);

            this.applySoftOutline(b, pal);
            break;
          }

          case 'fairy': {
            crownY = 21;
            translucentWings = this.drawFairyButterflyWings(wingFlap, 'back_45');
            const orbTones = { hi: white, lit: pal.highlight, mid: pal.accent, shd: pal.primary };
            this.shadedEllipse(b, 32, 37, 10, 10, pal, orbTones);
            this.ellipse(b, 33, 35, 5.5, 5.5, pal.highlight);
            this.ellipse(b, 34, 33, 2.8, 2.5, white);
            this.px(b, 19, 49, pal.highlight);
            this.px(b, 16, 52, white);
            if (rarity !== 'common') {
              this.ellipse(b, 33, 23, 6, 1.5, gold);
              this.ellipse(b, 33, 23, 3.5, 0.8, null);
            }
            this.applySoftOutline(b, pal, pal.outline, pal.softOutline);
            break;
          }

          case 'lizard': {
            crownY = 12;
            this.fillPolygon(b, [[28, 46], [16, 47], [10, 42], [12, 48], [19, 52], [29, 52]], pal.primary);
            this.line(b, 13, 46, 24, 50, pal.dark, 2);

            this.shadedEllipse(b, 34, 42, 11.5, 11, pal);
            this.shadedEllipse(b, 26, 49, 5.5, 5, pal);
            this.shadedEllipse(b, 42, 48, 5.5, 4.5, pal);
            this.fillPolygon(b, [[29, 25], [33, 25], [32, 38], [28, 36]], pal.dark);

            this.shadedEllipse(b, 37, 24, 8.5, 7, pal);
            this.rect(b, 42, 24, 7, 5, pal.primary);
            this.fillPolygon(b, [[32, 18], [29, 12], [35, 16]], pal.cream);
            this.fillPolygon(b, [[40, 18], [44, 12], [44, 19]], white);
            this.rect(b, 43, 22, 2, 3, eyeCol); this.px(b, 43, 22, white);

            this.fillPolygon(b, [[30, 32], [19, 18 + wingFlap], [13, 25 + wingFlap], [14, 36 + wingFlap], [20, 39 + wingFlap], [29, 38]], pal.primary);
            this.fillPolygon(b, [[28, 33], [20, 22 + wingFlap], [16, 27 + wingFlap], [17, 35 + wingFlap], [27, 36]], pal.cream);

            this.fillPolygon(b, [[38, 32], [49, 18 + wingFlap], [55, 25 + wingFlap], [54, 36 + wingFlap], [48, 39 + wingFlap], [39, 38]], pal.primary);
            this.fillPolygon(b, [[40, 33], [48, 22 + wingFlap], [52, 27 + wingFlap], [51, 35 + wingFlap], [41, 36]], pal.cream);

            this.applySoftOutline(b, pal);
            break;
          }

          case 'cat': {
            crownY = 15;
            this.line(b, 24, 48, 15, 43, pal.primary, 3);
            this.line(b, 15, 43, 13, 32, pal.primary, 3);
            this.line(b, 13, 32, 17, 26, pal.accent, 3);
            this.ellipse(b, 18, 25, 3, 3, pal.highlight);

            this.rect(b, 40, 42, 4, 9, pal.dark);
            this.rect(b, 41, 49, 4, 2, pal.cream);

            this.fillPolygon(b, [[25, 36], [35, 33], [42, 37], [41, 47], [34, 52], [25, 50], [22, 43]], pal.primary);
            this.fillPolygon(b, [[27, 35], [35, 33], [39, 36], [34, 41], [26, 41]], pal.accent);
            this.rect(b, 29, 37, 5, 2, pal.dark);
            this.rect(b, 30, 41, 5, 2, pal.dark);

            this.shadedEllipse(b, 34, 47, 5.5, 4.5, pal);
            this.ellipse(b, 38, 51, 3.5, 2.2, pal.cream);

            this.shadedEllipse(b, 35, 27, 9.5, 8, pal);
            this.fillPolygon(b, [[27, 23], [24, 14], [33, 20]], pal.primary);
            this.fillPolygon(b, [[42, 22], [45, 14], [37, 20]], pal.dark);
            this.applySoftOutline(b, pal);
            break;
          }

          case 'dog': {
            crownY = 12;
            this.rect(b, 41, 41, 4, 10, pal.dark);
            this.rect(b, 42, 49, 4, 2, pal.primary);
            this.px(b, 44, 50, white);

            this.fillPolygon(b, [[23, 38], [29, 32], [40, 32], [43, 38], [41, 48], [32, 52], [23, 49], [21, 43]], pal.primary);
            this.fillPolygon(b, [[26, 34], [33, 32], [39, 32], [37, 37], [26, 38]], pal.accent);
            this.fillPolygon(b, [[24, 45], [33, 45], [40, 44], [40, 50], [32, 52], [24, 49]], pal.dark);

            this.fillPolygon(b, [[31, 44], [39, 43], [42, 48], [39, 53], [32, 53], [30, 49]], pal.primary);
            this.rect(b, 34, 50, 7, 3, pal.dark);
            this.px(b, 38, 52, white); this.px(b, 40, 52, white);
            this.ellipse(b, 38, 34, 6.5, 4, pal.cream);
            this.ellipse(b, 28, 25, 3.2, 3.8, pal.dark);
            this.shadedEllipse(b, 37, 26, 9, 8, pal);
            this.fillPolygon(b, [[32, 20], [37, 14], [45, 16], [46, 23], [36, 23]], pal.cream);
            this.fillPolygon(b, [[35, 19], [39, 16], [44, 18], [41, 21]], white);
            this.ellipse(b, 44, 25, 3.2, 3.5, pal.dark);

            this.fillPolygon(b, [[26, 40], [18, 22], [10, 23], [8, 30], [12, 37], [9, 40], [18, 43], [26, 45]], pal.cream);
            this.ellipse(b, 17, 30, 5.5, 5, white);
            this.fillPolygon(b, [[12, 35], [20, 36], [23, 42], [13, 42]], '#DFC496');

            if (rarity !== 'common') this.rect(b, 31, 34, 10, 2, gold);
            this.applySoftOutline(b, pal);
            break;
          }

          case 'snake': {
            crownY = 10;
            this.shadedEllipse(b, 30, 44, 14, 8.5, pal);
            this.shadedEllipse(b, 40, 44, 9.5, 8.5, pal);
            this.line(b, 21, 42, 37, 42, pal.outline, 1);
            this.fillPolygon(b, [[46, 47], [38, 52], [27, 53], [24, 55], [32, 56], [42, 54], [48, 49]], pal.primary);

            this.rect(b, 29, 24, 11, 22, pal.primary);
            this.rect(b, 30, 25, 4, 20, pal.accent);
            this.rect(b, 33, 29, 3, 2, pal.dark);
            this.rect(b, 33, 35, 3, 2, pal.dark);
            this.rect(b, 33, 41, 3, 2, pal.dark);

            this.fillPolygon(b, [[28, 12], [40, 12], [46, 18], [43, 25], [27, 25], [24, 18]], pal.primary);
            this.fillPolygon(b, [[29, 13], [39, 13], [42, 17], [26, 17]], pal.accent);
            this.rect(b, 31, 14, 4, 2, pal.highlight);
            this.line(b, 42, 17, 45, 19, eyeCol, 1);
            this.line(b, 44, 22, 48, 25, '#D9381E', 2);
            this.px(b, 49, 26, '#F43F5E');

            this.applySoftOutline(b, pal);
            break;
          }

          case 'demon': {
            crownY = 14;
            const bodyWhite = '#FFFBF0';
            const bodyShade = '#D7C7DC';

            this.rect(b, 23, 48, 5, 2, gold);
            this.rect(b, 34, 48, 5, 2, gold);
            this.rect(b, 19, 50, 10, 6, pal.primary);
            this.rect(b, 19, 54, 10, 2, pal.dark);
            this.rect(b, 33, 50, 11, 6, pal.primary);
            this.rect(b, 33, 54, 11, 2, pal.dark);

            this.fillPolygon(b, [[22, 37], [15, 41], [14, 45], [18, 46], [23, 42]], bodyWhite);
            this.fillPolygon(b, [[40, 34], [48, 30], [51, 26], [48, 24], [44, 26], [40, 30]], bodyWhite);

            this.fillPolygon(b, [[23, 33], [41, 33], [46, 48], [38, 51], [29, 50], [18, 49]], pal.primary);
            this.line(b, 27, 35, 23, 48, pal.dark, 2);
            this.line(b, 36, 35, 39, 48, pal.dark, 2);
            this.rect(b, 25, 34, 6, 2, pal.accent);
            this.rect(b, 24, 32, 16, 2, pal.dark);
            this.line(b, 19, 48, 45, 48, gold, 1);

            this.ellipse(b, 32, 25, 10, 9, bodyWhite);
            this.ellipse(b, 30, 29, 8, 5, bodyShade);
            this.ellipse(b, 33, 24, 8.5, 7, bodyWhite);

            this.fillPolygon(b, [[24, 19], [21, 14], [15, 14], [12, 19], [14, 24], [18, 24], [18, 21], [16, 20], [17, 17], [20, 17], [22, 21]], pal.primary);
            this.line(b, 16, 15, 21, 15, pal.accent, 1);
            this.px(b, 14, 19, pal.dark); this.px(b, 15, 22, pal.dark);

            this.fillPolygon(b, [[39, 19], [42, 14], [47, 15], [49, 19], [47, 23], [44, 23], [45, 20], [44, 17], [41, 18], [40, 21]], pal.dark);
            this.line(b, 42, 15, 46, 15, pal.primary, 1);

            this.applyOutline(b, eyeCol);
            break;
          }

          case 'spirit': {
            crownY = 12;
            this.fillPolygon(b, [[28, 36], [42, 36], [30, 52], [20, 55], [23, 45]], pal.primary);
            this.fillPolygon(b, [[30, 38], [39, 38], [26, 51]], pal.accent);
            this.line(b, 18, 44, 34, 45, pal.highlight, 2);
            this.line(b, 34, 45, 49, 36, pal.accent, 2);
            this.shadedEllipse(b, 35, 31, 12, 11.5, pal);
            this.fillPolygon(b, [[28, 22], [37, 12], [42, 22]], pal.accent);
            this.fillPolygon(b, [[32, 21], [37, 15], [39, 21]], pal.highlight);
            this.ellipse(b, 17, 34 + wingFlap, 3.5, 4, pal.accent); this.px(b, 17, 33 + wingFlap, white);
            this.ellipse(b, 51, 29 - wingFlap, 3, 3.5, pal.accent);
            this.applySoftOutline(b, pal, pal.softOutline, pal.accent);
            break;
          }
        }
      }

      return { body: b, crownY, translucentWings };
    }

    drawRarityBackAura(rarity, pal, frameTick) {
      if (rarity === 'common') return null;
      const a = this.createLayer();
      const pulse = frameTick > 0 ? Math.floor(frameTick / 16) % 2 : 0;

      if (rarity === 'rare') {
        this.ellipse(a, 32, 54, 15 + pulse, 4, pal.accent);
        this.ellipse(a, 32, 54, 12 + pulse, 2.5, null);
      } else if (rarity === 'ssr' || rarity === 'ur') {
        const outerCol = rarity === 'ur' ? '#FF7AF6' : '#F6C945';
        const innerCol = rarity === 'ur' ? '#7CF5FF' : pal.accent;
        this.ellipse(a, 32, 54, (rarity === 'ur' ? 21 : 19) + pulse, 5, outerCol);
        this.ellipse(a, 32, 54, (rarity === 'ur' ? 18 : 16) + pulse, 3.5, null);
        this.ellipse(a, 32, 54, 13, 2.5, innerCol);
        this.ellipse(a, 32, 54, 10, 1.5, null);
        const ringPts = [[12, 24], [52, 24], [10, 38], [54, 38], [18, 14], [46, 14]];
        ringPts.forEach(([x, y], i) => {
          const dy = ((Math.floor(frameTick / 10) + i * 2) % 4) - 2;
          this.rect(a, x, y + dy, 2, 2, i % 2 === 0 ? (rarity === 'ur' ? '#FFE066' : '#FFF1A6') : innerCol);
        });
      }
      return a;
    }

    drawRarityFrontAccents(rarity, pal, crownY, frameTick) {
      if (rarity === 'common') return null;
      const f = this.createLayer();
      const t = Math.floor(frameTick / 10);
      const isHigh = (rarity === 'ssr' || rarity === 'ur');
      const gold = rarity === 'ur' ? '#FF7AF6' : '#F6C945', goldHi = '#FFFBF0', goldDark = rarity === 'ur' ? '#6B1D7A' : '#9A5B13';

      if (isHigh) {
        const cy = Math.max(4, crownY - 7 + (t % 2 === 0 ? 0 : -1));
        this.rect(f, 27, cy + 3, 10, 3, gold);
        this.rect(f, 27, cy + 1, 2, 3, gold);
        this.rect(f, 31, cy, 2, 4, goldHi);
        this.rect(f, 35, cy + 1, 2, 3, gold);
        this.px(f, 31, cy + 4, rarity === 'ur' ? '#FFE066' : pal.primary);
        this.px(f, 32, cy + 4, rarity === 'ur' ? '#7CF5FF' : pal.accent);
        this.applyOutline(f, goldDark);
      }

      const sparks = isHigh
        ? [[14, 18], [50, 16], [11, 44], [53, 42], [22, 10], [44, 12]]
        : [[16, 22], [48, 20], [15, 44], [49, 42]];

      sparks.forEach(([sx, sy], idx) => {
        const dy = ((t + idx * 3) % 5) - 2;
        const col = idx % 2 === 0 ? '#FFFBF0' : pal.highlight;
        if (isHigh && idx < 3) {
          this.px(f, sx, sy + dy, col);
          this.px(f, sx - 1, sy + dy, rarity === 'ur' ? '#FF7AF6' : pal.accent);
          this.px(f, sx + 1, sy + dy, rarity === 'ur' ? '#FF7AF6' : pal.accent);
          this.px(f, sx, sy + dy - 1, rarity === 'ur' ? '#7CF5FF' : pal.accent);
          this.px(f, sx, sy + dy + 1, rarity === 'ur' ? '#7CF5FF' : pal.accent);
        } else {
          this.rect(f, sx, sy + dy, 1, 1, col);
        }
      });

      return f;
    }

    render(canvas, config, frameTick = 0, options = {}) {
      if (!canvas || typeof canvas.getContext !== 'function') {
        throw new Error('render() 需要有效的 HTMLCanvasElement。');
      }
      const cfg = config || {};
      const pal = ELEMENT_PALETTES[cfg.element] || ELEMENT_PALETTES.fire;
      const species = cfg.species || 'slime';
      const rarity = cfg.rarity || 'common';
      const pose = options.pose || 'back_45';
      const bobY = frameTick > 0 ? (Math.floor(frameTick / 20) % 2 === 0 ? 0 : -1) : 0;

      this.octx.clearRect(0, 0, 64, 64);

      const backAura = this.drawRarityBackAura(rarity, pal, frameTick);
      if (backAura) this.drawBufferToCtx(this.octx, backAura, 0, 0);

      const { body, crownY, translucentWings } = this.drawSpeciesBody(species, pal, rarity, frameTick, pose);
      if (translucentWings && pose === 'front') {
        this.drawBufferToCtx(this.octx, translucentWings, 0, bobY);
      }
      this.drawBufferToCtx(this.octx, body, 0, bobY);
      if (translucentWings && pose === 'back_45') {
        this.drawBufferToCtx(this.octx, translucentWings, 0, bobY);
      }

      const frontAccents = this.drawRarityFrontAccents(rarity, pal, crownY, frameTick);
      if (frontAccents) this.drawBufferToCtx(this.octx, frontAccents, 0, bobY);

      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(this.offscreen, 0, 0, canvas.width, canvas.height);

      if (options.showGrid && canvas.width >= 192) {
        const sx = canvas.width / 64;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < 64; i++) {
          const p = Math.floor(i * sx) + 0.5;
          ctx.moveTo(p, 0); ctx.lineTo(p, canvas.height);
          ctx.moveTo(0, p); ctx.lineTo(canvas.width, p);
        }
        ctx.stroke();
      }
    }
  }

  class NDSCompanion16Generator {
    constructor() {
      this.width = 16;
      this.height = 16;
      this.offscreen = createOffscreenCanvas(16, 16);
      this.octx = this.offscreen.getContext('2d');
      this.octx.imageSmoothingEnabled = false;
    }

    createBuf() {
      return Array.from({ length: 16 }, () => new Array(16).fill(null));
    }

    px(buf, x, y, c) {
      const ix = Math.round(x), iy = Math.round(y);
      if (ix >= 0 && ix < 16 && iy >= 0 && iy < 16) buf[iy][ix] = c;
    }

    rect(buf, x, y, w, h, c) {
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++)
          this.px(buf, x + dx, y + dy, c);
    }

    applyOutline(buf, col) {
      const copy = buf.map(r => r.slice());
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (copy[y][x] === null) {
            for (const [dx, dy] of dirs) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && copy[ny][nx] !== null) {
                buf[y][x] = col;
                break;
              }
            }
          }
        }
      }
    }

    buildFrame(config, dir = 'down', frame = 1) {
      const cfg = config || {};
      const pal = ELEMENT_PALETTES[cfg.element] || ELEMENT_PALETTES.fire;
      const species = cfg.species || 'slime';
      const rarity = cfg.rarity || 'common';
      const buf = this.createBuf();
      let wingBuf = null;

      const bob = (frame === 0 || frame === 2) ? -1 : 0;
      const eye = '#181425';
      const white = '#FFFBF0';
      const gold = '#F6C945';

      switch (species) {
        case 'slime':
          this.rect(buf, 4, 8 + bob, 8, 5, pal.primary);
          this.rect(buf, 5, 7 + bob, 6, 2, pal.primary);
          this.rect(buf, 5, 12 + bob, 6, 1, pal.dark);
          this.rect(buf, 6, 8 + bob, 3, 1, pal.accent);
          if (dir === 'down') {
            this.px(buf, 6, 10 + bob, eye); this.px(buf, 9, 10 + bob, eye);
          } else if (dir === 'left') {
            this.px(buf, 5, 10 + bob, eye);
          } else if (dir === 'right') {
            this.px(buf, 10, 10 + bob, eye);
          }
          break;

        case 'golem':
          this.rect(buf, 4, 4 + bob, 8, 8, pal.primary);
          this.rect(buf, 5, 4 + bob, 6, 2, pal.accent);
          this.rect(buf, 5, 12, 2, 2, pal.dark);
          this.rect(buf, 9, 12, 2, 2, pal.dark);
          this.rect(buf, 4, 10 + bob, 8, 1, '#B57B2E');
          this.rect(buf, 7, 7 + bob, 2, 2, '#FFF1A6');
          if (dir === 'down') {
            this.rect(buf, 5, 5 + bob, 6, 1, pal.dark);
            this.px(buf, 6, 5 + bob, '#FFF1A6'); this.px(buf, 9, 5 + bob, '#FFF1A6');
          }
          break;

        case 'fairy': {
          wingBuf = this.createBuf();
          const wf = 'rgba(196, 242, 255, 0.80)';
          const we = 'rgba(72, 118, 172, 0.85)';
          if (dir === 'left') {
            this.rect(wingBuf, 9, 4 + bob, 4, 3, wf);
            this.px(wingBuf, 12, 3 + bob, wf);
            this.rect(wingBuf, 9, 9 + bob, 3, 2, wf);
          } else if (dir === 'right') {
            this.rect(wingBuf, 3, 4 + bob, 4, 3, wf);
            this.px(wingBuf, 3, 3 + bob, wf);
            this.rect(wingBuf, 4, 9 + bob, 3, 2, wf);
          } else {
            this.rect(wingBuf, 1, 4 + bob, 4, 3, wf); this.px(wingBuf, 1, 3 + bob, wf);
            this.rect(wingBuf, 11, 4 + bob, 4, 3, wf); this.px(wingBuf, 14, 3 + bob, wf);
            this.rect(wingBuf, 3, 9 + bob, 2, 2, wf);
            this.rect(wingBuf, 11, 9 + bob, 2, 2, wf);
          }
          this.applyOutline(wingBuf, we);
          this.rect(buf, 6, 6 + bob, 4, 4, pal.accent);
          this.rect(buf, 5, 7 + bob, 6, 2, pal.accent);
          this.rect(buf, 7, 5 + bob, 2, 6, pal.accent);
          this.rect(buf, 6, 7 + bob, 4, 2, pal.highlight);
          this.rect(buf, 7, 6 + bob, 2, 4, pal.highlight);
          this.rect(buf, 7, 7 + bob, 2, 2, white);
          break;
        }

        case 'lizard':
          this.rect(buf, 5, 5 + bob, 6, 4, pal.primary);
          this.px(buf, 5, 4 + bob, white); this.px(buf, 10, 4 + bob, white);
          this.rect(buf, 5, 9 + bob, 6, 4, pal.primary);
          this.rect(buf, 7, 9 + bob, 2, 4, pal.cream);
          this.rect(buf, dir === 'left' ? 11 : 3, 7 + bob, 2, 3, pal.cream);
          if (dir === 'down') { this.px(buf, 6, 7 + bob, eye); this.px(buf, 9, 7 + bob, eye); }
          else if (dir === 'left') { this.px(buf, 6, 7 + bob, eye); }
          else if (dir === 'right') { this.px(buf, 9, 7 + bob, eye); }
          break;

        case 'cat':
          this.rect(buf, 5, 5 + bob, 6, 4, pal.primary);
          this.px(buf, 5, 4 + bob, pal.primary); this.px(buf, 10, 4 + bob, pal.primary);
          this.rect(buf, 5, 9 + bob, 6, 4, pal.primary);
          this.rect(buf, 7, 10 + bob, 2, 2, pal.cream);
          this.px(buf, dir === 'left' ? 11 : 4, 10 + bob, pal.highlight);
          if (dir === 'down') {
            this.px(buf, 6, 7 + bob, eye); this.px(buf, 9, 7 + bob, eye);
          } else if (dir === 'left') {
            this.px(buf, 6, 7 + bob, eye);
          } else if (dir === 'right') {
            this.px(buf, 9, 7 + bob, eye);
          }
          break;

        case 'dog':
          this.rect(buf, 5, 5 + bob, 6, 4, pal.primary);
          this.rect(buf, 5, 4 + bob, 6, 2, pal.cream);
          this.rect(buf, 5, 9 + bob, 6, 4, pal.primary);
          this.rect(buf, dir === 'left' ? 11 : 3, 8 + bob, 2, 2, pal.cream);
          this.rect(buf, 6, 12, 1, 2, pal.cream);
          this.rect(buf, 9, 12, 1, 2, pal.cream);
          if (dir === 'down') {
            this.px(buf, 6, 7 + bob, eye); this.px(buf, 9, 7 + bob, eye);
          } else if (dir === 'left') {
            this.px(buf, 6, 7 + bob, eye);
          } else if (dir === 'right') {
            this.px(buf, 9, 7 + bob, eye);
          }
          break;

        case 'snake':
          this.rect(buf, 3, 11, 10, 3, pal.primary);
          this.rect(buf, 6, 8 + bob, 4, 3, pal.primary);
          this.rect(buf, 7, 8 + bob, 2, 3, pal.cream);
          this.rect(buf, 4, 4 + bob, 8, 4, pal.primary);
          if (dir === 'down') {
            this.px(buf, 5, 5 + bob, eye); this.px(buf, 10, 5 + bob, eye);
            this.px(buf, 7, 8 + bob, '#F43F5E');
          } else if (dir === 'left') {
            this.px(buf, 5, 5 + bob, eye); this.px(buf, 4, 7 + bob, '#F43F5E');
          } else if (dir === 'right') {
            this.px(buf, 10, 5 + bob, eye); this.px(buf, 11, 7 + bob, '#F43F5E');
          }
          break;

        case 'demon':
          this.px(buf, 4, 4 + bob, pal.primary); this.px(buf, 5, 3 + bob, pal.primary); this.px(buf, 4, 5 + bob, pal.dark);
          this.px(buf, 11, 4 + bob, pal.primary); this.px(buf, 10, 3 + bob, pal.primary); this.px(buf, 11, 5 + bob, pal.dark);
          this.rect(buf, 5, 5 + bob, 6, 4, white);
          if (dir === 'up') {
            this.rect(buf, 4, 9 + bob, 8, 4, pal.primary);
            this.rect(buf, 6, 10 + bob, 2, 3, pal.dark);
            this.rect(buf, 4, 12 + bob, 8, 1, gold);
          } else {
            this.rect(buf, 5, 9 + bob, 6, 3, white);
            this.rect(buf, 5, 9 + bob, 6, 1, pal.primary);
            this.px(buf, 7, 9 + bob, gold);
            if (dir === 'down') {
              this.rect(buf, 4, 9 + bob, 1, 3, pal.primary);
              this.rect(buf, 11, 9 + bob, 1, 3, pal.primary);
              this.px(buf, 6, 7 + bob, eye); this.px(buf, 9, 7 + bob, eye);
            } else if (dir === 'left') {
              this.rect(buf, 10, 9 + bob, 2, 3, pal.primary);
              this.px(buf, 6, 7 + bob, eye);
            } else if (dir === 'right') {
              this.rect(buf, 4, 9 + bob, 2, 3, pal.primary);
              this.px(buf, 9, 7 + bob, eye);
            }
          }
          this.rect(buf, 4, 12, 3, 2, pal.primary);
          this.rect(buf, 9, 12, 3, 2, pal.primary);
          break;

        case 'spirit':
          this.rect(buf, 5, 5 + bob, 6, 6, pal.primary);
          this.rect(buf, 6, 4 + bob, 4, 4, pal.accent);
          this.rect(buf, 7, 11 + bob, 2, 3, pal.highlight);
          if (dir === 'down') {
            this.px(buf, 6, 7 + bob, white); this.px(buf, 9, 7 + bob, white);
          }
          break;
      }

      this.applyOutline(buf, species === 'fairy' ? pal.softOutline : pal.outline);

      if (rarity === 'ur') {
        this.rect(buf, 6, 1 + bob, 4, 2, '#FF7AF6');
        this.px(buf, 7, 0 + bob, '#FFE066');
        this.px(buf, 8, 0 + bob, '#7CF5FF');
      } else if (rarity === 'ssr') {
        this.rect(buf, 6, 1 + bob, 4, 2, gold);
        this.px(buf, 7, 0 + bob, white);
      } else if (rarity === 'rare') {
        this.px(buf, 2, 2 + bob, pal.highlight);
        this.px(buf, 13, 3 + bob, pal.accent);
      }

      return { buf, wingBuf };
    }

    render(canvas, config, dir = 'down', frame = 1, options = {}) {
      if (!canvas || typeof canvas.getContext !== 'function') {
        throw new Error('render() 需要有效的 HTMLCanvasElement。');
      }
      const { buf, wingBuf } = this.buildFrame(config, dir, frame);
      this.octx.clearRect(0, 0, 16, 16);

      const draw2D = (grid) => {
        if (!grid) return;
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (grid[y][x]) {
              this.octx.fillStyle = grid[y][x];
              this.octx.fillRect(x, y, 1, 1);
            }
          }
        }
      };

      if (wingBuf && dir !== 'up') draw2D(wingBuf);
      draw2D(buf);
      if (wingBuf && dir === 'up') draw2D(wingBuf);

      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(this.offscreen, 0, 0, canvas.width, canvas.height);

      if (options.showGrid && canvas.width >= 48) {
        const sx = canvas.width / 16;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < 16; i++) {
          const p = Math.floor(i * sx) + 0.5;
          ctx.moveTo(p, 0); ctx.lineTo(p, canvas.height);
          ctx.moveTo(0, p); ctx.lineTo(canvas.width, p);
        }
        ctx.stroke();
      }
    }

    renderStrip(canvas, config, frame = 1) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dirs = ['down', 'up', 'left', 'right'];
      const cellW = canvas.width / 4;
      const tmp = createOffscreenCanvas(16, 16);
      dirs.forEach((d, i) => {
        this.render(tmp, config, d, frame);
        ctx.drawImage(tmp, i * cellW, 0, cellW, canvas.height);
      });
    }

    renderWalkSheet(canvas, config) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dirs = ['down', 'left', 'right', 'up'];
      const cellW = canvas.width / 3;
      const cellH = canvas.height / 4;
      const tmp = createOffscreenCanvas(16, 16);
      dirs.forEach((d, row) => {
        [0, 1, 2].forEach((f, col) => {
          this.render(tmp, config, d, f);
          ctx.drawImage(tmp, col * cellW, row * cellH, cellW, cellH);
        });
      });
    }
  }

  let _sharedBattle = null;
  let _sharedOverworld = null;

  function getBattleGenerator() {
    if (!_sharedBattle) _sharedBattle = new NDSCompanion64Generator();
    return _sharedBattle;
  }

  function getOverworldGenerator() {
    if (!_sharedOverworld) _sharedOverworld = new NDSCompanion16Generator();
    return _sharedOverworld;
  }

  function getCompanionMetadata(config, options = {}) {
    const cfg = config || {};
    const sp = SPECIES_LIST.find(s => s.id === cfg.species) || SPECIES_LIST[0];
    const pal = ELEMENT_PALETTES[cfg.element] || ELEMENT_PALETTES.fire;
    const rar = RARITY_TIERS[cfg.rarity] || RARITY_TIERS.common;
    const mult = rar.multiplier;

    return {
      id: `${pal.id}_${sp.id}_${rar.code.toLowerCase()}`,
      name: `${pal.prefix}${sp.name}`,
      name_en: `${pal.id.charAt(0).toUpperCase() + pal.id.slice(1)} ${sp.en}`,
      archetype: sp.archetype,
      species: sp.id,
      element: [pal.id],
      rarity: { tier: rar.code, label: rar.label, stat_multiplier: mult },
      sprite_battle: {
        width: 64,
        height: 64,
        pose: options.pose || 'back_45',
        pivot: { x: 32, y: 58 },
        filter_mode: 'nearest',
        palette_hex: [pal.outline, pal.softOutline, pal.dark, pal.primary, pal.accent, pal.highlight]
      },
      sprite_overworld: {
        width: 16,
        height: 16,
        pivot: { x: 8, y: 15 },
        filter_mode: 'nearest',
        directions: ['down', 'up', 'left', 'right'],
        frames_per_direction: 3
      },
      base_stats: {
        hp: Math.round(sp.baseStats.hp * mult),
        atk: Math.round(sp.baseStats.atk * mult),
        def: Math.round(sp.baseStats.def * mult),
        spd: Math.round(sp.baseStats.spd * mult)
      }
    };
  }

  function createBattleCanvas(config, options = {}) {
    const scale = options.scale || 1;
    const canvas = createOffscreenCanvas(64 * scale, 64 * scale);
    getBattleGenerator().render(canvas, config, options.frameTick || 0, options);
    return canvas;
  }

  function createOverworldWalkSheetCanvas(config, scale = 1) {
    const canvas = createOffscreenCanvas(48 * scale, 64 * scale);
    getOverworldGenerator().renderWalkSheet(canvas, config);
    return canvas;
  }

  function createRoster50SheetCanvas(options = {}) {
    const sheet = createOffscreenCanvas(576, 320);
    const sctx = sheet.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    const tmp = createOffscreenCanvas(64, 64);
    const gen = getBattleGenerator();
    COMPANION_ROSTER_50.forEach((item, idx) => {
      const col = idx % 9;
      const row = Math.floor(idx / 9);
      gen.render(tmp, item, 0, { pose: options.pose || 'back_45' });
      sctx.drawImage(tmp, col * 64, row * 64, 64, 64);
    });
    return sheet;
  }

  return {
    ELEMENT_PALETTES,
    SPECIES_LIST,
    RARITY_TIERS,
    COMPANION_ROSTER_50,
    NDSCompanion64Generator,
    NDSCompanion16Generator,
    renderBattle: (canvas, config, frameTick, options) => getBattleGenerator().render(canvas, config, frameTick, options),
    renderOverworld: (canvas, config, dir, frame, options) => getOverworldGenerator().render(canvas, config, dir, frame, options),
    createBattleCanvas,
    createOverworldWalkSheetCanvas,
    createRoster50SheetCanvas,
    getCompanionMetadata
  };
}));

const UR_COMPANION_DEFS = [
  { id: 'ur_fire_phoenix',   code: '#U01', spriteKey: 'ur_01_fire_phoenix',   species: 'fairy',  element: 'fire',  role: '神話', atk: 34, heal: 0.50, name: '紅蓮發條鳳凰',   name_en: 'Clockwork Crimson Phoenix', desc: '[#U01 火屬性・發條神鳥] 十連滿分限定 UR' },
  { id: 'ur_fire_dragon',    code: '#U02', spriteKey: 'ur_02_fire_dragon',    species: 'lizard', element: 'fire',  role: '爆發', atk: 38, heal: 0,    name: '熔核蒸氣幼龍',   name_en: 'Magma Steam Dragonling',    desc: '[#U02 火屬性・蒸氣古龍] 十連滿分限定 UR' },
  { id: 'ur_water_leviathan',code: '#U03', spriteKey: 'ur_03_water_leviathan',species: 'snake',  element: 'water', role: '回復', atk: 33, heal: 0.50, name: '蒼淵時光小海皇', name_en: 'Chrono Abyss Leviathan',    desc: '[#U03 水屬性・深海龍皇] 十連滿分限定 UR' },
  { id: 'ur_water_whale',    code: '#U04', spriteKey: 'ur_04_water_whale',    species: 'slime',  element: 'water', role: '坦輔', atk: 31, heal: 0.50, name: '星汐發條鯨靈',   name_en: 'Astral Tide Clockwork Whale',desc: '[#U04 水屬性・星海巨鯨] 十連滿分限定 UR' },
  { id: 'ur_grass_deer',     code: '#U05', spriteKey: 'ur_05_grass_deer',     species: 'dog',    element: 'grass', role: '輔助', atk: 33, heal: 0.50, name: '世界樹翠冠幼鹿', name_en: 'Yggdrasil Blossom Fawn',     desc: '[#U05 草屬性・世界樹靈] 十連滿分限定 UR' },
  { id: 'ur_grass_treant',   code: '#U06', spriteKey: 'ur_06_grass_treant',   species: 'golem',  element: 'grass', role: '坦輔', atk: 32, heal: 0.50, name: '翡翠齒輪樹靈機兵',name_en: 'Emerald Gear Treant',        desc: '[#U06 草屬性・古木機兵] 十連滿分限定 UR' },
  { id: 'ur_light_seraph',   code: '#U07', spriteKey: 'ur_07_light_seraph',   species: 'spirit', element: 'light', role: '神話', atk: 35, heal: 0.50, name: '聖輝六翼小熾天', name_en: 'Radiant Seraph Cherub',      desc: '[#U07 光屬性・星環熾天] 十連滿分限定 UR' },
  { id: 'ur_light_griffin',  code: '#U08', spriteKey: 'ur_08_light_griffin',  species: 'cat',    element: 'light', role: '科技', atk: 37, heal: 0,    name: '天穹星晷獅鷲獸', name_en: 'Celestial Sundial Griffin',  desc: '[#U08 光屬性・星晷聖獸] 十連滿分限定 UR' },
  { id: 'ur_dark_observer',  code: '#U09', spriteKey: 'ur_09_dark_observer',  species: 'spirit', element: 'dark',  role: '科技', atk: 37, heal: 0,    name: '虛空懷錶觀測者', name_en: 'Void Pocketwatch Observer',  desc: '[#U09 暗屬性・裂縫觀測] 十連滿分限定 UR' },
  { id: 'ur_dark_reaper',    code: '#U10', spriteKey: 'ur_10_dark_reaper',    species: 'cat',    element: 'dark',  role: '爆發', atk: 39, heal: 0,    name: '永夜月鐮幻影貓', name_en: 'Nightmoon Scythe Phantom Cat',desc: '[#U10 暗屬性・月影雙尾] 十連滿分限定 UR' }
];

const COMPANION_POOL = (() => {
  const eng = window.NDSCompanionEngine;
  const roleBySpecies = {
    slime: '回復', golem: '坦輔', fairy: '回復', lizard: '近戰', cat: '爆發',
    dog: '均衡', snake: '遠程', demon: '爆發', spirit: '輔助'
  };
  const baseList = eng.COMPANION_ROSTER_50.map(item => {
    const meta = eng.getCompanionMetadata(item);
    const rarCode = eng.RARITY_TIERS[item.rarity].code; // 'N' | 'R' | 'SSR'
    let role = roleBySpecies[item.species] || '均衡';
    if (rarCode === 'SSR' && item.species === 'spirit') role = '神話';
    if (rarCode === 'SSR' && item.species === 'demon') role = '傳說';
    const atk = Math.max(6, Math.round(meta.base_stats.atk * 0.25));
    // 隨從回復量依稀有度固定為主角最大 HP 比例：N=20%、R=30%、SSR=40%、UR=50%
    const rarHealPct = rarCode === 'SSR' ? 0.40 : rarCode === 'R' ? 0.30 : 0.20;
    const heal = (role === '回復' || role === '神話' || role === '坦輔' || role === '輔助')
      ? rarHealPct
      : 0;
    const elLabel = eng.ELEMENT_PALETTES[item.element].label;
    const spName = (eng.SPECIES_LIST.find(s => s.id === item.species) || {}).name || item.species;
    return {
      ...item,
      code: '#' + String(item.index).padStart(2, '0'),
      rarityKey: item.rarity,
      rarity: rarCode,
      role,
      atk,
      heal,
      desc: `[#${String(item.index).padStart(2, '0')} ${elLabel}屬性・${spName}] ${eng.RARITY_TIERS[item.rarity].label}`
    };
  });
  const urList = UR_COMPANION_DEFS.map((u, idx) => ({
    ...u,
    index: baseList.length + idx + 1,
    rarityKey: 'ur',
    rarity: 'UR',
    isUr: true
  }));
  return baseList.concat(urList);
})();


/* ============================================================
   3.5. CHARACTER / COMPANION / SKILL PLUGIN REGISTRY (ISEKAI_PLUGINS)
   ============================================================ */
const BUILTIN_SKILLS_SNAPSHOT = { ...SKILLS };
const BUILTIN_CLASSES_SNAPSHOT = { ...CLASSES };
const BUILTIN_COMPANION_COUNT = COMPANION_POOL.length;

function normalizePluginSkill(sk) {
  if (!sk || !sk.id || !sk.name) return null;
  return {
    power: 0,
    costType: 'mp',
    cost: 10,
    reqLv: 1,
    effect: sk.desc || '外掛自訂技能',
    cat: 'heal',
    ...sk
  };
}

function normalizePluginClass(cls) {
  if (!cls || !cls.id || !cls.name) return null;
  return {
    tier: 2,
    minLv: 1,
    desc: '外掛擴充職業',
    meleeMul: 1.0,
    rangedMul: 1.0,
    defMul: 1.0,
    critBase: 0.08,
    color: '#d4a017',
    hat: '#6b3fa0',
    skills: ['normal', 'm_strike', 'mag_beam', 'heal_basic'],
    ...cls
  };
}

function normalizePluginCompanion(comp) {
  if (!comp || !comp.id || !comp.name) return null;
  const eng = window.NDSCompanionEngine;
  const species = (eng.SPECIES_LIST.find(s => s.id === comp.species) ? comp.species : 'spirit');
  const element = eng.ELEMENT_PALETTES[comp.element] ? comp.element : 'light';
  const rarityKey = eng.RARITY_TIERS[comp.rarityKey] ? comp.rarityKey : (comp.rarity === 'SSR' ? 'ssr' : comp.rarity === 'R' ? 'r' : 'n');
  const rarCode = eng.RARITY_TIERS[rarityKey].code;
  const elLabel = eng.ELEMENT_PALETTES[element].label;
  const spName = (eng.SPECIES_LIST.find(s => s.id === species) || {}).name || species;
  return {
    index: COMPANION_POOL.length + 1,
    code: comp.code || ('#P' + String(COMPANION_POOL.length - BUILTIN_COMPANION_COUNT + 1).padStart(2, '0')),
    id: comp.id,
    species,
    element,
    rarityKey,
    rarity: rarCode,
    name: comp.name,
    name_en: comp.name_en || comp.id,
    role: comp.role || '神話',
    atk: typeof comp.atk === 'number' ? comp.atk : 16,
    heal: typeof comp.heal === 'number' ? comp.heal : 0.22,
    desc: comp.desc || `[外掛限定 ${elLabel}屬性・${spName}] ${eng.RARITY_TIERS[rarityKey].label}`
  };
}

window.ISEKAI_PLUGINS = {
  registerSkill(skillDef) {
    const sk = normalizePluginSkill(skillDef);
    if (!sk) return false;
    SKILLS[sk.id] = sk;
    return true;
  },
  registerClass(classDef) {
    const cls = normalizePluginClass(classDef);
    if (!cls) return false;
    CLASSES[cls.id] = cls;
    return true;
  },
  registerCompanion(compDef) {
    const c = normalizePluginCompanion(compDef);
    if (!c) return false;
    const idx = COMPANION_POOL.findIndex(x =>x && x.id === c.id);
    if (idx !== -1) COMPANION_POOL[idx] = c;
    else COMPANION_POOL.push(c);
    return true;
  },
  registerPack(pack) {
    if (!pack || typeof pack !== 'object') return { skills: 0, classes: 0, companions: 0 };
    let sc = 0, cc = 0, mc = 0;
    if (Array.isArray(pack.skills)) pack.skills.forEach(s => { if (this.registerSkill(s)) sc++; });
    if (Array.isArray(pack.classes)) pack.classes.forEach(c => { if (this.registerClass(c)) cc++; });
    if (Array.isArray(pack.companions)) pack.companions.forEach(m => { if (this.registerCompanion(m)) mc++; });
    return { skills: sc, classes: cc, companions: mc };
  }
};

function restoreCustomPlugins(saveObj) {
  Object.keys(SKILLS).forEach(k => {
    if (!BUILTIN_SKILLS_SNAPSHOT[k]) delete SKILLS[k];
    else SKILLS[k] = BUILTIN_SKILLS_SNAPSHOT[k];
  });
  Object.keys(CLASSES).forEach(k => {
    if (!BUILTIN_CLASSES_SNAPSHOT[k]) delete CLASSES[k];
    else CLASSES[k] = BUILTIN_CLASSES_SNAPSHOT[k];
  });
  if (COMPANION_POOL.length > BUILTIN_COMPANION_COUNT) {
  COMPANION_POOL.length = BUILTIN_COMPANION_COUNT;
}
  const list = saveObj && Array.isArray(saveObj.customPlugins) ? saveObj.customPlugins : [];
  list.forEach(pack => window.ISEKAI_PLUGINS.registerPack(pack));
}

const DEMO_CHARACTER_PLUGIN_PACK = {
  id: 'demo_alchemist_phoenix_v1',
  name: '示範擴充包：煉金術師與星光鳳凰',
  version: '1.0.0',
  skills: [
    {
      id: 'alch_elixir',
      cat: 'heal',
      name: '賢者藥劑',
      power: 0,
      costType: 'mp',
      cost: 14,
      reqLv: 1,
      effect: '回復45% HP',
      healPct: 0.45
    }
  ],
  classes: [
    {
      id: 'alchemist',
      name: '煉金術師',
      tier: 2,
      minLv: 1,
      desc: '外掛示範職業（近戰×0.9、遠程×1.25、防禦×1.05），擅長異常狀態魔法與「賢者藥劑」治療。',
      meleeMul: 0.9,
      rangedMul: 1.25,
      defMul: 1.05,
      critBase: 0.10,
      color: '#d4a017',
      hat: '#6b3fa0',
      skills: ['normal', 'm_strike', 'mag_beam', 'mag_strong', 'mag_poison', 'mag_paralyze', 'alch_elixir']
    }
  ],
  companions: [
    {
      id: 'plugin_star_phoenix',
      name: '星光鳳凰',
      name_en: 'Starlight Phoenix',
      species: 'spirit',
      element: 'light',
      rarityKey: 'ssr',
      role: '神話',
      atk: 18,
      heal: 0.25,
      desc: '[外掛限定 光屬性・星靈] SSR 神話級治療與輸出夥伴'
    }
  ]
};

const DAILY_REWARDS = [
  { day: 1, title: '新手補給',     desc: '回復藥水×3、金幣 150',               grant: s => { s.items.hpPot += 3; s.gold += 150; } },
  { day: 2, title: '鍛造初階',     desc: '魔力藥水×3、武器碎片×2',             grant: s => { s.items.mpPot += 3; s.shards.weapon += 2; } },
  { day: 3, title: '防具強化',     desc: '裝備碎片×8、金幣 300',               grant: s => { s.shards.armor += 8; s.gold += 300; } },
  { day: 4, title: '冒險衝刺',     desc: '體力+1、武器碎片×3',                 grant: s => { s.stamina += 1; s.shards.weapon += 3; } },
  { day: 5, title: '夥伴呼喚',     desc: '隨從召喚券×1、金幣 500',             grant: s => { s.items.summonTicket += 1; s.gold += 500; } },
  { day: 6, title: '雙重精煉',     desc: '武器碎片×4、裝備碎片×8',             grant: s => { s.shards.weapon += 4; s.shards.armor += 8; } },
  { day: 7, title: '🌟 第七天大獎勵', desc: 'SSR隨從+傳說武器+1500金幣+雙碎片×20',
    grant: s => {
      s.gold += 1500; s.shards.weapon += 4; s.shards.armor += 10;
      const firstSsr = COMPANION_POOL.find(c => c.rarity === 'SSR');
      if (firstSsr && !s.companions.includes(firstSsr.id)) s.companions.push(firstSsr.id);
      else s.items.summonTicket += 2;
      const w = generateWeapon(Math.max(s.level + 3, 10), '傳說');
      s.weapons.push(w);
    }
  }
];

/* 20 Distinct Themed Dungeons (Lv.1 to Lv.80, 5 to 7 Floors each, aligned to HD-2D Atlas) */
const DUNGEONS = [
  { id:1, name:'翠綠試煉洞窟',   theme:'草原洞窟',   minLv:1,  floors:8, x:238, y:66,  floorCol:'#5c6e4e', wallCol:'#2f3d28', wallFace:'#44573b', accentCol:'#8fc96e', midBoss:'腐朽樹靈古王', midBossId:'boss_09_blighted_treant_king_hd', bigBoss:'遠古黑曜魔像', bigBossId:'boss_04_obsidian_golem_hd', mobs:[] },
  { id:2, name:'迷霧叢林遺跡',   theme:'叢林地下城', minLv:6,  floors:8, x:192, y:184, floorCol:'#3d5c3f', wallCol:'#1c301e', wallFace:'#2c472f', accentCol:'#6fd47c', midBoss:'劇毒九頭蛇',   midBossId:'boss_06_venom_hydra_hd',          bigBoss:'腐朽樹靈古王', bigBossId:'boss_09_blighted_treant_king_hd', mobs:[] },
  { id:3, name:'珊瑚深海神殿',   theme:'海洋地下城', minLv:12, floors:8, x:190, y:106, floorCol:'#2d5c73', wallCol:'#132b38', wallFace:'#21475c', accentCol:'#68d8f5', midBoss:'冰晶海龍',     midBossId:'boss_01_glacial_dragon_hd',       bigBoss:'深海利維坦',   bigBossId:'boss_10_abyssal_leviathan_hd', mobs:[] },
  { id:4, name:'熾熱流沙金字塔', theme:'沙漠地下城', minLv:20, floors:8, x:202, y:310, floorCol:'#9c7d48', wallCol:'#4d3a1c', wallFace:'#73582c', accentCol:'#ffd466', midBoss:'遠古黑曜魔像', midBossId:'boss_04_obsidian_golem_hd',       bigBoss:'星界獨角獸',   bigBossId:'boss_07_astral_unicorn_hd', mobs:[] },
  { id:5, name:'齒輪蒸氣工坊',   theme:'蒸氣龐克',   minLv:28, floors:8, x:436, y:208, floorCol:'#695443', wallCol:'#2e221a', wallFace:'#4d3a2c', accentCol:'#f0a848', midBoss:'雷霆獅鷲獸',   midBossId:'boss_05_thunder_griffin_hd',      bigBoss:'終結機械巨神', bigBossId:'boss_08_omega_mecha_titan_hd', mobs:[] },
  { id:6, name:'霜雪冰晶洞穴',   theme:'冰原地下城', minLv:38, floors:8, x:444, y:62,  floorCol:'#67889e', wallCol:'#2c4252', wallFace:'#46667d', accentCol:'#b5f0ff', midBoss:'深海利維坦',   midBossId:'boss_10_abyssal_leviathan_hd',    bigBoss:'冰晶海龍',     bigBossId:'boss_01_glacial_dragon_hd', mobs:[] },
  { id:7, name:'熔岩火山鍛爐',   theme:'火山地下城', minLv:50, floors:8, x:354, y:286, floorCol:'#5e342c', wallCol:'#2b1310', wallFace:'#45201a', accentCol:'#ff6e3b', midBoss:'終結機械巨神', midBossId:'boss_08_omega_mecha_titan_hd',    bigBoss:'緋紅不死鳥',   bigBossId:'boss_02_crimson_phoenix_hd', mobs:[] },
  { id:8, name:'虛空終焉神殿',   theme:'終焉暗黑',   minLv:64, floors:8, x:576, y:134, floorCol:'#2d213d', wallCol:'#110b1a', wallFace:'#1f162b', accentCol:'#d48cff', midBoss:'星界獨角獸',   midBossId:'boss_07_astral_unicorn_hd',       bigBoss:'骸骨巫妖王',   bigBossId:'boss_03_lich_king_hd', mobs:[] }
];

// 20 座地下城專屬大 Boss 掉落飾品設定（稀有度隨地下城難度自動提升：精良→稀有→史詩→傳說）
const DUNGEON_BOSS_ACCESSORIES = {
  1:  { name:'翠綠試煉吊墜',   rarity:'精良', affixes:[{ key:'hpBonus', label:'最大HP', unit:'', val:14 }, { key:'defPct', label:'防禦力', unit:'%', val:6 }] },
  2:  { name:'迷霧叢林護符',   rarity:'精良', affixes:[{ key:'hpBonus', label:'最大HP', unit:'', val:18 }, { key:'expBonus', label:'經驗加成', unit:'%', val:10 }] },
  3:  { name:'珊瑚深海耳環',   rarity:'精良', affixes:[{ key:'mpBonus', label:'最大MP', unit:'', val:16 }, { key:'atkPct', label:'攻擊力', unit:'%', val:7 }] },
  4:  { name:'流沙金字塔戒指', rarity:'精良', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:8 }, { key:'goldBonus', label:'金幣加成', unit:'%', val:12 }] },
  5:  { name:'蒸氣工坊懷錶',   rarity:'稀有', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:10 }, { key:'defPct', label:'防禦力', unit:'%', val:9 }, { key:'critBonus', label:'爆擊率', unit:'%', val:5 }] },
  6:  { name:'霓虹晶片徽章',   rarity:'稀有', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:12 }, { key:'mpBonus', label:'最大MP', unit:'', val:24 }, { key:'critBonus', label:'爆擊率', unit:'%', val:6 }] },
  7:  { name:'霜雪冰晶吊墜',   rarity:'稀有', affixes:[{ key:'defPct', label:'防禦力', unit:'%', val:12 }, { key:'mpBonus', label:'最大MP', unit:'', val:26 }, { key:'hpBonus', label:'最大HP', unit:'', val:28 }] },
  8:  { name:'虛空終焉王冠',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:35 }, { key:'defPct', label:'防禦力', unit:'%', val:28 }, { key:'hpBonus', label:'最大HP', unit:'', val:115 }, { key:'critBonus', label:'爆擊率', unit:'%', val:18 }] },
  9:  { name:'幽暗沼澤護符',   rarity:'稀有', affixes:[{ key:'hpBonus', label:'最大HP', unit:'', val:36 }, { key:'mpBonus', label:'最大MP', unit:'', val:30 }, { key:'defPct', label:'防禦力', unit:'%', val:11 }] },
  10: { name:'翡翠竹林耳環',   rarity:'史詩', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:16 }, { key:'critBonus', label:'爆擊率', unit:'%', val:10 }, { key:'expBonus', label:'經驗加成', unit:'%', val:16 }] },
  11: { name:'雷霆要塞徽章',   rarity:'史詩', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:18 }, { key:'mpBonus', label:'最大MP', unit:'', val:42 }, { key:'critBonus', label:'爆擊率', unit:'%', val:9 }] },
  12: { name:'古代琥珀吊墜',   rarity:'史詩', affixes:[{ key:'defPct', label:'防禦力', unit:'%', val:18 }, { key:'hpBonus', label:'最大HP', unit:'', val:54 }, { key:'goldBonus', label:'金幣加成', unit:'%', val:20 }] },
  13: { name:'蒼穹聖殿護符',   rarity:'史詩', affixes:[{ key:'hpBonus', label:'最大HP', unit:'', val:62 }, { key:'mpBonus', label:'最大MP', unit:'', val:50 }, { key:'defPct', label:'防禦力', unit:'%', val:17 }] },
  14: { name:'賽博量子懷錶',   rarity:'史詩', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:20 }, { key:'critBonus', label:'爆擊率', unit:'%', val:12 }, { key:'mpBonus', label:'最大MP', unit:'', val:48 }] },
  15: { name:'黃銅時計懷錶',   rarity:'史詩', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:19 }, { key:'defPct', label:'防禦力', unit:'%', val:19 }, { key:'expBonus', label:'經驗加成', unit:'%', val:22 }] },
  16: { name:'深淵龍宮耳環',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:24 }, { key:'mpBonus', label:'最大MP', unit:'', val:68 }, { key:'defPct', label:'防禦力', unit:'%', val:20 }, { key:'critBonus', label:'爆擊率', unit:'%', val:10 }] },
  17: { name:'血月古墓戒指',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:26 }, { key:'critBonus', label:'爆擊率', unit:'%', val:14 }, { key:'hpBonus', label:'最大HP', unit:'', val:82 }, { key:'goldBonus', label:'金幣加成', unit:'%', val:24 }] },
  18: { name:'星界迴廊吊墜',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:27 }, { key:'mpBonus', label:'最大MP', unit:'', val:78 }, { key:'hpBonus', label:'最大HP', unit:'', val:86 }, { key:'expBonus', label:'經驗加成', unit:'%', val:25 }] },
  19: { name:'混沌煉獄徽章',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:30 }, { key:'defPct', label:'防禦力', unit:'%', val:24 }, { key:'critBonus', label:'爆擊率', unit:'%', val:15 }, { key:'hpBonus', label:'最大HP', unit:'', val:94 }] },
  20: { name:'虛空終焉王冠',   rarity:'傳說', affixes:[{ key:'atkPct', label:'攻擊力', unit:'%', val:35 }, { key:'defPct', label:'防禦力', unit:'%', val:28 }, { key:'hpBonus', label:'最大HP', unit:'', val:115 }, { key:'critBonus', label:'爆擊率', unit:'%', val:18 }] }
};

function createDungeonBossAccessory(dg) {
  const spec = DUNGEON_BOSS_ACCESSORIES[dg.id] || {
    name: `${dg.name}守護飾品`,
    rarity: dg.id >= 16 ? '傳說' : dg.id >= 10 ? '史詩' : dg.id >= 5 ? '稀有' : '精良',
    affixes: [{ key:'atkPct', label:'攻擊力', unit:'%', val: 8 + dg.id }, { key:'hpBonus', label:'最大HP', unit:'', val: 15 + dg.id * 4 }]
  };
  return {
    id: `boss_acc_${dg.id}_${Date.now()}`,
    name: spec.name,
    rarity: spec.rarity,
    level: dg.minLv,
    dungeonId: dg.id,
    affixes: spec.affixes.map(a => ({ ...a }))
  };
}

// 20 座地下城專屬怪物攻擊模式（每座地下城都有獨特的戰鬥行為與特效！）
const DUNGEON_ATTACK_PATTERNS = {
  1:  { name:'岩塊重壓',     type:'heavy',   chance:0.35, mult:1.28, color:'#8fc96e', desc:'蓄勁砸落巨岩，造成額外重擊傷害' },
  2:  { name:'叢林毒孢子',   type:'poison',  chance:0.42, mult:0.95, color:'#6fd47c', desc:'釋放孢子並微幅光合回血' },
  3:  { name:'深海潮汐漩渦', type:'mpDrain', chance:0.40, mult:1.05, color:'#4cb5f5', desc:'捲起漩渦並吸取冒險者 MP' },
  4:  { name:'流沙吞噬咒',   type:'weaken',  chance:0.40, mult:1.08, color:'#ffd466', desc:'揚起流沙削弱防禦力' },
  5:  { name:'高壓蒸氣噴射', type:'charge',  chance:0.38, mult:1.70, color:'#f0a848', desc:'蓄壓一回合後釋放高壓蒸氣爆發' },
  6:  { name:'晶片穿透雷射', type:'pierce',  chance:0.42, mult:1.10, color:'#4ef2f2', desc:'發射無視 45% 防禦的雷射光束' },
  7:  { name:'極寒冰錐連射', type:'multi',   chance:0.42, mult:0.62, hits:2, color:'#b5f0ff', desc:'連續發射兩道極寒冰錐' },
  8:  { name:'熔岩高溫灼燒', type:'burn',    chance:0.45, mult:1.05, color:'#ff6e3b', desc:'附帶高溫灼傷追加百分比血量傷害' },
  9:  { name:'死靈劇毒汲取', type:'lifesteal',chance:0.42,mult:1.08, color:'#b573f0', desc:'吸取傷害的 35% 回復自身生命' },
  10: { name:'竹林疾風二連斬',type:'multi',  chance:0.45, mult:0.65, hits:2, color:'#9ef2a8', desc:'以劍豪疾風連續斬擊兩次' },
  11: { name:'磁暴連鎖落雷', type:'shock',   chance:0.44, mult:1.15, color:'#ffe066', desc:'降下高壓落雷並流失 MP' },
  12: { name:'黑曜破甲鑽擊', type:'pierce',  chance:0.45, mult:1.18, color:'#ffb84d', desc:'無視 55% 防禦的重型破甲突刺' },
  13: { name:'聖殿熾光審判', type:'holyHeal',chance:0.42, mult:1.12, color:'#fff0a6', desc:'降下聖光同時治癒自身 8% 生命' },
  14: { name:'賽博超頻三連擊',type:'multi',  chance:0.44, mult:0.48, hits:3, color:'#ff4fd8', desc:'超頻高速發動三段量子斬擊' },
  15: { name:'時計加速回溯', type:'charge',  chance:0.40, mult:1.80, color:'#ffd166', desc:'撥快齒輪蓄能，下回合轟出時空重擊' },
  16: { name:'深淵高壓雷海', type:'mpDrain', chance:0.45, mult:1.18, color:'#52d1ff', desc:'深海高壓放電並大幅吸取 MP' },
  17: { name:'血月鮮血盛宴', type:'lifesteal',chance:0.48,mult:1.18, color:'#ff4d6d', desc:'鮮血爪擊並吸取 45% 傷害回復自身' },
  18: { name:'星界重力塌縮', type:'burn',    chance:0.46, mult:1.15, color:'#a894ff', desc:'扭曲重力造成額外 8% 最大HP壓傷' },
  19: { name:'混沌魔晶連爆', type:'multi',   chance:0.48, mult:0.68, hits:2, color:'#ff66cc', desc:'連續引爆兩顆混沌魔晶' },
  20: { name:'終焉創世滅世息',type:'omni',   chance:0.48, mult:1.30, color:'#d48cff', desc:'無視部分防禦、吸血並震懾全場的終極吐息' }
};

/* ============================================================
   3. NATURAL SCIENCE QUESTION BANK (v1.0: 60 Verified 108 Curriculum Qs)
   ============================================================ */
const QUESTION_BANK = {
  '7-1': { label: '國一上（生物）', qs: [
    { q:'顯微鏡觀察洋蔥表皮細胞時，滴加碘液的主要目的是什麼？', opts:['使細胞核與澱粉著色更清楚','讓細胞加速分裂','溶解細胞壁','提供細胞養分'], ans:0, exp:'碘液可將細胞核染成深褐色，方便清楚觀察。' },
    { q:'下列哪一種構造是植物細胞具有，但動物細胞沒有的？', opts:['細胞膜','細胞壁與葉綠體','粒線體','細胞核'], ans:1, exp:'植物細胞具有細胞壁支撐，綠色部位含葉綠體可行光合作用。' },
    { q:'植物行光合作用時，光能主要轉換成化學能並儲存在哪種物質中？', opts:['二氧化碳','氧氣','葡萄糖','水'], ans:2, exp:'光合作用將水與二氧化碳合成葡萄糖，並釋出氧氣。' },
    { q:'人體消化道中，同時負責大部分化學消化與吸收養分的主要器官是？', opts:['胃','大腸','小腸','食道'], ans:2, exp:'小腸內有絨毛增加吸收面積，是消化與吸收最主要場所。' },
    { q:'人體血液循環中，負責將血液由心臟輸送至全身各處的血管稱為？', opts:['動脈','靜脈','微血管','淋巴管'], ans:0, exp:'動脈將血液送離心臟，管壁厚且富彈性。' },
    { q:'下列哪組物質可直接以擴散作用進出細胞膜，無須特殊運輸蛋白？', opts:['澱粉與蛋白質','氧氣與二氧化碳','葡萄糖與胺基酸','脂肪與纖維素'], ans:1, exp:'氧氣與二氧化碳等小分子氣體可直接通過細胞膜。' },
    { q:'植物體內將根部吸收的水分向上運輸至葉片的構造是？', opts:['韌皮部','木質部','氣孔','形成層'], ans:1, exp:'木質部負責由下往上運輸水分與礦物質。' },
    { q:'生物體內的酵素（酶）具有專一性，其主要化學成分為何？', opts:['醣類','脂質','蛋白質','核酸'], ans:2, exp:'酵素主要成分為蛋白質，活性受溫度與酸鹼值影響。' },
    { q:'人體內能促進細胞吸收葡萄糖、使血糖濃度降低的激素是？', opts:['升糖素','腎上腺素','胰島素','甲狀腺素'], ans:2, exp:'胰島素可促使血糖進入細胞或轉為肝糖儲存，降低血糖。' },
    { q:'輕敲膝蓋下方引發「膝跳反射」，此反射的神經中樞位於何處？', opts:['大腦','小腦','腦幹','脊髓'], ans:3, exp:'四肢軀幹反射中樞位於脊髓，反應迅速不需經過大腦。' }
,
    { q:'複式顯微鏡視野中若看到影像偏向右上方，欲移至中央應將玻片往哪個方向移動？', opts:['右上方','左下方','左上方','右下方'], ans:0, exp:'複式顯微鏡成上下顛倒、左右相反的像，物像在右上方時玻片也往右上方移。' },
    { q:'人體內負責過濾血液中含氮廢物並形成尿液的主要器官是？', opts:['肝臟','腎臟','肺臟','脾臟'], ans:1, exp:'腎臟過濾血液中的尿素、多餘水分與鹽類形成尿液。' },
    { q:'植物葉片下表皮通常分布較多氣孔，控制氣孔開合的細胞稱為？', opts:['表皮細胞','保衛細胞','葉肉細胞','根毛細胞'], ans:1, exp:'兩兩成對的保衛細胞含葉綠體，藉由吸水膨脹或失水萎縮控制氣孔開合。' },
    { q:'人體消化液中，不含消化酵素但能乳化脂質以增加表面積的是？', opts:['唾液','胃液','膽汁','胰液'], ans:2, exp:'膽汁由肝臟分泌、膽囊儲存，不含酵素但可將大油滴乳化成小油滴。' },
    { q:'【難題】將紅血球置於「高濃度食鹽水」中觀察，細胞會出現何種變化？', opts:['吸水膨脹甚至破裂','失水萎縮變形','維持原狀不變','立刻進行細胞分裂'], ans:1, hard:true, exp:'高張溶液滲透壓較高，細胞內水分經滲透作用流出，導致紅血球萎縮。' },
    { q:'【難題】植物行光合作用的「光反應」與「暗反應（固碳反應）」分別主要發生在葉綠體的哪裡，且何者會釋放氧氣？', opts:['光反應釋放氧氣、暗反應合成葡萄糖','暗反應釋放氧氣、光反應合成葡萄糖','兩者皆釋放氧氣','兩者皆不需要酵素參與'], ans:0, hard:true, exp:'光反應分解水並釋放氧氣、產生能量；暗反應利用該能量固定二氧化碳合成葡萄糖。' },
    { q:'【難題】人體體循環中，下列哪一條血管內的血液「含氧量最高」？', opts:['肺動脈','上大靜脈','主動脈','下大靜脈'], ans:2, hard:true, exp:'左心室將充氧血壓入主動脈送往全身；肺動脈攜帶的是缺氧血。' },
    { q:'【難題】若某人小腦受損，最可能出現下列哪一種症狀？', opts:['無法呼吸與心跳停止','喪失語言與記憶能力','身體平衡感變差、動作不協調','膝跳反射完全消失'], ans:2, hard:true, exp:'小腦主要負責協調全身肌肉活動與維持身體平衡；生命中樞在腦幹。' },
    { q:'【難題】關於人體「體溫恆定」調節，當環境寒冷時下列哪項生理反應不會發生？', opts:['皮膚微血管收縮減少散熱','肌肉顫抖產熱','皮膚微血管擴張並大量排汗','食慾增加促進代謝產熱'], ans:2, hard:true, exp:'微血管擴張與大量排汗是炎熱環境下增加散熱的機制，寒冷時會收縮減少散熱。' },
    { q:'【難題】將一株植物橫放於暗室中數天，其莖會背地向上彎曲、根會向地彎曲，這主要是受哪種植物激素分布不均影響？', opts:['生長素','胰島素','腎上腺素','葉綠素'], ans:0, hard:true, exp:'重力使生長素向下側累積，莖對高濃度生長素促進生長，根則受抑制，形成背地性與向地性。' }
  ]},
  '7-2': { label: '國一下（生物）', qs: [
    { q:'生殖母細胞進行「減數分裂」後，產生的配子染色體數目為原來的多少？', opts:['維持不變','變為一半','變為兩倍','變為四分之一'], ans:1, exp:'減數分裂使配子染色體數目減半，受精後恢復成對。' },
    { q:'豌豆高莖(T)對矮莖(t)為顯性，Tt × Tt 交配，子代出現矮莖(tt)的機率為？', opts:['1/2','1/4','3/4','100%'], ans:1, exp:'TT、Tt、Tt、tt 四種組合中，tt 佔 1/4（25%）。' },
    { q:'正常人類男性體細胞中的性染色體組合為何？', opts:['XX','XY','YY','XO'], ans:1, exp:'男性性染色體為 XY，女性為 XX。' },
    { q:'生物分類階層由大到小的正確順序為何？', opts:['界門綱目科屬種','門界綱目科屬種','界綱門目科屬種','界門目綱科屬種'], ans:0, exp:'七大分類階層由大至小為：界、門、綱、目、科、屬、種。' },
    { q:'下列哪種生物屬於「原核生物界」，細胞內缺乏核膜包圍的細胞核？', opts:['酵母菌','草履蟲','藍綠菌','海帶'], ans:2, exp:'原核生物界含細菌與藍綠菌，無核膜包圍細胞核。' },
    { q:'達爾文「天擇說」解釋生物演化的正確歷程順序為？', opts:['個體差異→過度繁殖→生存競爭→適者生存','生存競爭→個體差異→適者生存→過度繁殖','過度繁殖→適者生存→生存競爭→個體差異','用進廢退→獲得性遺傳'], ans:0, exp:'天擇說依序為個體差異、過度繁殖、生存競爭、適者生存。' },
    { q:'蕨類植物（如腎蕨）主要靠什麼構造繁殖後代？', opts:['種子','花朵','孢子','果實'], ans:2, exp:'蕨類為維管束無種子植物，依靠孢子繁殖。' },
    { q:'生態系中將動植物遺體與排泄物分解成無機物回歸自然的角色是？', opts:['生產者','初級消費者','次級消費者','分解者'], ans:3, exp:'細菌與真菌等分解者負責將有機物分解回歸環境。' },
    { q:'食物鏈中能量由上一營養階層傳遞至下一階層時，大約保留多少比例？', opts:['約 90%','約 50%','約 10%','約 1%'], ans:2, exp:'能量傳遞遵循「十分之一法則」，僅約 10% 傳至下一層。' },
    { q:'下列哪一組生物之間的關係屬於「互利共生」？', opts:['豆科植物與根瘤菌','獅子與斑馬','跳蚤與狗','鮣魚吸附鯊魚'], ans:0, exp:'根瘤菌固氮，豆科植物提供養分，雙方互利共生。' }
,
    { q:'無性生殖產生的子代與親代遺傳物質幾乎完全相同，下列何者屬於無性生殖？', opts:['豌豆開花結果','馬鈴薯塊莖發芽','人類受精繁殖','青蛙體外受精'], ans:1, exp:'馬鈴薯利用塊莖營養器官繁殖，屬於無性生殖。' },
    { q:'人體紅綠色盲屬於性聯遺傳（位於 X 染色體上的隱性基因），因此哪一性別罹患機率較高？', opts:['男性','女性','男女完全相同','只有老年人'], ans:0, exp:'男性僅有一條 X 染色體，只要帶一個隱性色盲基因即會表現出來。' },
    { q:'下列哪一種生物具有「胎生、哺乳」與體溫恆定的特徵？', opts:['企鵝','海豚','鱷魚','大白鯊'], ans:1, exp:'海豚屬於哺乳類，具有胎生、哺乳與恆溫特徵。' },
    { q:'外來入侵種（如福壽螺、小花蔓澤蘭）常危害本土生態，最主要原因是？', opts:['缺乏天敵且繁殖力強','體型太小無法看見','會立刻改變氣候','完全不需要食物'], ans:0, exp:'外來種在當地缺乏天敵制衡，容易大量繁衍並排擠原生種生存空間。' },
    { q:'【難題】某生物體細胞有 16 條染色體，經過 1 次減數分裂後會產生幾個子細胞，每個子細胞含幾條染色體？', opts:['2 個子細胞、各 16 條','4 個子細胞、各 8 條','2 個子細胞、各 8 條','4 個子細胞、各 16 條'], ans:1, hard:true, exp:'減數分裂經兩次連續分裂產生 4 個配子，染色體數目減半為 8 條。' },
    { q:'【難題】若父親血型為 AB 型（IᴬIᴮ）、母親血型為 O 型（ii），則他們生下的孩子「不可能」出現哪種血型？', opts:['A 型','B 型','O 型','以上都有可能'], ans:2, hard:true, exp:'IᴬIᴮ × ii 的子代基因型必為 Iᴬi（A型）或 Iᴮi（B型），不可能生出 O 型或 AB 型。' },
    { q:'【難題】某DNA片段中，腺嘌呤(A)與胸腺嘧啶(T)配對、鳥糞嘌呤(G)與胞嘧啶(C)配對；若一段雙股DNA含 30% 的 A，則 C 佔多少百分比？', opts:['30%','20%','40%','70%'], ans:1, hard:true, exp:'A = T = 30%，共佔 60%，剩下 40% 由 G 與 C 平分，故 C = 20%。' },
    { q:'【難題】裸子植物（如松樹、蘇鐵）與被子植物最關鍵的構造差異為何？', opts:['裸子植物沒有維管束','裸子植物種子裸露無果實包覆','裸子植物靠孢子繁殖','裸子植物無法行光合作用'], ans:1, hard:true, exp:'裸子植物有維管束與種子，但胚珠裸露不具子房，因此不形成果實。' },
    { q:'【難題】在生態系「生物放大（生物累積）」效應中，農藥或重金屬（如汞）在食物鏈哪一階層體內濃度最高？', opts:['生產者（藻類）','初級消費者（小蝦）','最高級消費者（大型魚鳥）','分解者'], ans:2, hard:true, exp:'不易分解的毒物隨捕食逐層累積，營養階層越高的頂級消費者體內濃度越高。' },
    { q:'【難題】關於「突變」的敘述，下列何者正確？', opts:['體細胞突變必定遺傳給下一代','生殖細胞突變才可能遺傳給子代','所有突變對生物都是有利的','自然界不會發生突變'], ans:1, hard:true, exp:'僅生殖細胞（精子或卵）發生的基因突變才會傳遞給下一代。' }
  ]},
  '8-1': { label: '國二上（理化）', qs: [
    { q:'某金屬塊質量 54 公克、體積 20 立方公分，其密度為多少 g/cm³？', opts:['0.37','2.7','3.4','1080'], ans:1, exp:'密度 D = M / V = 54 / 20 = 2.7 g/cm³。' },
    { q:'聲音在下列哪一種介質中傳播速率最快？', opts:['真空','空氣','純水','鋼鐵'], ans:3, exp:'聲波速率一般為：固體 > 液體 > 氣體，且無法在真空傳播。' },
    { q:'聲音的三要素中，決定聲音「高低（音調）」的物理量是？', opts:['振幅','頻率','波形','波速'], ans:1, exp:'頻率決定音調高低；振幅決定響度大小。' },
    { q:'光線從空氣斜射進入水中時，折射角與入射角的大小關係為？', opts:['折射角大於入射角','折射角小於入射角','兩角相等','必定全反射'], ans:1, exp:'光進入速率較慢的介質會偏向法線，故折射角小於入射角。' },
    { q:'物體置於凸透鏡兩倍焦距 (2F) 之外時，所成的像性質為？', opts:['倒立縮小實像','倒立放大實像','正立放大虛像','倒立等大實像'], ans:0, exp:'物距 > 2F 時成倒立縮小實像（照相機原理）。' },
    { q:'1 公克的水溫度上升 1℃ 時，所吸收的熱量定義為多少？', opts:['1 焦耳','1 卡 (cal)','1 大卡','4.2 卡'], ans:1, exp:'1 卡 (cal) 定義為使 1 公克純水升溫 1℃ 所需熱量。' },
    { q:'將金屬湯匙放入熱湯中，握柄很快變熱，主要的熱傳播方式為？', opts:['對流','輻射','傳導','蒸發'], ans:2, exp:'金屬是熱的良導體，熱量主要經由固體內部的傳導傳遞。' },
    { q:'下列哪一種現象屬於產生新物質的「化學變化」？', opts:['冰塊融化','食鹽溶於水','鐵釘生鏽','玻璃打破'], ans:2, exp:'鐵釘生鏽生成氧化鐵新物質，屬於化學變化。' },
    { q:'元素週期表中，同一「族」（直行）的元素通常具有什麼共同特徵？', opts:['相同質量數','相似的化學性質','相同中子數','相同密度'], ans:1, exp:'同族元素價電子數相同，因此化學性質相似。' },
    { q:'原子構造中，帶負電且在原子核外高速運動的粒子是？', opts:['質子','中子','電子','原子核'], ans:2, exp:'電子帶負電，繞著含質子與中子的原子核運動。' }
,
    { q:'欲分離食鹽與細砂的混合物，依序應採用哪兩種實驗操作最適合？', opts:['溶解過濾→蒸發結晶','磁鐵吸引→燃燒','蒸餾→冷凍','靜置沉澱→搖晃'], ans:0, exp:'加水溶解食鹽後以濾紙過濾除去細砂，再加熱蒸發濾液即可得到食鹽結晶。' },
    { q:'在 20℃ 時，某飽和水溶液底部仍有未溶解的糖，若想讓這些糖繼續溶解，可採用何種方法？', opts:['把水倒掉一半','升高溫度或增加溶劑水量','放入冰箱降溫','蓋上蓋子靜置'], ans:1, exp:'大多數固體溶解度隨溫度升高而增加，或增加溶劑水量也能溶解更多溶質。' },
    { q:'人眼能聽見的聲波頻率範圍大約落在多少赫茲 (Hz) 之間？', opts:['20 ~ 20,000 Hz','1 ~ 100 Hz','50,000 ~ 100,000 Hz','0 ~ 10 Hz'], ans:0, exp:'人耳聽覺範圍約為 20 Hz 至 20,000 Hz，超過 20,000 Hz 稱為超聲波。' },
    { q:'站在平面鏡前 2 公尺處，自己在鏡中所成的虛像距離自己有多遠？', opts:['1 公尺','2 公尺','4 公尺','8 公尺'], ans:2, exp:'平面鏡物距等於像距，像在鏡後 2 公尺，故人與像相距 2 + 2 = 4 公尺。' },
    { q:'【難題】在 15℃ 空氣中（聲速約 340 m/s），對山壁大喊後 3 秒聽見回聲，則人距離山壁約多少公尺？', opts:['1020 公尺','510 公尺','340 公尺','170 公尺'], ans:1, hard:true, exp:'聲音來回共走 340 × 3 = 1020 公尺，單程距離為 1020 ÷ 2 = 510 公尺。' },
    { q:'【難題】質量 100 公克、比熱 0.1 cal/(g·℃) 的金屬塊，溫度由 20℃ 升高至 70℃，共吸收多少卡熱量？', opts:['500 卡','700 卡','5000 卡','100 卡'], ans:0, hard:true, exp:'H = m × s × ΔT = 100 × 0.1 × (70 - 20) = 500 卡。' },
    { q:'【難題】一週期波在 2 秒內產生 8 個完整波，且測得相鄰兩波峰距離為 5 公分，則此波的波速為多少 cm/s？', opts:['10 cm/s','20 cm/s','40 cm/s','2.5 cm/s'], ans:1, hard:true, exp:'頻率 f = 8/2 = 4 Hz，波長 λ = 5 cm，波速 v = f × λ = 4 × 5 = 20 cm/s。' },
    { q:'【難題】某中性原子的原子序為 11、質量數為 23，則該原子內含有的質子、中子、電子數依序為？', opts:['11、12、11','11、23、11','12、11、12','23、11、12'], ans:0, hard:true, exp:'原子序 = 質子數 = 電中性電子數 = 11；中子數 = 質量數 - 質子數 = 23 - 11 = 12。' },
    { q:'【難題】將焦距 10 公分的凸透鏡當作放大鏡使用，觀察郵票時郵票應置於鏡前何處？', opts:['小於 10 公分處（焦點內）','剛好 10 公分處','10 ~ 20 公分之間','大於 20 公分處'], ans:0, hard:true, exp:'凸透鏡物距小於焦距 F 時，會形成正立放大虛像，即放大鏡原理。' },
    { q:'【難題】常溫常壓下，下列哪一種元素屬於「液態非金屬」？', opts:['汞 (Hg)','溴 (Br)','氯 (Cl)','碘 (I)'], ans:1, hard:true, exp:'常溫常壓下唯二的液態元素：汞(Hg)為液態金屬，溴(Br)為暗紅色液態非金屬。' }
,
    {"q": "在 1 大氣壓下，攝氏溫標（°C）定義純水的冰點與沸點分別為？", "opts": ["0°C 與 100°C", "32°C 與 212°C", "0°C 與 80°C", "273°C 與 373°C"], "ans": 0, "exp": "攝氏溫標以 1 大氣壓下純水冰點為 0°C、沸點為 100°C，中間分為 100 等分。"},
    {"q": "在 1 大氣壓下，華氏溫標（°F）定義純水的冰點與沸點分別為？", "opts": ["0°F 與 100°F", "32°F 與 212°F", "20°F 與 120°F", "10°F 與 200°F"], "ans": 1, "exp": "華氏溫標以 32°F 為冰點、212°F 為沸點，中間共分為 180 等分。"},
    {"q": "攝氏溫度 25°C 換算成華氏溫度是多少 °F？（公式：F = 9/5 × C + 32）", "opts": ["68°F", "77°F", "82°F", "95°F"], "ans": 1, "exp": "F = (9/5)×25 + 32 = 45 + 32 = 77°F。"},
    {"q": "人體正常體溫約為攝氏 37°C，換算成華氏溫度約為多少 °F？", "opts": ["96.8°F", "98.6°F", "100.4°F", "102.2°F"], "ans": 1, "exp": "F = (9/5)×37 + 32 = 66.6 + 32 = 98.6°F。"},
    {"q": "華氏 68°F 換算成攝氏溫度是多少 °C？", "opts": ["15°C", "20°C", "25°C", "30°C"], "ans": 1, "exp": "C = (68 - 32) × 5/9 = 36 × 5/9 = 20°C。"},
    {"q": "華氏 104°F 換算成攝氏溫度是多少 °C？", "opts": ["35°C", "38°C", "40°C", "45°C"], "ans": 2, "exp": "C = (104 - 32) × 5/9 = 72 × 5/9 = 40°C。"},
    {"q": "攝氏溫度上升 10°C，相當於華氏溫度上升多少 °F？", "opts": ["10°F", "18°F", "32°F", "50°F"], "ans": 1, "exp": "溫度變化量 ΔF = (9/5) × ΔC = (9/5) × 10 = 18°F（變化量不須加 32）。"},
    {"q": "攝氏溫標與華氏溫標在哪一個溫度時，兩者的讀數恰好完全相同？", "opts": ["0 度", "-20 度", "-40 度", "-32 度"], "ans": 2, "exp": "設 x = (9/5)x + 32，解得 (4/5)x = -32，x = -40，故 -40°C = -40°F。"},
    {"q": "攝氏 27°C 換算成絕對溫標（克氏溫標 K）約為多少 K？（K = °C + 273）", "opts": ["246 K", "273 K", "300 K", "327 K"], "ans": 2, "exp": "絕對溫標 K = 27 + 273 = 300 K。"},
    {"q": "常見的酒精溫度計與水銀溫度計，主要是利用液體的哪一種性質來測量溫度？", "opts": ["毛細現象", "熱脹冷縮", "表面張力", "重力下沉"], "ans": 1, "exp": "液體受熱體積膨脹、遇冷體積收縮，藉由細管中液柱高度變化測出溫度。"},
    {"q": "若想製作一支靈敏度更高的液體溫度計，下列哪一種改進方法最有效？", "opts": ["改用較細的玻璃毛細管", "改用較粗的玻璃管", "減少底部液泡的體積", "改用膨脹係數較小的液體"], "ans": 0, "exp": "毛細管越細、液泡越大，相同體積變化會讓液柱升降更明顯，靈敏度越高。"},
    {"q": "純水在 1 大氣壓下，於幾度 °C 時體積最小、密度最大？", "opts": ["0°C", "4°C", "25°C", "100°C"], "ans": 1, "exp": "水在 4°C 時體積最小、密度最大（1.0 g/cm³），使寒冬湖底仍維持 4°C 讓魚類存活。"},
    {"q": "將 0°C 的冰水緩慢加熱至 10°C 的過程中，水的體積會如何變化？", "opts": ["持續變大", "持續變小", "先變小後變大", "先變大後變小"], "ans": 2, "exp": "0°C 升至 4°C 時體積縮小（反常收縮），4°C 升至 10°C 時才隨溫度升高而膨脹。"},
    {"q": "鐵軌接縫處通常會預留一小段空隙，其主要物理原因為何？", "opts": ["節省鋼鐵材料", "方便排水", "預留夏天高溫熱脹的空間", "減少火車噪音"], "ans": 2, "exp": "固體具有熱脹冷縮特性，預留伸縮縫可避免高溫膨脹造成鐵軌擠壓變形。"},
    {"q": "1 卡（cal）的定義是使 1 克純水溫度上升 1°C 所需的熱量。則使 50 克水從 20°C 升高到 40°C 需要吸收多少卡熱量？", "opts": ["500 卡", "1000 卡", "1500 卡", "2000 卡"], "ans": 1, "exp": "H = m × s × ΔT = 50 × 1 × (40 - 20) = 1000 卡。"},
    {"q": "某穩定的酒精燈每分鐘提供 400 卡熱量給 100 克的水（無熱量散失），加熱 5 分鐘後水溫會上升多少 °C？", "opts": ["10°C", "15°C", "20°C", "25°C"], "ans": 2, "exp": "總吸熱 H = 400 × 5 = 2000 卡；ΔT = H / (m×s) = 2000 / (100×1) = 20°C。"},
    {"q": "銅的比熱約為 0.09 cal/(g·°C)，水的比熱為 1.0 cal/(g·°C)。質量相同且初溫相同的銅塊與水吸收相同熱量後，何者溫度上升較多？", "opts": ["銅塊", "水", "兩者相同", "無法比較"], "ans": 0, "exp": "質量與吸熱相同時，比熱越小者溫度變化 ΔT 越大，故銅塊升溫快得多。"},
    {"q": "白天海邊通常吹「海風」、夜晚吹「陸風」，這主要是因為海水與砂土的哪一項性質不同？", "opts": ["顏色不同", "比熱不同（海水比熱較大）", "沸點不同", "質量不同"], "ans": 1, "exp": "陸地砂土比熱小，白天升溫快氣流上升形成海風；夜晚降溫快形成陸風。"},
    {"q": "質量 200 克、比熱為 0.2 cal/(g·°C) 的金屬塊，溫度從 20°C 上升到 70°C，共吸收多少卡熱量？", "opts": ["1000 卡", "2000 卡", "2800 卡", "10000 卡"], "ans": 1, "exp": "H = m × s × ΔT = 200 × 0.2 × (70 - 20) = 40 × 50 = 2000 卡。"},
    {"q": "室內的冷氣機通常安裝在牆壁高處，而電暖器則放在地板附近，這主要是應用哪一種熱傳播原理？", "opts": ["熱傳導", "熱對流", "熱輻射", "熱蒸發"], "ans": 1, "exp": "冷空氣密度大向下沉、熱空氣密度小向上升，藉此在室內形成良好的熱對流循環。"},
    {"q": "太陽能穿越近乎真空的太空將光與熱傳遞到地球，這主要是透過哪一種方式？", "opts": ["熱傳導", "熱對流", "熱輻射", "熱擴散"], "ans": 2, "exp": "熱輻射不須介質即可在真空中以電磁波形式傳播。"},
    {"q": "不鏽鋼保溫瓶內部設計成「真空夾層」，主要是為了防止哪兩種熱傳播方式造成熱量散失？", "opts": ["傳導與對流", "傳導與輻射", "對流與輻射", "僅防止輻射"], "ans": 0, "exp": "傳導與對流都需要介質，真空夾層可有效阻隔這兩者；內壁鍍銀則用來減少熱輻射。"},
    {"q": "保溫瓶內膽表面鍍上光亮銀色鏡面，主要是為了減少哪一種熱傳播？", "opts": ["熱傳導", "熱對流", "熱輻射", "蒸發散熱"], "ans": 2, "exp": "光滑淺色鏡面能反射熱輻射，減少熱量向外散失。"},
    {"q": "在 1 大氣壓下，對 -10°C 的冰塊持續穩定加熱，當冰塊正在「熔化」變成水的過程中，溫度計讀數會如何變化？", "opts": ["持續上升", "維持在 0°C 不變", "先降後升", "立刻升到 100°C"], "ans": 1, "exp": "純物質在熔化與沸騰的狀態變化期間，吸收的熱量用於改變狀態（潛熱），溫度維持不變。"},
    {"q": "夏天從冰箱拿出冰涼飲料罐，罐身外壁很快出現許多小水珠，這是空氣中水蒸氣發生何種現象？", "opts": ["汽化", "凝結", "凝固", "昇華"], "ans": 1, "exp": "空氣中的水蒸氣遇冷放熱，由氣態轉變為液態小水滴，稱為凝結。"},
    {"q": "【難題】將 100 克、80°C 的熱水與 300 克、20°C 的冷水混合，假設無熱量散失，達到熱平衡時的末溫是多少 °C？", "opts": ["30°C", "35°C", "40°C", "50°C"], "ans": 1, "hard": true, "exp": "由熱平衡 100×1×(80-T) = 300×1×(T-20)，得 80-T = 3T-60，4T = 140，T = 35°C。"},
    {"q": "【難題】將 200 克、60°C 的熱水與 200 克、20°C 的冷水混合，若混合過程散失了 1000 卡熱量給環境，則平衡後的末溫為多少 °C？", "opts": ["35°C", "37.5°C", "40°C", "42.5°C"], "ans": 1, "hard": true, "exp": "無散失平衡溫為 40°C；散失 1000 卡使總共 400 克水降溫 1000/400 = 2.5°C，故末溫 = 40 - 2.5 = 37.5°C。"},
    {"q": "【難題】某自製溫標（°X）將 1 大氣壓下純水冰點定為 20°X、沸點定為 120°X，則攝氏 35°C 相當於多少 °X？", "opts": ["45°X", "55°X", "65°X", "70°X"], "ans": 1, "hard": true, "exp": "(X - 20)/(120 - 20) = 35/100，得 X - 20 = 35，X = 55°X。"},
    {"q": "【難題】某自製溫標（°Y）將純水冰點定為 -10°Y、沸點定為 190°Y，則 90°Y 相當於攝氏多少 °C？", "opts": ["40°C", "45°C", "50°C", "55°C"], "ans": 2, "hard": true, "exp": "(90 - (-10)) / (190 - (-10)) = C / 100，即 100/200 = C/100，解得 C = 50°C。"},
    {"q": "【難題】將質量 100 克、100°C、比熱 0.2 cal/(g·°C) 的金屬球投入 100 克、20°C 的冷水中（無熱量散失），平衡後末溫最接近何者？", "opts": ["30°C", "33.3°C", "40°C", "60°C"], "ans": 1, "hard": true, "exp": "100×0.2×(100-T) = 100×1×(T-20)，得 0.2(100-T) = T-20，20 - 0.2T = T - 20，1.2T = 40，T ≈ 33.3°C。"},
    {"q": "【難題】相同熱源分別加熱質量 100 克的甲液體與 200 克的乙液體，加熱相同時間後甲溫升 20°C、乙溫升 10°C，則甲與乙的比熱比 s甲 : s乙 為？", "opts": ["1 : 1", "1 : 2", "2 : 1", "1 : 4"], "ans": 0, "hard": true, "exp": "H相同：m甲×s甲×ΔT甲 = m乙×s乙×ΔT乙 → 100×s甲×20 = 200×s乙×10 → 2000 s甲 = 2000 s乙，故 1 : 1。"},
    {"q": "【難題】在高山上露營煮水，水不到 100°C 就沸騰了，且米飯不易煮熟，其根本原因為何？", "opts": ["高山氧氣較少", "高山氣壓較低，水的沸點下降", "高山水質比熱變大", "高山重力較小"], "ans": 1, "hard": true, "exp": "液體沸點隨外界氣壓降低而下降，高山氣壓低使水在未達 100°C 即沸騰，故食物不易熟透。"}
,
    {"q": "用最小刻度為 1 mm（0.1 cm）的直尺測量一支鉛筆長度，記錄結果下列何者最正確？", "opts": ["15 cm", "15.4 cm", "15.42 cm", "15.425 cm"], "ans": 2, "exp": "測量值必須包含準確值與「一位估計值」，最小刻度 0.1 cm 應記錄到小數點後第二位。"},
    {"q": "測量 100 張相同白紙的總厚度為 1.20 cm，則平均每張白紙的厚度約為多少 mm？", "opts": ["0.012 mm", "0.12 mm", "1.2 mm", "12 mm"], "ans": 1, "exp": "1.20 cm = 12.0 mm，12.0 ÷ 100 = 0.12 mm（多量幾張求平均可減少測量誤差）。"},
    {"q": "以排水法測量一顆不溶於水的小石頭體積：量筒原本裝水 30.0 mL，放入石頭完全沒入後水面升至 46.5 mL，則石頭體積為？", "opts": ["16.5 cm³", "30.0 cm³", "46.5 cm³", "76.5 cm³"], "ans": 0, "exp": "石頭體積 = 46.5 - 30.0 = 16.5 mL = 16.5 cm³。"},
    {"q": "下列哪一種物質的密度在純物質狀態下通常是固定不變的物理性質（同溫同壓）？", "opts": ["純金塊", "花崗岩", "食鹽水", "空氣與沙的混合物"], "ans": 0, "exp": "純物質具有固定的密度、熔點與沸點；混合物的密度會隨成分比例改變。"},
    {"q": "已知冰的密度約為 0.92 g/cm³，水的密度為 1.0 g/cm³。一塊質量 92 克的冰塊完全熔化成水後，體積會如何變化？", "opts": ["由 100 cm³ 變成 92 cm³（體積變小）", "由 92 cm³ 變成 100 cm³（體積變大）", "維持 100 cm³ 不變", "維持 92 cm³ 不變"], "ans": 0, "exp": "冰體積 = 92/0.92 = 100 cm³；熔化成 92 克水後，水體積 = 92/1.0 = 92 cm³，體積縮小。"},
    {"q": "將一塊密度 2.7 g/cm³ 的均勻鋁塊切掉一半，剩下的半塊鋁密度為何？", "opts": ["1.35 g/cm³", "2.7 g/cm³", "5.4 g/cm³", "0.9 g/cm³"], "ans": 1, "exp": "密度是物質的本質特性，同種純物質無論大小塊，密度皆維持不變。"},
    {"q": "測量液體密度時，若將液體分次倒入量筒並測得（體積 V, 總質量 M），在 M-V 關係圖上畫出的斜直線，其「斜率」代表什麼？", "opts": ["量筒的質量", "液體的密度", "液體的比熱", "大氣壓力"], "ans": 1, "exp": "M = D×V + M₀，直線斜率 ΔM/ΔV 即為液體密度 D，縱軸截距為空量筒質量 M₀。"},
    {"q": "【難題】空量筒質量為 40 g，倒入 20 cm³ 某液體後總質量為 56 g，則該液體的密度為多少 g/cm³？", "opts": ["0.8 g/cm³", "1.2 g/cm³", "2.0 g/cm³", "2.8 g/cm³"], "ans": 0, "hard": true, "exp": "液體質量 = 56 - 40 = 16 g，密度 D = 16 / 20 = 0.8 g/cm³。"},
    {"q": "【難題】甲金屬塊密度 8.0 g/cm³、體積 10 cm³；乙金屬塊密度 2.0 g/cm³、體積 30 cm³。將兩者熔合製成合金（體積不變），則合金密度為？", "opts": ["3.5 g/cm³", "4.0 g/cm³", "5.0 g/cm³", "6.0 g/cm³"], "ans": 0, "hard": true, "exp": "總質量 = 8×10 + 2×30 = 80 + 60 = 140 g；總體積 = 10 + 30 = 40 cm³；合金密度 = 140/40 = 3.5 g/cm³。"},
    {"q": "【難題】使用歸零後的上皿天平測量物體質量時，發現指針偏向右方，應如何調整才能使天平水平？", "opts": ["減少右盤砝碼或將騎碼往左移", "增加右盤砝碼或將騎碼往右移", "調整左方的校準螺絲", "將物體與砝碼對調"], "ans": 0, "hard": true, "exp": "指針偏右代表右盤較重，應減少右盤砝碼或將騎碼向左調（不可在測量中動校準螺絲）。"},
    {"q": "利用「過濾法」分離食鹽與細砂的混合物，主要是利用兩者的哪一種性質差異？", "opts": ["沸點不同", "顆粒大小與對水溶解度不同", "密度不同", "顏色不同"], "ans": 1, "exp": "食鹽可溶於水通過濾紙孔隙成為濾液，細砂不溶於水且顆粒較大，會留在濾紙上成為濾渣。"},
    {"q": "將 20 克食鹽完全溶解在 80 克純水中，所形成食鹽水溶液的重量百分濃度（%）為何？", "opts": ["15%", "20%", "25%", "80%"], "ans": 1, "exp": "重量百分濃度 = 溶質 / (溶質 + 溶劑) × 100% = 20 / (20 + 80) × 100% = 20%。"},
    {"q": "欲將 100 克、20% 的糖水稀釋成 10% 的糖水，需要再加入多少克純水？", "opts": ["50 克", "100 克", "150 克", "200 克"], "ans": 1, "exp": "溶質糖 = 100 × 20% = 20 克；稀釋後溶液總重 = 20 ÷ 10% = 200 克，故需加水 200 - 100 = 100 克。"},
    {"q": "汽水打開瓶蓋後會冒出大量二氧化碳氣泡，主要是因為瓶內發生了什麼變化？", "opts": ["溫度突然降低", "氣體壓力變小，二氧化碳溶解度下降", "水變成水蒸氣", "糖分結晶析出"], "ans": 1, "exp": "氣體在水中的溶解度隨壓力減小而降低、隨溫度升高而降低。"},
    {"q": "20°C 時硝酸鉀的溶解度為 32 g / 100 g 水。在此溫度下將 40 克硝酸鉀加入 100 克水中充分攪拌，最多可溶解多少克？", "opts": ["32 克", "40 克", "68 克", "100 克"], "ans": 0, "exp": "100 克水在 20°C 最多只能溶解 32 克硝酸鉀形成飽和溶液，其餘 8 克會沉澱在杯底。"},
    {"q": "下列哪一種變化屬於「化學變化」？", "opts": ["冰塊熔化成水", "酒精在空氣中揮發", "鐵釘在潮濕空氣中生鏽", "將粉筆折成兩段"], "ans": 2, "exp": "鐵生鏽產生了新物質（氧化鐵），屬於化學變化；其餘皆無新物質生成。"},
    {"q": "將一杯飽和食鹽水在定溫下靜置蒸發掉部分水分後，杯底析出食鹽晶體，則剩餘溶液的濃度會如何？", "opts": ["變濃", "變稀", "維持不變", "變成純水"], "ans": 2, "exp": "定溫下只要仍是飽和溶液，其重量百分濃度皆為定值，不會因水分蒸發而改變。"},
    {"q": "空氣中體積百分比佔最多（約 78%）且化學性質最不活潑的氣體為何？", "opts": ["氧氣", "氮氣", "二氧化碳", "氬氣"], "ans": 1, "exp": "乾燥空氣中氮氣約佔 78%、氧氣約佔 21%、氬氣約 0.9%，氮氣常作為食品包裝填充氣。"},
    {"q": "【難題】將 200 克 10% 的食鹽水與 300 克 20% 的食鹽水均勻混合，混合後的食鹽水濃度為多少%？", "opts": ["14%", "15%", "16%", "18%"], "ans": 2, "hard": true, "exp": "總溶質 = 200×0.1 + 300×0.2 = 20 + 60 = 80 g；總溶液重 = 500 g；濃度 = 80/500 = 16%。"},
    {"q": "【難題】在 60°C 時某飽和硫酸銅溶液重 140 克（已知 60°C 溶解度為 40 g / 100 g 水），若將此溶液降溫至 20°C（溶解度 20 g / 100 g 水），會析出多少克硫酸銅晶體？", "opts": ["10 克", "20 克", "30 克", "40 克"], "ans": 1, "hard": true, "exp": "140 克飽和液含水 100 g、硫酸銅 40 g；降溫至 20°C 最多溶 20 g，故析出 40 - 20 = 20 克。"},
    {"q": "波在介質中傳遞時，會將下列哪一項傳遞出去，而介質本身只在原處來回振動？", "opts": ["質量與介質", "能量與波形", "電子與質子", "密度與體積"], "ans": 1, "exp": "波動傳遞的是能量與波形，介質只在平衡點附近往復振動，不會隨波前進。"},
    {"q": "一列繩波每秒振動 5 次，且相鄰兩波峰之間的距離為 4 公尺，則此繩波的波速為多少 m/s？", "opts": ["0.8 m/s", "1.25 m/s", "9 m/s", "20 m/s"], "ans": 3, "exp": "頻率 f = 5 Hz，波長 λ = 4 m，波速 v = f × λ = 5 × 4 = 20 m/s。"},
    {"q": "某週期波的週期為 0.2 秒，則其振動頻率為多少赫茲（Hz）？", "opts": ["0.2 Hz", "2 Hz", "5 Hz", "10 Hz"], "ans": 2, "exp": "頻率 f 與週期 T 互為倒數：f = 1 / T = 1 / 0.2 = 5 Hz。"},
    {"q": "在無風的 15°C 空氣中（聲速 340 m/s），對著遠處山壁大喊一聲，經過 4 秒後聽到回聲，則人與山壁相距多遠？", "opts": ["340 公尺", "680 公尺", "1360 公尺", "2720 公尺"], "ans": 1, "exp": "聲音來回共走 4 秒，單程距離 d = (340 × 4) / 2 = 680 公尺。"},
    {"q": "聲音的三要素中，「響度（音量大小）」、「音調（高低）」與「音色」分別主要決定於聲波的哪三個物理量？", "opts": ["振幅、頻率、波形", "頻率、振幅、波形", "波形、波速、波長", "波速、振幅、頻率"], "ans": 0, "exp": "響度由振幅決定（分貝 dB）、音調由頻率決定（赫茲 Hz）、音色由波形決定。"},
    {"q": "一般人耳能聽見的聲音頻率範圍大約為何？", "opts": ["0 ～ 100 Hz", "20 ～ 20000 Hz", "20000 Hz 以上", "100 ～ 1000 Hz"], "ans": 1, "exp": "人耳可聽見 20 ～ 20000 Hz 的聲波；超過 20000 Hz 稱為超聲波（超音波）。"},
    {"q": "下列哪一種環境中，聲音的傳播速率最快？", "opts": ["0°C 的空氣", "25°C 的空氣", "25°C 的純水", "25°C 的鋼鐵軌道"], "ans": 3, "exp": "聲速一般大小關係：固體 > 液體 > 氣體，且真空無法傳聲。"},
    {"q": "吉他手調緊同一條琴弦後再撥動，發出的聲音會有什麼變化？", "opts": ["音調變高", "音調變低", "響度一定變大", "聲速變快"], "ans": 0, "exp": "琴弦越緊、越細、越短，振動頻率越高，音調也就越高。"},
    {"q": "【難題】一艘漁船以聲納向海底發射超聲波，經過 3 秒後接收到海底反射的回聲（已知海水中聲速為 1500 m/s），則此處海底深度為多少公尺？", "opts": ["1500 公尺", "2250 公尺", "3000 公尺", "4500 公尺"], "ans": 1, "hard": true, "exp": "深度 d = (v × t) / 2 = (1500 × 3) / 2 = 2250 公尺。"},
    {"q": "【難題】在 25°C 的空氣中（聲速 346 m/s），小華拍手後 0.08 秒聽到前方牆壁傳來的回聲，人耳是否能分辨出這是清楚的回聲？（人耳分辨原聲與回聲至少需間隔 0.1 秒）", "opts": ["可以，因為距離大於 17 公尺", "不可以，兩聲音間隔小於 0.1 秒會混合成較響亮的聲音", "可以，因為聲音在固體反射變快", "不可以，空氣不能傳遞回聲"], "ans": 1, "hard": true, "exp": "時間間隔 0.08 秒小於 0.1 秒，人耳無法區分原聲與回聲，只會感覺聲音變洪亮（迴響效果）。"},
    {"q": "太陽光照射樹葉縫隙，在地面形成許多小圓點亮斑，這是「針孔成像」的原理，其主要依據光的哪一項性質？", "opts": ["光的反射", "光的折射", "光的直進性", "光的色散"], "ans": 2, "exp": "針孔成像證明光在均勻介質中沿直線前進，成倒立實像。"},
    {"q": "當一束光線垂直射向平面鏡表面時，其「入射角」與「反射角」分別為多少度？", "opts": ["入射角 90°、反射角 90°", "入射角 0°、反射角 0°", "入射角 45°、反射角 45°", "不會發生反射"], "ans": 1, "exp": "入射角是入射光與「法線」的夾角；垂直鏡面射入即沿法線方向，故入射角 = 反射角 = 0°。"},
    {"q": "平面鏡所成的像，其性質必定為何？", "opts": ["倒立縮小實像", "正立等大虛像", "正立放大虛像", "倒立放大實像"], "ans": 1, "exp": "平面鏡成像必為正立、左右相反、與物體等大、物距等於像距的虛像。"},
    {"q": "道路轉彎處常設置「凸面鏡」，而汽車車頭燈內部反光罩常使用「凹面鏡」，其目的分別為何？", "opts": ["凸面鏡擴大視野、凹面鏡聚光射出平行光", "凸面鏡放大物體、凹面鏡縮小視野", "兩者皆為了產生實像", "兩者皆利用光的折射"], "ans": 0, "exp": "凸面鏡發散光線可成縮小正立虛像以擴大視野；凹面鏡置光源於焦點可射出平行強光。"},
    {"q": "光線由空氣斜射入水中時，折射光線的偏折方向與光速變化為何？", "opts": ["偏向法線、光速變慢", "偏離法線、光速變快", "偏向法線、光速變快", "不偏折、光速不變"], "ans": 0, "exp": "光進入光密介質（水）時速率變慢，因此折射線會偏向法線。"},
    {"q": "近視眼患者看遠處物體時，影像會落在視網膜的何處？應配戴哪一種鏡片矯正？", "opts": ["視網膜前方；應戴凹透鏡", "視網膜後方；應戴凸透鏡", "視網膜前方；應戴凸透鏡", "視網膜後方；應戴凹透鏡"], "ans": 0, "exp": "近視眼成像在視網膜前方，須配戴具發散光線作用的「凹透鏡」將焦點後移至視網膜上。"},
    {"q": "拿放大鏡（凸透鏡）觀察郵票上的細小文字，為了看到「正立放大的虛像」，郵票必須放在凸透鏡的哪個位置？", "opts": ["焦點以內（物距 < f）", "一倍焦距與兩倍焦距之間", "兩倍焦距以外", "剛好在焦點上"], "ans": 0, "exp": "物體置於凸透鏡一倍焦距內，會在同側形成正立放大虛像，即放大鏡原理。"},
    {"q": "一束白光通過三稜鏡後分散成紅、橙、黃、綠、藍、靛、紫七色光，此現象稱為色散，其原因為何？", "opts": ["不同色光在玻璃中的折射率（光速）不同", "玻璃本身有七種顏料", "光線發生全反射", "三稜鏡吸收了白光"], "ans": 0, "exp": "紅光在玻璃中速率最快、偏折最小；紫光速率最慢、偏折最大，因而色散。"},
    {"q": "【難題】焦距為 15 cm 的凸透鏡，將一燃燒蠟燭置於鏡前 30 cm 處，則紙屏上會出現何種影像？", "opts": ["倒立放大實像", "倒立等大實像", "倒立縮小實像", "正立放大虛像"], "ans": 1, "hard": true, "exp": "物距 p = 30 cm 恰好等於兩倍焦距（2f = 30 cm），故在鏡後 2f 處成倒立等大實像。"},
    {"q": "【難題】在暗室中以「紅光」照射一件原本在白光下呈「藍底白字」的運動服，則我們看到的運動服顏色為何？", "opts": ["黑底紅字", "藍底紅字", "紅底白字", "全黑"], "ans": 0, "hard": true, "exp": "藍色布料只反射藍光、吸收紅光，在紅光下呈黑色；白色字體反射所有色光，故呈現紅色。"},
    {"q": "在寒冷的冬天裡，用手分別觸摸室溫下的木頭桌面與鐵製欄杆，會覺得鐵欄杆特別冰冷，主要原因為何？", "opts": ["鐵欄杆的溫度比木頭低很多", "鐵的導熱性比木頭好，迅速將手部熱量傳走", "木頭自己會發熱", "鐵的比熱比木頭大"], "ans": 1, "exp": "兩者與室溫相同，但金屬熱傳導速率遠大於木頭，手接觸時熱量快速流失而感到冰冷。"},
    {"q": "雙金屬片（複合金屬片）是由膨脹程度不同的銅片與鐵片鉚合而成，常見於自動調溫電器中，已知銅受熱膨脹程度大於鐵，則加熱時雙金屬片會向哪一側彎曲？", "opts": ["向鐵片那一側彎曲", "向銅片那一側彎曲", "保持筆直不彎曲", "立刻斷裂"], "ans": 0, "exp": "銅片伸長較多會在外側，鐵片伸長較少在內側，因此雙金屬片會向鐵片側彎曲。"},
    {"q": "夏天在柏油路上灑水會覺得涼爽，酒精擦在皮膚上也會感到清涼，這是利用液體蒸發時的何種熱現象？", "opts": ["蒸發是放熱過程", "蒸發需要吸收周圍的熱量（吸熱）", "水與酒精發生化學反應", "水分阻隔了太陽輻射"], "ans": 1, "exp": "液體汽化（蒸發）屬於吸熱過程，會帶走周圍空氣或皮膚表面的熱量。"},
    {"q": "在「加熱不同質量純水」的實驗中，用同一穩定熱源加熱 100 克與 200 克初溫相同的水 3 分鐘，何者吸收的熱量較多？", "opts": ["100 克的水", "200 克的水", "兩者吸收的熱量完全相同", "無法判斷"], "ans": 2, "exp": "熱源穩定且加熱時間相同，兩杯水從熱源吸收的總熱量相同（只是 100 克水溫升是 200 克的兩倍）。"},
    {"q": "暖氣機通常放在地面附近、蠟燭火苗向上竄動、煮開水時整鍋水都能變熱，這些現象最主要皆依賴哪種熱傳播？", "opts": ["熱傳導", "熱對流", "熱輻射", "比熱差異"], "ans": 1, "exp": "流體（氣體與液體）受熱膨脹密度變小上升、冷流體下沉，形成熱對流循環。"},
    {"q": "【難題】質量 50 克、初溫 20°C 的某金屬塊，吸收 450 卡熱量後溫度上升至 120°C，則此金屬的比熱為多少 cal/(g·°C)？", "opts": ["0.09", "0.18", "0.45", "0.90"], "ans": 0, "hard": true, "exp": "由 H = m × s × ΔT，450 = 50 × s × (120 - 20) = 5000 s，解得 s = 450 / 5000 = 0.09 cal/(g·°C)。"},
    {"q": "【難題】某液體比熱為 0.5 cal/(g·°C)，質量 200 克，初溫為 30°C。若提供 4000 卡熱量給該液體（假設無狀態變化與熱散失），其末溫為多少 °C？", "opts": ["40°C", "50°C", "60°C", "70°C"], "ans": 3, "hard": true, "exp": "ΔT = H / (m × s) = 4000 / (200 × 0.5) = 4000 / 100 = 40°C；末溫 = 30 + 40 = 70°C。"},
    {"q": "【難題】用相同熱源加熱質量相等的甲、乙兩固體，溫度對加熱時間圖顯示：甲在 60°C 時有水平線段（熔化）、乙在 80°C 時有水平線段，且加熱前 2 分鐘甲升溫較快。下列推論何者正確？", "opts": ["甲的熔點較高，且固態比熱較大", "甲的熔點較低（60°C），且固態比熱較小", "乙的熔點較低，且液態比熱較小", "兩者一定是同一種物質"], "ans": 1, "hard": true, "exp": "水平線段代表狀態變化溫度（熔點），故甲熔點 60°C < 乙 80°C；吸熱相同時甲升溫較快，故甲固態比熱較小。"}
  ]},
  '8-2': { label: '國二下（理化）', qs: [
    { q:'密閉系統中化學反應前後，反應物總質量必等於生成物總質量，稱為？', opts:['定比定律','質量守恆定律','能量守恆定律','慣性定律'], ans:1, exp:'化學反應僅原子重新排列，故總質量守恆。' },
    { q:'1 莫耳 (mole) 的任何物質所含的粒子數約為多少個？', opts:['6 × 10²³','6 × 10²⁰','3 × 10⁸','9.8 × 10¹⁰'], ans:0, exp:'亞佛加厥數約 6.02 × 10²³，為 1 莫耳所含粒子數。' },
    { q:'鎂帶燃燒產生白色氧化鎂的反應中，鎂發生了什麼反應？', opts:['還原反應','氧化反應','中和反應','分解反應'], ans:1, exp:'物質與氧結合稱為氧化反應。' },
    { q:'25℃ 時，下列哪一個 pH 值代表該水溶液呈「酸性」？', opts:['pH = 3','pH = 7','pH = 9','pH = 12'], ans:0, exp:'25℃ 時 pH < 7 為酸性，pH = 7 為中性，pH > 7 為鹼性。' },
    { q:'酸與鹼混合反應生成鹽類與水的化學過程稱為？', opts:['酯化反應','酸鹼中和','皂化反應','氧化還原'], ans:1, exp:'酸的 H⁺ 與鹼的 OH⁻ 結合生成水並放熱，稱為酸鹼中和。' },
    { q:'下列哪一項做法「無法」加快大理石與稀鹽酸的反應速率？', opts:['把大理石磨成粉','提高鹽酸濃度','加熱反應容器','降低反應溫度'], ans:3, exp:'降低溫度會減緩粒子碰撞頻率，使反應變慢。' },
    { q:'小蘇打水溶液呈弱鹼性，滴入無色酚酞指示劑後會呈現什麼顏色？', opts:['無色','紅色（粉紅）','藍色','黃色'], ans:1, exp:'酚酞在鹼性溶液中呈紅色，酸中性呈無色。' },
    { q:'有機化合物的分子結構中，必定含有哪一種元素？', opts:['氮 (N)','碳 (C)','硫 (S)','氯 (Cl)'], ans:1, exp:'有機化合物皆含碳元素（少數如 CO、CO₂、碳酸鹽除外）。' },
    { q:'潛水艇下潛越深承受水壓越大，是因為液體壓力與什麼成正比？', opts:['液體深度與液體密度','容器底部面積','潛水艇重量','海面風速'], ans:0, exp:'靜止液體壓力 P = h × d，與深度和密度成正比。' },
    { q:'阿基米德原理指出，物體浸在液體中所受的浮力大小等於？', opts:['物體本身重量','所排開的液體重量','液體總重量','物體體積'], ans:1, exp:'浮力大小等於物體排開同體積液體的重量。' }
,
    { q:'雙氧水（過氧化氫）中加入二氧化錳可迅速產生氧氣，二氧化錳在此反應中扮演什麼角色？', opts:['反應物','生成物','催化劑','溶劑'], ans:2, exp:'二氧化錳作為催化劑加快雙氧水分解速率，本身質量與性質在反應前後不變。' },
    { q:'將氯化鈣與碳酸鈉水溶液混合後產生白色碳酸鈣沉澱，反應前後在密閉容器中總質量會？', opts:['變重','變輕','保持不變','無法判斷'], ans:2, exp:'依據質量守恆定律，密閉系統內反應前後總質量恆相等。' },
    { q:'下列哪一種物質的水溶液可以導電，屬於「電解質」？', opts:['蔗糖','酒精','食鹽（氯化鈉）','純水'], ans:2, exp:'食鹽溶於水會解離出 Na⁺ 與 Cl⁻ 離子而導電，屬於電解質；蔗糖與酒精為非電解質。' },
    { q:'我們日常生活中使用的塑膠袋（聚乙烯 PE）屬於哪一種化合物？', opts:['無機鹽類','合成聚合物（鏈狀）','金屬合金','單質'], ans:1, exp:'聚乙烯是由大量乙烯單體聚合而成的合成鏈狀有機聚合物。' },
    { q:'【難題】平衡化學反應式：a Fe + b O₂ → c Fe₂O₃，當係數為最簡整數比時，a + b + c 等於多少？', opts:['6','7','9','11'], ans:2, hard:true, exp:'平衡式為 4 Fe + 3 O₂ → 2 Fe₂O₃，故 a + b + c = 4 + 3 + 2 = 9。' },
    { q:'【難題】已知碳(C)原子量為 12、氧(O)原子量為 16，則 88 公克的二氧化碳 (CO₂) 相當於幾莫耳？', opts:['1 莫耳','2 莫耳','3 莫耳','4 莫耳'], ans:1, hard:true, exp:'CO₂ 分子量 = 12 + 16×2 = 44 g/mol，88 ÷ 44 = 2 莫耳。' },
    { q:'【難題】在 25℃ 下，將 pH = 2 的鹽酸水溶液稀釋為原體積的 100 倍後，其 pH 值會變為多少？', opts:['pH = 0','pH = 4','pH = 7','pH = 9'], ans:1, hard:true, exp:'氫離子濃度降為原來的 1/100（10⁻²倍），故 pH 值增加 2，由 2 變為 4。' },
    { q:'【難題】在氧化還原反應 2CuO + C → 2Cu + CO₂ 中，何者是「還原劑」？', opts:['CuO','C','Cu','CO₂'], ans:1, hard:true, exp:'碳(C)奪取氧化銅的氧而被氧化，使氧化銅還原為銅，故 C 是還原劑。' },
    { q:'【難題】一木塊密度為 0.6 g/cm³、體積為 100 cm³，輕輕放入純水中平衡時，木塊「沒入水中」的體積為多少 cm³？', opts:['40 cm³','60 cm³','100 cm³','160 cm³'], ans:1, hard:true, exp:'浮體浮力等於物重：V沒 × 1 = 100 × 0.6，故 V沒 = 60 cm³。' },
    { q:'【難題】乙酸與乙醇在濃硫酸催化加熱下會生成具水果香味的乙酸乙酯與水，此反應稱為？', opts:['皂化反應','酯化反應','中和反應','乾餾反應'], ans:1, hard:true, exp:'有機酸與醇類反應生成酯類與水的過程稱為酯化反應。' }
  ]},
  '9-1': { label: '國三上（理化・地科）', qs: [
    { q:'物體所受合力為零時，靜者恆靜、動者恆作等速度直線運動，這是牛頓第幾定律？', opts:['第一運動定律','第二運動定律','第三運動定律','萬有引力定律'], ans:0, exp:'牛頓第一運動定律又稱慣性定律。' },
    { q:'質量 2 公斤的木塊受 10 牛頓水平淨力推動，加速度為多少 m/s²？', opts:['0.2','5','12','20'], ans:1, exp:'由 F = ma，a = 10 / 2 = 5 m/s²。' },
    { q:'質量 2 公斤的球以 4 m/s 滾動，其動能為多少焦耳 (J)？', opts:['8 J','16 J','32 J','4 J'], ans:1, exp:'動能 Ek = ½mv² = ½ × 2 × 16 = 16 焦耳。' },
    { q:'槓桿操作中，當「施力臂大於抗力臂」時，該槓桿屬於？', opts:['省力費時','費力省時','不省力不費力','只改變方向'], ans:0, exp:'施力臂較長時施力較小，為省力費時槓桿。' },
    { q:'歐姆定律描述電壓(V)、電流(I)與電阻(R)的關係式為何？', opts:['V = I × R','V = I / R','I = V × R','R = V × I'], ans:0, exp:'歐姆定律為 V = I × R。' },
    { q:'將兩個 6 歐姆的電阻「並聯」後，其總電阻為多少歐姆？', opts:['12 歐姆','6 歐姆','3 歐姆','1 歐姆'], ans:2, exp:'1/R總 = 1/6 + 1/6 = 2/6，故 R總 = 3 歐姆。' },
    { q:'下列哪一種岩石屬於由岩漿冷卻凝固而成的「火成岩」？', opts:['大理岩','石灰岩','花岡岩','頁岩'], ans:2, exp:'花岡岩與玄武岩為常見火成岩。' },
    { q:'台灣島主要位於哪兩個板塊的聚合交界處？', opts:['太平洋與北美板塊','歐亞與菲律賓海板塊','印澳與南極板塊','歐亞與非洲板塊'], ans:1, exp:'台灣位於歐亞板塊與菲律賓海板塊碰撞帶上。' },
    { q:'用來表示地震「釋放總能量大小」，全台僅有一個數值的指標是？', opts:['地震震度','地震規模','震源深度','地殼厚度'], ans:1, exp:'地震規模代表釋放總能量，單次地震僅有一個規模值。' },
    { q:'造成地球四季變化的最主要原因為何？', opts:['地球與太陽距離遠近','自轉軸傾斜 23.5° 並繞日公轉','月球引力變化','太陽黑子活動'], ans:1, exp:'地軸傾斜 23.5° 並公轉，使太陽直射點在回歸線間移動。' }
,
    { q:'物體由高處自由落下（忽略空氣阻力），其重力加速度 g 約為 9.8 m/s²，這是屬於哪一種運動？', opts:['等速度運動','等加速度運動','圓周運動','靜止狀態'], ans:1, exp:'自由落體只受固定重力作用，加速度恆定向下，為等加速度直線運動。' },
    { q:'人用手推牆壁時，牆壁也會對人施予一個大小相等、方向相反的反作用力，這是牛頓第幾運動定律？', opts:['第一運動定律','第二運動定律','第三運動定律','萬有引力定律'], ans:2, exp:'牛頓第三運動定律（作用力與反作用力定律）。' },
    { q:'用 20 牛頓的水平推力推動箱子沿施力方向移動 5 公尺，則推力對箱子作功多少焦耳 (J)？', opts:['4 J','25 J','100 J','200 J'], ans:2, exp:'功 W = F × S = 20 × 5 = 100 焦耳。' },
    { q:'河流下游出海口附近流速減慢，搬運能力降低，因此最主要發生的地質作用是？', opts:['侵蝕作用','沉積作用','風化作用','火山噴發'], ans:1, exp:'流速減緩使泥沙堆積形成三角洲或沖積平原，屬於沉積作用。' },
    { q:'【難題】一物體自靜止開始作等加速度運動，加速度為 4 m/s²，經過 5 秒後所移動的位移為多少公尺？', opts:['20 公尺','50 公尺','100 公尺','10 公尺'], ans:1, hard:true, exp:'位移 S = v₀t + ½at² = 0 + ½ × 4 × 5² = 50 公尺。' },
    { q:'【難題】質量 5 公斤的物體由離地 10 公尺高處自由落下（g = 10 m/s²，不計阻力），著地瞬間的動能為多少焦耳？', opts:['50 J','250 J','500 J','1000 J'], ans:2, hard:true, exp:'力學能守恆：著地動能 = 原重力位能 mgh = 5 × 10 × 10 = 500 焦耳。' },
    { q:'【難題】某電阻兩端接 12V 電池時流過 3A 電流，若改接 24V 電池（符合歐姆定律），則流過電流為多少安培？', opts:['1.5 A','3 A','6 A','12 A'], ans:2, hard:true, exp:'電阻 R = 12/3 = 4Ω，改接 24V 時電流 I = 24/4 = 6 A。' },
    { q:'【難題】三個 6Ω 電阻中，先將兩個並聯後再與第三個串聯，其總等效電阻為多少歐姆？', opts:['3 Ω','9 Ω','12 Ω','18 Ω'], ans:1, hard:true, exp:'兩個 6Ω 並聯為 3Ω，再與第三個 6Ω 串聯得 3 + 6 = 9 Ω。' },
    { q:'【難題】地層剖面中，若發現玄武岩脈侵入頁岩層與砂岩層，且斷層又切穿該玄武岩脈，則何者形成時間「最晚」？', opts:['頁岩層','砂岩層','玄武岩脈','斷層'], ans:3, hard:true, exp:'依據截切定律，切穿其他岩層或岩脈的地質事件（斷層）發生時間最晚。' },
    { q:'【難題】當北半球正值「夏至」（約 6 月 21 日）時，太陽正午直射地球哪一條緯線？', opts:['赤道','北回歸線（北緯 23.5°）','南回歸線（南緯 23.5°）','北極圈'], ans:1, hard:true, exp:'夏至時太陽直射北回歸線，台灣正午日照角度最高、晝最長夜最短。' }
  ]},
  '9-2': { label: '國三下（理化・地科）', qs: [
    { q:'通電長直導線周圍會產生磁場，判斷磁場方向應使用？', opts:['安培右手定則','歐姆定律','帕斯卡原理','虎克定律'], ans:0, exp:'大拇指指電流方向，四指彎曲方向即為磁場方向。' },
    { q:'發電機將力學能轉換為電能，其運作核心物理原理是？', opts:['靜電感應','電磁感應','熱脹冷縮','光電效應'], ans:1, exp:'法拉第電磁感應：磁場變化使線圈產生感應電流。' },
    { q:'一台標示「110V、550W」的電器正常使用時，流經電流為多少安培？', opts:['0.2 A','5 A','10 A','55 A'], ans:1, exp:'P = IV，故 I = 550 / 110 = 5 安培。' },
    { q:'台灣家庭插座的多個電器同時使用時，彼此採用哪種連接方式？', opts:['串聯','並聯','短路','斷路'], ans:1, exp:'家用電器皆採並聯，確保各獲得 110V 且獨立開關。' },
    { q:'在北半球，地面「高氣壓」中心附近的空氣流動方向為何？', opts:['順時針向外流出','逆時針向內流入','順時針向內流入','逆時針向外流出'], ans:0, exp:'北半球高氣壓地面氣流呈順時針向外輻散。' },
    { q:'台灣冬季主要受大陸冷高壓影響，盛行什麼方向的季風？', opts:['西南季風','東北季風','東南季風','西北季風'], ans:1, exp:'台灣冬季盛行東北季風，夏季盛行西南季風。' },
    { q:'大氣層分層中，雲、雨、颱風等幾乎所有天氣現象發生在哪一層？', opts:['平流層','對流層','中氣層','增溫層'], ans:1, exp:'對流層集中大部分水氣，對流旺盛，是天氣變化主區域。' },
    { q:'下列哪一種氣體是人類活動排放、導致全球暖化最主要的溫室氣體？', opts:['氮氣 (N₂)','氧氣 (O₂)','二氧化碳 (CO₂)','氬氣 (Ar)'], ans:2, exp:'二氧化碳吸收長波輻射，是全球暖化最主要溫室氣體。' },
    { q:'發生「日食」時，太陽、地球與月球三者的相對位置為何？', opts:['月球在太陽與地球之間','地球在太陽與月球之間','太陽在地球與月球之間','三者呈 90 度'], ans:0, exp:'農曆初一月球運行至太陽與地球之間遮擋陽光，形成日食。' },
    { q:'海洋漲潮與退潮的「潮汐現象」，主要受哪兩個天體引力影響？', opts:['月球與太陽','火星與金星','木星與土星','北極星與織女星'], ans:0, exp:'潮汐主要由月球引力主導，太陽引力次之。' }
,
    { q:'將一條形磁鐵從中間折斷成兩半，每一半會變成什麼狀態？', opts:['一半只有N極、一半只有S極','兩半都完全失去磁性','每一半都同時具有N極與S極','只有原本N極那半有磁性'], ans:2, exp:'磁極永遠成對存在，沒有單獨存在的磁單極。' },
    { q:'電風扇與電動車馬達是將電能轉換為力學能，其運作主要利用什麼效應？', opts:['電流的熱效應','載流導線在磁場中受力','靜電感應','光的折射'], ans:1, exp:'電動機（馬達）利用通電線圈在磁場中受磁力轉動的原理。' },
    { q:'台灣梅雨季（約五、六月）常連續降雨多日，主要是受哪一種鋒面滯留台灣上空影響？', opts:['冷鋒','暖鋒','滯留鋒','囚錮鋒'], ans:2, exp:'冷暖氣團勢力相當僵持不下形成滯留鋒，為台灣帶來梅雨。' },
    { q:'從台灣觀看滿月（農曆十五），此時太陽、地球、月球三者的相對位置為何？', opts:['地球在太陽與月球之間','月球在太陽與地球之間','太陽在地球與月球之間','三者呈直角'], ans:0, exp:'滿月（望）時地球位於太陽與月球之間，我們看見月球完整受光面。' },
    { q:'【難題】一台 1000W 的吹風機每天使用 30 分鐘，連續使用 30 天，總共消耗多少「度」電（1度 = 1 kW·h）？', opts:['15 度','30 度','45 度','150 度'], ans:0, hard:true, exp:'功率 1000W = 1 kW，每天 0.5 小時 × 30 天 = 15 小時，故耗電 1 × 15 = 15 度。' },
    { q:'【難題】兩個標示「110V、60W」與「110V、100W」的鎢絲燈泡，何者的「電阻」較大？', opts:['60W 燈泡電阻較大','100W 燈泡電阻較大','兩者電阻相等','無法比較'], ans:0, hard:true, exp:'由 P = V² / R 可得 R = V² / P，同電壓下功率越小者電阻越大。' },
    { q:'【難題】使用右手開掌定則判斷載流導線在磁場中受力方向：若電流向東、磁場向北，則導線所受磁力方向為何？', opts:['向西','向南','垂直向上','垂直向下'], ans:2, hard:true, exp:'右手大拇指指東（電流）、四指指北（磁場），掌心朝上，故磁力垂直向上。' },
    { q:'【難題】北半球颱風（熱帶氣旋）屬於強烈低氣壓系統，其地面附近空氣的旋轉與流動方向為？', opts:['順時針向外流出','逆時針向內流入','順時針向內流入','逆時針向外流出'], ans:1, hard:true, exp:'北半球低氣壓中心氣流呈逆時針向內輻合並上升，帶來強風豪雨。' },
    { q:'【難題】「聖嬰現象」發生時，赤道東太平洋（祕魯沿岸）的海水表面溫度與降雨會如何變化？', opts:['海溫異常偏高、降雨增加','海溫異常偏低、發生乾旱','海溫不變、洋流停止','海水結冰'], ans:0, hard:true, exp:'聖嬰年東風減弱，暖水回流東太平洋，導致祕魯沿岸海溫升高、降雨大增。' },
    { q:'【難題】關於「日全食」與「月全食」發生時的農曆日期，下列配對何者正確？', opts:['日全食在初一、月全食在十五','日全食在十五、月全食在初一','兩者都在初一','兩者都在初八'], ans:0, hard:true, exp:'日食必發生在農曆初一（朔），月食必發生在農曆十五（望）。' }
  ]},
  'e5-math': { label: '小五數學（整數四則與分配律）', qs: [
    {"q": "計算：120 - 15 × 6 ＝？", "opts": ["30", "630", "40", "20"], "ans": 0, "exp": "先乘除後加減：15 × 6 = 90，再算 120 - 90 = 30。"},
    {"q": "計算：48 + 36 ÷ 4 ＝？", "opts": ["57", "21", "54", "60"], "ans": 0, "exp": "先算除法 36 ÷ 4 = 9，再算 48 + 9 = 57。"},
    {"q": "計算：(85 - 25) × 4 ＝？", "opts": ["15", "220", "240", "260"], "ans": 2, "exp": "先算括號內 85 - 25 = 60，再算 60 × 4 = 240。"},
    {"q": "計算：240 ÷ (12 - 4) + 18 ＝？", "opts": ["34", "42", "58", "48"], "ans": 3, "exp": "先算括號 12 - 4 = 8，240 ÷ 8 = 30，再加 18 得 48。"},
    {"q": "計算：72 ÷ 8 × 3 ＝？", "opts": ["3", "18", "36", "27"], "ans": 3, "exp": "同級運算由左而右：72 ÷ 8 = 9，9 × 3 = 27。"},
    {"q": "計算：150 - 40 + 25 ＝？", "opts": ["85", "115", "135", "145"], "ans": 2, "exp": "加減同級由左而右：150 - 40 = 110，110 + 25 = 135。"},
    {"q": "計算：18 × 5 - 36 ÷ 6 ＝？", "opts": ["78", "84", "86", "9"], "ans": 1, "exp": "先算乘除：18 × 5 = 90、36 ÷ 6 = 6，90 - 6 = 84。"},
    {"q": "計算：(32 + 18) ÷ (15 - 10) ＝？", "opts": ["5", "15", "25", "10"], "ans": 3, "exp": "括號分別算：50 ÷ 5 = 10。"},
    {"q": "計算：300 - (45 + 35) × 3 ＝？", "opts": ["60", "50", "70", "660"], "ans": 0, "exp": "先算括號 45 + 35 = 80，再乘 3 得 240，300 - 240 = 60。"},
    {"q": "計算：96 ÷ 6 + 14 × 3 ＝？", "opts": ["54", "62", "90", "58"], "ans": 3, "exp": "先乘除：96 ÷ 6 = 16、14 × 3 = 42，16 + 42 = 58。"},
    {"q": "計算：4 × (25 + 15) - 60 ＝？", "opts": ["100", "80", "120", "140"], "ans": 0, "exp": "先算括號 25 + 15 = 40，4 × 40 = 160，160 - 60 = 100。"},
    {"q": "計算：500 - 25 × (18 - 10) ＝？", "opts": ["250", "300", "350", "3800"], "ans": 1, "exp": "先算括號 18 - 10 = 8，25 × 8 = 200，500 - 200 = 300。"},
    {"q": "運用連減性質巧算：500 - 137 - 63 ＝？", "opts": ["200", "300", "310", "426"], "ans": 1, "exp": "連減兩數等於減去兩數之和：500 - (137 + 63) = 500 - 200 = 300。"},
    {"q": "運用連減性質巧算：842 - 158 - 42 ＝？", "opts": ["632", "652", "642", "726"], "ans": 2, "exp": "842 - (158 + 42) = 842 - 200 = 642。"},
    {"q": "運用連減性質巧算：1000 - 264 - 236 ＝？", "opts": ["500", "400", "490", "510"], "ans": 0, "exp": "1000 - (264 + 236) = 1000 - 500 = 500。"},
    {"q": "下列哪一個算式的結果與「650 - 128 - 72」完全相同？", "opts": ["650 - (128 - 72)", "650 - (128 + 72)", "(650 - 128) + 72", "650 + 128 - 72"], "ans": 1, "exp": "連減性質：a - b - c = a - (b + c)。"},
    {"q": "運用連除性質巧算：720 ÷ 8 ÷ 9 ＝？", "opts": ["8", "12", "81", "10"], "ans": 3, "exp": "連除兩數等於除以兩數之積：720 ÷ (8 × 9) = 720 ÷ 72 = 10。"},
    {"q": "運用連除性質巧算：450 ÷ 5 ÷ 9 ＝？", "opts": ["10", "5", "15", "45"], "ans": 0, "exp": "450 ÷ (5 × 9) = 450 ÷ 45 = 10。"},
    {"q": "運用連除性質巧算：600 ÷ 25 ÷ 4 ＝？", "opts": ["4", "12", "6", "24"], "ans": 2, "exp": "600 ÷ (25 × 4) = 600 ÷ 100 = 6。"},
    {"q": "下列哪一個算式的結果與「360 ÷ (6 × 5)」相同？", "opts": ["360 ÷ 6 × 5", "360 × 6 ÷ 5", "360 ÷ 6 + 5", "360 ÷ 6 ÷ 5"], "ans": 3, "exp": "連除性質：a ÷ (b × c) = a ÷ b ÷ c。"},
    {"q": "運用乘法結合律巧算：25 × 37 × 4 ＝？", "opts": ["370", "1480", "3700", "37000"], "ans": 2, "exp": "先算 25 × 4 = 100，再乘 37 得 3700。"},
    {"q": "運用乘法結合律巧算：125 × 19 × 8 ＝？", "opts": ["1900", "15200", "190000", "19000"], "ans": 3, "exp": "先算 125 × 8 = 1000，再乘 19 得 19000。"},
    {"q": "運用巧算：50 × 29 × 2 ＝？", "opts": ["290", "2800", "5800", "2900"], "ans": 3, "exp": "先算 50 × 2 = 100，100 × 29 = 2900。"},
    {"q": "運用巧算：25 × 16 ＝？（提示：將 16 拆成 4 × 4）", "opts": ["400", "300", "360", "450"], "ans": 0, "exp": "25 × (4 × 4) = (25 × 4) × 4 = 100 × 4 = 400。"},
    {"q": "運用巧算：125 × 24 ＝？（提示：將 24 拆成 8 × 3）", "opts": ["2400", "2800", "3000", "3600"], "ans": 2, "exp": "125 × (8 × 3) = (125 × 8) × 3 = 1000 × 3 = 3000。"},
    {"q": "運用巧算：5 × 47 × 20 ＝？", "opts": ["470", "4600", "9400", "4700"], "ans": 3, "exp": "先算 5 × 20 = 100，100 × 47 = 4700。"},
    {"q": "運用分配律巧算：38 × 64 + 62 × 64 ＝？", "opts": ["640", "6400", "6200", "6600"], "ans": 1, "exp": "提出公因數 64：(38 + 62) × 64 = 100 × 64 = 6400。"},
    {"q": "運用分配律巧算：45 × 73 + 55 × 73 ＝？", "opts": ["730", "7300", "7200", "7500"], "ans": 1, "exp": "(45 + 55) × 73 = 100 × 73 = 7300。"},
    {"q": "運用分配律巧算：135 × 24 - 35 × 24 ＝？", "opts": ["240", "2400", "2200", "2600"], "ans": 1, "exp": "(135 - 35) × 24 = 100 × 24 = 2400。"},
    {"q": "運用分配律巧算：187 × 32 - 87 × 32 ＝？", "opts": ["320", "3200", "3100", "3400"], "ans": 1, "exp": "(187 - 87) × 32 = 100 × 32 = 3200。"},
    {"q": "下列哪一個算式正確套用了「乘法對加法的分配律」於 25 × (40 + 4)？", "opts": ["25 × 40 + 4", "25 + 40 × 4", "25 × 40 + 25 × 4", "25 × 40 × 4"], "ans": 2, "exp": "乘法分配律：a × (b + c) = a × b + a × c。"},
    {"q": "運用分配律計算：25 × (40 + 4) ＝？", "opts": ["1100", "1004", "1040", "1200"], "ans": 0, "exp": "25 × 40 + 25 × 4 = 1000 + 100 = 1100。"},
    {"q": "運用分配律計算：125 × (80 + 8) ＝？", "opts": ["10008", "11000", "10800", "12000"], "ans": 1, "exp": "125 × 80 + 125 × 8 = 10000 + 1000 = 11000。"},
    {"q": "運用分配律巧算：99 × 45 + 45 ＝？", "opts": ["4455", "4545", "4590", "4500"], "ans": 3, "exp": "將單獨的 45 看成 1 × 45：(99 + 1) × 45 = 100 × 45 = 4500。"},
    {"q": "運用分配律巧算：101 × 36 - 36 ＝？", "opts": ["3564", "3600", "3636", "3700"], "ans": 1, "exp": "(101 - 1) × 36 = 100 × 36 = 3600。"},
    {"q": "運用分配律巧算：102 × 35 ＝？（提示：拆成 (100 + 2) × 35）", "opts": ["3570", "3502", "3535", "3640"], "ans": 0, "exp": "100 × 35 + 2 × 35 = 3500 + 70 = 3570。"},
    {"q": "運用分配律巧算：99 × 78 ＝？（提示：拆成 (100 - 1) × 78）", "opts": ["7702", "7799", "7722", "7878"], "ans": 2, "exp": "100 × 78 - 1 × 78 = 7800 - 78 = 7722。"},
    {"q": "運用除法分配律巧算：420 ÷ 7 + 280 ÷ 7 ＝？", "opts": ["90", "100", "110", "140"], "ans": 1, "exp": "同除數可先相加再除：(420 + 280) ÷ 7 = 700 ÷ 7 = 100。"},
    {"q": "【難題】運用分配律巧算：998 × 25 ＝？", "opts": ["24900", "24950", "24975", "25050"], "ans": 1, "exp": "(1000 - 2) × 25 = 25000 - 50 = 24950。", "hard": true},
    {"q": "【難題】運用分配律巧算：1004 × 25 ＝？", "opts": ["25100", "25004", "25040", "25200"], "ans": 0, "exp": "(1000 + 4) × 25 = 25000 + 100 = 25100。", "hard": true},
    {"q": "【難題】運用分配律巧算：76 × 99 + 76 ＝？", "opts": ["7524", "7676", "7700", "7600"], "ans": 3, "exp": "76 × (99 + 1) = 76 × 100 = 7600。", "hard": true},
    {"q": "【難題】運用分配律巧算：36 × 48 + 36 × 53 - 36 ＝？", "opts": ["3564", "3636", "3600", "3672"], "ans": 2, "exp": "提出 36：36 × (48 + 53 - 1) = 36 × 100 = 3600。", "hard": true},
    {"q": "【難題】運用分配律巧算：840 ÷ 12 - 240 ÷ 12 ＝？", "opts": ["50", "40", "60", "90"], "ans": 0, "exp": "同除數可先相減再除：(840 - 240) ÷ 12 = 600 ÷ 12 = 50。", "hard": true},
    {"q": "【難題】小宇買了 6 枝 28 元的原子筆和 6 本 72 元的筆記本，一共要付多少元？", "opts": ["540", "580", "660", "600"], "ans": 3, "exp": "用分配律併式：6 × (28 + 72) = 6 × 100 = 600 元。", "hard": true},
    {"q": "【難題】水果店有紅蘋果 14 箱、青蘋果 6 箱，每箱都有 35 顆，紅蘋果比青蘋果多幾顆？", "opts": ["245", "280", "315", "700"], "ans": 1, "exp": "用分配律併式：(14 - 6) × 35 = 8 × 35 = 280 顆。", "hard": true},
    {"q": "【難題】下列哪一個算式「不等於」360 ÷ (12 + 8)？", "opts": ["360 ÷ 20", "18", "360 ÷ 12 + 360 ÷ 8", "360 ÷ 4 ÷ 5"], "ans": 2, "exp": "注意陷阱！除法「沒有」對除數的分配律，360 ÷ 12 + 360 ÷ 8 = 30 + 45 = 75 ≠ 18。", "hard": true},
    {"q": "【難題】計算：64 × 125 ＝？（提示：拆解 64 = 8 × 8）", "opts": ["6400", "7500", "8000", "8800"], "ans": 2, "exp": "8 × (8 × 125) = 8 × 1000 = 8000。", "hard": true},
    {"q": "【難題】運用分配律巧算：27 × 45 + 27 × 55 ＝？", "opts": ["2600", "2750", "2800", "2700"], "ans": 3, "exp": "27 × (45 + 55) = 27 × 100 = 2700。", "hard": true},
    {"q": "【難題】運用分配律巧算：199 × 50 ＝？", "opts": ["9950", "9900", "9995", "10050"], "ans": 0, "exp": "(200 - 1) × 50 = 10000 - 50 = 9950。", "hard": true},
    {"q": "【難題】計算：[ 480 - (120 + 60) × 2 ] ÷ 6 ＝？", "opts": ["15", "20", "25", "30"], "ans": 1, "exp": "先算小括號 120+60=180，乘 2 得 360，480-360=120，120 ÷ 6 = 20。", "hard": true},
    {"q": "【難題】五年甲班有 28 人、五年乙班有 32 人，校外教學每人收費 250 元，兩班共收多少元？", "opts": ["14000", "15000", "14500", "16000"], "ans": 1, "exp": "(28 + 32) × 250 = 60 × 250 = 15000 元。", "hard": true},
    {"q": "【難題】運用巧算：45 × 18 + 55 × 18 - 180 ＝？", "opts": ["1520", "1680", "1720", "1620"], "ans": 3, "exp": "(45 + 55) × 18 - 180 = 1800 - 180 = 1620。", "hard": true}
  ]},
  'h-chi': { label: '高中國文（古文十五篇）', qs: [{"q": "比較《左傳》〈燭之武退秦師〉與〈曹劌論戰〉兩篇敘事與人物形象，下列敘述最正確的是：", "opts": ["燭之武與曹劌皆因平時備受國君重用，故在國家危難之際主動請纓上陣", "兩篇皆採「詳於謀略對話、略於戰爭場面」的筆法，凸顯人物的政治與軍事洞見", "鄭伯以「微夫人之力不及此」安撫燭之武，魯莊公則以「必以情」折服曹劌", "燭之武憑藉道德仁義說服秦穆公撤軍，曹劌則以「神弗福也」勸阻魯莊公出兵"], "ans": 1, "exp": "(A)錯誤，燭之武曾因壯年未受重用而發牢騷，且係佚之狐推薦、鄭伯親求才出使，並非主動請纓；曹劌則是平民主動求見。(B)正確，《左傳》擅長剪裁，〈燭之武退秦師〉著重遊說辭令，〈曹劌論戰〉著重戰前問答與戰後論述，對實際交兵皆一筆帶過。(C)錯誤，「微夫人之力不及此」是晉文公對子犯所說的話，非鄭伯對燭之武所言。(D)錯誤，燭之武說服秦穆公是從秦國「利害得失」切入（闕秦以利晉），並非訴諸道德仁義；曹劌聽完魯莊公「小大之獄，必以情」後即肯定「可以一戰」，並未勸阻出兵。", "hard": true, "core": "〈燭之武退秦師〉", "src": "《左傳・曹劌論戰》（收錄於《古文觀止》）", "passage": "十年春，齊師伐我，公將戰，曹劌請見。其鄉人曰：「肉食者謀之，又何間焉？」劌曰：「肉食者鄙，未能遠謀。」乃入見，問：「何以戰。」公曰：「衣食所安，弗敢專也，必以分人。」對曰：「小惠未徧，民弗從也。」公曰：「犧牲玉帛，弗敢加也，必以信。」對曰：「小信未孚，神弗福也。」公曰：「小大之獄，雖不能察，必以情。」對曰：「忠之屬也，可以一戰。戰則請從。」公與之乘，戰於長勺。公將鼓之。劌曰：「未可。」齊人三鼓，劌曰：「可矣。」齊師敗績。公將馳之。劌曰：「未可。」下視其轍，登軾而望之，曰：「可矣。」遂逐齊師。既克，公問其故。對曰：「夫戰，勇氣也。一鼓作氣，再而衰，三而竭。彼竭我盈，故克之。夫大國，難測也，懼有伏焉。吾視其轍亂，望其旗靡，故逐之。」"}, {"q": "關於〈燭之武退秦師〉與〈鄒忌諷齊王納諫〉兩文中的「勸說策略」，下列比較最恰當的是：", "opts": ["燭之武採「以家喻國」的設喻技巧，鄒忌則採「挑撥離間」的縱橫策略", "兩者皆刻意隱藏自身真實意圖，待對方主動發問後才順勢道出結論", "燭之武立足對方利益步步進逼，鄒忌則以切身生活經驗類推國政，委婉諷諫", "秦穆公與齊威王皆因顧忌他國武力威脅，不得已才勉強採納二人的建言"], "ans": 2, "exp": "(A)錯誤，兩者恰好說反，「以家喻國」設喻是鄒忌，「分化秦晉」是燭之武。(B)錯誤，燭之武與鄒忌均為主動陳詞，並非等對方發問才說出結論。(C)正確，燭之武完全站在秦國角度剖析亡鄭無益、舍鄭有益、晉國貪得無厭，層層剝筍；鄒忌則從妻、妾、客讚美自己的日常小事推及宮婦、朝臣、四境之民，讓齊威王心悅誠服。(D)錯誤，齊威王是因領悟受蒙蔽之深而欣然稱「善」，並下令求諫，並非迫於他國武力。", "hard": true, "core": "〈燭之武退秦師〉", "src": "《戰國策・鄒忌諷齊王納諫》（收錄於《古文觀止》）", "passage": "鄒忌脩八尺有餘，身體昳麗。朝服衣冠窺鏡，謂其妻曰：「我孰與城北徐公美？」其妻曰：「君美甚，徐公何能及公也！」城北徐公，齊國之美麗者也。忌不自信，而復問其妾曰：「吾孰與徐公美？」妾曰：「徐公何能及君也！」旦日客從外來，與坐談，問之客曰：「吾與徐公孰美？」客曰：「徐公不若君之美也！」明日，徐公來。孰視之，自以為不如；窺鏡而自視，又弗如遠甚。暮，寢而思之曰：「吾妻之美我者，私我也；妾之美我者，畏我也；客之美我者，欲有求於我也。」於是入朝見威王曰：「臣誠知不如徐公美，臣之妻私臣，臣之妾畏臣，臣之客欲有求於臣，皆以美於徐公。今齊地方千里，百二十城，宮婦左右，莫不私王；朝廷之臣，莫不畏王；四境之內，莫不有求於王。由此觀之，王之蔽甚矣！」王曰：「善。」"}, {"q": "《禮記・大同與小康》與《老子・第八十章》各自描繪了儒家與道家的理想社會，關於兩者的異同，下列敘述最正確的是：", "opts": ["兩者皆嚮往沒有戰亂與巧偽的安和社會，但〈大同與小康〉肯定人群互助與分工，〈小國寡民〉傾向返樸歸真、減少交際", "〈大同與小康〉主張「選賢與能」的世襲制度，〈小國寡民〉則強調以繁複的禮法制度來規範民心", "〈大同與小康〉主張廢除一切生產器具以絕貪欲，〈小國寡民〉則鼓勵發展舟輿交通以促進各國交流", "兩者皆認為推行嚴密的「禮義以為紀」與「城郭溝池以為固」，才是達到理想社會的必經途徑"], "ans": 0, "exp": "(A)正確，〈大同〉寫「盜竊亂賊而不作，故外戶而不閉」，強調「男有分，女有歸」、「貨惡其棄於地也，不必藏於己」的互助與社會照護；《老子》則主張「使有什伯之器而不用」、「復結繩而用之」、「民至老死不相往來」，追求清靜無為、返樸歸真。(B)錯誤，「選賢與能」是禪讓制而非世襲制；老子反對繁複禮法。(C)錯誤，〈大同〉並未主張廢除生產器具，反強調「貨惡其棄於地也」；老子明言「雖有舟輿，無所乘之」，不鼓勵交通往來。(D)錯誤，「禮義以為紀」、「城郭溝池以為固」是〈小康〉社會的特徵，且道家反對以禮義與武備治國。", "hard": true, "core": "〈大同與小康〉", "src": "《老子・第八十章》", "passage": "小國寡民。使有什伯之器而不用，使民重死而不遠徙。雖有舟輿，無所乘之；雖有甲兵，無所陳之。使人復結繩而用之。甘其食，美其服，安其居，樂其俗。鄰國相望，雞犬之聲相聞，民至老死不相往來。"}, {"q": "比較李斯〈諫逐客書〉與魏徵〈諫太宗十思疏〉的寫作特色與立論核心，下列敘述最正確的是：", "opts": ["兩篇皆以「法家嚴刑峻法」為核心思想，勸諫君主加強對臣民的控管", "兩篇皆先肯定當政者的作為完全正確，再從旁補充微小缺失，語氣極度卑微", "〈諫逐客書〉完全摒棄排比與對偶以求質樸，〈諫太宗十思疏〉則全篇用韻", "兩篇皆善用比喻與正反對比增強說服力，前者側重「廣納賢才以成帝業」，後者側重「積累德義以居安思危」"], "ans": 3, "exp": "(A)錯誤，魏徵〈諫太宗十思疏〉融儒、道思想，反對「董之以嚴刑，震之以威怒」，強調積德義與誠心待下。(B)錯誤，李斯開篇即直言「臣聞吏議逐客，竊以為過矣」，魏徵亦直指君主「功成而德衰」之弊，皆直切要害，並非先肯定作為正確。(C)錯誤，〈諫逐客書〉極善用排比、鋪陳與對偶（如列舉四君用客與秦王好異國珍寶）；〈諫太宗十思疏〉為駢散兼行的奏疏，並非全篇押韻。(D)正確，李斯以泰山不讓土壤、河海不擇細流為喻，並對比「用客」與「逐客」之效，旨在成就帝業；魏徵以固木根本、浚流泉源為喻，對比「殷憂竭誠」與「得志傲物」，旨在提醒太宗守成須居安思危。", "hard": true, "core": "〈諫逐客書〉", "src": "魏徵〈諫太宗十思疏〉（收錄於《古文觀止》）", "passage": "臣聞求木之長者，必固其根本；欲流之遠者，必浚其泉源；思國之安者，必積其德義。源不深而望流之遠，根不固而求木之長，德不厚而思國之治，臣雖下愚，知其不可，而況於明哲乎？……凡百元首，承天景命，莫不殷憂而道著，功成而德衰。有善始者實繁，能克終者蓋寡，豈其取之易守之難乎？昔取之而有餘，今守之而不足，何也？夫在殷憂，必竭誠以待下；既得志，則縱情以傲物。竭誠則吳越為一體，傲物則骨肉為行路。"}, {"q": "李斯〈諫逐客書〉與賈誼〈過秦論〉皆論及秦國的崛起與霸業，關於兩文觀點的比較，下列敘述最正確的是：", "opts": ["兩文皆認為商鞅變法導致民怨沸騰，是秦國由盛轉衰的直接主因", "兩文皆肯定秦孝公任用商鞅對秦國富強的貢獻，但〈諫逐客書〉旨在助秦統一，〈過秦論〉則在檢討秦亡教訓", "〈諫逐客書〉認為秦國強大純靠地利之便，〈過秦論〉則認為全賴重用六國客卿", "兩文皆以「仁義不施」作為總結，批判秦始皇好大喜功、窮兵黷武的暴政"], "ans": 1, "exp": "(A)錯誤，兩文皆高度肯定商鞅輔佐秦孝公使秦國富強之功，並未將秦亡歸咎於商鞅變法。(B)正確，李斯在〈諫逐客書〉稱「孝公用商鞅之法，移風易俗，民以殷盛，國以富彊」，目的在於勸秦王留客以成統一帝業；賈誼在〈過秦論〉同樣肯定「商君佐之」使秦國取西河之外，但寫作目的是向漢文帝分析秦亡於「仁義不施，而攻守之勢異也」。(C)錯誤，〈諫逐客書〉正是強調客卿之功而非僅靠地利。(D)錯誤，「仁義不施」是〈過秦論〉的結論，〈諫逐客書〉並未批判秦始皇暴政。", "hard": true, "core": "〈諫逐客書〉", "src": "賈誼〈過秦論〉（收錄於《古文觀止》）", "passage": "秦孝公據崤函之固，擁雍州之地，君臣固守，而窺周室；有席卷天下、包舉宇內、囊括四海之意，并吞八荒之心。當是時也，商君佐之，內立法度，務耕織，修守戰之具，外連衡而鬥諸侯。於是秦人拱手而取西河之外。……然後以六合為家，崤函為宮，一夫作難而七廟隳，身死人手，為天下笑者，何也？仁義不施，而攻守之勢異也。"}, {"q": "將〈鴻門宴〉的敘事細節與《史記・項羽本紀贊》的史家評論相互參照，下列分析最恰當的是：", "opts": ["司馬遷在〈贊〉中全盤否定項羽的歷史地位，認為他不過是一介匹夫", "〈鴻門宴〉中項羽接受劉邦道歉並脫口說出告密者曹無傷，正印證〈贊〉中所批評的「欲以力征經營天下」", "〈鴻門宴〉中項羽忽視范增「數目項王，舉所佩玉玦以示之者三」，可與〈贊〉中「奮其私智」的性格評斷相呼應", "〈鴻門宴〉結尾劉邦誅殺曹無傷，顯示司馬遷認同項羽「天亡我，非用兵之罪也」的宿命論"], "ans": 2, "exp": "(A)錯誤，司馬遷在〈贊〉中先高度讚嘆項羽「非有尺寸，乘勢起隴畝之中，三年，遂將五諸侯滅秦……政由羽出，號為霸王……近古以來，未嘗有也」，並非全盤否定。(B)錯誤，項羽輕率說出「此沛公左司馬曹無傷言之」，展現的是他欠缺政治機心、寡謀輕信，與「以力征經營天下」的軍事手段無直接對應。(C)正確，范增深謀遠慮、再三示意當機立斷除掉劉邦，項羽卻「默然不應」，剛愎自用、不採謀士忠言，正呼應司馬遷批評其「自矜功伐，奮其私智」。(D)錯誤，司馬遷明確批駁項羽「天亡我，非用兵之罪也」是「尚不覺寤，而不自責，過矣……豈不謬哉」，反對宿命論。", "hard": true, "core": "〈鴻門宴〉", "src": "司馬遷《史記・項羽本紀贊》（收錄於《古文觀止》）", "passage": "太史公曰：吾聞之周生曰「舜目蓋重瞳子」，又聞項羽亦重瞳子。羽豈其苗裔邪？何興之暴也！夫秦失其政，陳涉首難，豪傑蜂起，相與並爭，不可勝數。然羽非有尺寸，乘勢起隴畝之中，三年，遂將五諸侯滅秦，分裂天下，而封王侯，政由羽出，號為霸王，位雖不終，近古以來，未尝有也。及羽背關懷楚，放逐義帝而自立，怨王侯叛己，難矣。自矜功伐，奮其私智而不師古，謂霸王之業，欲以力征經營天下，五年，卒亡其國，身死東城，尚不覺寤，而不自責，過矣。乃引「天亡我，非用兵之罪也」，豈不謬哉！"}, {"q": "比較〈鴻門宴〉中「樊噲闖帳」與《世說新語・雅量》中「謝安圍棋」兩段人物刻畫，下列敘述最正確的是：", "opts": ["〈鴻門宴〉以濃墨重彩的動作與神態（「頭髮上指，目眥盡裂」）刻畫樊噲的豪邁威猛；《世說新語》則以極簡白描（「默然無言，徐向局」）凸顯謝安的沉著雅量", "樊噲在宴中大聲斥責項羽背信棄義，與謝安輕描淡寫稱「小兒輩大破賊」皆屬以退為進的佯狂表現", "兩段文字皆透過大量心理獨白，細膩描寫主角在面對生死危機時的內心掙扎", "項羽稱樊噲為「壯士」是出於諷刺，猶如客人問謝安「淮上利害」是為了探聽軍事機密"], "ans": 0, "exp": "(A)正確，司馬遷擅長戲劇張力與視覺刻畫，透過樊噲帶劍擁盾入軍門、瞋目視項王、頭髮上指、生彘肩切而啗之等細節寫出忠勇豪氣；《世說新語》則以簡潔洗練的白描刻畫謝安得淝水捷報後不動聲色的魏晉雅量。(B)錯誤，樊噲是仗義直言、粗中有細（藉懷王之約替劉邦申辯），並非「佯狂」；謝安是鎮定自若、不露驕態，亦非佯狂。(C)錯誤，兩段皆以外在言行、神態寫人，並未鋪陳心理獨白。(D)錯誤，項羽向來敬重勇者，稱樊噲「壯士」出於由衷讚賞；客人發問則是關切戰局勝負。", "hard": true, "core": "〈鴻門宴〉", "src": "《世說新語・雅量》", "passage": "謝公與人圍棋，俄而謝玄淮上信至。看書竟，默然無言，徐向局。客問淮上利害？答曰：「小兒輩大破賊。」意色舉止，不異於常。"}, {"q": "古人並稱「讀諸葛孔明〈出師表〉而不墮淚者，其人必不忠；讀李令伯〈陳情表〉而不墮淚者，其人必不孝」。比較兩篇表文，下列敘述最正確的是：", "opts": ["兩文皆以對偶工整的駢體寫成，處處用典以展現臣子博學多聞", "諸葛亮在文中自稱「亡國賤俘」以示謙卑，李密則以「先帝知臣謹慎」強調自身忠貞", "諸葛亮意在婉拒後主交付的北伐重任，李密則意在爭取晉武帝授予更高官職", "諸葛亮以「報先帝而忠陛下」的赤誠勸勉後主，李密則緊扣晉朝「以孝治天下」的治國理念，以「盡節日長、報養日短」動之以情、曉之以理"], "ans": 3, "exp": "(A)錯誤，〈出師表〉屬散文體，質樸真摯，不尚華藻用典；〈陳情表〉則是駢散兼行（較多四六對偶），但亦以真情動人。(B)錯誤，兩者張冠李戴，「亡國賤俘」是李密自稱，「先帝知臣謹慎」是諸葛亮語。(C)錯誤，諸葛亮是主動率軍北伐前上表叮嚀後主治國方略；李密則是懇辭太子洗馬之徵召，乞求留家終養祖母。(D)正確，兩篇表文皆能準確把握受文對象的心理與立場，情理兼備。", "hard": true, "core": "〈出師表〉", "src": "李密〈陳情表〉（收錄於《古文觀止》）", "passage": "伏惟聖朝以孝治天下，凡在故老，猶蒙矜育；況臣孤苦，特為尤甚。且臣少仕偽朝，歷職郎署，本圖宦達，不矜名節。今臣亡國賤俘，至微至陋，過蒙拔擢，寵命優渥；豈敢盤桓，有所希冀！但以劉日薄西山，氣息奄奄，人命危淺，朝不慮夕。臣無祖母，無以至今日；祖母無臣，無以終餘年。母孫二人，更相為命；是以區區，不能廢遠。臣密今年四十有四，祖母劉今年九十有六，是臣盡節於陛下之日長，報養劉之日短也。烏鳥私情，願乞終養！"}, {"q": "將陶淵明〈桃花源記〉與〈五柳先生傳〉合讀，下列對陶淵明思想與寫作手法的分析，最恰當的是：", "opts": ["〈五柳先生傳〉中「好讀書，不求甚解」意指作者讀書敷衍潦草，與〈桃花源記〉漁人「不復得路」同樣諷刺世人粗心大意", "〈五柳先生傳〉末以「無懷氏之民歟！葛天氏之民歟！」稱許淳樸自足的精神境界，與〈桃花源記〉中「不知有漢，無論魏晉」的理想家園遙相呼應", "〈桃花源記〉與〈五柳先生傳〉皆以第一人稱自述生平，詳實記錄作者的籍貫、官職與生卒年月", "五柳先生「環堵蕭然，簞瓢屢空」展現其對貧困生活的極度怨懟，故在〈桃花源記〉中幻想出「良田美池桑竹之屬」以求致富"], "ans": 1, "exp": "(A)錯誤，「不求甚解」指讀書重在領會精神要旨，不拘泥於字句穿鑿附會（故下文接「每有會意，便欣然忘食」），並非敷衍潦草。(B)正確，無懷氏、葛天氏皆傳說中上古淳樸無為的帝王，五柳先生自比上古之民，正呼應桃花源中遠離戰亂權力更迭、怡然自樂的理想境界。(C)錯誤，兩文皆採第三人稱敘事，〈五柳先生傳〉開頭即言「不知何許人也，亦不詳其姓字」，刻意模糊籍貫姓名。(D)錯誤，原文寫「晏如也」與「不戚戚於貧賤，不汲汲於富貴」，足見其安貧樂道，毫無怨懟或求富之心。", "hard": true, "core": "〈桃花源記〉", "src": "陶淵明〈五柳先生傳〉（收錄於《古文觀止》）", "passage": "先生不知何許人也，亦不詳其姓字。宅邊有五柳樹，因以為號焉。閑靜少言，不慕榮利。好讀書，不求甚解，每有會意，便欣然忘食。性嗜酒，家貧不能常得。親舊知其如此，或置酒而招之。造飲輒盡，期在必醉，既醉而退，曾不吝情去留。環堵蕭然，不蔽風日；短褐穿結，簞瓢屢空，晏如也。常著文章自娛，頗示己志。忘懷得失，以此自終。贊曰：黔婁之妻有言：「不戚戚於貧賤，不汲汲於富貴。」極其言，茲若人之儔乎？酣觴賦詩，以樂其志。無懷氏之民歟！葛天氏之民歟！"}, {"q": "對照韓愈〈師說〉與柳宗元〈答韋中立論師道書〉，下列敘述最正確的是：", "opts": ["柳宗元雖婉拒韋中立拜師之請，實則高度敬佩韓愈「抗顏為師」的勇氣，並以「蜀犬吠日、越犬吠雪」諷刺群怪聚罵的世俗之輩", "柳宗元引用孟子「人之患在好為人師」，意在嚴厲批判韓愈作〈師說〉是好為人師、嘩眾取寵之舉", "由〈答韋中立論師道書〉可知，中唐士大夫普遍尊師重道，唯獨長安地區對韓愈懷有偏見", "韓愈作〈師說〉是因為擔心遭受流俗嘲諷，故主張「取其實而去其名」，避免以老師身分自居"], "ans": 0, "exp": "(A)正確，柳宗元因身處貶謫永州之逆境，深懼再招讒毀，故不敢居師之名，但他稱「雪與日豈有過哉？顧吠者犬耳」，明指韓愈如蜀日般光明無過，錯在少見多怪的流俗。(B)錯誤，柳宗元是為說明當時社會「不事師」的歷史成因與流俗偏見，並未批判韓愈。(C)錯誤，柳宗元明言「由魏晉氏以下，人益不事師。今之世不聞有師」，正與韓愈〈師說〉「師道之不傳也久矣」相印證，當時士大夫恥於相師。(D)錯誤，「取其實而去其名」是柳宗元的立場；韓愈則是「奮不顧流俗，犯笑侮……抗顏而為師」。", "hard": true, "core": "〈師說〉", "src": "柳宗元〈答韋中立論師道書〉（收錄於《古文觀止》）", "passage": "孟子稱「人之患在好為人師」。由魏晉氏以下，人益不事師。今之世不聞有師，有輒嘩笑之，以為狂人。獨韓愈奮不顧流俗，犯笑侮，收召後學，作《師說》，因抗顏而為師。世果群怪聚罵，指目牽引，而增與為言辭。愈以是得狂名，居長安，炊不暇熟，又挈挈而東，如是者數矣。屈子賦曰：「邑犬群吠，吠所怪也。」……今韓愈既自以為蜀之日，而吾子又欲使吾為越之雪，不以病乎？非獨見病，亦以病吾子。然雪與日豈有過哉？顧吠者犬耳。"}, {"q": "韓愈〈師說〉與〈馬說〉皆屬古代「說」體議論文，比較兩篇的寫作手法與主旨，下列敘述最正確的是：", "opts": ["兩篇皆採「託物寓意」的寓言筆法，通篇不直接點破真正要批判的社會現象", "〈師說〉的「嗟乎」與〈馬說〉的「嗚呼」，皆用以表達作者對自己懷才不遇的深沉怨嘆", "〈師說〉正面立論並以多重對比針砭時弊，〈馬說〉則藉千里馬與食馬者為喻，諷刺當政者不識人才", "〈馬說〉中「食馬者不知其能千里而食也」的兩個「食」字讀音與詞義完全相同，皆指進食"], "ans": 2, "exp": "(A)錯誤，〈師說〉是正面直言論說，並未採託物寓言手法；〈馬說〉才是託物寓意。(B)錯誤，〈師說〉中的「嗟乎！師道之不傳也久矣」是慨嘆世人恥於從師的積弊，並非自嘆懷才不遇。(C)正確，〈師說〉透過古聖人與今眾人、愛子擇師與己恥從師、巫醫樂師百工與士大夫等多組對比，層層論證從師之必要；〈馬說〉則以寓言手法借馬喻賢才，控訴當政者埋沒人才。(D)錯誤，第一個「食」與第二個「食」在此句均通「飼」（音ㄙˋ，餵養），而非指進食；但前句「一食或盡粟一石」的「食」才讀ㄕˊ（吃、進食）。", "hard": true, "core": "〈師說〉", "src": "韓愈〈馬說〉（收錄於《古文觀止》）", "passage": "世有伯樂，然後有千里馬。千里馬常有，而伯樂不常有。故雖有名馬，祇辱於奴隸人之手，駢死於槽櫪之間，不以千里稱也。馬之千里者，一食或盡粟一石。食馬者不知其能千里而食也。是馬也，雖有千里之能，食不飽，力不足，才美不外見，且欲與常馬等不可得，安求其能千里也？策之不以其道，食之不能盡其材，鳴之而不能通其意，執策而臨之曰：「天下無馬！」嗚呼！其真無馬邪？其真不知馬也！"}, {"q": "〈虯髯客傳〉中的紅拂女、虯髯客與《世說新語・雅量》中的郗太傅，在「識人眼光」上有何共同特質？", "opts": ["皆注重對方的門第出身與高官厚祿，以此作為託付或結交的首要條件", "皆透過嚴格的詩文考試與禮儀測驗，篩選出言行最拘謹守禮的對象", "皆在初見對方時因外貌平庸而輕視之，事後才懊悔錯失英才", "皆能穿透流俗表象，從對方不拘俗套的氣度與神采中，一眼辨識出真正不凡的人物"], "ans": 3, "exp": "(A)錯誤，紅拂女捨棄權傾朝野的楊素，選擇當時一介布衣的李靖；郗太傅看中的是王羲之率真坦蕩的氣度，並非官位高低。(B)錯誤，王家諸郎「咸自矜持」反而落選，坦腹臥床、泰然不拘的王羲之（逸少）才獲青睞；虯髯客亦非靠詩文禮儀評斷李世民。(C)錯誤，三者皆獨具慧眼，並未輕視或錯失英才。(D)正確，紅拂女於楊素府中識得布衣李靖為豪傑、虯髯客見「太原公子裼裘而來，神氣揚揚，貌與常異」即知真命天子已出、郗太傅則由「坦腹臥，如不聞」看出王羲之真率不凡的雅量。", "hard": true, "core": "〈虯髯客傳〉", "src": "《世說新語・雅量》", "passage": "郗太傅在京口，遣門生與王丞相書，求女婿。丞相語郗信：「君往東廂，任意選之。」門生歸，白郗曰：「王家諸郎，亦皆可嘉，聞來覓婿，咸自矜持。唯有一郎，在床上坦腹臥，如不聞。」郗公云：「正此好！」訪之，乃是逸少，因嫁女與焉。"}, {"q": "比較蘇軾〈赤壁賦〉與王羲之〈蘭亭集序〉面對「時間流逝與人生有限」的思考，下列敘述最正確的是：", "opts": ["王羲之反駁道家齊同死生的觀點，直面生命短暫的悲痛；蘇軾則藉江水與明月之「變與不變」，從相對視角超脫哀愁而歸於曠達", "兩篇皆由悲轉樂，最終透過「齊彭殤、一死生」的莊子哲學徹底消解了對死亡的恐懼", "〈赤壁賦〉中的「客」與〈蘭亭集序〉中的王羲之，皆因緬懷三國英雄事蹟而悲從中來", "兩文皆指出人類應積極建立歷史功業以求不朽，反對寄情山水或清風明月"], "ans": 0, "exp": "(A)正確，王羲之明言「固知一死生為虛誕，齊彭殤為妄作」，批駁魏晉玄學空談齊物，坦然直視「死生亦大矣」的悲慨；蘇軾則以水月為喻，提出「自其不變者而觀之，則物與我皆無盡也」，化悲為達。(B)錯誤，〈蘭亭集序〉情感脈絡是由樂轉痛轉悲，且明確反對「齊彭殤、一死生」。(C)錯誤，王羲之感懷的是世事遷化與修短隨化，並未緬懷三國英雄。(D)錯誤，蘇軾認為英雄霸業「而今安在哉」，反強調享用「造物者之無盡藏」的清風明月；王羲之亦重視當下「游目騁懷」與以文傳世，並未反對山水之樂。", "hard": true, "core": "〈赤壁賦〉", "src": "王羲之〈蘭亭集序〉（收錄於《古文觀止》）", "passage": "夫人之相與，俯仰一世，或取諸懷抱，晤言一室之內；或因寄所託，放浪形骸之外。雖取舍萬殊，靜躁不同，當其欣於所遇，暫得於己，快然自足，不知老之將至。及其所之既倦，情隨事遷，感慨係之矣。向之所欣，俯仰之間，已為陳跡，猶不能不以之興懷。況修短隨化，終期於盡。古人云：「死生亦大矣。」豈不痛哉！每覽昔人興感之由，若合一契，未嘗不臨文嗟悼，不能喻之於懷。固知一死生為虛誕，齊彭殤為妄作。後之視今，亦猶今之視昔。悲夫！"}, {"q": "蘇軾〈赤壁賦〉與柳宗元〈始得西山宴遊記〉皆為貶謫期間的山水名篇，比較兩者的心境轉折與自然觀，下列敘述最正確的是：", "opts": ["柳宗元初到永州便已心境超脫，故登上西山後倍感鬱悶難平；蘇軾則始終陷於「哀吾生之須臾」的消極情緒中", "兩文皆強調自然萬物皆有歸屬，文人唯有透過仕途升遷才能擁有江山美景", "兩文皆融入道家自然哲思，藉與天地造化交融（「與萬化冥合」、「共適造物者之無盡藏」），使貶謫的困頓心靈獲得解脫", "〈始得西山宴遊記〉採主客問答體展開哲理思辨，〈赤壁賦〉則全篇純粹寫景，未發任何議論"], "ans": 2, "exp": "(A)錯誤，柳宗元初為僇人時「恆惴慄」，登西山後方得心靈釋放；蘇軾在主客問答後亦轉悲為喜，最終「相與枕藉乎舟中，不知東方之既白」。(B)錯誤，蘇軾明言「江上之清風，與山間之明月……取之無禁，用之不竭」，不須仰賴仕途權勢。(C)正確，柳宗元由西山特立悟得「心凝形釋，與萬化冥合」與「與造物者遊」，蘇軾由水月悟得物我無盡、共享「造物者之無盡藏」，皆深受老莊哲學啟發。(D)錯誤，採主客問答體且寓哲理於寫景的是〈赤壁賦〉，並非〈始得西山宴遊記〉。", "hard": true, "core": "〈赤壁賦〉", "src": "柳宗元〈始得西山宴遊記〉（收錄於《古文觀止》）", "passage": "攀援而登，箕踞而遨，則凡數州之土壤，皆在衽席之下。其高下之勢，岈然窪然，若垤若穴，尺寸千里，攢蹙累積，莫得遯隱。縈青繚白，外與天際，四望如一。然後知是山之特立，不與培塿為類。悠悠乎與顥氣俱，而莫得其涯；洋洋乎與造物者遊，而不知其所窮。引觴滿酌，頹然就醉，不知日之入。蒼然暮色，自遠而至，至無所見，而猶不欲歸。心凝形釋，與萬化冥合。然後知吾嚮之未始遊，遊於是乎始。"}, {"q": "比較北宋蘇軾〈赤壁賦〉與范仲淹〈岳陽樓記〉在面臨政治逆境（貶謫）時展現的士大夫精神，下列分析最恰當的是：", "opts": ["兩篇皆主張「處江湖之遠，則憂其君」，強調即使遭貶仍應時刻焦慮朝政，切忌飲酒賞景", "〈赤壁賦〉偏重從道家與佛家視角安頓個體生命，達致超然物外的曠達；〈岳陽樓記〉則彰顯儒家以天下為己任的入世胸懷", "〈岳陽樓記〉中的「古仁人」與〈赤壁賦〉中的「客」，皆容易隨著外在景物陰晴變化而感極而悲", "蘇軾認為「不以物喜，不以己悲」太過理想化而不可行，范仲淹則主張應如蘇軾般「挾飛仙以遨遊」"], "ans": 1, "exp": "(A)錯誤，〈赤壁賦〉中蘇軾並未主張切忌飲酒賞景，反而藉泛舟飲酒、賞江山風月來安頓身心。(B)正確，兩文代表宋代士大夫面對逆境的兩種經典精神高度：蘇軾融道釋思辨達成個體的曠達自適，范仲淹則樹立儒家「先憂後樂」的濟世典範。(C)錯誤，〈岳陽樓記〉明言古仁人「或異二者之為」，正是不隨外物悲喜；隨景物悲喜的是「遷客騷人」。(D)錯誤，〈赤壁賦〉未曾批評「不以物喜，不以己悲」；「挾飛仙以遨遊」亦非范仲淹之主張，且在〈赤壁賦〉中連「客」也明知「不可乎驟得」。", "hard": true, "core": "〈赤壁賦〉", "src": "范仲淹〈岳陽樓記〉（收錄於《古文觀止》）", "passage": "嗟夫！予嘗求古仁人之心，或異二者之為，何哉？不以物喜，不以己悲。居廟堂之高，則憂其民；處江湖之遠，則憂其君。是進亦憂，退亦憂；然則何時而樂耶？其必曰：「先天下之憂而憂，後天下之樂而樂」歟！噫！微斯人，吾誰與歸！"}, {"q": "將歸有光〈項脊軒志〉與〈先妣事略〉並讀，關於作者抒寫親情的筆法特色，下列敘述最正確的是：", "opts": ["兩文皆以大量的駢偶長句與奇僻典故鋪排悲慟，氣勢奔放豪邁", "兩文皆刻意避談母親的具體生活細節，僅以抽象的儒家德目歌頌母愛", "兩文皆記述母親在歸有光考取進士後病逝，令作者感嘆功名來遲", "兩文皆善於擷取日常微細的生活記憶（如叩扉問飢寒、中夜促誦《孝經》）與人物言語，不事雕飾而真情深摯動人"], "ans": 3, "exp": "(A)錯誤，歸有光屬明代唐宋派，反對華麗擬古，文風清淡質樸，絕非駢偶奇僻。(B)錯誤，兩文最動人之處正是對日常瑣事的精準白描。(C)錯誤，歸有光八歲喪母（正德八年，1513年），直到嘉靖四十四年（1565年，六十歲）才中進士，〈先妣事略〉亦明載母親過世時諸兒尚幼「猶以為母寢也」。(D)正確，〈項脊軒志〉藉老嫗轉述亡母叩扉問「兒寒乎？欲食乎？」與〈先妣事略〉寫母親督促暗誦《孝經》、畫工參照子女繪母像等細節，皆為「無意於感人，而歡愉慘惻之思溢於言語之外」的典範。", "hard": true, "core": "〈項脊軒志〉", "src": "歸有光〈先妣事略〉（收錄於《震川先生集》）", "passage": "正德八年五月二十三日，孺人卒。諸兒見家人泣，則隨之泣，然猶以為母寢也。傷哉！於是家人延畫工畫，出二子，命之曰：「鼻以上畫有光，鼻以下畫大姊。」以二子肖母也。……有光七歲，與從兄有嘉入學。每陰風細雨，從兄輒留，有光意戀戀，不得留也。孺人中夜覺寢，促有光暗誦《孝經》，即熟讀，無一字齟齬，乃喜。……孺人死十一年，大姊歸王三接，孺人所許聘者也。十二年，有光補學官弟子。十六年而有婦，孺人所聘者也。期而抱女，撫愛之，益念孺人。中夜與其婦泣，追惟一二，彷彿如昨，餘則茫然矣。世乃有無母之人，天乎！痛哉！"}, {"q": "比較歸有光〈項脊軒志〉末段「庭有枇杷樹，吾妻死之年所手植也，今已亭亭如蓋矣」與《世說新語・傷逝》「人琴俱亡」兩處藉物悼亡的筆法，下列分析最恰當的是：", "opts": ["前者以「枇杷樹亭亭如蓋」的生機反襯物是人非，含蓄克制而餘韻無窮；後者則先抑後揚，由「都不哭」積蓄至「弦既不調、擲地慟絕」，情感強烈噴發", "前者透過亡妻所植之樹枯萎凋零表達哀傷；後者則透過琴聲悠揚和諧展現兄弟心靈相通", "兩文皆藉器物損壞直接控訴命運不公，屬於「以景寫悲」的直白哀號", "歸有光面對亡妻「語時了不悲」，顯示其已看破紅塵；王子猷則因過度執著琴藝而遺忘兄弟情誼"], "ans": 0, "exp": "(A)正確，歸有光結尾不著一「悲」字，僅寫亡妻手植之枇杷樹如今枝葉繁茂如傘蓋，將歲月流轉與無限思念凝於一景，極其含蓄；王子猷聞喪奔喪起初「了不悲」、「都不哭」，直至彈琴不調方悲從中來、慟絕良久，呈現魏晉名士深情壓抑後的劇烈爆發。(B)錯誤，枇杷樹是「亭亭如蓋」而非枯萎；子敬之琴則是「弦既不調」而非悠揚和諧。(C)錯誤，枇杷樹並未損壞，且〈項脊軒志〉結尾極其含蓄，非直白哀號。(D)錯誤，「語時了不悲」是王子猷而非歸有光；王子猷擲琴正是因痛失胞弟、觸物傷情，絕非遺忘情誼。", "hard": true, "core": "〈項脊軒志〉", "src": "《世說新語・傷逝》", "passage": "王子猷、子敬俱病篤，而子敬先亡。子猷問左右：「何以都不聞消息？此已喪矣！」語時了不悲。便索輿來奔喪，都不哭。子敬素好琴，便徑入坐靈床上，取子敬琴彈，弦既不調，擲地云：「子敬！子敬！人琴俱亡。」因慟絕良久，月餘亦卒。"}, {"q": "比較袁宏道〈晚遊六橋待月記〉與《世說新語・任誕》中王子猷「雪夜訪戴」的審美態度與生活情趣，下列敘述最正確的是：", "opts": ["兩者皆嚴格規劃旅遊行程與時間表，追求在熱門時段與眾人同樂", "袁宏道因錯失「午、未、申三時」的賞花時機而懊惱不已，猶如王子猷未能見到戴安道而敗興而歸", "兩者皆不受世俗常規拘束，重視內在獨特的審美體驗與率性自適的心靈樂趣", "王子猷「造門不前而返」表現出對朋友的冷漠無情，袁宏道「不為淺俗所知」則流露出嫉妒杭人賞花的心態"], "ans": 2, "exp": "(A)錯誤，袁宏道特意避開「午、未、申三時」最擁擠的俗客熱潮，獨賞「朝煙、夕嵐」與月景；王子猷更是夜半隨興乘舟，毫無行程規劃。(B)錯誤，袁宏道認為月景之美「尤不可言」，且「杭人遊湖」不懂真正的「花態柳情，山容水意」；王子猷亦言「興盡而返」，是盡興而非敗興。(C)正確，晚明公安派「獨抒性靈」的雅趣與魏晉名士「乘興而行」的率真風度異曲同工，皆珍視超越功利與從眾的主體感受。(D)錯誤，兩者皆非冷漠或嫉妒，而是各自展現灑脫不群的審美境界。", "hard": true, "core": "〈晚遊六橋待月記〉", "src": "《世說新語・任誕》", "passage": "王子猷居山陰，夜大雪，眠覺，開室，命酌酒，四望皎然。因起彷徨，詠左思《招隱》詩。忽憶戴安道，時戴在剡，即便夜乘小船就之。經宿方至，造門不前而返。人問其故，王曰：「吾本乘興而行，興盡而返，何必見戴？」"}, {"q": "比較袁宏道〈晚遊六橋待月記〉與蘇軾〈記承天寺夜遊〉的「賞月」書寫，下列敘述最正確的是：", "opts": ["兩文皆以繁複華麗的詞藻正面細描月亮本身的形狀、大小與光暈變化", "兩文皆點出美景常在，唯獨需要具備閑情與獨到眼光者方能領略（「但少閑人如吾兩人者耳」、「此樂留與山僧遊客受用，安可為俗士道哉」）", "蘇軾因在黃州事務繁忙而只能半夜賞月，袁宏道則因公務纏身而無法久留西湖", "兩文皆以「如積水空明」比喻湖光山色，並刻意強調賞月必須結伴同行方有樂趣"], "ans": 1, "exp": "(A)錯誤，兩篇小品皆不堆砌華藻，且皆採側面烘托寫月（蘇軾寫庭下如積水、竹柏影如藻荇；袁宏道寫「花態柳情，山容水意，別是一種趣味」與「歌吹為風，粉汗為雨」反襯）。(B)正確，蘇軾嘆世間少「閑人」，袁宏道嘆「俗士」不知月景與朝煙夕嵐之妙，兩者對「知音／雅俗」的審美觀高度契合。(C)錯誤，蘇軾被貶黃州任團練副使，不得簽署公事，實為清閒自嘲；袁宏道當時亦已辭去吳縣令，漫遊吳越山水。(D)錯誤，「如積水空明」僅見於〈記承天寺夜遊〉且描寫的是承天寺中庭月色，並非湖光山色。", "hard": true, "core": "〈晚遊六橋待月記〉", "src": "蘇軾〈記承天寺夜遊〉", "passage": "元豐六年十月十二日夜，解衣欲睡，月色入戶，欣然起行。念無與為樂者，遂至承天寺尋張懷民。懷民亦未寢，相與步於中庭。庭下如積水空明，水中藻荇交橫，蓋竹柏影也。何夜無月？何處無竹柏？但少閑人如吾兩人者耳。"}, {"q": "比較蒲松齡〈勞山道士〉與柳宗元〈蝜蝂傳〉的諷諭手法與寓意，下列敘述最正確的是：", "opts": ["〈勞山道士〉旨在宣揚道教法術無所不能，〈蝜蝂傳〉則旨在記錄唐代昆蟲學觀察", "王生與「今世之嗜取者」最終皆因聽從勸誡、痛改前非而免於災禍", "兩文皆以寫實的歷史人物傳記筆法寫成，完全不含任何虛構或比喻成分", "兩文皆借奇異情節或物性揭露人性弱點並予以諷刺，前者針砭好逸惡勞、投機取巧且心懷不軌者，後者痛斥貪婪無厭、好高執迷的官僚"], "ans": 3, "exp": "(A)錯誤，兩者皆非宗教宣傳或自然科普，而是借事／借物諷世。(B)錯誤，王生因不守「潔持」之誡且意欲行竊，回家撞壁額起巨卵；〈蝜蝂傳〉中的嗜取者亦「苟能起，又不艾」、「觀前之死亡不知戒」。(C)錯誤，〈勞山道士〉屬志怪傳奇小說，〈蝜蝂傳〉屬寓言傳記，皆非純寫實史傳。(D)正確，蒲松齡藉由王生不耐勞苦卻妄想學穿牆術行竊碰壁，並於文末以「異史氏曰」諷刺奔走豪門、自取其辱的「傖父」；柳宗元則以小蟲蝜蝂負重墜死諷刺貪腐官僚，寓意深刻。", "hard": true, "core": "〈勞山道士〉", "src": "柳宗元〈蝜蝂傳〉（收錄於《柳河東集》）", "passage": "蝜蝂者，善負小蟲也。行遇物，輒持取，卬其首負之。背愈重，雖困劇不止也。其背甚澀，物積因不散，卒躓仆不能起。人或憐之，為去其負。苟能行，又持取如故。又好上高，極其力不已，至墜地死。今世之嗜取者，遇貨不避，以厚其室，不知為己累也，唯恐其不積。及其怠而躓也，黜棄之，遷徙之，亦以病矣。苟能起，又不艾，日思高其位，大其祿，而貪取滋甚，以近於危墜，觀前之死亡不知戒。雖其形魁然大者也，其名人也，而智則小蟲也，亦足哀夫！"}, {"q": "比較鄭用錫〈勸和論〉與歐陽脩〈朋黨論〉對「人群分合與劃分標準」的觀點，下列分析最恰當的是：", "opts": ["兩者皆破除流俗對「群體劃分」的盲從或偏見，主張應以「善惡／道義」作為分辨標準，而非盲目以地域祖籍或表面黨派劃界", "鄭用錫主張臺灣應徹底禁止任何同鄉往來，歐陽脩則主張君主應禁止朝廷中出現任何君子朋黨", "〈勸和論〉認為小人之間反而能同心共濟，〈朋黨論〉則認為只有同鄉之間才存在真正的道義", "兩文皆以朝廷君臣關係為唯一討論對象，並未觸及一般百姓的社會秩序"], "ans": 0, "exp": "(A)正確，鄭用錫在〈勸和論〉痛陳分類械鬥之害，指出「非必無類，而當分善惡，不當分閩粵、分漳泉」，破除盲目的「分氣類」；歐陽脩在〈朋黨論〉則翻轉君主忌諱「朋黨」的成見，主張不該一概禁絕朋黨，而須分辨「同道為朋」的君子與「同利為朋」的小人。兩者皆強調以道德善惡為核心判準。(B)錯誤，鄭用錫提倡族群和睦互助，並非禁止往來；歐陽脩主張「用君子之真朋」，並非禁止君子朋黨。(C)錯誤，歐陽脩明言小人「利盡而交疏，則反相賊害」，故「小人無朋」；〈朋黨論〉亦未以同鄉為道義基礎。(D)錯誤，〈勸和論〉針對清代臺灣民間漳、泉、粵族群分類械鬥而作，對象為地方百姓與鄉紳，非朝廷君臣。", "hard": true, "core": "〈勸和論〉", "src": "歐陽脩〈朋黨論〉（收錄於《古文觀止》）", "passage": "臣聞朋黨之說，自古有之，惟幸人君辨其君子小人而已。大凡君子與君子，以同道為朋；小人與小人，以同利為朋；此自然之理也。然臣謂小人無朋，惟君子有之。其故何哉？小人所好者利祿也，所貪者財貨也；當其同利之時，暫相黨引以為朋者，偽也。及其見利而爭先，或利盡而交疏，則反相賊害，雖其兄弟親戚，不能相保。故臣謂小人無朋，其暫為朋者，偽也。君子則不然。所守者道義，所行者忠信，所惜者名節；以之修身，則同道而相益，以之事國，則同心而共濟，終始如一。此君子之朋也。故為人君者，但當退小人之偽朋，用君子之真朋，則天下治矣。"}, {"q": "比較洪繻〈鹿港乘桴記〉與《世說新語・言語》「新亭對泣」一則，下列對兩文家國情感的解讀，最正確的是：", "opts": ["洪繻與王導皆樂觀地認為，只要興築鹽田、貫通鐵路，便能迅速恢復昔日繁華與國土", "周侯感嘆江南風景完全不同於中原，猶如洪繻感嘆鹿港連海天景色都已徹底消失", "兩文皆蘊含政權易主後的「山河之痛」；但王導側重振作進取、克復失土，洪繻則在今昔對照與殖民統治現實下，深感滄桑無奈與憂憤", "洪繻寫「猶幸市況凋零，為當道所不齒」，可見他真心感謝日本官府未在鹿港推行市區改正"], "ans": 2, "exp": "(A)錯誤，洪繻在文中明確指出日治時期鐵路通車奪走海運地位、興築鹽田反使民間破產且阻水成災，是鹿港衰敗的推手，態度極為沉痛而非樂觀。(B)錯誤，周侯說的是「風景不殊」（風景沒有不同，但政權山河已異）；洪繻亦見「海天蒼蒼、海水茫茫」仍在，痛的是人文商貿凋零與版圖既易。(C)正確，兩者皆抒發易代亡國之痛，王導以「戮力王室，克復神州」勉眾人勿作楚囚；洪繻在割臺易主後，目睹鹿港從「萬家邑」淪為「裁三千家」，字裡行間充滿無力回天的滄桑與憤懣。(D)錯誤，「猶幸市況凋零，為當道所不齒，不至於市區改正，破裂闤闠」實為極度沉痛的反語與無奈之嘆（且下句緊接「然而再經數年，則不可知之矣」），絕非真心感謝。", "hard": true, "core": "〈鹿港乘桴記〉", "src": "《世說新語・言語》", "passage": "過江諸人，每至美日，輒相邀新亭，藉卉飲宴。周侯中坐而歎曰：「風景不殊，正自有山河之異！」皆相視流淚。唯王丞相愀然變色曰：「當共戮力王室，克復神州，何至作楚囚相對？」"}, {"q": "比較張李德和〈畫菊自序〉與《世說新語・言語》中謝道韞的「詠絮之才」，下列敘述最正確的是：", "opts": ["謝道韞以「撒鹽空中」展現寫實功力而獲讚賞；張李德和則自比「胡笳之拍」以抒發流落異鄉的悲苦", "謝道韞在家族雅集中以靈動比喻展現女性才華；張李德和則在兼顧傳統家庭職責之餘投身畫藝，並藉名家典故與菊花勁節展現女性自我實現的志趣", "兩文皆強烈反對女性承擔任何家庭角色，主張女性唯有脫離家庭才能從事文學藝術創作", "張李德和文末稱「竟率意而鴉塗，莫自知其鳩拙」，表示她認為女性天賦本不如男性，故放棄繼續繪畫"], "ans": 1, "exp": "(A)錯誤，「撒鹽空中」是兄子胡兒（謝朗）所言，謝道韞說的是「未若柳絮因風起」；張李德和引蔡琰撰胡笳之拍，是與李白並舉以證明男女皆能「有志竟成」，並非自述流落異鄉。(B)正確，兩文皆展現傳統社會下女性卓越的藝文才情，張李德和更在「停機教子之餘，調藥助夫之暇」開拓個人藝術天地，期許作品如菊花「秋姿不老」、「勁節長垂」。(C)錯誤，張李德和並未反對家庭角色，而是先善盡教子助夫之責，再於餘暇追求藝術。(D)錯誤，「鴉塗」、「鳩拙」是古典文人序文常見的自謙之詞，並非否定女性天賦或放棄繪畫。", "hard": true, "core": "〈畫菊自序〉", "src": "《世說新語・言語》", "passage": "謝太傅寒雪日內集，與兒女講論文義。俄而雪驟，公欣然曰：「白雪紛紛何所似？」兄子胡兒曰：「撒鹽空中差可擬。」兄女曰：「未若柳絮因風起。」公大笑樂。即公大兄無奕女，左將軍王凝之妻也。"}, {"q": "〈燭之武退秦師〉選自《左傳》。關於《左傳》與先秦史書的國學常識，下列敘述最正確的是：", "opts": ["《左傳》為國別體史書，與《國語》、《戰國策》並稱「春秋三傳」", "《左傳》與《公羊傳》、《穀梁傳》皆偏重以問答形式闡釋《春秋》微言大義，不重史實敘事", "《左傳》記事起於周平王東遷，終於戰國秦始皇統一六國，為中國第一部通史", "《左傳》為編年體史書，相傳左丘明所作，長於敘事與戰爭描寫，為《春秋》三傳中最重史實且文學價值最高者"], "ans": 3, "exp": "(A)錯誤，《左傳》為編年體史書；「春秋三傳」指《左傳》、《公羊傳》、《穀梁傳》，不包含《國語》、《戰國策》。(B)錯誤，偏重解經義例的是《公羊傳》與《穀梁傳》，《左傳》則以詳實敘事為主。(C)錯誤，《左傳》記事始於魯隱公元年，終於魯哀公二十七年（附錄至悼公四年），止於春秋末期，並非通史；中國第一部通史為《史記》。(D)正確。", "hard": false, "core": "〈燭之武退秦師〉"}, {"q": "〈大同與小康〉節錄自《禮記・禮運》。關於《禮記》的成書與經學地位，下列敘述最正確的是：", "opts": ["今本《禮記》為西漢戴聖編訂（又稱《小戴禮記》），與《周禮》、《儀禮》合稱「三禮」", "《禮記》為孔子親自逐字撰寫並定稿的儒家經典，篇篇皆記錄孔子與顏回的問答", "宋代朱熹將《禮記》中的〈禮運〉與〈樂記〉兩篇抽出，與《論語》、《孟子》合為「四書」", "〈大同與小康〉中與孔子對談的弟子為子貢，文中將「禹、湯、文、武、成王、周公」列為大同之世的代表"], "ans": 0, "exp": "(A)正確。(B)錯誤，《禮記》是先秦至漢初儒家學者論禮文章的彙編，非孔子親手撰定。(C)錯誤，朱熹抽出納入「四書」的是《禮記》中的〈大學〉與〈中庸〉，而非〈禮運〉、〈樂記〉。(D)錯誤，〈禮運〉中與孔子對談的是子游（言偃），且禹、湯、文、武、成王、周公是「小康」之世的代表（三代之英）。", "hard": false, "core": "〈大同與小康〉"}, {"q": "〈諫逐客書〉與〈出師表〉皆屬於古代臣子上呈君主的「奏議類」公文。關於古代奏議文體的演變與辨析，下列敘述最正確的是：", "opts": ["先秦與秦代已有「章、奏、表、議」四種嚴格區分，故李斯依規定選用「書」體上諫", "「表」的文體特色是專門用來彈劾官員過失，語氣必須嚴厲冷峻、不帶感情", "秦代以前臣子上書統稱「書」，至漢代方細分為章、奏、表、議等名目；「表」重在陳情敘事，常帶懇切抒情色彩", "「疏」與「表」僅能在皇帝登基大典時使用，平日勸諫君主一律只能使用「論」或「說」"], "ans": 2, "exp": "(A)錯誤，秦代以前臣子上書通稱「書」（如李斯〈諫逐客書〉），漢代以後才漸次細分章、奏、表、議、疏等名目。(B)錯誤，用來彈劾或舉發的是「奏」或「彈事」；「表」以陳情為主（如劉勰《文心雕龍》云「表以陳情」）。(C)正確。(D)錯誤，「疏」即條陳政事的奏章（如魏徵〈諫太宗十思疏〉），平日勸諫即可上疏或上表，並不限登基大典。", "hard": false, "core": "〈諫逐客書〉、〈出師表〉"}, {"q": "〈鴻門宴〉節錄自《史記・項羽本紀》。關於《史記》的體例與史學影響，下列敘述最正確的是：", "opts": ["《史記》為中國第一部編年體斷代史，專記西漢一朝的歷史人物與典章制度", "《史記》全書分為本紀、表、書、世家、列傳五體，項羽雖未稱帝卻曾政令天下，故破例列於〈本紀〉", "《史記》中「書」記載歷代諸侯王世系，「世家」記載天文、禮樂、河渠等典章制度", "東漢班固撰《漢書》完全沿襲《史記》五體，並將〈本紀〉改名為〈列傳〉、保留〈世家〉體例"], "ans": 1, "exp": "(A)錯誤，《史記》是紀傳體「通史」，上起黃帝、下至漢武帝太初年間；《漢書》才是第一部紀傳體斷代史。(B)正確，《史記》五體共130篇（12本紀、10表、8書、30世家、70列傳），司馬遷不以成敗論英雄，將項羽入〈本紀〉、孔子與陳涉入〈世家〉。(C)錯誤，兩者說反，「書」記典章制度，「世家」記諸侯王與特殊德業人物。(D)錯誤，《漢書》保留本紀、表、列傳，將「書」改為「志」，並取消「世家」併入「列傳」。", "hard": false, "core": "〈鴻門宴〉"}, {"q": "關於陶淵明生平與〈桃花源記〉的文學常識，下列敘述最正確的是：", "opts": ["陶淵明曾任彭澤令，因不滿王安石新法而辭官歸隱，世稱靖節先生", "〈桃花源記〉與〈歸去來辭〉皆以華麗工整的六朝駢文寫成，是南朝唯美文風的最高典範", "陶淵明在唐代即以「山水詩人之祖」聞名，與謝靈運並稱「陶謝」，但〈桃花源記〉原是獨立的筆記小說", "〈桃花源記〉原為〈桃花源詩〉前的序文（合稱〈桃花源詩並記〉）；陶淵明開創田園詩派，被鍾嶸《詩品》譽為「古今隱逸詩人之宗」"], "ans": 3, "exp": "(A)錯誤，陶淵明為東晉末至劉宋初人，王安石是北宋政治家，時代相差六百餘年；陶淵明辭官典故為「不為五斗米折腰」。(B)錯誤，陶淵明散文質樸自然，不事雕飾，與六朝講究聲律藻飾的駢文大異其趣。(C)錯誤，山水詩派開創者為謝靈運，陶淵明為「田園詩派」之祖；且〈桃花源記〉原為詩前之序記，非單純筆記小說。(D)正確。", "hard": false, "core": "〈桃花源記〉"}, {"q": "韓愈〈師說〉是中唐古文運動的經典之作。關於中唐古文運動與韓愈的相關常識，下列敘述最正確的是：", "opts": ["韓愈反對六朝以來重形式、輕內容的駢文，提倡「文以載道」，推崇先秦兩漢質樸暢達的散文，並獲柳宗元響應", "「古文運動」所提倡的「古文」，指的是恢復使用商周甲骨文與青銅器金文來寫作文章", "韓愈因籍貫位於河北昌黎，故世稱韓昌黎；與歐陽脩、蘇軾並稱「唐宋三大家」", "韓愈在〈師說〉中贈文對象李蟠當時年已花甲，因長期研習六朝駢文而深受韓愈讚許"], "ans": 0, "exp": "(A)正確。(B)錯誤，此處「古文」是相對於六朝駢文（時文）而言，指先秦兩漢的散體文章，非指古文字形。(C)錯誤，韓愈實籍為河南河陽（今河南孟州），「昌黎」是其郡望；且文學史上並無「唐宋三大家」，而是「唐宋古文八大家」（唐：韓愈、柳宗元；宋：歐陽脩、蘇洵、蘇軾、蘇轍、曾鞏、王安石）。(D)錯誤，〈師說〉明載「李氏子蟠，年十七，好古文，六藝經傳皆通習之」，並非年已花甲或研習駢文。", "hard": false, "core": "〈師說〉"}, {"q": "杜光庭〈虯髯客傳〉為古典小說名篇。關於「唐傳奇」與中國古典小說演變的敘述，下列何者最正確？", "opts": ["「傳奇」一詞在唐代專指白話長篇章回小說，到了明清才轉指文言短篇故事", "魏晉南北朝筆記小說已具備完整的起承轉合與細膩心理描寫，唐傳奇則退回三言兩語的零星記事", "唐傳奇是文言短篇小說的成熟期，作者開始有意識地虛構情節與刻畫人物；〈虯髯客傳〉屬豪俠類名作，塑造了「風塵三俠」形象", "〈虯髯客傳〉中的「風塵三俠」是指李世民、李靖與劉文靜三人，全篇旨在歌頌隋朝楊素的識人之明"], "ans": 2, "exp": "(A)錯誤，唐傳奇是「文言短篇小說」，白話長篇章回小說盛行於明清；明清的「傳奇」則轉指戲曲（如湯顯祖《牡丹亭》）。(B)錯誤，兩者恰好顛倒，魏晉筆記小說粗陳梗概、篇幅短小，唐傳奇才發展出曲折情節與鮮明人物形象。(C)正確，魯迅稱小說至唐代「始有意為小說」，〈虯髯客傳〉刻畫李靖、紅拂女、虯髯客「風塵三俠」，為唐人豪俠小說壓卷之作。(D)錯誤，風塵三俠是李靖、紅拂女（張出塵）、虯髯客（張仲堅），且文中對楊素是負面刻畫（「屍居餘氣」）。", "hard": false, "core": "〈虯髯客傳〉"}, {"q": "蘇軾〈赤壁賦〉在賦體發展史上佔有重要地位。關於「賦」的演變與〈赤壁賦〉的體裁特色，下列敘述最正確的是：", "opts": ["賦體源自《詩經》與《楚辭》，漢代盛行以散文句式寫作的「文賦」，宋代則恢復鋪采摛文、字數龐大的「漢大賦」", "〈赤壁賦〉屬宋代「文賦」（散文賦），打破嚴格的對偶與押韻限制，以散文筆調行文並間雜韻語，同時沿用漢賦「主客問答」形式", "蘇軾作〈赤壁賦〉時正任職京城翰林學士，所遊之赤壁即三國周瑜火攻曹操的古戰場湖北蒲圻赤壁", "蘇軾一生僅寫過〈赤壁賦〉一篇賦體作品，因文風過於豪放而被歐陽脩排除在唐宋八大家之外"], "ans": 1, "exp": "(A)錯誤，賦體演變脈絡大致為：漢賦（古賦／大賦，鋪采摛文）→ 六朝駢賦（俳賦，講究對偶聲律）→ 唐代律賦（科舉取士，限韻格律）→ 宋代文賦（散文賦，如歐陽脩〈秋聲賦〉、蘇軾〈赤壁賦〉）。(B)正確。(C)錯誤，蘇軾因烏臺詩案貶謫黃州期間寫作〈赤壁賦〉（元豐五年），所遊為黃州赤鼻磯（今湖北黃岡），並非三國赤壁之戰古戰場（今湖北赤壁市）。(D)錯誤，蘇軾尚有〈後赤壁賦〉等多篇賦作，且深獲歐陽脩賞識，名列唐宋八大家。", "hard": false, "core": "〈赤壁賦〉"}, {"q": "歸有光〈項脊軒志〉與袁宏道〈晚遊六橋待月記〉同為明代散文名作，關於明代散文流派的比較，下列敘述最正確的是：", "opts": ["歸有光為明代「前後七子」領袖，力主「文必秦漢，詩必盛唐」的復古論調", "袁宏道與兄宗道、弟中道並稱「桐城三袁」，主張為文必須講究「義法」、字句嚴謹", "「唐宋派」與「公安派」互為死敵，前者主張全面回歸駢文，後者主張改用元曲寫作散文", "歸有光屬「唐宋派」，反對前後七子擬古而推崇唐宋八大家；袁宏道屬「公安派」，主張「獨抒性靈，不拘格套」，開晚明小品新風"], "ans": 3, "exp": "(A)錯誤，倡導「文必秦漢，詩必盛唐」的是前後七子（如李夢陽、何景明、李攀龍、王世貞）；歸有光屬「唐宋派」，正是反對前後七子擬古風氣的關鍵人物。(B)錯誤，三袁籍貫湖北公安，世稱「公安三袁」（公安派）；「桐城派」與「義法」說屬清代方苞、劉大櫆、姚鼐等人。(C)錯誤，唐宋派與公安派雖風格有別（前者醇雅含蓄、後者清新靈動），但皆反對前後七子的復古模擬，且兩派皆未主張回歸駢文或用元曲寫散文。(D)正確。", "hard": false, "core": "〈項脊軒志〉、〈晚遊六橋待月記〉"}, {"q": "〈勞山道士〉選自清代蒲松齡《聊齋志異》。關於本書與作者的文學常識，下列敘述最正確的是：", "opts": ["《聊齋志異》為清代文言短篇小說巔峰，融合六朝志怪題材與唐代傳奇筆法，常藉花妖狐魅諷刺科舉弊病與人性弱點", "蒲松齡早年即高中進士、官至禮部尚書，故在《聊齋志異》中多以「異史氏曰」歌頌清代科舉制度的公平", "《聊齋志異》是白話章回小說，與《儒林外史》、《紅樓夢》並稱清代三大白話長篇名著", "蒲松齡號柳泉居士，書名「聊齋」是指書中收錄的鬼神故事皆為作者在山東勞山修道時所編造"], "ans": 0, "exp": "(A)正確，魯迅評《聊齋志異》「用傳奇法，而以志怪」，文辭簡鍊雅潔、情節奇幻而富諷世深意。(B)錯誤，蒲松齡屢試不第，直到七十二歲才補為歲貢生，一生坎坷，對科舉腐敗多有諷刺。(C)錯誤，《聊齋志異》為「文言短篇」小說集，非白話章回小說。(D)錯誤，「聊齋」為蒲松齡的書齋名，並非在勞山修道之處。", "hard": false, "core": "〈勞山道士〉"}, {"q": "108課綱核心古文十五篇收錄三篇臺灣題材古典散文，關於這三位作者的生平與稱譽，下列配對完全正確的是：", "opts": ["鄭用錫——乙未割臺後改名「棄生」，有「臺灣詩史」之譽", "洪繻——清代道光年間進士，被譽為「開臺進士」，籍貫新竹竹塹", "張李德和——嘉義文藝推手，多才多藝，獲「詩、詞、書、畫、琴、棋、絲繡」七絕美譽", "鄭用錫、洪繻、張李德和三人皆生於明鄭時期，見證了清廷收臺與開港通商的歷程"], "ans": 2, "exp": "(A)錯誤，改名繻、字棄生且有「臺灣詩史」之譽者為洪繻（彰化鹿港人），非鄭用錫。(B)錯誤，「開臺進士」且籍貫新竹竹塹者為鄭用錫，非洪繻。(C)正確，張李德和號琳瑯山閣主人、題襟亭主人等，在嘉義創立詩社畫會，才藝出眾，被譽為七絕才女。(D)錯誤，鄭用錫生於清乾隆末年（1788–1858），洪繻生於清同治年間、卒於日治時期（1866–1928），張李德和跨越清末、日治與戰後民國（1893–1972），皆非明鄭時期人物。", "hard": false, "core": "〈勸和論〉、〈鹿港乘桴記〉、〈畫菊自序〉"}, {"q": "張李德和〈畫菊自序〉是核心古文十五篇中極具代表性的「駢文」作品。關於駢文特徵與本篇寫作技巧的敘述，下列何者最正確？", "opts": ["駢文起源於明清時期，特色是長短句自由錯落、絕不使用典故與對偶，以求口語自然", "駢文又稱「四六文」，講究對偶工整、聲律諧和、辭藻華美與善用典故；〈畫菊自序〉中「咳唾珠玉，謫仙闢詩學之源；節奏鏗鏘，蔡女撰胡笳之拍」即展現此特色", "〈畫菊自序〉中「儷白妃青」一詞是指畫菊時只使用白色與青色兩種顏料，與駢文修辭無關", "〈畫菊自序〉全篇嚴格要求每句押韻且不可換韻，因此文體分類上應歸屬於近體詩中的七言律詩"], "ans": 1, "exp": "(A)錯誤，駢文孕育於漢魏、極盛於六朝，特色正好相反，講究對仗、用典、藻飾與聲律。(B)正確。(C)錯誤，「儷白妃青」（即「駢四驪六、妃青儷白」）原指駢文講究色彩與詞句的對偶工麗，亦兼指繪畫設色與文章雕琢，並非只用白、青兩色。(D)錯誤，駢文一般不押韻（偶有韻語亦非格律要求），且句式以四字、六字為主，絕非七言律詩。", "hard": false, "core": "〈畫菊自序〉"}, {"q": "若依據中國傳統圖書「經、史、子、集」四部分類法，將高中古文十五篇所屬的原典歸類，下列哪一組典籍的四部歸屬完全正確？", "opts": ["《左傳》：史部／《禮記》：子部／《史記》：史部／《聊齋志異》：集部", "《禮記》：經部／《昭明文選》：子部／《昌黎先生集》：集部／《震川先生集》：史部", "《左傳》：史部／《史記》：史部／《陶淵明集》：子部／《東坡全集》：集部", "《左傳》：經部／《禮記》：經部／《史記》：史部／《聊齋志異》：子部／《震川先生集》：集部"], "ans": 3, "exp": "依傳統四部分類法：《左傳》（春秋類）與《禮記》（禮類）均歸「經部」；《史記》（正史類）歸「史部」；筆記與文言短篇小說如《世說新語》、《聊齋志異》（小說家類）歸「子部」；別集與總集如《陶淵明集》、《昌黎先生集》、《東坡全集》、《震川先生集》、《昭明文選》均歸「集部」。故僅(D)完全正確。", "hard": false, "core": "高中古文十五篇綜合"}, {"q": "古文篇名末字常標示其文體性質（如記、志、序、論、說）。關於核心古文十五篇中各文體的辨析，下列敘述最正確的是：", "opts": ["「志」與「記」皆以記事寫景為主，〈項脊軒志〉藉書齋變遷寄託家族與親情之思；「序」分書序與贈序，〈畫菊自序〉屬作者自述創作緣起之序文", "「論」與「說」皆純粹記敘遊山玩水之見聞，不可包含作者的個人議論或主張", "「傳」在古文中僅能用來記錄皇帝的生平事蹟，故〈虯髯客傳〉的主角是唐太宗李世民", "「賦」屬於純粹散文，完全不講究鋪陳與韻律，因此〈赤壁賦〉在文體上與〈勸和論〉毫無差別"], "ans": 0, "exp": "(A)正確。(B)錯誤，「論」重在析理辨是非（如〈勸和論〉），「說」重在解說事理、闡明己見（如〈師說〉），兩者皆為議論文體。(C)錯誤，「傳」用以記人物生平，史傳中記帝王的是「本紀」，記一般臣民或奇人異士才是「列傳」或傳奇小說之「傳」；〈虯髯客傳〉主角為虯髯客（張仲堅）。(D)錯誤，「賦」是介於詩與散文之間的韻文（文賦亦間雜押韻與鋪陳對偶），與散體議論文〈勸和論〉體裁迥異。", "hard": false, "core": "〈師說〉、〈項脊軒志〉、〈勸和論〉、〈畫菊自序〉"}, {"q": "古人行文常化用經典或歷史典故以豐富意涵。下列核心古文十五篇中的詞句與其典故出處或指涉人物，配對完全正確的是：", "opts": ["〈出師表〉「三顧臣於草廬之中」——指孫權三次親訪諸葛亮於隆中", "〈赤壁賦〉「月明星稀，烏鵲南飛」——化用三國東吳大都督周瑜所作詩句", "〈鹿港乘桴記〉篇名「乘桴」——化用《論語》孔子「道不行，乘桴浮於海」之語，隱寓作者對亂世的感慨", "〈畫菊自序〉「竊慕管夫人之墨竹」——「管夫人」指春秋時期齊國名相管仲之妻"], "ans": 2, "exp": "(A)錯誤，三顧茅廬者為蜀漢昭烈帝劉備，非孫權。(B)錯誤，「月明星稀，烏鵲南飛」出自曹操〈短歌行〉，非周瑜所作。(C)正確，出自《論語・公冶長》，洪繻以此命名既寫實（乘竹筏遊鹿港），亦寄託乙未割臺後不願事敵、慨嘆道不行的遺民心境。(D)錯誤，「管夫人」指元代大書畫家趙孟頫之妻管道昇，素以擅畫墨竹聞名。", "hard": false, "core": "〈出師表〉、〈赤壁賦〉、〈鹿港乘桴記〉、〈畫菊自序〉"}, {"q": "關於核心古文十五篇重要作家的字號、別稱與文學史併稱，下列敘述最正確的是：", "opts": ["韓愈字退之，與白居易並稱「韓白」；蘇軾號東坡居士，與柳永並稱「蘇柳」", "歸有光號震川，世稱震川先生，其散文被清代桐城派尊為明文第一；蘇軾在詞壇開豪放派先河，與南宋辛棄疾並稱「蘇辛」", "陶淵明字元亮，世稱「五柳先生」，因曾官拜丞相而自號「陶彭澤」", "袁宏道字中郎，號石公，與韓愈、柳宗元合稱「公安三袁」"], "ans": 1, "exp": "(A)錯誤，韓愈在散文上與柳宗元並稱「韓柳」，詩歌上與孟郊並稱「韓孟」；蘇軾在詞壇與辛棄疾並稱「蘇辛」，詩壇與黃庭堅並稱「蘇黃」，柳永則為婉約派詞人。(B)正確。(C)錯誤，陶淵明僅官至彭澤令（縣令），未曾官拜丞相，且「陶彭澤」為後人以官職尊稱之。(D)錯誤，「公安三袁」指袁宗道、袁宏道、袁中道三兄弟，與唐代韓柳無關。", "hard": false, "core": "〈桃花源記〉、〈師說〉、〈赤壁賦〉、〈項脊軒志〉"}, {"q": "將高中古文十五篇中的作品依「成書或寫作時代先後」排列，下列哪一個選項的順序完全正確？", "opts": ["〈諫逐客書〉→〈燭之武退秦師〉→〈鴻門宴〉→〈出師表〉→〈桃花源記〉", "〈師說〉→〈赤壁賦〉→〈晚遊六橋待月記〉→〈項脊軒志〉→〈勞山道士〉", "〈鹿港乘桴記〉→〈勸和論〉→〈畫菊自序〉→〈勞山道士〉→〈項脊軒志〉", "〈諫逐客書〉→〈出師表〉→〈師說〉→〈赤壁賦〉→〈項脊軒志〉→〈勸和論〉→〈鹿港乘桴記〉"], "ans": 3, "exp": "(A)錯誤，〈燭之武退秦師〉（《左傳》，戰國初成書，記春秋事）早於〈諫逐客書〉（秦王政十年，西元前237年）。(B)錯誤，〈項脊軒志〉為明嘉靖年間歸有光所作，早於明萬曆年間袁宏道所作〈晚遊六橋待月記〉。(C)錯誤，時代順序顛倒（正確應為明〈項脊軒志〉→清初〈勞山道士〉→清咸豐〈勸和論〉→日治時期〈鹿港乘桴記〉→日治後期〈畫菊自序〉）。(D)正確，依序為：戰國末秦代（西元前237年）→三國蜀漢（227年）→中唐（802年）→北宋（1082年）→明中葉（嘉靖年間）→清代（1853年）→日治時期（1910年代前後）。", "hard": false, "core": "高中古文十五篇綜合"}] }
};

const BUILTIN_QB_SNAPSHOT = Object.fromEntries(
  Object.entries(QUESTION_BANK).map(([k, v]) => [k, { label: v.label, qs: [...v.qs] }])
);

function restoreCustomQuestionBanks(saveObj) {
  // Reset QUESTION_BANK to built-in snapshot first
  Object.keys(QUESTION_BANK).forEach(k => {
    if (!BUILTIN_QB_SNAPSHOT[k]) delete QUESTION_BANK[k];
    else QUESTION_BANK[k] = { label: BUILTIN_QB_SNAPSHOT[k].label, qs: [...BUILTIN_QB_SNAPSHOT[k].qs] };
  });
  const custom = saveObj && saveObj.customQuestionBanks;
  if (!custom || typeof custom !== 'object') return;
  Object.entries(custom).forEach(([code, bank]) => {
    if (!bank || !Array.isArray(bank.qs) || bank.qs.length === 0) return;
    if (bank.mode === 'merge' && QUESTION_BANK[code]) {
      const seen = new Set(QUESTION_BANK[code].qs.map(x => x.q));
      const added = bank.qs.filter(x => x && x.q && !seen.has(x.q));
      QUESTION_BANK[code] = {
        label: bank.label || QUESTION_BANK[code].label,
        qs: [...QUESTION_BANK[code].qs, ...added]
      };
    } else {
      QUESTION_BANK[code] = {
        label: bank.label || code,
        qs: [...bank.qs]
      };
    }
  });
}

/* ============================================================
   4. VERSION-SAFE SAVE SYSTEM & MIGRATION
   ============================================================ */
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getAccBonus(key) {
  if (!G || !Array.isArray(G.equippedAccessories)) return 0;
  let sum = 0;
  for (const id of G.equippedAccessories) {
    if (!id) continue;
    const acc = (G.accessories || []).find(a => a.id === id);
    if (!acc) continue;
    for (const af of acc.affixes) if (af.key === key) sum += af.val;
  }
  return sum;
}
function maxHpForLv(lv) {
  const base = 20 + (Math.min(100, Math.max(1, lv)) - 1) * 2 + getAccBonus('hpBonus');
  return Math.round(base * (1 + getAccBonus('hpPct') / 100));
}
function maxMpForLv(lv) {
  const base = 20 + (Math.min(100, Math.max(1, lv)) - 1) * 2 + getAccBonus('mpBonus');
  return Math.round(base * (1 + getAccBonus('mpPct') / 100));
}
function expToNextLv(lv) { return Math.round(35 + lv * 22 + lv * lv * 1.4); }

function generateWeapon(lv, rarity = '精良') {
  const rar = rarityByName(rarity);
  const pool = (typeof WEAPON_GACHA_POOL !== 'undefined' && WEAPON_GACHA_POOL[rar.id]) || [];
  if (pool.length) {
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const atk = Math.round((8 + lv * 2.4) * rar.mult);
    return {
      id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      name: tpl.name,
      rarity, level: lv, upgLv: 0, atk,
      element: tpl.element, style: tpl.style, effect: tpl.effect,
      spriteKey: tpl.spriteKey
    };
  }
  const elem = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
  const styles = ['sword','staff','axe','dagger','cannon','lance'];
  const styleNames = { sword:'之劍', staff:'魔杖', axe:'戰斧', dagger:'雙匕', cannon:'魔導砲', lance:'聖槍' };
  const style = styles[Math.floor(Math.random() * styles.length)];
  const effPool = WEAPON_EFFECTS.slice(1);
  const effect = (rar.id === 'common') ? 'none' : effPool[Math.floor(Math.random() * effPool.length)].id;
  const atk = Math.round((8 + lv * 2.4) * rar.mult);
  const prefixes = { '普通':'見習', '精良':'精鋼', '稀有':'秘銀', '史詩':'星辰', '傳說':'創世' };
  return {
    id: 'w_' + Date.now() + '_' + Math.floor(Math.random()*9999),
    name: `${prefixes[rarity] || '精良'}${elem.name}${styleNames[style]}`,
    rarity, level: lv, upgLv: 0, atk, element: elem.id, style, effect
  };
}

const MAX_FORGE_LV = 5;

function getWeaponUpgradeCost(w) {
  const isMythic = w && (w.rarity === '裂縫' || w.rarity === '神話' || w.rarity === 'mythic');
  const rarIdx = isMythic ? 5 : Math.max(0, RARITIES.findIndex(r => r.name === w.rarity || r.id === w.rarity));
  const baseByRarity = 2 * Math.pow(2, rarIdx); // 等比數列公比 2：普通2、精良4、稀有8、史詩16、傳說32、裂縫64
  const upgLv = w.upgLv || 0;
  return Math.round(baseByRarity * Math.pow(1.5, upgLv)); // 每升一階再依公比 1.5 等比遞增
}
function getWeaponUpgradeGain(w) {
  const rar = rarityByName(w.rarity);
  return Math.max(2, Math.round(2 + rar.mult * 2.2));
}
function getArmorUpgradeCost(a) {
  const isMythic = a && (a.rarity === '裂縫' || a.rarity === '神話' || a.rarity === 'mythic');
  const rarIdx = isMythic ? 5 : Math.max(0, RARITIES.findIndex(r => r.name === a.rarity || r.id === a.rarity));
  const baseByRarity = 2 * Math.pow(2, rarIdx);
  const upgLv = a.upgLv || 0;
  return Math.round(baseByRarity * Math.pow(1.5, upgLv));
}
function getArmorUpgradeGain(a) {
  const rar = rarityByName(a.rarity);
  return Math.max(2, Math.round(2 + rar.mult * 2.0));
}
function isRangedWeapon(w) {
  return w && (w.style === 'staff' || w.style === 'cannon');
}
function isMeleeWeapon(w) {
  return !isRangedWeapon(w);
}
function weaponRangeLabel(w) {
  return isRangedWeapon(w) ? '遠程' : '近戰';
}
function generateArmor(lv, rarity = '稀有') {
  const rar = rarityByName(rarity);
  const styles = ['leather','chain','cloth','plate','steam','astral'];
  const styleNames = { leather:'輕甲', chain:'鎖甲', cloth:'法袍', plate:'板甲', steam:'蒸氣甲', astral:'星界甲' };
  const style = styles[Math.floor(Math.random() * styles.length)];
  const buffPool = ARMOR_BUFFS.slice(1);
  const defBuff = (rar.id === 'common') ? 'none' : buffPool[Math.floor(Math.random() * buffPool.length)].id;
  const def = Math.max(4, Math.round((5 + lv * 1.8) * rar.mult));
  const prefixes = { '普通':'見習', '精良':'精工', '稀有':'秘銀', '史詩':'星辰', '傳說':'創世' };
  const spriteByStyleRar = {
    leather: { Common:'Adventurer_Common_ScoutVest', Rare:'Adventurer_Rare_RangerMantle', SSR:'Rogue_SSR_OniCrimsonGarb' },
    chain:   { Common:'Warrior_Common_IronChainmail', Rare:'Rogue_Rare_ChainShinobi', SSR:'Warrior_SSR_DragonlordArmor' },
    cloth:   { Common:'Mage_Common_ApprenticeRobe', Rare:'Mage_Rare_ArcanePurpleRobe', SSR:'Mage_SSR_AstralArchmageRobe' },
    plate:   { Common:'Warrior_Common_IronChainmail', Rare:'Warrior_Rare_SteelKnightPlate', SSR:'Warrior_SSR_DragonlordArmor' },
    steam:   { Common:'Adventurer_Common_ScoutVest', Rare:'Gunner_Rare_BrassBandolierCoat', SSR:'Gunner_SSR_RoyalSteamArmor' },
    astral:  { Common:'Cleric_Common_NoviceRobe', Rare:'Universal_Rare_GaleCloak', SSR:'Universal_SSR_MorningstarMantle' },
  };
  const tier = (rar.id === 'legend' || rar.id === 'epic') ? 'SSR' : (rar.id === 'rare' ? 'Rare' : 'Common');
  const spriteKey = (spriteByStyleRar[style] && spriteByStyleRar[style][tier]) || 'Adventurer_Common_ScoutVest';
  return {
    id: 'a_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
    name: `${prefixes[rarity] || '稀有'}${styleNames[style]}`,
    rarity, level: lv, def, style, defBuff, spriteKey
  };
}
function canClassEquipWeapon(classId, w) {
  if (!w) return true;
  if (classId === 'mage' || classId === 'cleric') return w.style === 'staff';  // 法師／牧師只能使用法杖
  if (classId === 'gunner') return w.style === 'cannon';                        // 砲師只能使用槍械類
  if (['rogue', 'warrior'].includes(classId)) return !isRangedWeapon(w);        // 盜賊／戰士不能使用遠程武器
  return true; // 探險家可使用所有武器（傷害 ×0.9）
}
function getWeaponEquipBlockReason(w, classId = (G ? G.classId : 'explorer'), playerLv = (G ? G.level : 1)) {
  if (!w) return null;
  if (!canClassEquipWeapon(classId, w)) return '職業不符';
  if ((w.level || 1) > playerLv) return `需 Lv.${w.level}`;
  return null;
}
function getCompanionHealPctByRarity(comp) {
  if (!comp) return 0.20;
  const r = String(comp.rarity || comp.rarityKey || '').toUpperCase();
  if (r === 'UR' || r === '究極稀有') return 0.50;
  if (r === 'SSR' || r === '超級稀有' || r === 'LEGEND' || r === '傳說' || r === '神話') return 0.40;
  if (r === 'R' || r === 'RARE' || r === '稀有') return 0.30;
  return 0.20;
}

function getCompanionTauntSuccessRate(comp) {
  if (!comp) return 0.20;
  const r = String(comp.rarity || comp.rarityKey || '').toUpperCase();
  if (r === 'UR' || r === '究極稀有') return 0.65;
  if (r === 'SSR' || r === '超級稀有' || r === 'LEGEND' || r === '傳說' || r === '神話') return 0.50;
  if (r === 'R' || r === 'RARE' || r === '稀有') return 0.30;
  return 0.20;
}

function isAttackTypeCompanion(comp) {
  if (!comp) return false;
  if (['回復', '坦輔', '輔助', '神話'].includes(comp.role)) return false;
  if (comp.species && ['dog', 'lizard', 'snake', 'cat', 'demon'].includes(comp.species)) return true;
  return ['近戰', '爆發', '遠程', '均衡', '科技', '傳說'].includes(comp.role);
}

function getCompanionRoleSkillText(role, comp = null) {
  const isUr = !!(comp && (comp.rarity === 'UR' || comp.rarityKey === 'ur'));
  const healPct = comp ? Math.round(getCompanionHealPctByRarity(comp) * 100) : null;
  const tauntPct = comp ? Math.round(getCompanionTauntSuccessRate(comp) * 100) : null;
  const mpRecPct = isUr ? 10 : 6;
  const supRatio = isUr ? '0.3' : '0.2';
  const atkRatio = isUr ? '0.65' : '0.5';
  const critDesc = isUr ? '35% 機率 1.6× 爆擊' : '25% 機率 1.5× 爆擊';
  const techDesc = isUr ? '穿透防禦 +25%' : '穿透防禦 +20%';
  const isUrHealSupport = isUr && (role === '回復' || role === '神話' || role === '輔助');
  if (isUrHealSupport) {
    return `👑 UR 奇蹟庇佑：50% 回復 60% 最大 HP、30% 回復 40% 最大 MP、10% 賦予隨機增益（3 回合）；未發動則協助攻擊（基礎攻×${supRatio}）`;
  }
  const map = {
    '坦輔': tauntPct !== null
      ? `🛡️ 嘲諷護衛：觸發後 ${tauntPct}% 成功吸引攻擊並減傷 65%；未發動技能才協助攻擊（基礎攻×${supRatio}）`
      : '🛡️ 嘲諷護衛：觸發後判定成功，吸引攻擊並減傷 65%；未發動技能才協助攻擊（基礎攻×0.2）',
    '回復': healPct !== null
      ? `💚 專精治癒：機率主動回復 ${healPct}% 最大 HP；未發動技能才協助攻擊（基礎攻×${supRatio}）`
      : '💚 專精治癒：機率主動為主角回血；未發動技能才協助攻擊（基礎攻×0.2）',
    '輔助': healPct !== null
      ? `💙 魔力支援：機率回復 ${mpRecPct}% MP 或 ${healPct}% 最大 HP；未發動技能才協助攻擊（基礎攻×${supRatio}）`
      : '💙 魔力支援：機率回復 6% MP 或回血；未發動技能才協助攻擊（基礎攻×0.2）',
    '科技': `⚡ 穿甲光束：攻擊力＝主角基礎攻×${atkRatio}（${techDesc}）`,
    '爆發': `💥 致命突襲：攻擊力＝主角基礎攻×${atkRatio}（${critDesc}）`,
    '近戰': `⚔️ 猛烈連爪：攻擊力＝主角基礎攻×${atkRatio}（${critDesc}）`,
    '遠程': `🏹 精準射擊：攻擊力＝主角基礎攻×${atkRatio}（穩定遠程支援）`,
    '均衡': `✨ 均衡支援：攻擊力＝主角基礎攻×${atkRatio}（協助攻擊為主）`,
    '傳說': `🌟 傳說威壓：攻擊力＝主角基礎攻×${atkRatio}（${critDesc}）`,
    '神話': `👑 神話庇佑：機率回復 ${healPct || 40}% 最大 HP 或 ${mpRecPct}% MP；未發動技能才協助攻擊（基礎攻×${supRatio}）`
  };
  return map[role] || '✨ 協助主角並肩作戰';
}
function getRaritySellPrice(rarityName) {
  if (rarityName === '裂縫' || rarityName === '神話' || rarityName === 'mythic') return 500;
  const idx = Math.max(0, RARITIES.findIndex(r => r.name === rarityName || r.id === rarityName));
  return 20 + idx * 20; // 等差數列（首項 20、公差 +20）：普通 20、精良 40、稀有 60、史詩 80、傳說 100
}
function getWeaponSellPrice(w) { return getRaritySellPrice(w.rarity); }
function getArmorSellPrice(a)  { return getRaritySellPrice(a.rarity); }
function getAccSellPrice(a)    { return getRaritySellPrice(a.rarity); }

function rollWeaponFromShards() {
  // 稀有以上總機率嚴格不超過 2%（傳說 0.2% + 史詩 0.5% + 稀有 1.3% = 2.0%；精良 38%；普通 60%）
  const r = Math.random();
  let rarity = '普通';
  if (r < 0.002) rarity = '傳說';
  else if (r < 0.007) rarity = '史詩';
  else if (r < 0.020) rarity = '稀有';
  else if (r < 0.400) rarity = '精良';

  const isHighTier = Math.random() < 0.10; // 10% 機率抽出高於目前等級的武器（不影響稀有以上 2% 上限）
  const targetLv = isHighTier
    ? Math.min(100, G.level + 6 + Math.floor(Math.random() * 10))
    : Math.max(1, Math.min(100, G.level + Math.floor(Math.random() * 3) - 1));
  const w = generateWeapon(targetLv, rarity);
  w._highTier = isHighTier;
  return w;
}

function createDefaultSave(username = '冒險者', pin = '1234', gender = 'male', cls = 'explorer', quizSem = '7-1') {
  const initStyle = cls === 'mage' ? 'staff' : cls === 'warrior' ? 'axe' : 'sword';
  const starterWep = { id: 'w_starter', name: '見習水之劍', rarity: '普通', level: 1, atk: 9, element: 'water', style: initStyle, effect: 'none' };
  const starterArmor = { id: 'a_starter', name: '見習旅人服', rarity: '普通', level: 1, def: 4, style: cls === 'mage' ? 'cloth' : 'leather', defBuff: 'none' };
  return {
    schemaVersion: SCHEMA_VERSION,
    account: { username, pin, cloudUrl: DEFAULT_CLOUD_URL },
    gender,
    classId: cls,
    hasJobChanged: false,
    level: 1,
    exp: 0,
    hp: 20,
    mp: 20,
    gold: 160,
    stamina: 2,
    maxStamina: 2,
    staminaDate: todayStr(),
    worldChestDate: todayStr(),
    worldOpenedChests: [],
    daily: { dayCount: 0, lastClaimDate: '' },
    gacha: { lastFreeDate: '', tenPullCycleCount: 0, tenPullCycleSsr: 0 },
    quizSem,
    clearedDungeons: [],
    savedDungeonRun: null,
    weapons: [starterWep],
    equippedWeaponId: starterWep.id,
    armors: [starterArmor],
    equippedArmorId: starterArmor.id,
    accessories: [],
    equippedAccessories: [null, null, null],
    armorLv: 1,
    shards: { weapon: 4, armor: 4 },
    shardsByRarity: { common: 4, fine: 2, rare: 0, epic: 0, legend: 0 },
    items: {
      hpPot: 4, mpPot: 3, hiHpPot: 0, hiMpPot: 0,
      atkElixir: 0, defElixir: 0,
      pocketWater: 0, pocketFire: 0, pocketGrass: 0, pocketLight: 0, pocketDark: 0,
      pocketAoeWater: 0, pocketAoeFire: 0, pocketAoeGrass: 0, pocketAoeLight: 0, pocketAoeDark: 0,
      summonTicket: 1, jobChanger: 0, smallKey: 0
    },
    companions: [],
    activeCompanions: [],
    homestead: {
      collectibles: { oakWood: 0, linenCloth: 0, copperGear: 0, crystalLamp: 0, jadeTile: 0, starRelic: 0 },
      furnitureCounts: { rug_cream: 1, plant_potted: 1, chair_wood: 1 },
      discoveredFurniture: ['rug_cream', 'plant_potted', 'chair_wood'],
      placedFurniture: [
        { uid: 'f_init_1', id: 'rug_cream', gx: 4, gy: 2 },
        { uid: 'f_init_2', id: 'plant_potted', gx: 2, gy: 0 },
        { uid: 'f_init_3', id: 'chair_wood', gx: 5, gy: 2 }
      ],
      floorTheme: 'oak',
      wallTheme: 'cream',
      unlockedThemes: ['oak', 'cream'],
      seeds: { wheat: 4, sugarcane: 2, herb: 2, firePepper: 0, frostBerry: 0, starWheat: 0 },
      ingredients: {
        wheat: 0, sugarcane: 0, herb: 0, firePepper: 0, frostBerry: 0, starWheat: 0,
        egg: 0, milk: 0, honey: 0, truffle: 0, starMilk: 0
      },
      farmPlots: Array.from({ length: 15 }, () => ({ cropId: null, plantedAt: 0, watered: false, accelSec: 0 })),
      animals: [
        { uid: 'an_init_1', typeId: 'light_chicken', name: '羽光雞 #1', lastProdAt: Date.now(), accelSec: 0, fed: false, petted: false, mood: 60 }
      ],
      foodCounts: {},
      discoveredFoods: [],
      activeMeal: null
    },
    stats: { quizCorrect: 0, quizTotal: 0, battlesWon: 0 },
    learnedSkills: [],
    equippedSkills: null,
    expeditions: { unlockedSlots: 1, teams: [] },
    riftDaily: { date: '', used: 0 },
    story: { seenF1: [], seenF8: [], seenGuides: [], seenReports: [], seenMidBoss: [], seenEnding: false, pendingEnding: false, enteredD7: false, seenFairyIntro: false, seenBattleIntro: false, lastGuidedDepartureDgId: 0 },
    recentQuestions: [],
    dailyQuizLog: { date: '', seen: {}, bag: {} },
    studyLog: { wrongBook: {}, bySubject: {}, mastered: {}, masteryClaimed: {}, bestStreak: 0, curStreak: 0 },
    customQuestionBanks: {},
    customPlugins: []
  };
}

function migrateSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const merged = {
    ...base, ...raw,
    account: { ...base.account, ...(raw.account || {}) },
    daily: { ...base.daily, ...(raw.daily || {}) },
    gacha: { ...base.gacha, ...(raw.gacha || {}) },
    shards: { ...base.shards, ...(raw.shards || {}) },
    shardsByRarity: { ...base.shardsByRarity, ...(raw.shardsByRarity || {}) },
    items: { ...base.items, ...(raw.items || {}) },
    homestead: (() => {
      const dh = base.homestead;
      const rh = (raw.homestead && typeof raw.homestead === 'object') ? raw.homestead : {};
      const counts = { ...dh.furnitureCounts, ...(rh.furnitureCounts && typeof rh.furnitureCounts === 'object' ? rh.furnitureCounts : {}) };
      const disc = Array.isArray(rh.discoveredFurniture)
        ? Array.from(new Set([...rh.discoveredFurniture]))
        : Array.from(new Set([...dh.discoveredFurniture, ...Object.keys(counts).filter(k => counts[k] > 0)]));
      return {
        collectibles: { ...dh.collectibles, ...(rh.collectibles && typeof rh.collectibles === 'object' ? rh.collectibles : {}) },
        furnitureCounts: counts,
        discoveredFurniture: disc,
        placedFurniture: Array.isArray(rh.placedFurniture) ? rh.placedFurniture : dh.placedFurniture.map(p => ({ ...p })),
        floorTheme: rh.floorTheme || dh.floorTheme,
        wallTheme: rh.wallTheme || dh.wallTheme,
        unlockedThemes: Array.isArray(rh.unlockedThemes) ? Array.from(new Set(['oak', 'cream', ...rh.unlockedThemes])) : [...dh.unlockedThemes],
        seeds: { ...dh.seeds, ...(rh.seeds && typeof rh.seeds === 'object' ? rh.seeds : {}) },
        ingredients: { ...dh.ingredients, ...(rh.ingredients && typeof rh.ingredients === 'object' ? rh.ingredients : {}) },
        farmPlots: (Array.isArray(rh.farmPlots) && rh.farmPlots.length === 15)
          ? rh.farmPlots.map(p => ({ cropId: p && p.cropId ? p.cropId : null, plantedAt: Number(p && p.plantedAt) || 0, watered: !!(p && p.watered), accelSec: Number(p && p.accelSec) || 0 }))
          : dh.farmPlots.map(p => ({ ...p })),
        animals: Array.isArray(rh.animals)
          ? rh.animals.filter(a => a && a.typeId).map(a => ({
              uid: a.uid || ('an_' + Math.random().toString(36).slice(2, 8)),
              typeId: a.typeId,
              name: a.name || a.typeId,
              lastProdAt: Number(a.lastProdAt) || Date.now(),
              accelSec: Number(a.accelSec) || 0,
              fed: !!a.fed,
              petted: !!a.petted,
              mood: typeof a.mood === 'number' ? a.mood : 60
            }))
          : dh.animals.map(a => ({ ...a })),
        foodCounts: (rh.foodCounts && typeof rh.foodCounts === 'object') ? { ...rh.foodCounts } : {},
        discoveredFoods: Array.isArray(rh.discoveredFoods) ? Array.from(new Set(rh.discoveredFoods)) : [],
        activeMeal: (rh.activeMeal && typeof rh.activeMeal === 'object' && rh.activeMeal.id && rh.activeMeal.battlesLeft > 0)
          ? { ...rh.activeMeal }
          : null
      };
    })(),
    stats: { ...base.stats, ...(raw.stats || {}) },
    riftDaily: (raw.riftDaily && typeof raw.riftDaily === 'object') ? { date: String(raw.riftDaily.date || ''), used: Number(raw.riftDaily.used || 0) } : { date: '', used: 0 },
    learnedSkills: Array.isArray(raw.learnedSkills) ? [...raw.learnedSkills] : [],
    equippedSkills: Array.isArray(raw.equippedSkills) ? [...raw.equippedSkills] : null,
    expeditions: (raw.expeditions && typeof raw.expeditions === 'object')
      ? {
          unlockedSlots: (raw.expeditions.unlockedSlots >= 2) ? 2 : 1,
          teams: Array.isArray(raw.expeditions.teams)
            ? raw.expeditions.teams.map(t => ({
                id: Number(t.id) || 1,
                realmId: t.realmId || null,
                compIds: Array.isArray(t.compIds) ? [...t.compIds] : [],
                startAt: Number(t.startAt) || 0,
                endAt: Number(t.endAt) || 0
              }))
            : []
        }
      : { unlockedSlots: 1, teams: [] },
    story: (raw.story && typeof raw.story === 'object')
      ? {
          seenF1: Array.isArray(raw.story.seenF1) ? [...raw.story.seenF1] : [],
          seenF8: Array.isArray(raw.story.seenF8) ? [...raw.story.seenF8] : [],
          seenGuides: Array.isArray(raw.story.seenGuides) ? [...raw.story.seenGuides] : [],
          seenReports: Array.isArray(raw.story.seenReports) ? [...raw.story.seenReports] : [],
          seenMidBoss: Array.isArray(raw.story.seenMidBoss) ? [...raw.story.seenMidBoss] : [],
          seenEnding: !!raw.story.seenEnding,
          pendingEnding: !!raw.story.pendingEnding,
          enteredD7: !!raw.story.enteredD7,
          seenFairyIntro: !!raw.story.seenFairyIntro,
          seenBattleIntro: !!raw.story.seenBattleIntro,
          lastGuidedDepartureDgId: Number(raw.story.lastGuidedDepartureDgId || 0)
        }
      : { seenF1: [], seenF8: [], seenGuides: [], seenReports: [], seenMidBoss: [], seenEnding: false, pendingEnding: false, enteredD7: false, seenFairyIntro: false, seenBattleIntro: false, lastGuidedDepartureDgId: 0 },
    recentQuestions: Array.isArray(raw.recentQuestions) ? raw.recentQuestions.slice(-200) : [],
    dailyQuizLog: (raw.dailyQuizLog && typeof raw.dailyQuizLog === 'object')
      ? {
          date: typeof raw.dailyQuizLog.date === 'string' ? raw.dailyQuizLog.date : '',
          seen: (raw.dailyQuizLog.seen && typeof raw.dailyQuizLog.seen === 'object') ? { ...raw.dailyQuizLog.seen } : {},
          bag:  (raw.dailyQuizLog.bag && typeof raw.dailyQuizLog.bag === 'object') ? { ...raw.dailyQuizLog.bag } : {}
        }
      : { date: '', seen: {}, bag: {} },
    studyLog: (raw.studyLog && typeof raw.studyLog === 'object')
      ? {
          wrongBook: (raw.studyLog.wrongBook && typeof raw.studyLog.wrongBook === 'object') ? { ...raw.studyLog.wrongBook } : {},
          bySubject: (raw.studyLog.bySubject && typeof raw.studyLog.bySubject === 'object') ? { ...raw.studyLog.bySubject } : {},
          mastered: (raw.studyLog.mastered && typeof raw.studyLog.mastered === 'object') ? { ...raw.studyLog.mastered } : {},
          masteryClaimed: (raw.studyLog.masteryClaimed && typeof raw.studyLog.masteryClaimed === 'object') ? { ...raw.studyLog.masteryClaimed } : {},
          bestStreak: Number(raw.studyLog.bestStreak) || 0,
          curStreak: Number(raw.studyLog.curStreak) || 0
        }
      : { wrongBook: {}, bySubject: {}, mastered: {}, masteryClaimed: {}, bestStreak: 0, curStreak: 0 },
    customQuestionBanks: (raw.customQuestionBanks && typeof raw.customQuestionBanks === 'object') ? raw.customQuestionBanks : {},
    customPlugins: Array.isArray(raw.customPlugins) ? raw.customPlugins : []
  };
  merged.schemaVersion = SCHEMA_VERSION;
  merged.account.cloudUrl = DEFAULT_CLOUD_URL;
  if (!Array.isArray(merged.weapons) || merged.weapons.length === 0) merged.weapons = base.weapons;
  merged.weapons = merged.weapons.map(w => {
    const clampedUpg = Math.min(MAX_FORGE_LV, Math.max(0, w.upgLv || 0));
    const fixedLv = (typeof w.level === 'number' && !isNaN(w.level) && w.level > 0) ? w.level : (w.isRiftMythic ? 70 : 1);
    return { style: 'sword', effect: 'none', ...w, level: fixedLv, upgLv: clampedUpg };
  });
  merged.armorLv = Math.min(MAX_FORGE_LV, Math.max(1, merged.armorLv || 1));
  if (merged.equippedWeaponId !== null && !merged.weapons.find(w => w.id === merged.equippedWeaponId)) merged.equippedWeaponId = merged.weapons[0].id;
  if (!Array.isArray(merged.armors) || merged.armors.length === 0) merged.armors = base.armors;
  merged.armors = merged.armors.map(a => {
    const clampedUpg = Math.min(MAX_FORGE_LV, Math.max(0, a.upgLv || 0));
    const fixedLv = (typeof a.level === 'number' && !isNaN(a.level) && a.level > 0) ? a.level : (a.isRiftMythic ? 70 : 1);
    return { ...a, level: fixedLv, upgLv: clampedUpg };
  });
  if (Array.isArray(merged.clearedDungeons)) {
    merged.clearedDungeons = merged.clearedDungeons.filter(id => Number(id) >= 1 && Number(id) <= 8);
  }
  if (!merged.armors.find(a => a.id === merged.equippedArmorId)) merged.equippedArmorId = merged.armors[0].id;
  if (!Array.isArray(merged.accessories)) merged.accessories = [];
  if (!Array.isArray(merged.equippedAccessories) || merged.equippedAccessories.length !== 3) merged.equippedAccessories = [null, null, null];
  if ((raw.schemaVersion || 0) < 6) {
    // 清除所有舊版存檔中的舊裝飾品，改用新版 5 稀有度百分比詞條系統
    merged.accessories = [];
    merged.equippedAccessories = [null, null, null];
  }
  const validCompIds = new Set(COMPANION_POOL.map(c => c.id));
  if ((raw.schemaVersion || 0) < 5) {
    merged.companions = [];
    merged.activeCompanions = [];
  } else {
    merged.companions = Array.isArray(merged.companions) ? merged.companions.filter(id => validCompIds.has(id)) : [];
    merged.activeCompanions = Array.isArray(merged.activeCompanions)
      ? merged.activeCompanions.filter(id => validCompIds.has(id) && merged.companions.includes(id)).slice(0, 2)
      : [];
  }
  if (!CLASSES[merged.classId]) merged.classId = 'explorer';
  if (typeof raw.hasJobChanged !== 'boolean') {
    merged.hasJobChanged = (CLASSES[merged.classId] && CLASSES[merged.classId].tier === 2);
  }
  if (!merged.items) merged.items = {};
  if (typeof merged.items.jobChanger !== 'number' || isNaN(merged.items.jobChanger)) merged.items.jobChanger = 0;
  const today = todayStr();
  if (merged.staminaDate !== today) {
    merged.stamina = Math.max(merged.stamina, merged.maxStamina || 2);
    merged.staminaDate = today;
  }
  if (merged.worldChestDate !== today || !Array.isArray(merged.worldOpenedChests)) {
    merged.worldOpenedChests = [];
    merged.worldChestDate = today;
  }
  restoreCustomQuestionBanks(merged);
  restoreCustomPlugins(merged);
  return merged;
}

const STORAGE_KEY = 'ISEKAI_SCI_RPG_ACCOUNTS_V1';
const ACTIVE_KEY = 'ISEKAI_SCI_RPG_ACTIVE_V1';

function safeGetLS(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSetLS(k, v) { try { localStorage.setItem(k, v); } catch {} }
function safeRemoveLS(k) { try { localStorage.removeItem(k); } catch {} }

function loadAllLocalAccounts() {
  const raw = safeGetLS(STORAGE_KEY);
  if (!raw) return {};
  try { return JSON.parse(raw) || {}; } catch { return {}; }
}
function saveAccountLocal(saveObj) {
  if (!saveObj || saveObj._isGuestPlaceholder) return;
  const uname = saveObj.account && saveObj.account.username ? String(saveObj.account.username).trim() : '';
  if (!uname) return;
  const all = loadAllLocalAccounts();
  const key = uname.toLowerCase();
  all[key] = saveObj;
  safeSetLS(STORAGE_KEY, JSON.stringify(all));
  safeSetLS(ACTIVE_KEY, key);
}

/* ============================================================
   5. GLOBAL GAME STATE
   ============================================================ */
let G = null; // Player Save State
let MODE = 'world'; // 'world' | 'dungeon' | 'battle'
let animTick = 0;

// Dungeon runtime state
let DG = null;
// Battle runtime state
let BT = null;
// Battle entry transition state
const BATTLE_TRANSITION = { active: false, enemy: null, startTime: 0, duration: 760, switched: false };

// Virtual Joystick & Keyboard input
const INPUT = { dx: 0, dy: 0, keys: {} };

/* ============================================================
   6. DOM REFERENCES & HELPERS
   ============================================================ */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const miniCanvas = document.getElementById('minimapCanvas');
const miniCtx = miniCanvas.getContext('2d');
const hudAvatar = document.getElementById('hudAvatar');
const hudAvatarCtx = hudAvatar.getContext('2d');

const $ = id => document.getElementById(id);
let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function getWeapon() {
  if (G && G.equippedWeaponId === null) {
    return { id: null, name:'徒手（未裝備）', level:1, atk:0, element:'water', style:'none', effect:'none', rarity:'普通', unequipped:true };
  }
  return (G && G.weapons && G.weapons.find(w => w.id === G.equippedWeaponId)) || (G && G.weapons && G.weapons[0]) || { name:'木劍', level:1, atk:8, element:'water', style:'sword', effect:'none', rarity:'普通' };
}
function unequipIncompatibleGear() {
  const unequipped = [];
  if (!G) return unequipped;
  if (G.equippedWeaponId !== null) {
    const curWep = G.weapons && G.weapons.find(w => w.id === G.equippedWeaponId);
    if (curWep && (!canClassEquipWeapon(G.classId, curWep) || (curWep.level || 1) > (G.level || 1))) {
      G.equippedWeaponId = null;
      unequipped.push(curWep.name);
    }
  }
  if (typeof canClassEquipArmor === 'function' && G.equippedArmorId !== null) {
    const curArm = G.armors && G.armors.find(a => a.id === G.equippedArmorId);
    if (curArm && !canClassEquipArmor(G.classId, curArm)) {
      G.equippedArmorId = null;
      unequipped.push(curArm.name);
    }
  }
  return unequipped;
}
function getArmor() {
  return (G && G.armors && G.armors.find(a => a.id === G.equippedArmorId)) || (G && G.armors && G.armors[0]) || { name:'旅人服', level:1, def:4, style:'leather', defBuff:'none', rarity:'普通' };
}
function getClass() { return CLASSES[G.classId] || CLASSES.explorer; }
function getSkillReqLvForClass(classId, skillId) {
  const sched = SKILL_UNLOCK_SCHEDULE[classId];
  if (sched && typeof sched[skillId] === 'number') return sched[skillId];
  return (SKILLS[skillId] && typeof SKILLS[skillId].reqLv === 'number') ? SKILLS[skillId].reqLv : 1;
}
function canClassUseSkillCard(classId, skillId) {
  const sk = SKILLS[skillId];
  if (!sk || !Array.isArray(sk.allowedClasses)) return true;
  return sk.allowedClasses.includes(classId);
}
function ensureSkillLoadoutState() {
  if (!G) return { learned: [], equipped: [] };
  const cls = getClass();
  const classSkillIds = (cls && Array.isArray(cls.skills)) ? cls.skills.filter(id => id !== 'normal' && SKILLS[id]) : [];
  if (!Array.isArray(G.learnedSkills)) G.learnedSkills = [];
  // 確保所有符合當前職業與等級的技能皆已存入技能庫（永久保存）
  classSkillIds.forEach(id => {
    const req = getSkillReqLvForClass(cls.id, id);
    if ((G.level || 1) >= req && !G.learnedSkills.includes(id)) {
      G.learnedSkills.push(id);
    }
  });
  const classSkillSet = new Set(classSkillIds);
  // 初始化或清理已裝備技能槽（上限 8 格，普攻不佔格；只允許目前職業技能或符合條件的技能卡）
  if (!Array.isArray(G.equippedSkills)) {
    G.equippedSkills = G.learnedSkills
      .filter(id => (classSkillSet.has(id) || (SKILLS[id] && SKILLS[id].isCard)) && canClassUseSkillCard(cls.id, id))
      .slice(0, MAX_EQUIPPED_SKILLS);
  } else {
    const validLearned = new Set(G.learnedSkills);
    G.equippedSkills = G.equippedSkills
      .filter((id, idx, arr) => id && id !== 'normal' && SKILLS[id] && validLearned.has(id) && (classSkillSet.has(id) || SKILLS[id].isCard) && canClassUseSkillCard(cls.id, id) && arr.indexOf(id) === idx)
      .slice(0, MAX_EQUIPPED_SKILLS);
  }
  return { learned: G.learnedSkills, equipped: G.equippedSkills };
}
function getLearnedSkillsForPlayer() {
  return ensureSkillLoadoutState().learned;
}
function getEquippedSkillsForPlayer() {
  return ensureSkillLoadoutState().equipped;
}
function hasEquippedPassive(skillId) {
  if (!G || !skillId) return false;
  const eq = ensureSkillLoadoutState().equipped;
  return eq.includes(skillId);
}
function getSkillCost(sk) {
  if (sk.costType === 'hp' && sk.costPct) {
    let hpCost = Math.ceil(maxHpForLv(G.level) * sk.costPct);
    if (sk.cat === 'melee' && typeof hasGearSet === 'function' && hasGearSet('oniShadow')) {
      hpCost = Math.max(1, Math.ceil(hpCost * 0.75));
    }
    if (sk.cat === 'melee' && hasEquippedPassive('pas_martial_prodigy')) {
      hpCost = Math.max(1, Math.ceil(hpCost * 0.5));
    }
    if (hasEquippedPassive('sc_overload')) {
      hpCost = Math.max(1, Math.ceil(hpCost * 1.25));
    }
    return hpCost;
  }
  // MP cost is always fixed (10~90 for paid skills, 0 for restoreMp) and never scales with level
  let mpCost = sk.cost || 0;
  if (mpCost > 0 && sk.cat === 'magic' && typeof hasGearSet === 'function' && hasGearSet('astralMage')) {
    mpCost = Math.max(1, Math.ceil(mpCost * 0.80));
  }
  if (mpCost > 0 && (sk.cat === 'magic' || sk.cat === 'tech') && hasEquippedPassive('pas_magic_prodigy')) {
    mpCost = Math.max(1, Math.ceil(mpCost * 0.5));
  }
  if (mpCost > 0 && hasEquippedPassive('sc_overload')) {
    mpCost = Math.max(1, Math.ceil(mpCost * 1.25));
  }
  return mpCost;
}
function getBaseStatForLv(lv) { return 10 + (Math.min(100, Math.max(1, lv)) - 1) * 2; } // +2 per level!
function getPlayerMelee() {
  const base = getBaseStatForLv(G.level) * getClass().meleeMul;
  return Math.round(base * (1 + getAccBonus('atkPct') / 100));
}
function getPlayerRanged() {
  const base = getBaseStatForLv(G.level) * getClass().rangedMul;
  return Math.round(base * (1 + getAccBonus('atkPct') / 100));
}
function getPlayerDef() {
  const arm = getArmor();
  const base = getBaseStatForLv(G.level) * getClass().defMul + arm.def + G.armorLv * 2;
  return Math.round(base * (1 + getAccBonus('defPct') / 100));
}
const SaveSystem = {
  timer: null,
  statusText: '就緒（Drive 文件存檔架構 v3.0）',
  statusKind: 'idle',

  getUrl() {
    return DEFAULT_CLOUD_URL;
  },

  // Deterministic lightweight hash matching Drive file backend passHash
  makePassHash(user, pin) {
    const str = String(user || '').trim().toLowerCase() + '::' + String(pin || '').trim() + '::ISEKAI_V3';
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  },

  async ping(urlOverride = null) {
    const url = (urlOverride || this.getUrl()).trim();
    if (!url.startsWith('https://')) return { ok: false, error: '請輸入有效的 HTTPS 網頁應用程式網址' };
    try {
      const res = await fetch(url + '?test=1', { method: 'GET', redirect: 'follow', credentials: 'omit' });
      const txt = await res.text();
      try {
        const j = JSON.parse(txt);
        if (j && j.ok) return { ok: true, message: `🟢 雲端資料夾連線正常（${j.folder || '玩家存檔資料庫_Players'}）` };
      } catch {}
      return { ok: false, error: '收到非 JSON 回應（請確認已貼上 Drive 文件版程式碼且「誰可以存取」設為「所有人」）' };
    } catch {
      return { ok: false, error: '預覽視窗跨網域受限（請點「🌐 開啟後台寫入測試」或下載 HTML 檔開啟即可雙向同步）' };
    }
  },

  // Write player_<user>.json to Google Drive folder (exact Steampunk Tavern proven pattern!)
  async upsertCloud() {
    if (!G || !G.account || !G.account.username) return { ok: false, error: '無有效帳號' };
    const url = this.getUrl().trim();
    const user = G.account.username.trim();
    const passHash = this.makePassHash(user, G.account.pin);
    const bodyStr = JSON.stringify({ user, passHash, data: G });
    try {
      const res = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyStr
      });
      const txt = await res.text();
      const j = JSON.parse(txt);
      if (j.ok) {
        this.statusKind = 'ok';
        this.statusText = `🟢 已寫入雲端文件 ${j.file || ('player_' + user + '.json')} (${new Date().toLocaleTimeString()})`;
        if($('btnAccount').querySelector('span')) $('btnAccount').querySelector('span').textContent = '存檔已同步';
        return j;
      }
      this.statusKind = 'err';
      this.statusText = j.error === 'wrong_password' ? '🔴 密碼 (PIN) 與雲端文件不符' : `🔴 寫入失敗：${j.error}`;
      if($('btnAccount').querySelector('span')) $('btnAccount').querySelector('span').textContent = '存檔異常';
      return j;
    } catch {
      // Safe no-cors fallback for opaque iframe origins
      try {
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          redirect: 'follow',
          credentials: 'omit',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyStr
        });
        this.statusKind = 'compat';
        this.statusText = `🟡 已送出雲端文件寫入 (${new Date().toLocaleTimeString()}，相容模式)`;
        if($('btnAccount').querySelector('span')) $('btnAccount').querySelector('span').textContent = '存檔已送出';
        return { ok: true, opaque: true };
      } catch (e2) {
        this.statusKind = 'err';
        this.statusText = '🔴 網路連線失敗：' + e2.message;
        return { ok: false, error: e2.message };
      }
    }
  },

  // Read player_<user>.json via simple GET (zero CORS preflight!)
  async loadCloud(username, pin) {
    const url = this.getUrl().trim();
    const user = String(username || '').trim();
    const passHash = this.makePassHash(user, pin);
    const qUrl = `${url}?user=${encodeURIComponent(user)}&passHash=${encodeURIComponent(passHash)}`;
    try {
      const res = await fetch(qUrl, { method: 'GET', redirect: 'follow', credentials: 'omit' });
      const txt = await res.text();
      const j = JSON.parse(txt);
      if (j.ok && j.found && j.data) {
        this.statusKind = 'ok';
        this.statusText = `🟢 已讀取雲端文件存檔 (${new Date().toLocaleTimeString()})`;
        return { ok: true, saveData: j.data };
      }
      if (j.ok && !j.found) return { ok: false, error: '雲端資料夾中尚無此帳號文件，請先建立角色或執行備份。' };
      return { ok: false, error: j.error === 'wrong_password' ? '密碼 (PIN) 不正確！' : (j.error || '讀取失敗') };
    } catch {
      return { ok: false, error: '無法連線至雲端資料夾（請確認網路或下載 HTML 開啟）' };
    }
  },

  scheduleAutoSync() {
    if (!G || !G.account || !G.account.username || !this.getUrl()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.upsertCloud(); }, 2000);
  }
};

function persist(skipCloud = false) {
  if (!G || G._isGuestPlaceholder) return;
  saveAccountLocal(G);
  updateTopHud();
  if (!skipCloud) {
    if($('btnAccount') && $('btnAccount').querySelector('span')) $('btnAccount').querySelector('span').textContent = '同步中...';
    SaveSystem.scheduleAutoSync();
  }
}

function rebuildCombinedQuestionBanks() {
  if (typeof QUESTION_BANK === 'undefined' || !QUESTION_BANK) return;
  const defs = [
    {
      code: 'jh-sci-all',
      label: '國中自然總複習（7-1～9-2 全範圍混抽）',
      sources: ['7-1', '7-2', '8-1', '8-2', '9-1', '9-2']
    },
    {
      code: 'sh-chi-all',
      label: '高中國文總複習（古文＋國學混抽）',
      sources: ['h-chi', '9-3']
    }
  ];
  defs.forEach(def => {
    const merged = [];
    def.sources.forEach(srcCode => {
      const b = QUESTION_BANK[srcCode];
      if (!b || !Array.isArray(b.qs)) return;
      b.qs.forEach((q, idx) => {
        if (!q || !q.q) return;
        merged.push({ ...q, _origSem: srcCode, _origIdx: idx });
      });
    });
    if (merged.length > 0) {
      QUESTION_BANK[def.code] = { label: def.label, isCombined: true, qs: merged };
    }
  });
}
rebuildCombinedQuestionBanks();

function gainExp(amount) {
  if (G.level >= 100) return null;
  const oldLv = G.level;
  const oldMaxHp = maxHpForLv(oldLv);
  const oldMaxMp = maxMpForLv(oldLv);
  const oldMelee = getPlayerMelee();
  const oldRanged = getPlayerRanged();
  const oldDef = getPlayerDef();

  G.exp += amount;
  let leveled = false;
  while (G.level < 100 && G.exp >= expToNextLv(G.level)) {
    G.exp -= expToNextLv(G.level);
    G.level++;
    G.hp = maxHpForLv(G.level);
    G.mp = maxMpForLv(G.level);
    leveled = true;
  }
  if (!leveled) return null;

  const newLv = G.level;
  const newMaxHp = maxHpForLv(newLv);
  const newMaxMp = maxMpForLv(newLv);
  const newMelee = getPlayerMelee();
  const newRanged = getPlayerRanged();
  const newDef = getPlayerDef();
  const cls = getClass();
  const prevLearned = Array.isArray(G.learnedSkills) ? G.learnedSkills.slice() : [];
  const unlockedSkills = (cls && Array.isArray(cls.skills) ? cls.skills : [])
    .filter(id => id !== 'normal' && SKILLS[id])
    .filter(id => {
      const req = getSkillReqLvForClass(cls.id, id);
      return req > oldLv && req <= newLv && !prevLearned.includes(id);
    })
    .map(id => SKILLS[id]);
  // 寫入已習得技能庫；若未滿 8 格則自動裝備，已滿 8 格則放入待替換提示
  ensureSkillLoadoutState();
  const overflowSkills = [];
  unlockedSkills.forEach(sk => {
    if (!G.learnedSkills.includes(sk.id)) G.learnedSkills.push(sk.id);
    if (G.equippedSkills.length < MAX_EQUIPPED_SKILLS) {
      if (!G.equippedSkills.includes(sk.id)) G.equippedSkills.push(sk.id);
    } else {
      overflowSkills.push(sk);
    }
  });
  const unlockedClass = (oldLv < 30 && newLv >= 30);

  AudioSys.sfxWin();
  showToast(`🎉 升級了！目前 Lv.${newLv}（HP/MP 全滿）${unlockedClass ? ' — 已解鎖轉職！' : ''}`);
  return {
    oldLv, newLv,
    oldMaxHp, newMaxHp, hpDiff: newMaxHp - oldMaxHp,
    oldMaxMp, newMaxMp, mpDiff: newMaxMp - oldMaxMp,
    oldMelee, newMelee, meleeDiff: newMelee - oldMelee,
    oldRanged, newRanged, rangedDiff: newRanged - oldRanged,
    oldDef, newDef, defDiff: newDef - oldDef,
    unlockedSkills,
    overflowSkills,
    unlockedClass
  };
}

