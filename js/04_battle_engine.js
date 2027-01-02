// === [模組 4] 戰鬥邏輯 (Turn-Based Combat Engine & Multi-Enemy Queue) — 原 script L7452-L9129 ===
/* ============================================================
   11. TURN-BASED COMBAT ENGINE (6 Skill Categories + Quiz Enemies)
   ============================================================ */
function beginBattleTransition(enemyEntity) {
  if (!enemyEntity || BATTLE_TRANSITION.active || MODE === 'battle') return;
  if (typeof closeMenu === 'function') closeMenu();
  if ($('modalBackdrop') && $('modalBackdrop').classList.contains('open') && typeof closeModal === 'function') closeModal();
  const isCalEnter = !!(enemyEntity && enemyEntity.isCalamity);
  if (isCalEnter) {
    if (AudioSys && typeof AudioSys.pauseBgm === 'function') AudioSys.pauseBgm();
    if (AudioSys && typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(2.25, 0.92);
    if (AudioSys && typeof AudioSys.playHeartbeat === 'function') AudioSys.playHeartbeat(1.6);
  } else {
    if (AudioSys && typeof AudioSys.sfxEncounter === 'function') AudioSys.sfxEncounter();
  }
  // 進入戰鬥即重置同層停留未開戰計時器
  if (DG) {
    DG.idleFloorMs = 0;
    DG.killerWarned = false;
    DG.killerSpawnedByTimer = false;
    DG._lastDungeonTickMs = performance.now();
  }
  BATTLE_TRANSITION.active = true;
  BATTLE_TRANSITION.enemy = enemyEntity;
  BATTLE_TRANSITION.startTime = performance.now();
  BATTLE_TRANSITION.duration = isCalEnter ? 2600 : 760;
  BATTLE_TRANSITION.switched = false;
  updateTopHud();
  const c = $('battleTransitionCanvas');
  if (c) {
    c.style.display = 'block';
    c.style.pointerEvents = 'auto';
  }
}

function renderBattleTransition() {
  const c = $('battleTransitionCanvas');
  if (!BATTLE_TRANSITION.active || !c) return;
  const elapsed = performance.now() - BATTLE_TRANSITION.startTime;
  const t = Math.max(0, Math.min(1, elapsed / BATTLE_TRANSITION.duration));
  const tCtx = c.getContext('2d');
  const W = c.width, H = c.height;
  tCtx.clearRect(0, 0, W, H);

  const isCalTr = !!(BATTLE_TRANSITION.enemy && BATTLE_TRANSITION.enemy.isCalamity);
  const switchAt = isCalTr ? 0.78 : 0.72;
  // Switch into actual battle scene once the screen is fully covered
  if (t >= switchAt && !BATTLE_TRANSITION.switched) {
    BATTLE_TRANSITION.switched = true;
    const targetEnemy = BATTLE_TRANSITION.enemy;
    if (targetEnemy) startBattle(targetEnemy);
  }

  // 殺手怪物專屬：2.6 秒緩慢壓迫雜訊過場
  if (isCalTr) {
    if (t < 0.44) {
      const p1 = t / 0.44;
      const slowPulse = 0.35 + 0.50 * Math.abs(Math.sin(p1 * Math.PI * 1.5));
      tCtx.fillStyle = `rgba(98, 6, 30, ${slowPulse.toFixed(3)})`;
      tCtx.fillRect(0, 0, W, H);

      // 緩慢撕裂畫面的斜向暗紅裂痕
      tCtx.save();
      tCtx.strokeStyle = `rgba(255, 65, 102, ${(0.92 * Math.sin(p1 * Math.PI)).toFixed(3)})`;
      tCtx.lineWidth = 14;
      tCtx.beginPath();
      tCtx.moveTo(W * (1 - p1 * 0.92), 0);
      tCtx.lineTo(W * (1 - p1 * 0.92) - 210, H);
      tCtx.stroke();
      tCtx.strokeStyle = `rgba(255, 225, 235, ${(0.65 * Math.sin(p1 * Math.PI)).toFixed(3)})`;
      tCtx.lineWidth = 3;
      tCtx.stroke();

      // 四周密集電視雜訊雪花與橫向掃描撕裂
      for (let i = 0; i < 120; i++) {
        const band = i % 4;
        let sx = 0, sy = 0;
        const sw = 12 + Math.floor(Math.random() * 52);
        const sh = 3 + Math.floor(Math.random() * 7);
        if (band === 0) { sx = Math.random() * W; sy = Math.random() * (H * 0.25); }
        else if (band === 1) { sx = Math.random() * W; sy = H - Math.random() * (H * 0.25); }
        else if (band === 2) { sx = Math.random() * (W * 0.16); sy = Math.random() * H; }
        else { sx = W - Math.random() * (W * 0.16); sy = Math.random() * H; }
        tCtx.fillStyle = (i % 3 === 0) ? 'rgba(255,60,104,0.58)' : (i % 5 === 0) ? 'rgba(70,235,255,0.42)' : 'rgba(245,245,255,0.52)';
        tCtx.fillRect(Math.round(sx), Math.round(sy), sw, sh);
      }

      // 微微顫抖的巨大警告字樣
      const jx = Math.round((Math.random() - 0.5) * 6 * (1 - p1 * 0.5));
      const jy = Math.round((Math.random() - 0.5) * 4);
      const txtAlpha = Math.min(1, p1 * 2.2);
      tCtx.font = 'bold 46px sans-serif';
      tCtx.textAlign = 'center';
      tCtx.fillStyle = `rgba(0, 0, 0, ${(0.75 * txtAlpha).toFixed(2)})`;
      tCtx.fillText('【 ☠ 殺手怪物襲來 】', W / 2 + jx + 3, H / 2 + jy + 15);
      tCtx.fillStyle = `rgba(255, 205, 218, ${txtAlpha.toFixed(2)})`;
      tCtx.fillText('【 ☠ 殺手怪物襲來 】', W / 2 + jx, H / 2 + jy + 12);
      tCtx.restore();
    } else if (t < 0.78) {
      const p2 = (t - 0.44) / 0.34;
      const ease = 1 - Math.pow(1 - p2, 2.2);
      const rows = 14;
      const rowH = Math.ceil(H / rows);
      tCtx.fillStyle = '#07030c';
      for (let r = 0; r < rows; r++) {
        const w = Math.ceil(W * ease);
        const x = (r % 2 === 0) ? 0 : (W - w);
        tCtx.fillRect(x, r * rowH, w, rowH + 1);
      }
      // 血紅色閘門邊緣
      if (p2 < 0.96) {
        tCtx.fillStyle = '#ff3864';
        for (let r = 0; r < rows; r++) {
          const w = Math.ceil(W * ease);
          const edgeX = (r % 2 === 0) ? Math.max(0, w - 5) : Math.min(W - 5, W - w);
          tCtx.fillRect(edgeX, r * rowH, 5, rowH + 1);
        }
      }
      // 殘留微弱雜訊與警告字樣漸隱
      for (let i = 0; i < 40; i++) {
        const edgeY = (i % 2 === 0) ? Math.random() * (H * 0.18) : H - Math.random() * (H * 0.18);
        tCtx.fillStyle = `rgba(255,70,110,${(0.35 * (1 - p2)).toFixed(2)})`;
        tCtx.fillRect(Math.round(Math.random() * W), Math.round(edgeY), 16 + Math.floor(Math.random() * 48), 2 + Math.floor(Math.random() * 5));
      }
      tCtx.font = 'bold 42px sans-serif';
      tCtx.textAlign = 'center';
      tCtx.fillStyle = `rgba(255, 190, 210, ${(0.9 * (1 - p2 * 0.65)).toFixed(2)})`;
      tCtx.fillText('【 ☠ 殺手怪物襲來 】', W / 2, H / 2 + 12);
    } else {
      const p3 = (t - 0.78) / 0.22;
      const open = p3 * p3;
      const halfH = Math.ceil((H / 2) * (1 - open));
      if (halfH > 0) {
        tCtx.fillStyle = '#07030c';
        tCtx.fillRect(0, 0, W, halfH);
        tCtx.fillRect(0, H - halfH, W, halfH);
        tCtx.fillStyle = 'rgba(255, 56, 100, 0.78)';
        tCtx.fillRect(0, Math.max(0, halfH - 3), W, 3);
        tCtx.fillRect(0, H - halfH, W, 3);
      }
    }
    if (t >= 1) {
      BATTLE_TRANSITION.active = false;
      BATTLE_TRANSITION.enemy = null;
      c.style.display = 'none';
      c.style.pointerEvents = 'none';
      tCtx.clearRect(0, 0, W, H);
    }
    return;
  }

  // Phase 1 (0.00 -> 0.32): Double retro encounter flash + diagonal slash
  if (t < 0.32) {
    const p1 = t / 0.32;
    const pulse = Math.abs(Math.sin(p1 * Math.PI * 2));
    tCtx.fillStyle = `rgba(255, 250, 215, ${(pulse * 0.72).toFixed(3)})`;
    tCtx.fillRect(0, 0, W, H);

    // Crisp diagonal battle-encounter slash flash
    tCtx.save();
    tCtx.strokeStyle = `rgba(255, 224, 102, ${(0.85 * Math.sin(p1 * Math.PI)).toFixed(3)})`;
    tCtx.lineWidth = 8;
    tCtx.beginPath();
    tCtx.moveTo(W * (1 - p1), 0);
    tCtx.lineTo(W * (1 - p1) - 180, H);
    tCtx.stroke();
    tCtx.restore();
  }
  // Phase 2 (0.32 -> 0.72): Alternating horizontal NDS pixel-shutter bars closing
  else if (t < 0.72) {
    const p2 = (t - 0.32) / 0.40;
    const ease = 1 - Math.pow(1 - p2, 2);
    const rows = 12;
    const rowH = Math.ceil(H / rows);
    tCtx.fillStyle = '#090714';
    for (let r = 0; r < rows; r++) {
      const w = Math.ceil(W * ease);
      const x = (r % 2 === 0) ? 0 : (W - w);
      tCtx.fillRect(x, r * rowH, w, rowH + 1);
    }
    // Bright gold leading edge on shutters
    if (p2 < 0.95) {
      tCtx.fillStyle = '#ffd859';
      for (let r = 0; r < rows; r++) {
        const w = Math.ceil(W * ease);
        const edgeX = (r % 2 === 0) ? Math.max(0, w - 4) : Math.min(W - 4, W - w);
        tCtx.fillRect(edgeX, r * rowH, 4, rowH + 1);
      }
    }
  }
  // Phase 3 (0.72 -> 1.00): Shutters open from center to reveal battle scene
  else {
    const p3 = (t - 0.72) / 0.28;
    const open = p3 * p3;
    const halfH = Math.ceil((H / 2) * (1 - open));
    if (halfH > 0) {
      tCtx.fillStyle = '#090714';
      tCtx.fillRect(0, 0, W, halfH);
      tCtx.fillRect(0, H - halfH, W, halfH);
      tCtx.fillStyle = 'rgba(255, 216, 89, 0.65)';
      tCtx.fillRect(0, Math.max(0, halfH - 2), W, 2);
      tCtx.fillRect(0, H - halfH, W, 2);
    }
  }

  if (t >= 1) {
    BATTLE_TRANSITION.active = false;
    BATTLE_TRANSITION.enemy = null;
    c.style.display = 'none';
    c.style.pointerEvents = 'none';
    tCtx.clearRect(0, 0, W, H);
    updateTopHud();
  }
}

function drawEliteAura(c, cx, cy, rx, ry, tick = 0) {
  const pulse = 0.5 + 0.5 * Math.sin(tick * 0.14);
  c.save();
  // 外層熾紅能量光環（貼合戰鬥場地扁平透視）
  c.fillStyle = `rgba(255, 48, 86, ${(0.24 + pulse * 0.20).toFixed(2)})`;
  c.beginPath();
  c.ellipse(cx, cy, rx + 4 + pulse * 2.5, ry + 1.5 + pulse * 1, 0, 0, Math.PI * 2);
  c.fill();
  // 中層亮金氣場圈
  c.strokeStyle = `rgba(255, 200, 64, ${(0.58 + pulse * 0.34).toFixed(2)})`;
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(cx, cy, rx + pulse * 1.5, ry + pulse * 0.8, 0, 0, Math.PI * 2);
  c.stroke();
  // 內部上升的強化氣場光點粒子（6 顆螺旋上升）
  for (let i = 0; i < 6; i++) {
    const p = ((tick * 0.04 + i / 6) % 1);
    const ang = tick * 0.08 + i * (Math.PI / 3);
    const pxPos = cx + Math.cos(ang) * (rx * 0.85);
    const pyPos = cy - p * (ry * 3.8 + 18);
    c.fillStyle = i % 2 === 0
      ? `rgba(255, 224, 102, ${(1 - p).toFixed(2)})`
      : `rgba(255, 86, 112, ${(1 - p).toFixed(2)})`;
    c.fillRect(Math.round(pxPos - 1.5), Math.round(pyPos - 1.5), 3, 3);
  }
  c.restore();
}

function startBattle(enemyEntity) {
  const hasExplicitLv = enemyEntity && typeof enemyEntity.lv === 'number' && !isNaN(enemyEntity.lv) && enemyEntity.lv > 0;
  let baseLv = hasExplicitLv
    ? Math.max(1, Math.min(100, Math.round(enemyEntity.lv)))
    : Math.max(1, DG.dungeon.minLv + (DG.floor - 1));
  const isBig = enemyEntity.isBigBoss;
  const isMid = enemyEntity.isMidBoss;
  const isCalamity = !!enemyEntity.isCalamity && ((!isBig && !isMid) || !!(DG && DG.isRift));
  // 已通關地下城：開戰前再校驗一次，若玩家在該層升級導致殺手低於玩家超過 5 等，上修為剛好低玩家 5 等
  if (isCalamity && DG && DG.dungeon && G && Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(DG.dungeon.id)) {
    const minClearedCalLv = Math.max(1, Math.min(100, (G.level || 1) - 5));
    if (baseLv < minClearedCalLv) {
      baseLv = minClearedCalLv;
      enemyEntity.lv = baseLv;
    }
  }
  const isLeader = !!enemyEntity.isLeader;
  const isElite = !!enemyEntity.isElite && !isBig && !isMid && !isCalamity;
  const hpMult = isBig ? 5.2 : isMid ? 3.1 : isCalamity ? 3.6 : isLeader ? 1.55 : 1.25;
  const atkMult = isBig ? 2.15 : isMid ? 1.78 : isCalamity ? 1.85 : isLeader ? 1.65 : 1.45;
  const dpRosterCfg = enemyEntity.dpId
    ? ((typeof DP_SLIME_ROSTER !== 'undefined' && DP_SLIME_ROSTER[enemyEntity.dpId])
      || (typeof DP_LIZARDMAN_ROSTER !== 'undefined' && DP_LIZARDMAN_ROSTER[enemyEntity.dpId])
      || (typeof DP_ROBOT_ROSTER !== 'undefined' && DP_ROBOT_ROSTER[enemyEntity.dpId])
      || (typeof DP_BOSS_ALL_ROSTER !== 'undefined' && DP_BOSS_ALL_ROSTER[enemyEntity.dpId])
      || (typeof DP_CALAMITY_ROSTER !== 'undefined' && DP_CALAMITY_ROSTER[enemyEntity.dpId])
      || null)
    : null;
  const dpSt = dpRosterCfg ? { hp: dpRosterCfg.hp, atk: dpRosterCfg.atk, def: dpRosterCfg.def, el: [dpRosterCfg.element.charAt(0).toUpperCase() + dpRosterCfg.element.slice(1)] }
    : ((typeof DP_CREATURE_STATS !== 'undefined' && enemyEntity.dpId) ? DP_CREATURE_STATS[enemyEntity.dpId] : null);
  const hpFactor = dpSt ? Math.max(0.88, Math.min(1.18, dpSt.hp / (isBig ? 260 : 85))) : 1.0;
  const atkFactor = dpSt ? Math.max(0.88, Math.min(1.18, dpSt.atk / (isBig ? 140 : 75))) : 1.0;
  const defFactor = dpSt ? Math.max(0.88, Math.min(1.18, dpSt.def / (isBig ? 120 : 70))) : 1.0;
  // 依新傷害公式重新設計三階怪物 HP：
  // - 基礎怪物（史萊姆）：可被適當武器＋低威力技能 1 擊打倒
  // - 中等怪物（蜥蜴人）：至少承受 2 下中等威力技能傷害
  // - 高等怪物（機器人）：至少承受 3 下中等威力技能傷害
  const kindKey = String(enemyEntity.kind || '').toLowerCase();
  let eMaxHp;
  if (isBig) {
    eMaxHp = Math.round((180 + baseLv * 11.2) * 4.8 * hpFactor);
  } else if (isMid) {
    eMaxHp = Math.round((180 + baseLv * 11.2) * 2.8 * hpFactor);
  } else if (isCalamity) {
    eMaxHp = Math.round((180 + baseLv * 11.2) * 3.0 * hpFactor);
  } else if (kindKey === 'slime') {
    eMaxHp = Math.round((15 + baseLv * 3.2) * (isLeader ? 1.12 : 1.0) * hpFactor);
  } else if (kindKey === 'robot') {
    eMaxHp = Math.round((265 + baseLv * 16.5) * (isLeader ? 1.2 : 1.0) * hpFactor);
  } else if (kindKey === 'lizard') {
    // 蜥蜴人 HP 下修：介於同等級主角普攻約 3 次即可打倒的界內
    eMaxHp = Math.round((26 + baseLv * 6.5) * (isLeader ? 1.15 : 1.0) * hpFactor);
  } else {
    eMaxHp = Math.round((180 + baseLv * 11.2) * (isLeader ? 1.2 : 1.0) * hpFactor);
  }
  // 菁英魔物強化：血量 ×1.5
  if (isElite) eMaxHp = Math.round(eMaxHp * 1.5);

  const elMap = { Fire:'fire', Water:'water', Ice:'water', Grass:'grass', Poison:'grass', Electric:'light', Steel:'light', Earth:'grass', Dark:'dark', Ghost:'dark', Light:'light', Psychic:'light', Dragon:'fire' };
  const weakMap = { fire:'water', water:'grass', grass:'fire', dark:'light', light:'dark' };
  const mappedRes = (dpSt && dpSt.el && dpSt.el[0] && elMap[dpSt.el[0]]) ? elMap[dpSt.el[0]] : null;
  const shuffled = [...ELEMENTS].sort(() => Math.random() - 0.5);
  const resist = mappedRes || shuffled[0].id;
  let weak = (mappedRes && weakMap[mappedRes]) ? weakMap[mappedRes] : shuffled[1].id;
  if (weak === resist) {
    weak = (ELEMENTS.find(e => e.id !== resist) || ELEMENTS[0]).id;
  }

  BT = {
    entity: enemyEntity,
    enemy: {
      name: enemyEntity.name,
      dpId: enemyEntity.dpId || null,
      kind: enemyEntity.kind,
      pal: enemyEntity.pal,
      dgId: enemyEntity.dgId,
      isLeader: !!enemyEntity.isLeader,
      isElite,
      isCalamity,
      tint: enemyEntity.tint,
      lv: baseLv,
      hp: eMaxHp,
      maxHp: eMaxHp,
      // 菁英魔物強化：攻擊力 ×1.2；機器人（非 Boss／殺手）基礎攻擊下修；#1 大 Boss 期初驗收攻擊略溫和
      atk: Math.round((8 + baseLv * 2.35) * atkMult * atkFactor * 0.75 * (isElite ? 1.2 : 1.0) * ((kindKey === 'robot' && !isBig && !isMid && !isCalamity) ? 0.55 : 1.0) * ((isBig && !(DG && DG.isRift) && Number(enemyEntity.dgId) === 1) ? 0.82 : 1.0)),
      def: Math.round((3 + baseLv * 1.28) * (isBig ? 1.45 : (isMid || isCalamity) ? 1.25 : 1) * defFactor),
      resist, weak,
      defDebuff: 0,
      breakMax: isBig ? ((!(DG && DG.isRift) && Number(enemyEntity.dgId) === 1) ? 2 : 3) : isMid ? 2 : 0,
      breakShield: isBig ? ((!(DG && DG.isRift) && Number(enemyEntity.dgId) === 1) ? 2 : 3) : isMid ? 2 : 0,
      brokenTurns: 0
    },
    bossState: (isBig && !(DG && DG.isRift) && Number(enemyEntity.dgId) >= 1 && Number(enemyEntity.dgId) <= 8)
      ? { dgId: Number(enemyEntity.dgId), turn: 0, summoned1: false, summoned2: false, phoenixRevived: false, phase: 1, shiftTurns: 0, pDefDebuff: 0 }
      : null,
    calamity: isCalamity ? (() => {
      const _hasCalSet = (typeof hasCalamitySetBonus === 'function') && hasCalamitySetBonus();
      return {
        active: true,
        family: enemyEntity.calamityFamily || (dpRosterCfg ? dpRosterCfg.family : 'elder'),
        element: enemyEntity.calamityElem || resist,
        diff: baseLv - G.level,
        suppressed: _hasCalSet ? ((baseLv - G.level) > 0) : ((baseLv - G.level) > -5), // 2件套【殺手剋星】同等級即破壓；否則需高出5等
        doomTurn: _hasCalSet ? 13 : 10, // 2件套延後暗夜詛咒至第13回合
        setActive: _hasCalSet,
        ward: ((enemyEntity.calamityFamily || (dpRosterCfg && dpRosterCfg.family)) === 'angel') ? 1 : 0,
        spearCharge: false,
        frenzy: false,
        sanity: ((enemyEntity.calamityFamily || (dpRosterCfg && dpRosterCfg.family)) === 'elder') ? 1 : 0,
        turnCount: 0,
        firstTurnGuard: true
      };
    })() : null,
    gutsUsed: false,
    voidHitCount: 0,
    setFlags: {
      dragonCounter: 0,
      seraphWard: 0,
      brassShield: (typeof hasGearSet === 'function' && hasGearSet('brassSteam')) ? 2 : 0,
      frostChill: 0
    },
    buffs: { atk: 0, def: 0, crit: 0, rally: 0, aegis: 0, itemAtk: 0, itemDef: 0, foodRegen: 0, foodDef: 0, foodCrit: 0, foodImmune: 0, foodAtk: 0, foodMpRegen: 0, foodLifesteal: 0, foodShield: 0, foodGuaranteeCrit: 0, foodImmConfuse: 0, foodImmAll: 0 },
    eBuffs: { atk: 0, def: 0, healCount: 0 },
    pStatus: { paralyze: 0, poisonStacks: [], confuse: 0 },
    eStatus: { paralyze: 0, poisonStacks: [], confuse: 0 },
    menuView: 'main', // 'main' | 'skills' | 'items'
    autoBattle: !!window._autoBattlePref,
    autoTimer: null,
    busy: false,
    floats: [],
    fx: [],
    reinforcements: [],
    reinforceCalled: false,
    targetIdx: 0,
    heroLunge: 0,
    enemyLunge: 0,
    shake: 0,
    shakeDx: 1,
    shakeDy: 0.4,
    hitStop: 0,
    enemyFlash: 0,
    enemySquash: 0,
    heroFlash: 0,
    speedLineTick: 0,
    particles: [],
    turnCount: 0,
    totalDmgTaken: 0,
    weakHits: 0,
    critHits: 0,
    breakCount: 0,
    nextIntent: null
  };

  if ($('battleLogList')) $('battleLogList').innerHTML = '';
  if (typeof AudioSys !== 'undefined') {
    if (enemyEntity && enemyEntity.isCalamity && typeof AudioSys.startKillerDread === 'function') {
      AudioSys.startKillerDread();
    } else if (typeof AudioSys.playBgm === 'function') {
      const isBossBgm = !!(enemyEntity && (enemyEntity.isBigBoss || enemyEntity.isMidBoss));
      AudioSys.playBgm(isBossBgm ? 'boss' : 'battle');
    }
  }
  setMode('battle');
  renderBattleUI();
  $('battleCmdPanel').style.display = 'flex';
  // Enemy First-Strike probability increases with Dungeon Depth (id) AND Floor Depth (floor)!
  // 盜賊職業被動：必定先手攻擊（敵人先制率歸零）
  const isRogueFirstStrike = (G && G.classId === 'rogue');
  const dgDepth = DG ? DG.dungeon.id : 1;
  const flDepth = DG ? DG.floor : 1;
  const firstStrikeChance = isRogueFirstStrike
    ? 0
    : Math.min(0.68, (dgDepth - 1) * 0.02 + (flDepth - 1) * 0.055 + (isBig ? 0.12 : isMid ? 0.06 : 0));
  const pat = DUNGEON_ATTACK_PATTERNS[dgDepth] || DUNGEON_ATTACK_PATTERNS[1];
  if (BT.calamity && BT.calamity.active) {
    const introMap = {
      angel:   '「……俯首。爾等無資格直視神罰。」',
      mawworm: '「四周傳來數十張嘴同時咀嚼的濕黏聲響……」',
      elder:   '「你聽見了不該聽見的劇本低語。」'
    };
    const lvTag = BT.calamity.suppressed ? 'Lv.??' : `Lv.${BT.enemy.lv}`;
    setBattleLog(`☠ 遭遇殺手怪物 ${BT.enemy.name}（${lvTag}）！${introMap[BT.calamity.family] || ''}`, 'enemy');
    if (BT.calamity.setActive) {
      setBattleLog('✦ 套裝共鳴【☠ 殺手剋星】發動！殺手位格壓制門檻放寬（同等級即破壓），【暗夜詛咒】延後至第 13 回合！', 'heal');
    }
    if (BT.calamity.suppressed) {
      setBattleLog('⚠️ 壓倒性的位格威壓籠罩四周！你造成的傷害大幅衰減，建議儘快【拼死逃離】！', 'enemy');
    } else {
      setBattleLog('✦ 你的氣勢粉碎了殺手怪物的威壓！現在可以全力迎戰！', 'heal');
    }
    if (BT.calamity.family === 'angel') {
      setBattleLog('🛡️ 【神聖庇護】聖光護盾展開（以弱點／魔法／重擊／暴擊可擊破）！', 'enemy');
    } else if (BT.calamity.family === 'elder') {
      setBattleLog('👁️ 【不可名狀之低語】理智動搖 1/3（滿 3 層觸發混亂＋流失MP；恢復／輔助技可舒緩）！', 'enemy');
    }
  } else {
    setBattleLog(`⚔️ 遭遇 ${BT.enemy.name}（Lv.${BT.enemy.lv}｜特性：${pat.name}）！`);
  }
  // 被動技能開戰自動生效（攻擊大師／防禦大師）
  if (typeof hasEquippedPassive === 'function') {
    if (hasEquippedPassive('pas_atk_master')) {
      BT.buffs.atk = Math.max(BT.buffs.atk || 0, 3);
      setBattleLog('⚔️ 被動【攻擊大師】發動！開戰自動提升攻擊力 3 回合！', 'heal');
    }
    if (hasEquippedPassive('pas_def_master')) {
      BT.buffs.def = Math.max(BT.buffs.def || 0, 3);
      setBattleLog('🛡️ 被動【防禦大師】發動！開戰自動提升防禦力 3 回合！', 'heal');
    }
  }
  // 戰前餐 Buff 開場生效通知與 MP 回復
  const activeMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  if (activeMeal && activeMeal.buff) {
    if (activeMeal.buff.startHpPct) {
      const hRec = Math.max(1, Math.round(maxHpForLv(G.level) * activeMeal.buff.startHpPct));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + hRec);
      addFloatText(`+${hRec} HP`, 162, 152, '#68f2b8');
    }
    if (activeMeal.buff.startMpPct) {
      const rec = Math.max(1, Math.round(maxMpForLv(G.level) * activeMeal.buff.startMpPct));
      G.mp = Math.min(maxMpForLv(G.level), G.mp + rec);
      addFloatText(`+${rec} MP`, 162, 165, '#78c5ff');
    }
    const mInfo = (typeof RECIPE_BY_ID !== 'undefined' && RECIPE_BY_ID[activeMeal.id]) ? RECIPE_BY_ID[activeMeal.id].effectText : '';
    setBattleLog(`🍽️ 戰前餐【${activeMeal.name}】生效中（剩餘 ${activeMeal.battlesLeft} 場）${mInfo ? '｜' + mInfo : ''}`, 'heal');
  }

  const beginOpeningTurn = () => {
    if (!BT) return;
    if (!isRogueFirstStrike && Math.random() < firstStrikeChance) {
      BT.busy = true;
      renderBattleUI();
      setBattleLog(`⚡ 地下城深層警戒！${BT.enemy.name} 搶先發動先制攻擊！（先制率 ${Math.round(firstStrikeChance * 100)}%）`, 'enemy');
      setTimeout(() => {
        if (!BT) return;
        runEnemyTurnQueue();
      }, 550);
    } else {
      BT.busy = false;
      renderBattleUI();
      setBattleLog(isRogueFirstStrike
        ? `🗡️ 盜賊被動【疾影先制】發動！必定取得先手！請選擇行動。`
        : `🟢 我方取得先手！請選擇行動。`);
      maybeTriggerAutoBattle();
    }
  };

  const startFlow = () => {
    if (typeof maybeTriggerBattleTutorial === 'function' && maybeTriggerBattleTutorial(false, () => {
      if (!BT) return;
      beginOpeningTurn();
    })) {
      BT.busy = true;
      renderBattleUI();
      return;
    }
    beginOpeningTurn();
  };

  if (!isBig && !isMid && !isCalamity && !BT.reinforceCalled && Math.random() < 0.10) {
    BT.reinforceCalled = true;
    BT.busy = true;
    renderBattleUI();
    triggerBattleReinforcement(startFlow);
  } else {
    startFlow();
  }
}

function getActiveEnemyTarget() {
  if (!BT) return null;
  const idx = BT.targetIdx || 0;
  if (idx === 0 && BT.enemy.hp > 0) return BT.enemy;
  if (idx > 0 && BT.reinforcements && BT.reinforcements[idx - 1] && BT.reinforcements[idx - 1].hp > 0) {
    return BT.reinforcements[idx - 1];
  }
  if (BT.enemy.hp > 0) { BT.targetIdx = 0; return BT.enemy; }
  if (BT.reinforcements && BT.reinforcements.length) {
    for (let i = 0; i < BT.reinforcements.length; i++) {
      if (BT.reinforcements[i].hp > 0) { BT.targetIdx = i + 1; return BT.reinforcements[i]; }
    }
  }
  return BT.enemy;
}

function setBattleTarget(idx) {
  if (!BT) return;
  if (idx === 0) {
    if (BT.enemy.hp <= 0) return;
    BT.targetIdx = 0;
  } else {
    const r = BT.reinforcements && BT.reinforcements[idx - 1];
    if (!r || r.hp <= 0) return;
    BT.targetIdx = idx;
  }
  AudioSys.sfxClick();
  renderBattleUI();
}

function summonBossMinions(specs) {
  if (!BT || !Array.isArray(specs) || !specs.length) return [];
  if (!Array.isArray(BT.reinforcements)) BT.reinforcements = [];
  // 清理已陣亡小怪槽位，確保場上同時最多 2 隻增援小怪
  BT.reinforcements = BT.reinforcements.filter(r => r && r.hp > 0);
  const spawned = [];
  const mainBoss = BT._mainEnemyRef || BT.enemy;
  const baseLv = Math.max(1, (mainBoss && mainBoss.lv) ? mainBoss.lv - 1 : 1);
  const dgId = (mainBoss && mainBoss.dgId) || (DG && DG.dungeon ? DG.dungeon.id : 1);
  const weakByElem = { fire: 'water', water: 'grass', grass: 'fire', dark: 'light', light: 'dark' };

  for (const sp of specs) {
    if (BT.reinforcements.length >= 2) break;
    const kind = sp.kind || 'slime';
    const elem = sp.elem || 'grass';
    const weak = sp.weak || weakByElem[elem] || 'fire';
    const hpBase = kind === 'slime' ? (24 + baseLv * 4.5) : kind === 'lizard' ? (38 + baseLv * 7.8) : (68 + baseLv * 11.5);
    const maxHp = Math.max(18, Math.round(hpBase * (sp.hpMul || 1.0)));
    const atk = Math.max(6, Math.round((8 + baseLv * 2.0) * (kind === 'robot' ? 0.92 : kind === 'lizard' ? 0.88 : 0.72) * (sp.atkMul || 1.0)));
    const def = Math.max(2, Math.round((3 + baseLv * 1.1) * (kind === 'robot' ? 1.45 : kind === 'lizard' ? 0.95 : 0.70) * (sp.defMul || 1.0)));
    const minion = {
      name: sp.name,
      dpId: sp.dpId,
      kind,
      pal: null,
      dgId,
      isLeader: false,
      tint: sp.tint || '#8fc96e',
      lv: baseLv,
      hp: maxHp,
      maxHp,
      atk,
      def,
      resist: elem,
      weak,
      defDebuff: 0,
      stunned: 0,
      lizardStatus: sp.status || null,
      bossMinionTag: sp.roleTag || null,
      reinfIdx: BT.reinforcements.length + 1
    };
    BT.reinforcements.push(minion);
    spawned.push(minion);
  }
  BT.reinforcements.forEach((r, i) => { r.reinfIdx = i + 1; });
  return spawned;
}

function checkBossReactiveHooks() {
  if (!BT || !BT.bossState) return false;
  const bs = BT.bossState;
  const mainBoss = BT._mainEnemyRef || BT.enemy;
  if (!mainBoss) return false;

  // #5 終結機械巨神：擊破任一召喚機兵時觸發「蒸氣過熱（防禦下降 2 回合）」
  if (bs.dgId === 5 && mainBoss.hp > 0 && Array.isArray(BT.reinforcements)) {
    BT.reinforcements.forEach(r => {
      if (r && r.kind === 'robot' && r.hp <= 0 && !r._overheatTriggered) {
        r._overheatTriggered = true;
        mainBoss.defDebuff = Math.max(mainBoss.defDebuff || 0, 2);
        BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#ff6e3b', tick: 0, max: 24 });
        addFloatText('🔥蒸氣過熱!', 448, 138, '#ff9b54');
        setBattleLog('⚙️ 機兵遭到擊破！終結機械巨神發生【蒸氣過熱】，防禦力大幅下降 2 回合！', 'heal');
      }
    });
  }

  // #7 緋紅不死鳥：首度血量歸零觸發「浴火重生」（僅 1 次）
  if (bs.dgId === 7 && mainBoss.hp <= 0 && !bs.phoenixRevived) {
    bs.phoenixRevived = true;
    mainBoss.hp = Math.max(1, Math.ceil(mainBoss.maxHp * 0.35));
    mainBoss.atk = Math.round(mainBoss.atk * 1.20);
    mainBoss.breakShield = mainBoss.breakMax || 3;
    mainBoss.charged = false;
    BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#ff5226', tick: 0, max: 32 });
    BT.shake = 18;
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxCrit) AudioSys.sfxCrit();
    addFloatText('🔥浴火重生!', 440, 132, '#ff7847');
    const revivedAdds = summonBossMinions([
      { kind: 'slime', dpId: 'slime_fire_hd', name: '熾焰史萊姆', elem: 'fire', tint: '#f28c28', roleTag: 'fire_add' },
      { kind: 'robot', dpId: 'robot_fire_hd', name: '熔爐機兵',   elem: 'fire', tint: '#c93b2b', roleTag: 'fire_robot' }
    ]);
    const addTxt = revivedAdds.length ? `並召喚了 ${revivedAdds.map(m => m.name).join('與')}！` : '';
    setBattleLog(`🔥 【浴火重生】緋紅不死鳥化為烈焰復活（恢復 35% HP、攻擊 +20%），${addTxt}`, 'enemy');
    renderBattleUI();
    return true;
  }
  return false;
}

function areAllEnemiesDefeated() {
  if (!BT) return true;
  checkBossReactiveHooks();
  if (BT.enemy.hp > 0) return false;
  if (BT.reinforcements && BT.reinforcements.some(r => r.hp > 0)) return false;
  return true;
}

function triggerBattleReinforcement(onDone) {
  if (!BT) return;
  const addCount = Math.random() < 0.5 ? 1 : 2;
  const banner = $('battleWarningBanner');
  const sub = $('battleWarningSub');
  if (sub) sub.textContent = `${BT.enemy.name} 正在呼叫增援！`;
  if (banner) banner.classList.add('show');
  AudioSys.sfxWrong();
  setBattleLog(`🚨 WARNING！${BT.enemy.name} 發出了求救信號，正在呼叫增援！`, 'enemy');

  setTimeout(() => {
    if (!BT) {
      if (banner) banner.classList.remove('show');
      return;
    }
    for (let i = 0; i < addCount; i++) {
      BT.reinforcements.push({
        name: BT.enemy.name,
        dpId: BT.enemy.dpId,
        kind: BT.enemy.kind,
        pal: BT.enemy.pal,
        dgId: BT.enemy.dgId,
        isLeader: BT.enemy.isLeader,
        tint: BT.enemy.tint,
        lv: BT.enemy.lv,
        hp: BT.enemy.maxHp,
        maxHp: BT.enemy.maxHp,
        atk: BT.enemy.atk,
        def: BT.enemy.def,
        resist: BT.enemy.resist,
        weak: BT.enemy.weak,
        defDebuff: 0,
        stunned: 0,
        reinfIdx: i + 1
      });
    }
    if (sub) sub.textContent = `增援抵達！出現了 ${addCount} 名「${BT.enemy.name}」！`;
    AudioSys.sfxHit();
    setBattleLog(`⚠️ 增援抵達！額外出現了 ${addCount} 名「${BT.enemy.name}」！`, 'enemy');
    renderBattleUI();
    setTimeout(() => {
      if (banner) banner.classList.remove('show');
      if (!BT) return;
      if (onDone) onDone();
    }, 650);
  }, 950);
}

// 命中敵人弱點時，有 1/5（20%）機率觸發「Chance 追擊機會」答題
const CHANCE_TRIGGER_RATE = 0.2;

function triggerChanceOpportunity(target, atkType, onResume) {
  // 與中 Boss 戰鬥時不觸發弱點追擊（僅保留弱點震懾）
  const isMidBossBattle = !!(BT && BT.entity && BT.entity.isMidBoss);
  if (!BT || BT._chanceActive || !target || target.hp <= 0 || isMidBossBattle) {
    if (onResume) onResume();
    return;
  }
  BT._chanceActive = true;
  BT.busy = true;
  if (BT.autoTimer) { clearTimeout(BT.autoTimer); BT.autoTimer = null; }

  const isBoss = !!(target === BT.enemy && BT.entity && BT.entity.isBigBoss);
  const targetLabel = `${target.name}${target.reinfIdx ? '（增援 #' + target.reinfIdx + '）' : ''}`;
  const banner = $('battleChanceBanner');
  const sub = $('battleChanceSub');
  if (sub) {
    sub.textContent = isBoss
      ? `命中 Boss 弱點！答對追加「主角攻擊力＋武器傷害」重擊！`
      : `命中弱點！答對即可直接擊殺「${targetLabel}」！`;
  }
  if (banner) banner.classList.add('show');
  AudioSys.sfxChest();
  setBattleLog(`💚 Chance！命中「${targetLabel}」的弱點，觸發追擊機會！`);

  setTimeout(() => {
    if (banner) banner.classList.remove('show');
    if (!BT || target.hp <= 0) {
      if (BT) BT._chanceActive = false;
      if (BT && areAllEnemiesDefeated()) handleBattleWin();
      else if (BT && onResume) onResume();
      return;
    }
    launchSingleQuiz(G.quizSem, (correct) => {
      if (!BT) return;
      try {
        if (correct) {
          const fxPos = (target === BT.enemy)
            ? { x: 458, y: 186 }
            : (BT.reinforcements && BT.reinforcements[0] === target)
              ? { x: 372, y: 162 }
              : { x: 526, y: 166 };
          BT.heroLunge = 18;
          BT.fx = BT.fx || [];
          if (isBoss) {
            const wep = (typeof getWeapon === 'function') ? getWeapon() : null;
            const charAtk = (atkType === 'ranged') ? getPlayerRanged()
              : (atkType === 'melee') ? getPlayerMelee()
              : Math.max(getPlayerMelee(), getPlayerRanged());
            const bonusDmg = Math.max(1, Math.round(charAtk + (wep ? wep.atk : 0)));
            target.hp = Math.max(0, target.hp - bonusDmg);
            BT.fx.push({ type: 'chanceFinish', x: fxPos.x, y: fxPos.y, tick: 0, max: 30, isKill: target.hp <= 0 });
            if (typeof triggerHitJuice === 'function') {
              triggerHitJuice({ isCrit: true, isWeak: true, isKill: target.hp <= 0, elemKey: 'grass', x: fxPos.x, y: fxPos.y });
            }
            BT.speedLineTick = Math.max(BT.speedLineTick || 0, 16);
            AudioSys.sfxCrit();
            addFloatText(`追擊 -${bonusDmg}`, fxPos.x - 16, fxPos.y - 44, '#4cff95', { kind: 'crit', scale: 1.22, life: 68 });
            setBattleLog(`💚 Chance 追擊成功！答對題目，對 Boss「${target.name}」追加造成 ${bonusDmg} 傷害（主角攻擊力＋武器傷害）！`);
          } else {
            target.hp = 0;
            BT.fx.push({ type: 'chanceFinish', x: fxPos.x, y: fxPos.y, tick: 0, max: 38, isKill: true });
            BT.hitStop = Math.max(BT.hitStop || 0, 9);
            BT.shake = Math.max(BT.shake || 0, 22);
            BT.shakeDx = 1.0; BT.shakeDy = 0.85;
            BT.enemyFlash = Math.max(BT.enemyFlash || 0, 7);
            BT.speedLineTick = Math.max(BT.speedLineTick || 0, 20);
            spawnElemParticles(fxPos.x, fxPos.y, 'grass', 24, true);
            spawnElemParticles(fxPos.x, fxPos.y, 'light', 12, false);
            AudioSys.sfxCrit();
            addFloatText('追擊擊殺!', fxPos.x - 18, fxPos.y - 48, '#5effa3', { kind: 'crit', scale: 1.25, life: 74 });
            setBattleLog(`💚 Chance 追擊成功！答對題目，直接擊殺了「${targetLabel}」！`);
          }
        } else {
          addFloatText('追擊失敗', 455, 140, '#b8b2cc');
          setBattleLog('😢 Chance 追擊答錯，錯失了本次追擊機會。');
        }
      } catch (err) {
        console.error('[triggerChanceOpportunity] error:', err);
      } finally {
        if (BT) {
          BT._chanceActive = false;
          renderBattleUI();
          if (areAllEnemiesDefeated()) {
            setTimeout(() => { if (BT) handleBattleWin(); }, correct ? 980 : 650);
          } else {
            setTimeout(() => { if (BT && onResume) onResume(); }, correct ? 820 : 600);
          }
        }
      }
    }, '追擊機會', false);
  }, 950);
}

function applyStatusTo(targetSide, statusType) {
  if (!BT) return '';
  const st = targetSide === 'player' ? BT.pStatus : BT.eStatus;
  const maxHp = targetSide === 'player' ? maxHpForLv(G.level) : BT.enemy.maxHp;
  const fxX = targetSide === 'player' ? 162 : 458;
  const fxY = targetSide === 'player' ? 170 : 148;

  // 戰前餐與料理異常狀態免疫判定 ＋ 深淵呼喚（無視殺手怪物異常）
  if (targetSide === 'player') {
    if (BT.calamity && BT.calamity.active && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_call')) {
      return '（深淵呼喚免疫異常）';
    }
    const meal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    const mb = meal && meal.buff ? meal.buff : null;
    const mealImm = mb && (
      (statusType === 'poison' && mb.immunePoison) ||
      (statusType === 'paralyze' && mb.immuneParalyze) ||
      (statusType === 'confuse' && mb.immuneConfuse)
    );
    const drinkImm = BT.buffs && (
      BT.buffs.foodImmAll > 0 ||
      (BT.buffs.foodImmune > 0 && (statusType === 'paralyze' || statusType === 'confuse')) ||
      (BT.buffs.foodImmConfuse > 0 && statusType === 'confuse')
    );
    const _armImm = (typeof getArmor === 'function') ? getArmor() : null;
    if (_armImm && _armImm.defBuff === 'sanityCloak' && statusType === 'confuse') {
      addFloatText('🛡️清明免疫!', fxX, fxY, '#c084fc');
      return '（防具【清明結界】免疫了混亂狀態！）';
    }
    if (mealImm || drinkImm) {
      addFloatText('🛡️免疫異常!', fxX, fxY, '#7ef2c8');
      return `（${mealImm ? `戰前餐【${meal.name}】` : '料理效果'}免疫了此異常狀態！）`;
    }
  }

  if (statusType === 'paralyze') {
    if (st.paralyze > 0) {
      return '（目標已處於麻痺狀態，無法疊加！）';
    }
    st.paralyze = 1;
    addFloatText('⚡麻痺!', fxX, fxY, '#ffe066');
    return '【陷入麻痺 1 回合！】';
  }
  if (statusType === 'poison') {
    const pDmg = Math.max(4, Math.round(maxHp * 0.06));
    st.poisonStacks.push({ turns: 3, dmg: pDmg });
    addFloatText(`☠️中毒×${st.poisonStacks.length}`, fxX, fxY, '#c77dff');
    return `【陷入中毒 3 回合（目前疊加 ${st.poisonStacks.length} 層）！】`;
  }
  if (statusType === 'confuse') {
    st.confuse = 3;
    addFloatText('💫混亂!', fxX, fxY, '#ff66cc');
    return '【陷入混亂 3 回合！】';
  }
  return '';
}

function tickPoisonFor(targetSide) {
  if (!BT) return false;
  const st = targetSide === 'player' ? BT.pStatus : BT.eStatus;
  if (!st.poisonStacks || st.poisonStacks.length === 0) return false;
  let total = 0;
  for (const s of st.poisonStacks) {
    total += s.dmg;
    s.turns--;
  }
  const stackCount = st.poisonStacks.length;
  st.poisonStacks = st.poisonStacks.filter(s => s.turns > 0);
  if (targetSide === 'player') {
    G.hp = Math.max(0, G.hp - total);
    addFloatText(`☠️-${total}`, 162, 160, '#c77dff');
    setBattleLog(`☠️ 中毒發作（${stackCount}層），冒險者受到 ${total} 點毒素傷害！`, 'enemy');
    return G.hp <= 0;
  } else {
    BT.enemy.hp = Math.max(0, BT.enemy.hp - total);
    addFloatText(`☠️-${total}`, 458, 145, '#c77dff');
    setBattleLog(`☠️ 中毒發作（${stackCount}層），${BT.enemy.name}受到 ${total} 點毒素傷害！`);
    return BT.enemy.hp <= 0;
  }
}

function formatStatusTags(st) {
  if (!st) return [];
  const arr = [];
  if (st.paralyze > 0) arr.push('⚡麻痺');
  if (st.poisonStacks && st.poisonStacks.length > 0) arr.push(`☠️中毒×${st.poisonStacks.length}`);
  if (st.confuse > 0) arr.push(`💫混亂(${st.confuse})`);
  return arr;
}

function runEnemyTurnQueue() {
  if (!BT) return;
  const queue = [];
  if (BT.enemy && BT.enemy.hp > 0) queue.push(BT.enemy);
  if (BT.reinforcements && BT.reinforcements.length) {
    BT.reinforcements.forEach(r => { if (r && r.hp > 0) queue.push(r); });
  }
  if (!queue.length) { handleBattleWin(); return; }
  BT._mainEnemyRef = BT.enemy;
  BT.enemyActionQueue = queue;
  runNextEnemyInQueue();
}

function runNextEnemyInQueue() {
  if (!BT) return;
  while (BT.enemyActionQueue && BT.enemyActionQueue.length > 0 && BT.enemyActionQueue[0].hp <= 0) {
    BT.enemyActionQueue.shift();
  }
  if (!BT.enemyActionQueue || !BT.enemyActionQueue.length || G.hp <= 0) {
    if (BT._mainEnemyRef) { BT.enemy = BT._mainEnemyRef; delete BT._mainEnemyRef; }
    BT.enemyActionQueue = [];
    finishEnemyTurnEnd(true);
    return;
  }
  const actor = BT.enemyActionQueue.shift();
  BT.enemy = actor;
  runEnemyAction();
}

function runCustomBigBossTurn() {
  if (!BT || !BT.bossState) return;
  const bs = BT.bossState;
  const e = BT.enemy;
  bs.turn = (bs.turn || 0) + 1;
  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const arm = getArmor();
  const mealDef = (typeof getActiveMealBuff === 'function' && getActiveMealBuff() && getActiveMealBuff().buff && getActiveMealBuff().buff.defPct) ? (1 + getActiveMealBuff().buff.defPct / 100) : 1;
  const defDebuffMul = (bs.pDefDebuff > 0) ? 0.72 : 1.0;
  if (bs.pDefDebuff > 0) bs.pDefDebuff--;
  const defMult = (BT.buffs.def > 0 ? 1.5 : 1) * (BT.buffs.rally > 0 ? 1.35 : 1) * (BT.buffs.itemDef > 0 ? 1.3 : 1) * (BT.buffs.foodDef > 0 ? 1.15 : 1) * mealDef * defDebuffMul;
  const atkBoost = (BT.eBuffs && BT.eBuffs.atk > 0) ? 1.35 : 1.0;
  const aliveMinions = (BT.reinforcements || []).filter(r => r && r.hp > 0);
  const hasSlime = aliveMinions.some(r => r.kind === 'slime');
  const hasRobot = aliveMinions.some(r => r.kind === 'robot');

  const dealBossHit = (opts = {}) => {
    const mult = opts.mult || 1.0;
    const hits = opts.hits || 1;
    const color = opts.color || '#ff6b78';
    const defFactor = opts.pierce ? 0.22 : 0.42;
    let totalDmg = 0;
    for (let h = 0; h < hits; h++) {
      let d = Math.max(2, Math.round((e.atk * atkBoost * mult) - getPlayerDef() * defMult * defFactor));
      if (BT.buffs.aegis > 0) d = Math.max(1, Math.round(d * 0.6));
      if (arm.defBuff === 'dmgReduce') d = Math.max(1, Math.round(d * 0.88));
      if (BT.setFlags && BT.setFlags.seraphWard > 0) d = Math.max(1, Math.round(d * 0.80));
      if (BT.setFlags && BT.setFlags.brassShield > 0) d = Math.max(1, Math.round(d * 0.75));
      if (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_call')) d = Math.ceil(d * 1.5);
      totalDmg += d;
    }
    if (opts.burnPct) {
      totalDmg += Math.max(2, Math.round(maxHpForLv(G.level) * opts.burnPct));
    }
    if (BT.buffs.foodShield > 0 && totalDmg > 0) {
      const absorbed = Math.min(BT.buffs.foodShield, totalDmg);
      BT.buffs.foodShield -= absorbed;
      totalDmg -= absorbed;
    }
    let note = '';
    if (arm.defBuff === 'gutsWard' && !BT.gutsUsed && totalDmg >= G.hp && G.hp > 0) {
      BT.gutsUsed = true;
      const gRefl = Math.max(1, Math.round(totalDmg * 0.25));
      e.hp = Math.max(1, e.hp - gRefl);
      totalDmg = Math.max(0, G.hp - 1);
      addFloatText(`🛡️不屈1HP! 反彈-${gRefl}`, 142, 148, '#ffd859');
      note += `（不屈暗甲保 1HP 並反彈 ${gRefl}）`;
    } else if (!BT.ironWillUsed && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_iron_will') && totalDmg >= G.hp && G.hp > 0) {
      BT.ironWillUsed = true;
      totalDmg = Math.max(0, G.hp - 1);
      if (BT.pStatus && Array.isArray(BT.pStatus.poisonStacks)) BT.pStatus.poisonStacks = [];
      addFloatText('堅毅之心 1HP!', 142, 148, '#ffe066');
      note += '（堅毅之心保 1HP）';
    }
    G.hp = Math.max(0, G.hp - totalDmg);
    BT.totalDmgTaken = (BT.totalDmgTaken || 0) + totalDmg;
    BT.enemyLunge = 16;
    triggerHitJuice({ isPlayerHit: true, isCrit: totalDmg >= Math.max(12, Math.round(maxHpForLv(G.level) * 0.2)), elemKey: 'phys', x: 162, y: 198 });
    BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color, tick: 0, max: 16 });
    AudioSys.sfxHit();
    addFloatText(hits > 1 ? `-${totalDmg} (${hits}連擊!)` : `-${totalDmg}`, 162, 178, color);
    if (opts.mpDrainPct && G.mp > 0) {
      const dr = Math.max(3, Math.ceil(maxMpForLv(G.level) * opts.mpDrainPct));
      G.mp = Math.max(0, G.mp - dr);
      addFloatText(`-${dr} MP`, 162, 198, '#5dade2');
      note += `，並吸取 ${dr} MP`;
    }
    if (opts.lifestealPct && totalDmg > 0) {
      const lh = Math.max(4, Math.round(totalDmg * opts.lifestealPct));
      e.hp = Math.min(e.maxHp, e.hp + lh);
      addFloatText(`+${lh} HP`, 455, 145, '#bb8fce');
      note += `，回復自身 ${lh} HP`;
    }
    if (opts.status && Math.random() < (opts.statusChance || 0.45)) {
      note += ' ' + applyStatusTo('player', opts.status);
    }
    if (opts.defDebuffPlayer) {
      bs.pDefDebuff = 2;
      addFloatText('🛡️防禦下降!', 152, 152, '#ffd466');
      note += '，主角防禦下降 2 回合！';
    }
    setBattleLog(`${opts.icon || '💥'} ${e.name}施展【${opts.label || '重擊'}】造成 ${totalDmg} 點傷害${note}！`, 'enemy');
  };

  // === Boss #1：遠古黑曜魔像（期初驗收：純屬性破盾教學，不召喚、不補血、無異常） ===
  if (bs.dgId === 1) {
    if (e.charged) {
      e.charged = false;
      dealBossHit({ mult: 1.32, color: '#8fc96e', icon: '🪨', label: '岩塊重壓' });
    } else if (bs.turn % 3 === 2) {
      e.charged = true;
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#8fc96e', tick: 0, max: 22 });
      addFloatText('🪨巨岩蓄力!', 445, 145, '#ffe066');
      setBattleLog(`🪨 ${e.name}高舉巨岩開始蓄力！下回合將施展重壓——用【弱點屬性】擊破護盾就能打斷！`, 'enemy');
    } else {
      dealBossHit({ mult: 0.92, color: '#a8d888', icon: '✊', label: '岩拳猛擊' });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #2：腐朽樹靈古王（召喚史萊姆＋存活回血連動＋中毒） ===
  if (bs.dgId === 2) {
    if (hasSlime && e.hp < e.maxHp) {
      const sh = Math.max(8, Math.ceil(e.maxHp * 0.06));
      e.hp = Math.min(e.maxHp, e.hp + sh);
      addFloatText(`+${sh} 養分回血`, 445, 138, '#7ef2c8');
      setBattleLog(`🌿 ${e.name}從場上的史萊姆吸收養分回復 ${sh} HP！（優先清掉史萊姆可斷補）`, 'enemy');
    }
    if (!bs.summoned1 && (hpRatio <= 0.68 || bs.turn === 2)) {
      bs.summoned1 = true;
      const adds = summonBossMinions([
        { kind: 'slime', dpId: 'slime_grass_hd', name: '花芽史萊姆', elem: 'grass', tint: '#3CA35B' },
        { kind: 'slime', dpId: 'slime_dark_hd',  name: '暗影史萊姆', elem: 'dark',  tint: '#5B3491' }
      ]);
      AudioSys.sfxWrong();
      setBattleLog(`🌱 ${e.name}搖動枯枝召喚了 ${adds.map(a => a.name).join('與')}！史萊姆存活期間古王將每回合回血！`, 'enemy');
      renderBattleUI();
    } else if (bs.turn % 2 === 1) {
      dealBossHit({ mult: 0.96, color: '#6fd47c', icon: '🍄', label: '叢林毒孢子', status: 'poison', statusChance: 0.50 });
    } else {
      dealBossHit({ mult: 1.08, color: '#58b860', icon: '🌿', label: '古樹鞭擊' });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #3：深海利維坦（抽魔＋半血水壓護膜召喚史萊姆＋巨浪蓄力） ===
  if (bs.dgId === 3) {
    if (e.charged) {
      e.charged = false;
      dealBossHit({ mult: 1.50, color: '#4cb5f5', icon: '🌊', label: '深海怒濤巨浪' });
    } else if (hpRatio <= 0.55 && bs.turn % 3 === 0) {
      e.charged = true;
      BT.eBuffs.def = Math.max(BT.eBuffs.def || 0, 2);
      const adds = summonBossMinions([
        { kind: 'slime', dpId: 'slime_water_hd', name: '水冠史萊姆', elem: 'water', tint: '#2D7DD2' }
      ]);
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#4cb5f5', tick: 0, max: 24 });
      addFloatText('🌊水壓護膜!', 445, 142, '#68d8f5');
      setBattleLog(`🌊 ${e.name}展開【水壓護膜】（防禦上升＋蓄力巨浪）${adds.length ? '並召喚了水冠史萊姆' : ''}！用弱點破盾可中斷巨浪！`, 'enemy');
      renderBattleUI();
    } else if (bs.turn % 2 === 1) {
      dealBossHit({ mult: 1.02, color: '#4cb5f5', icon: '🌀', label: '深海潮汐漩渦', mpDrainPct: 0.15 });
    } else {
      dealBossHit({ mult: 1.10, color: '#38bdf8', icon: '🐋', label: '深海重壓' });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #4：星界獨角獸（70%/35% 召喚熔岩蜥蜴人＋流沙削甲＋二連衝鋒） ===
  if (bs.dgId === 4) {
    if ((!bs.summoned1 && hpRatio <= 0.72) || (!bs.summoned2 && hpRatio <= 0.36)) {
      if (!bs.summoned1 && hpRatio <= 0.72) bs.summoned1 = true;
      else bs.summoned2 = true;
      const adds = summonBossMinions([
        { kind: 'lizard', dpId: 'lizardman_fire_hd', name: '熔岩蜥蜴人', elem: 'fire', tint: '#D9462F', status: 'poison' }
      ]);
      AudioSys.sfxWrong();
      setBattleLog(`🦎 ${e.name}呼喚沙漠守衛，召喚了 ${adds.map(a => a.name).join('、')} 加入戰局！`, 'enemy');
      renderBattleUI();
    } else if (bs.turn % 2 === 1) {
      dealBossHit({ mult: 1.02, color: '#ffd466', icon: '🏜️', label: '流沙削甲咒', defDebuffPlayer: true });
    } else {
      dealBossHit({ mult: 0.64, hits: 2, color: '#f5b041', icon: '🦄', label: '星界二連衝鋒' });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #5：終結機械巨神（召喚機兵＋機兵充能增傷＋擊破過熱破防） ===
  if (bs.dgId === 5) {
    if (e.charged) {
      e.charged = false;
      const boostMul = hasRobot ? 1.85 : 1.48;
      dealBossHit({ mult: boostMul, color: '#f0a848', icon: '⚙️', label: hasRobot ? '高壓蒸氣噴射（機兵充能+30%）' : '高壓蒸氣噴射' });
    } else if (!hasRobot && ((!bs.summoned1 && hpRatio <= 0.65) || bs.turn % 4 === 2)) {
      bs.summoned1 = true;
      const useElec = (bs.turn % 2 === 0);
      const adds = summonBossMinions([
        useElec
          ? { kind: 'robot', dpId: 'robot_electric_hd', name: '雷核機兵', elem: 'light', tint: '#EAB308' }
          : { kind: 'robot', dpId: 'robot_fire_hd',     name: '熔爐機兵', elem: 'fire',  tint: '#C93B2B' }
      ]);
      AudioSys.sfxWrong();
      setBattleLog(`🤖 ${e.name}啟動工廠閘門，召喚了高防【${adds.map(a => a.name).join('、')}】！先擊破機兵可使巨神過熱破防！`, 'enemy');
      renderBattleUI();
    } else if (bs.turn % 3 === 0) {
      e.charged = true;
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#f0a848', tick: 0, max: 24 });
      addFloatText('⚙️蒸氣蓄壓!', 445, 142, '#f0a848');
      setBattleLog(`⚙️ ${e.name}鍋爐全開蓄壓中！${hasRobot ? '（場上機兵正在充能增傷 30%！）' : ''}下回合將釋放高壓蒸氣噴射！`, 'enemy');
    } else {
      dealBossHit({ mult: 1.08, color: '#f0a848', icon: '🔩', label: '齒輪重拳', pierce: true });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #6：冰晶海龍（複合小隊召喚：水冠史萊姆＋深海蜥蜴人，冰錐連射＋麻痺） ===
  if (bs.dgId === 6) {
    if (hasSlime && e.hp < e.maxHp) {
      const sh = Math.max(10, Math.ceil(e.maxHp * 0.05));
      e.hp = Math.min(e.maxHp, e.hp + sh);
      addFloatText(`+${sh} 冰露治癒`, 445, 138, '#93c5fd');
      setBattleLog(`💧 水冠史萊姆為 ${e.name} 回復了 ${sh} HP！`, 'enemy');
    }
    if (!bs.summoned1 && hpRatio <= 0.58) {
      bs.summoned1 = true;
      const adds = summonBossMinions([
        { kind: 'slime',  dpId: 'slime_water_hd',     name: '水冠史萊姆', elem: 'water', tint: '#2D7DD2' },
        { kind: 'lizard', dpId: 'lizardman_water_hd', name: '深海蜥蜴人', elem: 'water', tint: '#2D7DD2', status: 'paralyze' }
      ]);
      AudioSys.sfxWrong();
      setBattleLog(`❄️ ${e.name}掀動冰原風暴，召喚了【${adds.map(a => a.name).join('＋')}】複合小隊！`, 'enemy');
      renderBattleUI();
    } else if (bs.turn % 2 === 1) {
      dealBossHit({ mult: 0.66, hits: 2, color: '#b5f0ff', icon: '❄️', label: '極寒冰錐連射' });
    } else {
      dealBossHit({ mult: 1.06, color: '#7dd3fc', icon: '🧊', label: '絕對零度吐息', status: 'paralyze', statusChance: 0.35 });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #7：緋紅不死鳥（灼燒＋烈焰俯衝蓄力；浴火重生於 checkBossReactiveHooks 處理） ===
  if (bs.dgId === 7) {
    if (e.charged) {
      e.charged = false;
      dealBossHit({ mult: 1.62, color: '#ff5226', icon: '🔥', label: '烈焰俯衝', burnPct: 0.06 });
    } else if (bs.turn % 3 === 2) {
      e.charged = true;
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#ff6e3b', tick: 0, max: 24 });
      addFloatText('🔥振翼蓄焰!', 445, 142, '#ff8a5b');
      setBattleLog(`🔥 ${e.name}高飛蓄焰！下回合將發動高傷【烈焰俯衝】，請準備破盾或護盾！`, 'enemy');
    } else {
      dealBossHit({ mult: 1.05, color: '#ff6e3b', icon: '🌋', label: '熔岩灼羽', burnPct: 0.06 });
    }
    finishEnemyTurnEnd();
    return;
  }

  // === Boss #8：骸骨巫妖王（三階段：P1 雙召＋吸血混亂 / P2 虛空機兵減傷＋光暗弱點輪轉 / P3 終焉審判） ===
  if (bs.dgId === 8) {
    const newPhase = hpRatio <= 0.30 ? 3 : hpRatio <= 0.65 ? 2 : 1;
    if (newPhase > bs.phase) {
      bs.phase = newPhase;
      if (newPhase === 2) {
        const adds = summonBossMinions([
          { kind: 'robot', dpId: 'robot_dark_hd', name: '虛空機兵', elem: 'dark', tint: '#4C3575' }
        ]);
        AudioSys.sfxWrong();
        setBattleLog(`👁️ 【第二階段：裂縫相位】${e.name}召喚了【${adds.map(a => a.name).join('、')}】（機兵存活期間巫妖王減傷 25%），並開始輪轉光／暗弱點！`, 'enemy');
        renderBattleUI();
        finishEnemyTurnEnd();
        return;
      } else if (newPhase === 3) {
        e.charged = true;
        BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#d48cff', tick: 0, max: 30 });
        addFloatText('💀終焉審判蓄力!', 430, 138, '#e879f9');
        setBattleLog(`💀 【最終階段】${e.name}停止召喚並開始匯聚裂縫核心——下回合將降下【終焉審判】！`, 'enemy');
        finishEnemyTurnEnd();
        return;
      }
    }

    if (bs.phase === 1) {
      if (!bs.summoned1 && bs.turn === 2) {
        bs.summoned1 = true;
        const adds = summonBossMinions([
          { kind: 'slime',  dpId: 'slime_dark_hd',     name: '暗影史萊姆', elem: 'dark', tint: '#5B3491' },
          { kind: 'lizard', dpId: 'lizardman_dark_hd', name: '暗影蜥蜴人', elem: 'dark', tint: '#4C3575', status: 'confuse' }
        ]);
        AudioSys.sfxWrong();
        setBattleLog(`💀 ${e.name}撕開裂隙，召喚了【${adds.map(a => a.name).join('＋')}】！`, 'enemy');
        renderBattleUI();
      } else if (bs.turn % 2 === 1) {
        dealBossHit({ mult: 1.06, color: '#bb8fce', icon: '🩸', label: '死靈劇毒汲取', lifestealPct: 0.35 });
      } else {
        dealBossHit({ mult: 0.98, color: '#d48cff', icon: '🌀', label: '虛空低語', status: 'confuse', statusChance: 0.40 });
      }
    } else if (bs.phase === 2) {
      bs.shiftTurns = (bs.shiftTurns || 0) + 1;
      if (bs.shiftTurns % 3 === 1) {
        const nextWeak = (e.weak === 'light') ? 'dark' : 'light';
        e.weak = nextWeak;
        e.resist = (nextWeak === 'light') ? 'dark' : 'light';
        addFloatText(nextWeak === 'light' ? '✨弱點→光!' : '🌑弱點→暗!', 438, 132, '#ffe066');
        setBattleLog(`🌑⇄✨ 【裂縫相位轉換】${e.name}的弱點切換為【${nextWeak === 'light' ? '✨光' : '🌑暗'}】屬性！`, 'enemy');
        renderBattleUI();
      }
      if (bs.turn % 2 === 0) {
        dealBossHit({ mult: 1.12, color: '#d48cff', icon: '⚡', label: '虛空裂解束', pierce: true });
      } else {
        dealBossHit({ mult: 1.05, color: '#bb8fce', icon: '🩸', label: '深淵靈魂汲取', lifestealPct: 0.30 });
      }
    } else {
      if (e.charged) {
        e.charged = false;
        dealBossHit({ mult: 1.75, color: '#e879f9', icon: '💀', label: '終焉審判', pierce: true });
      } else {
        e.charged = true;
        BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#e879f9', tick: 0, max: 28 });
        addFloatText('💀終焉審判蓄力!', 430, 138, '#e879f9');
        setBattleLog(`💀 ${e.name}再次匯聚虛空魔力蓄力【終焉審判】！快用弱點破盾或開啟護盾應對！`, 'enemy');
      }
    }
    finishEnemyTurnEnd();
    return;
  }
}

function runEnemyAction() {
  if (!BT) return;
  const isMainActor = (!BT._mainEnemyRef || BT.enemy === BT._mainEnemyRef);
  // 1. Tick Enemy Poison Stacks (on main enemy turn)
  if (isMainActor && tickPoisonFor('enemy')) {
    if (areAllEnemiesDefeated()) {
      if (BT._mainEnemyRef) { BT.enemy = BT._mainEnemyRef; delete BT._mainEnemyRef; }
      BT.enemyActionQueue = [];
      renderBattleUI();
      setTimeout(() => { if (BT) handleBattleWin(); }, 550);
      return;
    }
    finishEnemyTurnEnd();
    return;
  }

  // 2. Check Enemy Paralysis / Weakness-Stun (skips 1 turn!)
  if (isMainActor && BT.eStatus.paralyze > 0) {
    BT.eStatus.paralyze = 0;
    addFloatText('⚡無法動彈', 445, 145, '#ffe066');
    setBattleLog(`⚡ ${BT.enemy.name} 處於麻痺／弱點震懾狀態，本回合無法行動！`);
    finishEnemyTurnEnd();
    return;
  }
  if (!isMainActor && BT.enemy && BT.enemy.stunned > 0) {
    BT.enemy.stunned = 0;
    addFloatText('⚡無法動彈', 445, 145, '#ffe066');
    setBattleLog(`⚡ ${BT.enemy.name} 處於弱點震懾狀態，本回合無法行動！`);
    finishEnemyTurnEnd();
    return;
  }

  // 3. Check Enemy Confusion (50% chance to hurt self for 20 HP & fail skill!)
  if (isMainActor && BT.eStatus.confuse > 0) {
    BT.eStatus.confuse--;
    if (Math.random() < 0.5) {
      BT.enemy.hp = Math.max(0, BT.enemy.hp - 20);
      AudioSys.sfxHit();
      addFloatText('💫自傷 -20', 450, 145, '#ff66cc');
      setBattleLog(`💫 ${BT.enemy.name} 陷入混亂！攻擊自己扣除 20 點血量且技能發動失敗！`);
      if (areAllEnemiesDefeated()) {
        if (BT._mainEnemyRef) { BT.enemy = BT._mainEnemyRef; delete BT._mainEnemyRef; }
        BT.enemyActionQueue = [];
        renderBattleUI();
        setTimeout(() => { if (BT) handleBattleWin(); }, 550);
        return;
      }
      finishEnemyTurnEnd();
      return;
    }
  }

  // 3.4 殺手怪物專屬行動邏輯（聖面天使／異口蠕蟲／黃衣使者）
  if (isMainActor && BT.calamity && BT.calamity.active) {
    BT.calamity.turnCount++;
    const cal = BT.calamity;
    const doomTurn = cal.doomTurn || 10;
    const _calArm = (typeof getArmor === 'function') ? getArmor() : null;
    const _applyCalGuts = (dmgTaken) => {
      if (_calArm && _calArm.defBuff === 'gutsWard' && !BT.gutsUsed && dmgTaken >= G.hp && G.hp > 0) {
        BT.gutsUsed = true;
        const refl = Math.max(1, Math.round(dmgTaken * 0.25));
        BT.enemy.hp = Math.max(1, BT.enemy.hp - refl);
        addFloatText(`🛡️不屈1HP! 反彈-${refl}`, 142, 148, '#ffd859');
        setBattleLog(`🛡️ 防具【不屈暗甲】發動！抵擋致命一擊保留 1 HP，並反彈 ${refl} 點傷害！`, 'heal');
        return Math.max(0, G.hp - 1);
      }
      return dmgTaken;
    };
    // 暗夜詛咒（預設第 10 回合；裝備 2 件套【殺手剋星】延後至第 13 回合；【深淵呼喚】完全無視回合限制）
    const _abyssNoDoom = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_call'));
    if (!_abyssNoDoom && cal.turnCount >= doomTurn) {
      cal.doomTriggered = true;
      BT.busy = true;
      clearTimeout(BT.autoTimer);
      G.hp = 0;
      BT.enemyLunge = 22;
      BT.shake = 26;
      BT.fx.push({ type: 'aura', x: 162, y: 204, color: '#9333ea', tick: 0, max: 32 });
      BT.fx.push({ type: 'enemySlash', x: 162, y: 204, color: '#e879f9', tick: 0, max: 26 });
      if (typeof AudioSys !== 'undefined') {
        if (typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(1.6, 1.0);
        if (typeof AudioSys.sfxWrong === 'function') AudioSys.sfxWrong();
      }
      addFloatText('☠ 暗夜詛咒・即死', 132, 146, '#e879f9');
      setBattleLog(`☠ ${BT.enemy.name}發動即死技【暗夜詛咒】！無視所有護盾與防禦——主角直接陣亡且無法復活！`, 'enemy');
      renderBattleUI();
      updateTopHud();
      const kName = BT.enemy.name;
      setTimeout(() => { forceReturnToGuildAfterDoom(kName); }, 1150);
      return;
    }
    const turnsLeft = doomTurn - cal.turnCount;
    if (turnsLeft === 3) {
      setBattleLog('⏳ 殺手怪物周身浮現漆黑符文……（距離即死技【暗夜詛咒】剩餘 3 回合）', 'enemy');
    } else if (turnsLeft === 2) {
      setBattleLog('⏳ 空氣徹底凍結……（距離即死技【暗夜詛咒】剩餘 2 回合）', 'enemy');
    } else if (turnsLeft === 1) {
      setBattleLog(`⚠️ 最後警告！下回合（第 ${doomTurn} 回合）殺手怪物將施放即死技【暗夜詛咒】！`, 'enemy');
    }
    const _calMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    const _calMealDef = (_calMeal && _calMeal.buff && _calMeal.buff.defPct) ? (1 + _calMeal.buff.defPct / 100) : 1;
    const _calDefMult = (BT.buffs.def > 0 ? 1.5 : 1) * (BT.buffs.rally > 0 ? 1.35 : 1) * (BT.buffs.itemDef > 0 ? 1.3 : 1) * (BT.buffs.foodDef > 0 ? 1.15 : 1) * _calMealDef;
    const pDefCal = getPlayerDef() * _calDefMult;
    const calAtkMul = (BT.eBuffs && BT.eBuffs.atk > 0 ? 1.35 : 1.0) * (cal.frenzy ? 1.25 : 1.0);
    const calPressMul = cal.suppressed ? Math.max(1.35, Math.min(2.20, 1.35 + (cal.diff + 4) * 0.08)) : 1.0;

    // 聖面天使：水屬性結界回血；蓄力→滅世聖槍
    if (cal.family === 'angel') {
      if (cal.ward > 0 && cal.element === 'water') {
        const wh = Math.max(8, Math.round(BT.enemy.maxHp * 0.04));
        BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + wh);
        addFloatText(`+${wh} 結界`, 455, 130, '#4cb5f5');
      }
      if (cal.spearCharge) {
        cal.spearCharge = false;
        let sd = Math.max(5, Math.round((BT.enemy.atk * calAtkMul * 1.45 - pDefCal * 0.20) * calPressMul));
        if (BT.buffs.aegis > 0) sd = Math.max(1, Math.round(sd * 0.6));
        if (BT.setFlags && BT.setFlags.seraphWard > 0) { sd = Math.max(1, Math.round(sd * 0.8)); BT.setFlags.seraphWard = 0; }
        if (BT.setFlags && BT.setFlags.brassShield > 0) { sd = Math.max(1, Math.round(sd * 0.85)); }
        if (BT.setFlags && BT.setFlags.frostChill > 0) { sd = Math.max(1, Math.round(sd * 0.8)); BT.setFlags.frostChill = 0; }
        if (_calArm && _calArm.defBuff === 'gutsWard') sd = Math.max(1, Math.round(sd * 0.85));
        if (cal.firstTurnGuard && sd >= G.hp) { sd = Math.max(0, G.hp - 1); }
        cal.firstTurnGuard = false;
        sd = _applyCalGuts(sd);
        G.hp = Math.max(0, G.hp - sd);
        if (sd > 0 && typeof hasGearSet === 'function' && hasGearSet('dragonlord')) {
          if (BT.setFlags) BT.setFlags.dragonCounter = 1;
          const dRefl = Math.max(1, Math.round(sd * 0.30));
          BT.enemy.hp = Math.max(1, BT.enemy.hp - dRefl);
          addFloatText(`🔥反傷-${dRefl}`, 455, 160, '#ff7b54');
        }
        BT.enemyLunge = 20; BT.shake = 16;
        BT.fx.push({ type: 'enemySlash', x: 162, y: 204, color: '#ffd859', tick: 0, max: 22 });
        AudioSys.sfxCrit();
        addFloatText(`⚡滅世聖槍 -${sd}`, 152, 168, '#ffd859');
        let extra = '';
        if (cal.element === 'light' && Math.random() < 0.35 && G.hp > 0) {
          extra += ' ' + applyStatusTo('player', 'paralyze');
        } else if (cal.element === 'dark') {
          BT.buffs.def = 0; extra += '（防禦被擊潰）';
        }
        setBattleLog(`🔱 ${BT.enemy.name}降下【滅世聖槍】，造成 ${sd} 點穿甲重創！${extra}`, 'enemy');
        finishEnemyTurnEnd();
        return;
      } else if (cal.turnCount === 1 || Math.random() < 0.45) {
        cal.spearCharge = true;
        if (cal.element === 'grass') { BT.eStatus.poisonStacks = []; BT.eStatus.confuse = 0; }
        BT.fx.push({ type: 'aura', x: 458, y: 170, color: '#ffd859', tick: 0, max: 24 });
        addFloatText('⚠ 滅世聖槍蓄力', 435, 130, '#ffd859');
        setBattleLog(`⚠️ ${BT.enemy.name}高舉長槍！【下回合：滅世聖槍】快破除聖盾或準備逃離！`, 'enemy');
        finishEnemyTurnEnd();
        return;
      }
    }

    // 異口蠕蟲：HP<=50% 進入飢餓暴走；攻擊固定吸血 18%
    if (cal.family === 'mawworm') {
      if (!cal.frenzy && BT.enemy.hp <= BT.enemy.maxHp * 0.5) {
        cal.frenzy = true;
        BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#ff4d6d', tick: 0, max: 26 });
        addFloatText('💢飢餓暴走!', 440, 128, '#ff4d6d');
        setBattleLog(`💢 ${BT.enemy.name}張開全身數十張巨口，進入【飢餓暴走】（攻+25%、防-15%）！`, 'enemy');
      }
      let md = Math.max(4, Math.round((BT.enemy.atk * calAtkMul - pDefCal * 0.35) * calPressMul));
      if (BT.buffs.aegis > 0) md = Math.max(1, Math.round(md * 0.6));
      if (BT.setFlags && BT.setFlags.seraphWard > 0) { md = Math.max(1, Math.round(md * 0.8)); BT.setFlags.seraphWard = 0; }
      if (BT.setFlags && BT.setFlags.brassShield > 0) { md = Math.max(1, Math.round(md * 0.85)); }
      if (BT.setFlags && BT.setFlags.frostChill > 0) { md = Math.max(1, Math.round(md * 0.8)); BT.setFlags.frostChill = 0; }
      if (_calArm && _calArm.defBuff === 'gutsWard') md = Math.max(1, Math.round(md * 0.85));
      if (cal.firstTurnGuard && md >= G.hp) { md = Math.max(0, G.hp - 1); }
      cal.firstTurnGuard = false;
      md = _applyCalGuts(md);
      const heal = Math.max(2, Math.round(md * (cal.element === 'water' ? 0.28 : 0.18)));
      G.hp = Math.max(0, G.hp - md);
      if (md > 0 && typeof hasGearSet === 'function' && hasGearSet('dragonlord')) {
        if (BT.setFlags) BT.setFlags.dragonCounter = 1;
        const dRefl = Math.max(1, Math.round(md * 0.30));
        BT.enemy.hp = Math.max(1, BT.enemy.hp - dRefl);
        addFloatText(`🔥反傷-${dRefl}`, 455, 160, '#ff7b54');
      }
      BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + heal);
      BT.enemyLunge = 18; BT.shake = 14;
      BT.fx.push({ type: 'enemySlash', x: 162, y: 206, color: '#c026d3', tick: 0, max: 20 });
      AudioSys.sfxHit();
      addFloatText(`-${md}`, 160, 174, '#ff5e78');
      addFloatText(`+${heal} 吞噬`, 450, 145, '#7ef2c8');
      let mExtra = '';
      if ((cal.frenzy || cal.element === 'grass') && Math.random() < 0.45 && G.hp > 0) {
        mExtra += ' ' + applyStatusTo('player', 'poison');
      } else if (cal.element === 'light' && Math.random() < 0.30 && G.hp > 0) {
        mExtra += ' ' + applyStatusTo('player', 'paralyze');
      } else if (cal.element === 'dark') {
        const mpDrain = Math.max(2, Math.round(maxMpForLv(G.level) * 0.08));
        G.mp = Math.max(0, G.mp - mpDrain);
        mExtra += `（吞噬 ${mpDrain} MP）`;
      }
      setBattleLog(`🦷 ${BT.enemy.name}發動【百口吞噬】，造成 ${md} 傷害並吸回 ${heal} HP！${mExtra}`, 'enemy');
      finishEnemyTurnEnd();
      return;
    }

    // 黃衣使者：每 2 回合疊加理智動搖（裝備清明結界時每 4 回合才 +1）；觸手束縛加防
    if (cal.family === 'elder') {
      const _hasSanityCloak = (_calArm && _calArm.defBuff === 'sanityCloak');
      if (_hasSanityCloak ? (cal.turnCount % 4 === 0) : (cal.turnCount % 2 === 0)) {
        const sInc = _hasSanityCloak ? 1 : (cal.element === 'dark' ? 2 : 1);
        cal.sanity = Math.min(3, cal.sanity + sInc);
        setBattleLog(`👁️ 低語侵蝕……「理智動搖」升至 ${cal.sanity}/3${_hasSanityCloak ? '（清明結界減緩侵蝕）' : ''}！`, 'enemy');
      }
      if (cal.sanity >= 3) {
        cal.sanity = 0;
        const mpLoss = Math.max(3, Math.round(maxMpForLv(G.level) * 0.12));
        G.mp = Math.max(0, G.mp - mpLoss);
        const stMsg = applyStatusTo('player', 'confuse');
        addFloatText('👁️理智崩潰!', 152, 148, '#e879f9');
        setBattleLog(`👁️ 理智動搖已滿！流失 ${mpLoss} MP！${stMsg}`, 'enemy');
      }
      if (BT.eBuffs.def === 0 && Math.random() < 0.38) {
        BT.eBuffs.def = 2;
        BT.fx.push({ type: 'aura', x: 458, y: 185, color: '#eabf36', tick: 0, max: 22 });
        addFloatText('觸手結界!', 442, 145, '#eabf36');
        setBattleLog(`🦑 ${BT.enemy.name}展開【異界觸鬚】護身（防禦大幅提升，近戰斬擊可斬斷）！`, 'enemy');
        finishEnemyTurnEnd();
        return;
      }
      let ed = Math.max(4, Math.round((BT.enemy.atk * calAtkMul - pDefCal * 0.30) * calPressMul));
      if (BT.buffs.aegis > 0) ed = Math.max(1, Math.round(ed * 0.6));
      if (BT.setFlags && BT.setFlags.seraphWard > 0) { ed = Math.max(1, Math.round(ed * 0.8)); BT.setFlags.seraphWard = 0; }
      if (BT.setFlags && BT.setFlags.brassShield > 0) { ed = Math.max(1, Math.round(ed * 0.85)); }
      if (BT.setFlags && BT.setFlags.frostChill > 0) { ed = Math.max(1, Math.round(ed * 0.8)); BT.setFlags.frostChill = 0; }
      if (_calArm && _calArm.defBuff === 'gutsWard') ed = Math.max(1, Math.round(ed * 0.85));
      if (cal.firstTurnGuard && ed >= G.hp) { ed = Math.max(0, G.hp - 1); }
      cal.firstTurnGuard = false;
      ed = _applyCalGuts(ed);
      G.hp = Math.max(0, G.hp - ed);
      if (ed > 0 && typeof hasGearSet === 'function' && hasGearSet('dragonlord')) {
        if (BT.setFlags) BT.setFlags.dragonCounter = 1;
        const dRefl = Math.max(1, Math.round(ed * 0.30));
        BT.enemy.hp = Math.max(1, BT.enemy.hp - dRefl);
        addFloatText(`🔥反傷-${dRefl}`, 455, 160, '#ff7b54');
      }
      BT.enemyLunge = 16; BT.shake = 10;
      BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color: '#d8b4fe', tick: 0, max: 20 });
      AudioSys.sfxHit();
      addFloatText(`-${ed}`, 160, 174, '#d8b4fe');
      let eExtra = '';
      if (cal.element === 'water') {
        const ml = Math.max(2, Math.round(maxMpForLv(G.level) * 0.08));
        G.mp = Math.max(0, G.mp - ml); eExtra = `（潮霧抽離 ${ml} MP）`;
      } else if (cal.element === 'grass' && Math.random() < 0.40) {
        eExtra = ' ' + applyStatusTo('player', 'poison');
      } else if (cal.element === 'light' && Math.random() < 0.30) {
        eExtra = ' ' + applyStatusTo('player', 'paralyze');
      }
      setBattleLog(`📜 ${BT.enemy.name}揮舞異界觸手造成 ${ed} 點傷害！${eExtra}`, 'enemy');
      finishEnemyTurnEnd();
      return;
    }
  }

  // 3.45 八大主線大 Boss 專屬漸進式攻擊邏輯（#1 期初驗收 ～ #8 終局三階段）
  if (isMainActor && BT.bossState && BT.bossState.dgId >= 1 && BT.bossState.dgId <= 8) {
    runCustomBigBossTurn();
    return;
  }

  // 3.5 Enemy Heal & Self-Buff Skills (Difficulty Upgrade!)
  // 史萊姆移除所有強化與輔助技能；蜥蜴人移除所有強化技能（Boss 與殺手怪物不受影響）
  if (!BT.eBuffs) BT.eBuffs = { atk: 0, def: 0, healCount: 0 };
  const _ek = String((!isMainActor && BT.enemy && BT.enemy.kind) ? BT.enemy.kind : ((BT.entity && BT.entity.kind) || '')).toLowerCase();
  const _isMajorEnemy = !!(isMainActor && BT.entity && (BT.entity.isBigBoss || BT.entity.isMidBoss || BT.entity.isCalamity));
  const _noHealSkill = !_isMajorEnemy && (_ek === 'slime' || _ek === 'lizard' || !isMainActor);
  const _noBuffSkill = !_isMajorEnemy && (_ek === 'slime' || _ek === 'lizard' || !isMainActor);
  const maxHeals = (BT.entity.isBigBoss || BT.entity.isMidBoss) ? 2 : 1;
  if (!_noHealSkill && BT.enemy.hp < BT.enemy.maxHp * 0.55 && BT.eBuffs.healCount < maxHeals && Math.random() < 0.34) {
    BT.eBuffs.healCount++;
    const healPct = (BT.entity.isBigBoss || BT.entity.isMidBoss) ? 0.15 : 0.18;
    const healAmt = Math.max(8, Math.round(BT.enemy.maxHp * healPct));
    BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + healAmt);
    const healName = BT.entity.kind === 'slime' ? '凝膠再生' : BT.entity.kind === 'robot' ? '奈米修復' : BT.entity.kind === 'lizard' ? '蛻皮癒合' : '深淵霸體再生';
    if (BT.entity.isBigBoss || BT.entity.isMidBoss) BT.eBuffs.def = Math.max(BT.eBuffs.def, 2);
    BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#56c2a5', tick: 0, max: 20 });
    addFloatText(`+${healAmt}`, 455, 145, '#7ef2c8');
    setBattleLog(`💚 ${BT.enemy.name}發動【${healName}】恢復 ${healAmt} 點HP！`, 'enemy');
    finishEnemyTurnEnd();
    return;
  }
  const buffChance = (BT.entity.isBigBoss || BT.entity.isMidBoss || BT.enemy.isLeader) ? 0.32 : 0.24;
  if (!_noBuffSkill && (BT.eBuffs.atk === 0 || BT.eBuffs.def === 0) && !BT.enemy.charged && Math.random() < buffChance) {
    if (BT.eBuffs.atk === 0 && (BT.eBuffs.def > 0 || Math.random() < 0.55)) {
      BT.eBuffs.atk = 3;
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#ff5e6c', tick: 0, max: 20 });
      addFloatText('⚔️攻擊提升!', 445, 145, '#ff7b86');
      setBattleLog(`🔥 ${BT.enemy.name}施放【狂暴鬥氣】，攻擊力提升 35%（持續 3 回合）！`, 'enemy');
    } else {
      BT.eBuffs.def = 3;
      BT.fx.push({ type: 'aura', x: 458, y: 180, color: '#5dade2', tick: 0, max: 20 });
      addFloatText('🛡️防禦強化!', 445, 145, '#7cc0ff');
      setBattleLog(`🛡️ ${BT.enemy.name}施放【堅韌護甲】，防禦力提升 40%（持續 3 回合）！`, 'enemy');
    }
    finishEnemyTurnEnd();
    return;
  }

  // 4. Lizardman Color-Matched Elemental Status Skill (Yellow=Paralyze, Purple=Poison, Black=Confuse!)
  const _actorKind = (!isMainActor && BT.enemy && BT.enemy.kind) ? BT.enemy.kind : (BT.entity && BT.entity.kind);
  const _actorLzStatus = (!isMainActor && BT.enemy) ? BT.enemy.lizardStatus : (BT.entity && BT.entity.lizardStatus);
  if (_actorKind === 'lizard' && _actorLzStatus && Math.random() < 0.65) {
    const lzSkillMap = {
      paralyze: { name: '雷光麻痺爪', color: '#f2cf44' },
      poison:   { name: '劇毒腐蝕吐息', color: '#a855e8' },
      confuse:  { name: '暗影混亂波', color: '#7d66b8' }
    };
    const lsk = lzSkillMap[_actorLzStatus];
    const arm = getArmor();
    const mealDef = (typeof getActiveMealBuff === 'function' && getActiveMealBuff() && getActiveMealBuff().buff && getActiveMealBuff().buff.defPct) ? (1 + getActiveMealBuff().buff.defPct / 100) : 1;
    const defMult = (BT.buffs.def > 0 ? 1.5 : 1) * (BT.buffs.rally > 0 ? 1.35 : 1) * (BT.buffs.itemDef > 0 ? 1.3 : 1) * (BT.buffs.foodDef > 0 ? 1.15 : 1) * mealDef;
    let eDmg = Math.max(2, Math.round((BT.enemy.atk * 0.9) - getPlayerDef() * defMult * 0.4));
    if (BT.buffs.aegis > 0) eDmg = Math.max(1, Math.round(eDmg * 0.6));
    if (arm.defBuff === 'dmgReduce') eDmg = Math.max(1, Math.round(eDmg * 0.88));
    G.hp = Math.max(0, G.hp - eDmg);
    BT.enemyLunge = 16;
    BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color: lsk.color, tick: 0, max: 16 });
    AudioSys.sfxHit();
    addFloatText(`-${eDmg}`, 162, 178, lsk.color);
    const stNote = applyStatusTo('player', _actorLzStatus);
    setBattleLog(`🦎 ${BT.enemy.name}施放【${lsk.name}】造成 ${eDmg} 點傷害！${stNote}`, 'enemy');
    finishEnemyTurnEnd();
    return;
  }
  if (!BT) return;
  const arm = getArmor();
  const mealDef2 = (typeof getActiveMealBuff === 'function' && getActiveMealBuff() && getActiveMealBuff().buff && getActiveMealBuff().buff.defPct) ? (1 + getActiveMealBuff().buff.defPct / 100) : 1;
  const defMult = (BT.buffs.def > 0 ? 1.5 : 1) * (BT.buffs.rally > 0 ? 1.35 : 1) * (BT.buffs.itemDef > 0 ? 1.3 : 1) * (BT.buffs.foodDef > 0 ? 1.15 : 1) * mealDef2;

  // 4.5 Diverse Tactical AI: Status/Curse, Life-Drain, or Berserk Double-Strike!
  if (!BT.enemy.charged && BT.entity.kind !== 'lizard') {
    const tacRoll = Math.random();
    if (tacRoll < 0.14) {
      // Tactical Status / Curse Strike
      const stPool = ['poison', 'paralyze', 'confuse'];
      const stPick = stPool[Math.floor(Math.random() * stPool.length)];
      const stNames = { poison: '劇毒瘴氣', paralyze: '麻痺電網', confuse: '精神干擾波' };
      const stColors = { poison: '#a855e8', paralyze: '#f2cf44', confuse: '#f472b6' };
      let tDmg = Math.max(2, Math.round(BT.enemy.atk * 0.75 - getPlayerDef() * defMult * 0.35));
      if (BT.buffs.aegis > 0) tDmg = Math.max(1, Math.round(tDmg * 0.6));
      G.hp = Math.max(0, G.hp - tDmg);
      BT.enemyLunge = 14;
      BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color: stColors[stPick], tick: 0, max: 18 });
      AudioSys.sfxHit();
      addFloatText(`-${tDmg}`, 162, 178, stColors[stPick]);
      const stNote = applyStatusTo('player', stPick);
      setBattleLog(`🌀 ${BT.enemy.name}施放戰術技能【${stNames[stPick]}】造成 ${tDmg} 傷害！${stNote}`, 'enemy');
      finishEnemyTurnEnd();
      return;
    } else if (tacRoll < 0.25 && BT.enemy.hp < BT.enemy.maxHp * 0.8) {
      // Life-Drain Strike
      let dDmg = Math.max(3, Math.round(BT.enemy.atk * 0.9 - getPlayerDef() * defMult * 0.38));
      if (BT.buffs.aegis > 0) dDmg = Math.max(1, Math.round(dDmg * 0.6));
      const drain = Math.max(2, Math.round(dDmg * 0.5));
      G.hp = Math.max(0, G.hp - dDmg);
      BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + drain);
      BT.enemyLunge = 14;
      BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color: '#fb7185', tick: 0, max: 18 });
      BT.fx.push({ type: 'aura', x: 458, y: 185, color: '#68f2b8', tick: 0, max: 18 });
      AudioSys.sfxHit();
      addFloatText(`-${dDmg}`, 162, 178, '#fb7185');
      addFloatText(`+${drain}`, 455, 145, '#68f2b8');
      setBattleLog(`🩸 ${BT.enemy.name}發動【生命吸取】，造成 ${dDmg} 傷害並回復自身 ${drain} HP！`, 'enemy');
      finishEnemyTurnEnd();
      return;
    } else if (BT.enemy.hp < BT.enemy.maxHp * 0.45 && tacRoll < 0.42) {
      // Low-HP Berserk Double-Strike
      let hit1 = Math.max(2, Math.round(BT.enemy.atk * 0.68 - getPlayerDef() * defMult * 0.35));
      let hit2 = Math.max(2, Math.round(BT.enemy.atk * 0.72 - getPlayerDef() * defMult * 0.35));
      if (BT.buffs.aegis > 0) { hit1 = Math.max(1, Math.round(hit1 * 0.6)); hit2 = Math.max(1, Math.round(hit2 * 0.6)); }
      const total = hit1 + hit2;
      G.hp = Math.max(0, G.hp - total);
      BT.enemyLunge = 18;
      BT.shake = 12;
      BT.fx.push({ type: 'enemySlash', x: 158, y: 202, color: '#ff5e6c', tick: 0, max: 18 });
      BT.fx.push({ type: 'enemySlash', x: 170, y: 214, color: '#fde047', tick: 0, max: 22 });
      AudioSys.sfxCrit();
      addFloatText(`-${hit1} / -${hit2}`, 160, 174, '#ff7b86');
      setBattleLog(`💢 ${BT.enemy.name}陷入瀕死狂暴，發動【二連狂襲】造成 ${hit1} + ${hit2} = ${total} 點傷害！`, 'enemy');
      finishEnemyTurnEnd();
      return;
    }
  }
  const dgId = DG ? DG.dungeon.id : 1;
  const pat = DUNGEON_ATTACK_PATTERNS[dgId] || DUNGEON_ATTACK_PATTERNS[1];
  const pDef = getPlayerDef() * defMult;
  const useSpecial = BT.enemy.charged || (Math.random() < (BT.entity.isBigBoss ? pat.chance + 0.15 : pat.chance));
  let defFactor = 0.4;
  if (useSpecial && (pat.type === 'pierce' || pat.type === 'omni')) defFactor = pat.type === 'omni' ? 0.2 : 0.18;

  if (useSpecial && pat.type === 'charge' && !BT.enemy.charged) {
    BT.enemy.charged = true;
    BT.fx.push({ type: 'aura', x: 458, y: 175, color: pat.color, tick: 0, max: 20 });
    addFloatText('蓄能中!', 445, 145, pat.color);
    setBattleLog(`⚠️ ${BT.enemy.name}正在蓄力「${pat.name}」，下回合將爆發強力攻擊！`, 'enemy');
  } else if (arm.defBuff === 'evade' && Math.random() < 0.12) {
    BT.enemy.charged = false;
    addFloatText('閃避!', 165, 150, '#7ef2c8');
    if (typeof hasGearSet === 'function' && hasGearSet('oniShadow') && BT.enemy.hp > 0) {
      const wepNow = getWeapon();
      const cntDmg = Math.max(5, Math.round((getPlayerMelee() + (wepNow.atk || 0)) * 0.8 * 0.60));
      BT.enemy.hp = Math.max(0, BT.enemy.hp - cntDmg);
      BT.heroLunge = 14;
      BT.fx.push({ type: 'slash', x: 462, y: 206, color: '#ff5e78', tick: 0, max: 16 });
      AudioSys.sfxCrit();
      addFloatText(`👹影襲反擊 -${cntDmg}`, 442, 136, '#ff5e78');
      setBattleLog(`💨 防具靈巧閃避！套裝【👹 鬼神緋影】觸發影襲反擊，對 ${BT.enemy.name} 造成 ${cntDmg} 點傷害！`);
      if (areAllEnemiesDefeated()) {
        renderBattleUI();
        setTimeout(() => { if (BT) handleBattleWin(); }, 550);
        return;
      }
    } else {
      setBattleLog(`💨 防具靈巧發動！成功閃避了 ${BT.enemy.name} 的攻擊！`);
    }
  } else {
    const eAtkMult = (BT.eBuffs && BT.eBuffs.atk > 0) ? 1.35 : 1.0;
    let baseDmg = Math.max(2, Math.round(BT.enemy.atk * eAtkMult - pDef * defFactor));
    if (useSpecial) baseDmg = Math.max(2, Math.round(baseDmg * pat.mult));
    if (BT.buffs.aegis > 0) baseDmg = Math.max(1, Math.round(baseDmg * 0.6));
    if (BT.setFlags && BT.setFlags.seraphWard > 0) { baseDmg = Math.max(1, Math.round(baseDmg * 0.8)); BT.setFlags.seraphWard = 0; }
    if (BT.setFlags && BT.setFlags.brassShield > 0) { baseDmg = Math.max(1, Math.round(baseDmg * 0.85)); }
    if (BT.setFlags && BT.setFlags.frostChill > 0) { baseDmg = Math.max(1, Math.round(baseDmg * 0.8)); BT.setFlags.frostChill = 0; }
    if (arm.defBuff === 'dmgReduce') baseDmg = Math.max(1, Math.round(baseDmg * 0.88));
    if (arm.defBuff === 'gutsWard') baseDmg = Math.max(1, Math.round(baseDmg * 0.85));
    if (BT.buffs.foodShield > 0) baseDmg = Math.max(1, Math.round(baseDmg * (1 - (BT.foodShieldPct || 0.25))));
    const _sdMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    if (_sdMeal && _sdMeal.buff && _sdMeal.buff.dmgReducePct) baseDmg = Math.max(1, Math.round(baseDmg * (1 - _sdMeal.buff.dmgReducePct / 100)));
    const hits = (useSpecial && pat.type === 'multi') ? (pat.hits || 2) : 1;
    let totalDmg = baseDmg * hits;
    let extraNote = '';

    if (useSpecial && pat.type === 'burn') {
      const burnBonus = Math.max(2, Math.round(maxHpForLv(G.level) * 0.06));
      totalDmg += burnBonus;
      extraNote += `＋灼傷/重力 ${burnBonus}`;
    }
    if (useSpecial && (pat.type === 'mpDrain' || pat.type === 'shock')) {
      const mpLoss = Math.max(2, Math.round(maxMpForLv(G.level) * 0.12));
      G.mp = Math.max(0, G.mp - mpLoss);
      extraNote += `、吸取 ${mpLoss} MP`;
    }
    if (useSpecial && (pat.type === 'lifesteal' || pat.type === 'omni')) {
      const leach = Math.max(2, Math.round(totalDmg * 0.38));
      BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + leach);
      addFloatText(`+${leach}`, 455, 155, '#a8ff8c');
      extraNote += `、吸血 +${leach}`;
    }
    if (useSpecial && (pat.type === 'poison' || pat.type === 'holyHeal')) {
      const selfHeal = Math.max(3, Math.round(BT.enemy.maxHp * 0.07));
      BT.enemy.hp = Math.min(BT.enemy.maxHp, BT.enemy.hp + selfHeal);
      addFloatText(`+${selfHeal}`, 455, 155, '#7ef2c8');
      extraNote += `、自身回復 +${selfHeal}`;
    }

    // 機器人未經強化時，單次攻擊至多對同等級主角造成最大 HP 30% 傷害
    const _rKind = String((BT.entity && BT.entity.kind) || '').toLowerCase();
    const _rMajor = !!(BT.entity && (BT.entity.isBigBoss || BT.entity.isMidBoss || BT.entity.isCalamity));
    if (_rKind === 'robot' && !_rMajor && !(BT.eBuffs && BT.eBuffs.atk > 0)) {
      const robotCap = Math.max(1, Math.round(maxHpForLv(Math.max(1, BT.enemy.lv || G.level)) * 0.30));
      totalDmg = Math.min(totalDmg, robotCap);
    }

    BT.enemy.charged = false;
    // 套用本回合坦克隨從「先觸發、再判定成功」的嘲諷結果
    const tauntComp = (BT._tauntSucceeded && BT._activeTauntComp) ? BT._activeTauntComp : null;
    BT._tauntSucceeded = false;
    BT._activeTauntComp = null;
    if (tauntComp) {
      const reducedDmg = Math.max(1, Math.round(totalDmg * 0.35));
      G.hp = Math.max(0, G.hp - reducedDmg);
      BT.enemyLunge = 16;
      BT.fx.push({ type: 'aura', x: 90, y: 215, color: '#7cc0ff', tick: 0, max: 20 });
      AudioSys.sfxHit();
      addFloatText(`🛡️嘲諷護衛 -${reducedDmg}`, 148, 175, '#7cc0ff');
      setBattleLog(`🛡️ 坦克隨從「${tankNameSafe(tauntComp)}」嘲諷護衛成功！吸引 ${BT.enemy.name} 並替主角扛下大部分傷害（僅受 ${reducedDmg} 點餘波）！`);
      finishEnemyTurnEnd();
      return;
    }
    // 深淵呼喚：一般戰鬥（非殺手怪物）承受傷害 ×1.5（向上進位）
    if (!(BT.calamity && BT.calamity.active) && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_call')) {
      totalDmg = Math.ceil(totalDmg * 1.5);
    }
    let armNote = '';
    if (arm.defBuff === 'gutsWard' && !BT.gutsUsed && totalDmg >= G.hp && G.hp > 0) {
      BT.gutsUsed = true;
      const gRefl = Math.max(1, Math.round(totalDmg * 0.25));
      BT.enemy.hp = Math.max(1, BT.enemy.hp - gRefl);
      totalDmg = Math.max(0, G.hp - 1);
      addFloatText(`🛡️不屈1HP! 反彈-${gRefl}`, 142, 148, '#ffd859');
      armNote += `（不屈暗甲保 1HP 並反彈 ${gRefl}）`;
    } else if (!BT.ironWillUsed && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_iron_will') && totalDmg >= G.hp && G.hp > 0) {
      BT.ironWillUsed = true;
      totalDmg = Math.max(0, G.hp - 1);
      if (BT.pStatus && Array.isArray(BT.pStatus.poisonStacks) && BT.pStatus.poisonStacks.length) {
        BT.pStatus.poisonStacks = [];
        addFloatText('堅毅之心 1HP! 淨化', 142, 148, '#ffe066');
        armNote += '（堅毅之心保 1HP 並淨化中毒）';
      } else {
        addFloatText('堅毅之心 1HP!', 142, 148, '#ffe066');
        armNote += '（堅毅之心保 1HP）';
      }
    }
    G.hp = Math.max(0, G.hp - totalDmg);
    BT.totalDmgTaken = (BT.totalDmgTaken || 0) + totalDmg;
    BT.enemyLunge = 16;
    triggerHitJuice({ isPlayerHit: true, isCrit: totalDmg >= Math.max(12, Math.round(maxHpForLv(G.level) * 0.2)), elemKey: 'phys', x: 162, y: 198 });
    BT.fx.push({ type: 'enemySlash', x: 162, y: 208, color: useSpecial ? pat.color : '#ff4d5e', tick: 0, max: 16 });
    AudioSys.sfxHit();
    addFloatText(hits > 1 ? `-${totalDmg} (${hits}連擊!)` : `-${totalDmg}`, 162, 178, useSpecial ? pat.color : '#ff5964');
    const _thMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    const _isDragonSet = (typeof hasGearSet === 'function') && hasGearSet('dragonlord');
    const armThornsBase = (arm.defBuff === 'thorns') ? (_isDragonSet ? 0.30 : 0.15) : 0;
    const totalThornsPct = armThornsBase + ((_thMeal && _thMeal.buff && _thMeal.buff.thornsPct) ? (_thMeal.buff.thornsPct / 100) : 0);
    if (totalThornsPct > 0 && totalDmg > 0) {
      const refl = Math.max(1, Math.round(totalDmg * totalThornsPct));
      BT.enemy.hp = Math.max(1, BT.enemy.hp - refl);
      armNote += `（${_isDragonSet ? '龍王反傷' : '反傷'} ${refl}）`;
    }
    if (_isDragonSet && totalDmg > 0) {
      if (BT.setFlags) BT.setFlags.dragonCounter = 1;
      armNote += '（🔥逆鱗蓄勢+20%）';
    }
    const actName = useSpecial ? `發動【${pat.name}】` : '發動攻擊';
    setBattleLog(`👹 ${BT.enemy.name}${actName}，造成 ${totalDmg} 點傷害${extraNote}${armNote}！`);
  }
  finishEnemyTurnEnd();
}

function finishEnemyTurnEnd(forceEnd = false) {
  if (!BT) return;
  if (BT._mainEnemyRef) {
    BT.enemy = BT._mainEnemyRef;
  }
  if (!forceEnd && G.hp > 0 && BT.enemyActionQueue && BT.enemyActionQueue.length > 0) {
    renderBattleUI();
    updateTopHud();
    setTimeout(() => { if (BT) runNextEnemyInQueue(); }, 480);
    return;
  }
  if (BT._mainEnemyRef) delete BT._mainEnemyRef;
  BT.enemyActionQueue = [];
  BT.turnCount = (BT.turnCount || 0) + 1;
  if (BT.enemy && BT.enemy.hp > 0 && BT.enemy.breakMax > 0 && (BT.enemy.brokenTurns || 0) > 0) {
    BT.enemy.brokenTurns--;
    if (BT.enemy.brokenTurns <= 0) {
      BT.enemy.breakShield = BT.enemy.breakMax;
      setBattleLog(`🛡️ ${BT.enemy.name} 重整姿態，黃銅弱點護盾已恢復（${BT.enemy.breakMax}/${BT.enemy.breakMax}）！`);
    }
  }
  const arm = getArmor();
  if (G.hp > 0) {
    if (arm.defBuff === 'regen') G.hp = Math.min(maxHpForLv(G.level), G.hp + Math.max(1, Math.round(maxHpForLv(G.level) * 0.06)));
    if (arm.defBuff === 'mpRegen') G.mp = Math.min(maxMpForLv(G.level), G.mp + Math.max(1, Math.round(maxMpForLv(G.level) * 0.05)));
    if (arm.defBuff === 'sanityCloak') {
      G.hp = Math.min(maxHpForLv(G.level), G.hp + Math.max(1, Math.round(maxHpForLv(G.level) * 0.06)));
      G.mp = Math.min(maxMpForLv(G.level), G.mp + Math.max(1, Math.round(maxMpForLv(G.level) * 0.06)));
    }
    if (BT.buffs.foodRegen > 0) {
      const fHeal = Math.max(1, Math.round(maxHpForLv(G.level) * (BT.foodRegenPct || 0.05)));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + fHeal);
      addFloatText(`+${fHeal} HP`, 162, 162, '#a8ffbc');
      setBattleLog(`🍞 料理再生效果發動，恢復 ${fHeal} HP！`, 'heal');
    }
    if (typeof hasEquippedPassive === 'function') {
      const _regenHealMul = hasEquippedPassive('pas_heal_master') ? 1.5 : 1.0;
      if (hasEquippedPassive('pas_regen_hp')) {
        const pHeal = Math.max(1, Math.ceil(maxHpForLv(G.level) * 0.05 * _regenHealMul));
        G.hp = Math.min(maxHpForLv(G.level), G.hp + pHeal);
        addFloatText(`+${pHeal} HP`, 148, 152, '#7ef2c8');
        setBattleLog(`💚 被動【再生力】回復 ${pHeal} HP${_regenHealMul > 1 ? '（回復大師×1.5）' : '（5%）'}！`, 'heal');
      }
      if (hasEquippedPassive('pas_regen_mp')) {
        const pMp = Math.max(1, Math.ceil(maxMpForLv(G.level) * 0.05));
        G.mp = Math.min(maxMpForLv(G.level), G.mp + pMp);
        addFloatText(`+${pMp} MP`, 176, 152, '#7cc0ff');
        setBattleLog(`💙 被動【魔導再生】回復 ${pMp} MP（5%）！`, 'heal');
      }
      if (hasEquippedPassive('sc_mini_regen')) {
        const mHp = Math.max(1, Math.ceil(maxHpForLv(G.level) * 0.03 * _regenHealMul));
        G.hp = Math.min(maxHpForLv(G.level), G.hp + mHp);
        addFloatText(`+${mHp} HP`, 154, 140, '#7ef2c8');
        setBattleLog(`💚 技能卡【小再生】回復 ${mHp} HP${_regenHealMul > 1 ? '（回復大師×1.5）' : '（3%）'}！`, 'heal');
      }
      if (hasEquippedPassive('sc_mini_mp_regen')) {
        const mMp = Math.max(1, Math.ceil(maxMpForLv(G.level) * 0.03));
        G.mp = Math.min(maxMpForLv(G.level), G.mp + mMp);
        addFloatText(`+${mMp} MP`, 172, 140, '#7cc0ff');
        setBattleLog(`💙 技能卡【小魔導再生】回復 ${mMp} MP（3%）！`, 'heal');
      }
    }
    if (BT.buffs.foodMpRegen > 0) {
      const mRec = Math.max(1, Math.round(maxMpForLv(G.level) * 0.06));
      G.mp = Math.min(maxMpForLv(G.level), G.mp + mRec);
      addFloatText(`+${mRec} MP`, 162, 146, '#78c5ff');
      setBattleLog(`🥚 松露厚蛋捲回魔發動，恢復 ${mRec} MP！`, 'heal');
    }
    const _rgMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    if (_rgMeal && _rgMeal.buff && _rgMeal.buff.regenPct) {
      const mrHeal = Math.max(1, Math.round(maxHpForLv(G.level) * _rgMeal.buff.regenPct));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + mrHeal);
      addFloatText(`+${mrHeal} HP`, 162, 178, '#9cf0c4');
      setBattleLog(`🍚 戰前餐【${_rgMeal.name}】自動再生 ${mrHeal} HP！`, 'heal');
    }
  }
  // Tick Player Poison at end of round
  if (G.hp > 0) tickPoisonFor('player');

  for (const k of Object.keys(BT.buffs)) if (BT.buffs[k] > 0) BT.buffs[k]--;
  if (BT.setFlags && BT.setFlags.brassShield > 0) BT.setFlags.brassShield--;
  if (BT.enemy.defDebuff > 0) BT.enemy.defDebuff--;
  if (BT.eBuffs) { if (BT.eBuffs.atk > 0) BT.eBuffs.atk--; if (BT.eBuffs.def > 0) BT.eBuffs.def--; }

  if (G.hp <= 0) {
    renderBattleUI();
    updateTopHud();
    if (BT && BT.calamity && BT.calamity.doomTriggered) return; // 暗夜詛咒禁止復活
    openReviveQuizModal();
    return;
  }
  BT.busy = false;
  renderBattleUI();
  updateTopHud();
  maybeTriggerAutoBattle();
}

function forceReturnToGuildAfterDoom(killerName) {
  if (BT && BT.autoTimer) clearTimeout(BT.autoTimer);
  if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
  if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
  if (typeof AudioSys !== 'undefined' && typeof AudioSys.stopKillerDread === 'function') {
    AudioSys.stopKillerDread();
  }
  // 強制離開地下城並於冒險者公會甦醒（恢復基礎狀態以便繼續遊玩）
  DG = null;
  BT = null;
  G.hp = maxHpForLv(G.level);
  G.mp = maxMpForLv(G.level);
  if (typeof persist === 'function') persist();
  if (typeof enterTown === 'function') {
    enterTown({ x: 124, y: 310, dir: 'up' });
  } else {
    setMode('town');
  }
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof openModal === 'function') {
    openModal(`
      <div class="modal-header">
        <h2 style="color:#e879f9;">☠ 暗夜詛咒</h2>
        <button class="close-btn" onclick="closeModal()">關閉</button>
      </div>
      <div style="font-size:14px;line-height:1.7;margin:8px 0 14px;">
        你在與殺手怪物「<strong style="color:#ff8fa3;">${killerName || '殺手怪物'}</strong>」的戰鬥中拖延至第 <strong>10</strong> 回合，遭到即死技【<strong>暗夜詛咒</strong>】吞噬。<br>
        <span style="color:#d8b4fe;">此詛咒無法防禦、無法復活</span>——你已被緊急送回<strong>冒險者公會</strong>並暫時回復狀態。
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-primary" onclick="closeModal(); if(typeof openGuildModal==='function' && typeof TOWN_NPCS!=='undefined'){ const gn=TOWN_NPCS.find(n=>n.id==='npc_guild'); if(gn) openGuildModal(gn); }">📜 前往公會</button>
      </div>
    `);
  } else if (typeof showToast === 'function') {
    showToast(`☠ 遭到【${killerName || '殺手怪物'}】暗夜詛咒擊倒（無法復活），已強制送回冒險者公會！`);
  }
}

function setBattleLog(txt, kind = '') {
  const list = $('battleLogList');
  if (!list) return;
  const item = document.createElement('div');
  const cls = kind || (txt.includes('👹') ? 'enemy' : (txt.includes('回復') || txt.includes('復活') || txt.includes('✨') ? 'heal' : 'player'));
  item.className = 'bt-log-entry ' + cls;
  item.textContent = txt;
  list.appendChild(item);
  while (list.children.length > 30) list.removeChild(list.firstChild);
  list.scrollTop = list.scrollHeight;
}

function applyBossBreakHit(tgt) {
  if (!BT || !tgt || tgt !== BT.enemy || !tgt.breakMax || tgt.hp <= 0) return '';
  if ((tgt.brokenTurns || 0) > 0) return '';
  if ((tgt.breakShield || 0) <= 0) return '';
  tgt.breakShield--;
  if (tgt.breakShield <= 0) {
    tgt.brokenTurns = 1;
    tgt.charged = false;
    if (BT.eBuffs) BT.eBuffs.def = 0;
    BT.eStatus.paralyze = 1;
    BT.breakCount = (BT.breakCount || 0) + 1;
    BT.hitStop = Math.max(BT.hitStop || 0, 8);
    BT.shake = Math.max(BT.shake || 0, 20);
    BT.speedLineTick = Math.max(BT.speedLineTick || 0, 16);
    spawnElemParticles(458, 175, 'light', 20, true);
    if (typeof AudioSys !== 'undefined' && typeof AudioSys.sfxCrit === 'function') AudioSys.sfxCrit();
    addFloatText('💥 BREAK! 弱點破防!', 410, 118, '#ffe066', { kind: 'crit', scale: 1.20, life: 68 });
    setBattleLog(`💥 弱點破防（BREAK）！${tgt.name} 護盾碎裂陷入暈眩 1 回合，且破防期間受到傷害 ×1.5！`, 'heal');
    return '・💥BREAK!';
  }
  addFloatText(`🛡️護盾 -1 (${tgt.breakShield}/${tgt.breakMax})`, 432, 118, '#f0cf86', { scale: 0.92, life: 42 });
  return `・盾${tgt.breakShield}/${tgt.breakMax}`;
}

function addFloatText(text, x, y, color = '#fff', opts = null) {
  if (!BT) return;
  const o = opts || {};
  const life = o.life || 62;
  BT.floats.push({
    text,
    x,
    y,
    vx: o.vx || 0,
    vy: o.vy !== undefined ? o.vy : -0.45,
    color,
    life,
    maxLife: life,
    scale: o.scale || 1.0,
    kind: o.kind || 'normal'
  });
}

function spawnElemParticles(x, y, elemKey = 'phys', count = 14, isKill = false) {
  if (!BT) return;
  if (!Array.isArray(BT.particles)) BT.particles = [];
  const palMap = {
    fire:  ['#ff5e3a', '#ffaa33', '#fff0a6', '#d9381e'],
    water: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#0284c7'],
    grass: ['#4ade80', '#a3e635', '#fef08a', '#16a34a'],
    light: ['#fde047', '#fef9c3', '#ffffff', '#f59e0b'],
    dark:  ['#c084fc', '#7e22ce', '#1e102e', '#f0abfc'],
    phys:  ['#ffffff', '#ffe6a3', '#d9a94c', '#cbd5e1']
  };
  const cols = palMap[elemKey] || palMap.phys;
  const total = isKill ? Math.max(count, 24) : count;
  for (let i = 0; i < total; i++) {
    const ang = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.55;
    const spd = (isKill ? 2.4 : 1.5) + Math.random() * (isKill ? 3.8 : 2.6);
    const vyBias = elemKey === 'fire' ? -1.4 : elemKey === 'water' ? -0.9 : elemKey === 'grass' ? -0.6 : 0;
    BT.particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd + vyBias,
      gravity: elemKey === 'fire' ? -0.05 : elemKey === 'grass' ? 0.03 : 0.14,
      size: (isKill ? 3 : 2) + Math.floor(Math.random() * 4),
      color: cols[i % cols.length],
      life: (isKill ? 30 : 20) + Math.floor(Math.random() * 14),
      maxLife: 44
    });
  }
  if (BT.particles.length > 140) BT.particles.splice(0, BT.particles.length - 140);
}

function triggerHitJuice(opts = {}) {
  if (!BT) return;
  const isCrit = !!opts.isCrit;
  const isWeak = !!opts.isWeak;
  const isKill = !!opts.isKill;
  const isPlayerHit = !!opts.isPlayerHit;
  const tx = typeof opts.x === 'number' ? opts.x : (isPlayerHit ? 162 : 458);
  const ty = typeof opts.y === 'number' ? opts.y : (isPlayerHit ? 195 : 175);
  const elem = opts.elemKey || 'phys';

  if (isPlayerHit) {
    BT.heroFlash = isCrit ? 6 : 4;
    BT.hitStop = Math.max(BT.hitStop || 0, isCrit ? 4 : 2);
    BT.shake = Math.max(BT.shake || 0, isCrit ? 12 : 7);
    BT.shakeDx = -0.8; BT.shakeDy = 0.7;
    spawnElemParticles(tx, ty, elem, isCrit ? 14 : 8, false);
    return;
  }

  const stop = isKill ? 8 : isCrit ? 6 : isWeak ? 4 : 2;
  const shakeAmt = isKill ? 18 : isCrit ? 14 : isWeak ? 10 : 6;
  BT.hitStop = Math.max(BT.hitStop || 0, stop);
  BT.shake = Math.max(BT.shake || 0, shakeAmt);
  BT.shakeDx = isCrit ? 1.0 : isWeak ? 0.65 : 0.85;
  BT.shakeDy = isCrit ? 0.85 : isWeak ? 0.9 : 0.35;
  BT.enemyFlash = Math.max(BT.enemyFlash || 0, isKill ? 6 : isCrit ? 5 : isWeak ? 4 : 3);
  BT.enemySquash = Math.max(BT.enemySquash || 0, isKill ? 10 : isCrit ? 9 : isWeak ? 7 : 5);
  if (isCrit || isKill) BT.speedLineTick = Math.max(BT.speedLineTick || 0, isKill ? 14 : 10);
  spawnElemParticles(tx, ty, elem, isCrit ? 18 : isWeak ? 15 : 10, isKill);
}

function renderBattleUI() {
  if (!BT) return;
  const pMaxHp = maxHpForLv(G.level), pMaxMp = maxMpForLv(G.level);
  const hpPct = Math.max(0, Math.min(100, (G.hp / Math.max(1, pMaxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (G.mp / Math.max(1, pMaxMp)) * 100));
  $('btPlayerName').textContent = `${G.account.username}（${getClass().name} Lv.${G.level}）`;
  $('btPlayerHpBar').style.width = `${hpPct}%`;
  if ($('btPlayerMpBar')) $('btPlayerMpBar').style.width = `${mpPct}%`;
  $('btPlayerHpTxt').textContent = `HP ${G.hp}/${pMaxHp}`;
  $('btPlayerMpTxt').textContent = `MP ${G.mp}/${pMaxMp}`;
  // 確保頂部 HUD 與戰鬥卡片的 HP／MP 條與數值永遠同步更新
  if (typeof updateTopHud === 'function') updateTopHud();

  const bTags = [];
  if (BT.buffs.atk > 0) bTags.push(`攻↑${BT.buffs.atk}`);
  if (BT.buffs.def > 0) bTags.push(`防↑${BT.buffs.def}`);
  if (BT.buffs.crit > 0) bTags.push(`爆↑${BT.buffs.crit}`);
  if (BT.buffs.rally > 0) bTags.push(`激勵${BT.buffs.rally}`);
  if (BT.buffs.aegis > 0) bTags.push(`護盾${BT.buffs.aegis}`);
  if (BT.buffs.itemAtk > 0) bTags.push(`藥攻+30%(${BT.buffs.itemAtk})`);
  if (BT.buffs.itemDef > 0) bTags.push(`藥防+30%(${BT.buffs.itemDef})`);
  if (BT.buffs.foodRegen > 0) bTags.push(`🍞再生(${BT.buffs.foodRegen})`);
  if (BT.buffs.foodDef > 0) bTags.push(`🥞食防(${BT.buffs.foodDef})`);
  if (BT.buffs.foodCrit > 0) bTags.push(`🍰食爆(${BT.buffs.foodCrit})`);
  if (BT.buffs.foodImmune > 0) bTags.push(`🥤免疫(${BT.buffs.foodImmune})`);
  if (BT.buffs.foodAtk > 0) bTags.push(`🔥食攻(${BT.buffs.foodAtk})`);
  if (BT.buffs.foodMpRegen > 0) bTags.push(`💧回魔(${BT.buffs.foodMpRegen})`);
  if (BT.buffs.foodLifesteal > 0) bTags.push(`🩸吸血(${BT.buffs.foodLifesteal})`);
  if (BT.buffs.foodShield > 0) bTags.push(`🛡️減傷(${BT.buffs.foodShield})`);
  if (BT.buffs.foodGuaranteeCrit > 0) bTags.push(`💥必爆!`);
  if (BT.buffs.foodImmConfuse > 0) bTags.push(`💫免亂(${BT.buffs.foodImmConfuse})`);
  if (BT.buffs.foodImmAll > 0) bTags.push(`✨全免(${BT.buffs.foodImmAll})`);
  if (typeof getActiveGearSets === 'function') {
    getActiveGearSets().forEach(s => bTags.push(`${s.icon}${s.name}`));
  }
  if (BT.setFlags && BT.setFlags.dragonCounter > 0) bTags.push('🔥逆鱗+20%');
  if (BT.setFlags && BT.setFlags.seraphWard > 0) bTags.push('✨聖光護佑');
  if (BT.setFlags && BT.setFlags.brassShield > 0) bTags.push(`💨蒸氣盾(${BT.setFlags.brassShield})`);
  if (BT.setFlags && BT.setFlags.frostChill > 0) bTags.push('❄️敵遲緩');
  const _hudMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  if (_hudMeal) bTags.push(`${_hudMeal.icon}${_hudMeal.name}(${_hudMeal.battlesLeft})`);
  formatStatusTags(BT.pStatus).forEach(t => bTags.push(t));
  $('btPlayerBuffs').textContent = bTags.join(' ');

  const comps = G.activeCompanions.map(id => COMPANION_POOL.find(c => c.id === id)).filter(Boolean);
  $('btCompRow').textContent = comps.length ? `隨從：${comps.map(c => c.name).join('、')}` : '隨從：無';

  const curTgt = getActiveEnemyTarget();
  const mainIsTgt = (curTgt === BT.enemy && BT.enemy.hp > 0);
  const hasReinf = !!(BT.reinforcements && BT.reinforcements.length > 0);
  const isCalUi = !!(BT.calamity && BT.calamity.active);
  const calLvLabel = (isCalUi && BT.calamity.suppressed) ? '☠ Lv.??' : `Lv.${BT.enemy.lv}`;
  $('btEnemyName').textContent = `${(hasReinf && mainIsTgt) ? '🎯 ' : ''}${BT.enemy.name} ${calLvLabel}`;
  $('btEnemyType').textContent = BT.entity.isBigBoss ? '大Boss' : BT.entity.isMidBoss ? '中Boss' : isCalUi ? '☠殺手' : BT.entity.isElite ? '★菁英' : '一般';
  $('btEnemyHpBar').style.width = `${Math.max(0, (BT.enemy.hp / BT.enemy.maxHp) * 100)}%`;
  $('btEnemyHpTxt').textContent = `HP ${Math.max(0, BT.enemy.hp)}/${BT.enemy.maxHp}`;
  const wE = elemById(BT.enemy.weak), rE = elemById(BT.enemy.resist);
  const eStTags = formatStatusTags(BT.eStatus);
  if (isCalUi) {
    if (BT.calamity.suppressed) eStTags.push('☠位格威壓');
    if (BT.calamity.ward > 0) eStTags.push('🛡️聖光護盾');
    if (BT.calamity.spearCharge) eStTags.push('⚠下回合:滅世聖槍');
    if (BT.calamity.frenzy) eStTags.push('💢飢餓暴走');
    if (BT.calamity.family === 'elder') eStTags.push(`👁️理智動搖${BT.calamity.sanity}/3`);
    const doomLeft = Math.max(0, (BT.calamity.doomTurn || 10) - (BT.calamity.turnCount || 0));
    eStTags.push(doomLeft <= 3 ? `☠暗夜詛咒剩${doomLeft}回合!` : `⏳詛咒:${doomLeft}回合`);
  }
  const breakHtml = (BT.enemy.breakMax > 0)
    ? ((BT.enemy.brokenTurns || 0) > 0
        ? `｜<span style="color:#ffe066;font-weight:800;">💥破防×1.5</span>`
        : `｜<span style="color:#f0cf86;font-weight:700;" title="弱點護盾：命中弱點可削盾破防">盾${'◆'.repeat(BT.enemy.breakShield || 0)}${'◇'.repeat(Math.max(0, BT.enemy.breakMax - (BT.enemy.breakShield || 0)))}</span>`)
    : '';
  const intentHtml = (BT.eStatus && BT.eStatus.paralyze > 0)
    ? `｜<span style="color:#ffe066;">意圖:暈眩</span>`
    : (BT.calamity && BT.calamity.spearCharge)
      ? `｜<span style="color:#ff5e5e;font-weight:800;">意圖:💥聖槍</span>`
      : `｜<span style="color:#e6c8a8;">意圖:⚔️攻</span>`;
  $('btEnemyElem').innerHTML = `弱點:${wE.icon}${wE.name}｜抗性:${rE.icon}${rE.name}${breakHtml}${intentHtml}${eStTags.length ? `｜<span style="color:#ffd859;font-weight:700;">${eStTags.join(' ')}</span>` : ''}`;
  const mainBox = $('btEnemyMainBox');
  if (mainBox) {
    mainBox.classList.toggle('bt-target-active', mainIsTgt);
    mainBox.classList.toggle('dead', BT.enemy.hp <= 0);
    mainBox.onclick = () => setBattleTarget(0);
  }
  const rWrap = $('btReinforceBars');
  if (rWrap) {
    if (hasReinf) {
      rWrap.style.display = 'flex';
      rWrap.innerHTML = BT.reinforcements.map((r, idx) => {
        const pct = Math.max(0, (r.hp / r.maxHp) * 100);
        const isTgt = (curTgt === r && r.hp > 0);
        return `<div class="reinf-row ${r.hp <= 0 ? 'dead' : ''} ${isTgt ? 'bt-target-active' : ''}" data-ridx="${idx + 1}" title="點擊指定優先攻擊此增援">
          <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:1px;">
            <span style="color:${r.hp <= 0 ? '#9c8f84' : '#ffe08a'};font-weight:700;">${isTgt ? '🎯 ' : ''}增援 #${idx + 1}：${r.name}</span>
            <span>HP ${Math.max(0, r.hp)}/${r.maxHp}</span>
          </div>
          <div class="bar-track" style="height:4px;margin:0;"><div class="bar-fill" style="background:#e67e22;width:${pct}%"></div></div>
        </div>`;
      }).join('');
      rWrap.querySelectorAll('.reinf-row').forEach(el => {
        el.onclick = () => setBattleTarget(Number(el.dataset.ridx));
      });
    } else {
      rWrap.style.display = 'none';
      rWrap.innerHTML = '';
    }
  }

  // Top Battle Controls Header (Auto-Battle Toggle + Back button when in Skills/Items)
  const tabsEl = $('skillTabs');
  tabsEl.innerHTML = '';
  tabsEl.style.alignItems = 'center';
  tabsEl.style.justifyContent = 'space-between';

  const leftGrp = document.createElement('div');
  leftGrp.style.display = 'flex'; leftGrp.style.gap = '6px'; leftGrp.style.alignItems = 'center';
  if (BT.menuView !== 'main') {
    const isItemSub = (BT.menuView === 'items_heal' || BT.menuView === 'items_atk');
    const backBtn = document.createElement('button');
    backBtn.type = 'button'; backBtn.className = 'skill-tab active';
    backBtn.textContent = isItemSub ? '← 返回道具分類' : '← 返回選單';
    backBtn.onclick = () => {
      AudioSys.sfxClick();
      BT.menuView = isItemSub ? 'items' : 'main';
      renderBattleUI();
    };
    leftGrp.appendChild(backBtn);
    if (BT.menuView !== 'skills') {
      const titleSpan = document.createElement('span');
      titleSpan.style.fontSize = '12px'; titleSpan.style.color = 'var(--accent)'; titleSpan.style.fontWeight = '700';
      titleSpan.textContent = BT.menuView === 'items_heal' ? '💚 回復／強化／料理道具'
        : BT.menuView === 'items_atk' ? '💥 攻擊類道具（口袋魔法）'
        : '🧪 戰鬥道具 — 請選擇分類';
      leftGrp.appendChild(titleSpan);
    }
  } else {
    const hint = document.createElement('span');
    hint.style.fontSize = '12px'; hint.style.color = 'var(--muted)'; hint.style.fontWeight = '700';
    hint.textContent = BT.autoBattle ? '自動戰鬥進行中（自動施展普通攻擊）' : '請選擇戰鬥行動';
    leftGrp.appendChild(hint);
  }
  tabsEl.appendChild(leftGrp);

  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'skill-tab' + (BT.autoBattle ? ' active' : '');
  autoBtn.innerHTML = `${pxIcon('gear', 14)} 自動戰鬥：${BT.autoBattle ? '開' : '關'}`;
  autoBtn.onclick = () => {
    BT.autoBattle = !BT.autoBattle;
    window._autoBattlePref = BT.autoBattle;
    clearTimeout(BT.autoTimer);
    AudioSys.sfxClick();
    renderBattleUI();
    if (BT.autoBattle) maybeTriggerAutoBattle();
  };
  tabsEl.appendChild(autoBtn);

  const grid = $('skillGrid');
  grid.innerHTML = '';

  // VIEW 1: Simplified 4-Big-Button Main Menu (普通攻擊 / 技能 / 道具 / 逃跑)
  if (BT.menuView === 'main') {
    grid.className = 'battle-main-grid';
    const wep = getWeapon();
    const isRiftBattle = !!(DG && DG.isRift);
    const isBoss = BT.entity.isBigBoss || BT.entity.isMidBoss;
    const isCalFlee = !!(BT.calamity && BT.calamity.active);
    const fleeLabel = isRiftBattle ? '無法逃跑' : (isCalFlee ? (BT.calamity.family === 'elder' ? '快逃……' : '拼死逃離') : '逃跑');
    const fleeSub = isRiftBattle ? '次元裂縫中無法逃離戰鬥' : (isBoss ? 'Boss戰無法逃跑' : (isCalFlee ? '答題正確即可無傷逃脫（答錯扣15%HP）' : '撤退回入口'));
    const btns = [
      { cls:'atk', icon:pxIcon('sword', 18), label:'普通攻擊', sub:`武器Lv.${wep.level}・0消耗`, disabled: BT.busy, onClick: () => executePlayerSkill(SKILLS.normal) },
      { cls:'skl', icon:pxIcon('star', 18), label:'技能',     sub:'查看全部招式',             disabled: BT.busy, onClick: () => { AudioSys.sfxClick(); BT.menuView = 'skills'; renderBattleUI(); } },
      { cls:'itm', icon:pxIcon('potion', 18), label:'道具',     sub: isRiftBattle ? '次元裂縫禁用道具' : `紅${G.items.hpPot} / 藍${G.items.mpPot}`, disabled: BT.busy || isRiftBattle, onClick: () => {
        if (isRiftBattle) { AudioSys.sfxWrong(); return showToast('🌌 次元裂縫中禁止使用任何道具！'); }
        AudioSys.sfxClick(); BT.menuView = 'items'; renderBattleUI();
      }},
      { cls:'',    icon:pxIcon('run', 18), label:fleeLabel,  sub: fleeSub, disabled: BT.busy || isBoss || isRiftBattle, onClick: () => {
        if (!BT || BT.busy || isBoss || isRiftBattle) return;
        clearTimeout(BT.autoTimer);
        if (isCalFlee && typeof launchSingleQuiz === 'function') {
          const calEnt = BT.entity;
          BT.busy = true;
          renderBattleUI();
          setBattleLog('🏃 準備逃離殺手怪物！答對題目即可無傷脫身…');
          launchSingleQuiz(G.quizSem, (correct) => {
            if (!BT) return;
            if (typeof AudioSys !== 'undefined' && typeof AudioSys.stopKillerDread === 'function') {
              AudioSys.stopKillerDread();
            }
            if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
            if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
            if (correct) {
              // 逃離成功：將該殺手怪物直接從當前樓層移除消失
              if (DG && Array.isArray(DG.enemies) && calEnt) {
                DG.enemies = DG.enemies.filter(e => e !== calEnt);
                if (typeof saveDungeonProgress === 'function') saveDungeonProgress();
              }
              showToast('💨 看破破綻！你無傷逃離了，殺手怪物隨之消散！');
            } else {
              if (calEnt) { calEnt.fleeCooldown = 480; calEnt.chasing = false; calEnt.aggroDelay = 0; }
              const graze = Math.max(1, Math.round(maxHpForLv(G.level) * 0.15));
              G.hp = Math.max(1, G.hp - graze);
              updateTopHud();
              showToast(`💦 倉皇逃離！承受威壓擦傷 -${graze} HP…`);
            }
            if (DG && DG.spawn) { DG.player.x = DG.spawn.x; DG.player.y = DG.spawn.y; }
            BT = null; setMode('dungeon');
          }, '逃離殺手', false);
          return;
        }
        if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
        if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
        showToast('成功撤退回迷宮！');
        if (DG && DG.spawn) { DG.player.x = DG.spawn.x; DG.player.y = DG.spawn.y; }
        BT = null; setMode('dungeon');
      }}
    ];
    btns.forEach(b => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'battle-big-btn ' + b.cls;
      el.disabled = b.disabled;
      el.innerHTML = `<span>${b.icon} ${b.label}</span><span style="font-size:10px;font-weight:400;color:#d6d0e8;">${b.sub}</span>`;
      el.onclick = b.onClick;
      grid.appendChild(el);
    });
    return;
  }

  // VIEW 2: Items Category Selector (回復類 / 攻擊類)
  if (BT.menuView === 'items') {
    grid.className = 'battle-main-grid';
    const healPotTotal = (G.items.hpPot || 0) + (G.items.mpPot || 0) + (G.items.hiHpPot || 0) + (G.items.hiMpPot || 0) + (G.items.atkElixir || 0) + (G.items.defElixir || 0);
    let foodTotal = 0;
    if (typeof RECIPES_CATALOG !== 'undefined' && G.homestead && G.homestead.foodCounts) {
      RECIPES_CATALOG.forEach(r => { if (r.mode === 'battle') foodTotal += (G.homestead.foodCounts[r.id] || 0); });
    }
    const atkTotal = ['pocketWater','pocketFire','pocketGrass','pocketLight','pocketDark','pocketAoeWater','pocketAoeFire','pocketAoeGrass','pocketAoeLight','pocketAoeDark']
      .reduce((sum, k) => sum + (G.items[k] || 0), 0);

    const catBtns = [
      { cls:'itm', icon:pxIcon('heart', 18), label:'回復類道具', sub:`藥水／強化／料理 共 ${healPotTotal + foodTotal} 件`, disabled: BT.busy, onClick: () => { AudioSys.sfxClick(); BT.menuView = 'items_heal'; renderBattleUI(); } },
      { cls:'atk', icon:pxIcon('bolt', 18), label:'攻擊類道具', sub:`口袋魔法（單體／全體） 共 ${atkTotal} 件`, disabled: BT.busy, onClick: () => { AudioSys.sfxClick(); BT.menuView = 'items_atk'; renderBattleUI(); } }
    ];
    catBtns.forEach(b => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'battle-big-btn ' + b.cls;
      el.disabled = b.disabled;
      el.innerHTML = `<span>${b.icon} ${b.label}</span><span style="font-size:10px;font-weight:400;color:#d6d0e8;">${b.sub}</span>`;
      el.onclick = b.onClick;
      grid.appendChild(el);
    });
    return;
  }

  // VIEW 2A & 2B: Recovery Items vs Attack Items
  grid.className = 'skill-grid';
  if (BT.menuView === 'items_heal' || BT.menuView === 'items_atk') {
    let items = [];
    if (BT.menuView === 'items_heal') {
      items = [
        { id:'hpPot',     name:'❤️ 回復藥水 (+40% HP)',       cnt:G.items.hpPot || 0 },
        { id:'mpPot',     name:'💙 魔力藥水 (+40% MP)',       cnt:G.items.mpPot || 0 },
        { id:'hiHpPot',   name:'💖 高級回復藥水 (+80% HP)',   cnt:G.items.hiHpPot || 0 },
        { id:'hiMpPot',   name:'💎 高級魔力藥水 (+80% MP)',   cnt:G.items.hiMpPot || 0 },
        { id:'atkElixir', name:'⚔️ 攻擊強化藥 (攻+30% 3回)', cnt:G.items.atkElixir || 0 },
        { id:'defElixir', name:'🛡️ 防禦強化藥 (防+30% 3回)', cnt:G.items.defElixir || 0 }
      ];
      // 動態附加廚房製作的戰鬥消耗料理（mode: 'battle'）
      if (typeof RECIPES_CATALOG !== 'undefined' && G.homestead && G.homestead.foodCounts) {
        RECIPES_CATALOG.forEach(r => {
          if (r.mode !== 'battle') return;
          const fc = G.homestead.foodCounts[r.id] || 0;
          const fIcon = (typeof renderFoodIcon === 'function') ? renderFoodIcon(r.id, 18, false) : r.icon;
          if (fc > 0) items.push({ id: `food:${r.id}`, name: `<span style="display:inline-flex;align-items:center;gap:4px;">${fIcon}<span>${r.name} (${r.effectText})</span></span>`, cnt: fc });
        });
      }
    } else {
      items = [
        { id:'pocketWater',    name:'💧 水口袋魔法 (攻×0.2 無視防)',  cnt:G.items.pocketWater || 0 },
        { id:'pocketFire',     name:'🔥 火口袋魔法 (攻×0.2 無視防)',  cnt:G.items.pocketFire || 0 },
        { id:'pocketGrass',    name:'🌿 草口袋魔法 (攻×0.2 無視防)',  cnt:G.items.pocketGrass || 0 },
        { id:'pocketLight',    name:'✨ 光口袋魔法 (攻×0.2 無視防)',  cnt:G.items.pocketLight || 0 },
        { id:'pocketDark',     name:'🌑 暗口袋魔法 (攻×0.2 無視防)',  cnt:G.items.pocketDark || 0 },
        { id:'pocketAoeWater', name:'💧 水全體口袋魔法 (全體攻×0.2)', cnt:G.items.pocketAoeWater || 0 },
        { id:'pocketAoeFire',  name:'🔥 火全體口袋魔法 (全體攻×0.2)', cnt:G.items.pocketAoeFire || 0 },
        { id:'pocketAoeGrass', name:'🌿 草全體口袋魔法 (全體攻×0.2)', cnt:G.items.pocketAoeGrass || 0 },
        { id:'pocketAoeLight', name:'✨ 光全體口袋魔法 (全體攻×0.2)', cnt:G.items.pocketAoeLight || 0 },
        { id:'pocketAoeDark',  name:'🌑 暗全體口袋魔法 (全體攻×0.2)', cnt:G.items.pocketAoeDark || 0 }
      ];
    }
    items.forEach(it => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'skill-btn';
      btn.disabled = BT.busy || it.cnt <= 0;
      btn.innerHTML = `<strong>${it.name}</strong><div class="skill-meta"><span>持有：${it.cnt}</span><span>不耗魔</span></div>`;
      btn.onclick = () => { BT.menuView = 'main'; useBattleItem(it.id); };
      grid.appendChild(btn);
    });
    return;
  }

  // VIEW 3: Equipped Active Skills Only (Max 8 slots including passives; normal attack always free!)
  const catNames = { melee:'近戰', magic:'魔法', tech:'科技', support:'輔助', heal:'回復' };
  const catCols  = { melee:'#ff8f99', magic:'#8ac6ff', tech:'#5ce6ff', support:'#ffe066', heal:'#68f2b8' };
  const equippedIds = (typeof getEquippedSkillsForPlayer === 'function')
    ? getEquippedSkillsForPlayer()
    : getClass().skills.filter(id => id !== 'normal');
  const list = equippedIds.map(id => SKILLS[id]).filter(sk => sk && !sk.passive && sk.id !== 'normal');
  if (!list.length) {
    const emptyMsg = document.createElement('div');
    emptyMsg.style.cssText = 'grid-column:1/-1;font-size:12px;color:#cbbba0;text-align:center;padding:8px;';
    emptyMsg.textContent = '目前未裝備任何主動技能（可於背包「技能調整」設定）。';
    grid.appendChild(emptyMsg);
  }
  list.forEach(sk => {
    const locked = false;
    const realCost = getSkillCost(sk);
    const noRes = (sk.costType === 'hp' && G.hp <= realCost) || (sk.costType === 'mp' && G.mp < realCost);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'skill-btn';
    btn.disabled = BT.busy || locked || noRes;
    const costLabel = sk.costType === 'hp' ? `${realCost} HP (${Math.round((sk.costPct||0)*100)}%)` : sk.costType === 'mp' ? `${realCost} MP` : '0消耗';
   const powLabel = (sk.aoe ? '【全體】' : '') + (sk.power > 0 ? `威力 ${sk.power}` : sk.effect);
    btn.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
        <strong>${sk.name}${locked ? ` (Lv.${sk.reqLv})` : ''}</strong>
        <span style="font-size:10px;color:${catCols[sk.cat]||'#fff'};font-weight:700;">[${catNames[sk.cat]||''}]</span>
      </div>
      <div class="skill-meta"><span>${powLabel}</span><span style="color:${sk.costType==='hp'?'#ff8f99':'#8ac6ff'}">${costLabel}</span></div>
    `;
    btn.onclick = () => { BT.menuView = 'main'; executePlayerSkill(sk); };
    grid.appendChild(btn);
  });
}

function maybeTriggerAutoBattle() {
  if (!BT || !BT.autoBattle || BT.busy || $('modalBackdrop').classList.contains('open')) return;
  clearTimeout(BT.autoTimer);
  BT.autoTimer = setTimeout(() => {
    if (BT && BT.autoBattle && !BT.busy && !$('modalBackdrop').classList.contains('open')) {
      executePlayerSkill(SKILLS.normal);
    }
  }, 420);
}

function useBattleItem(itemId) {
  if (!BT || BT.busy) return;
  BT.busy = true;
  const mhp = maxHpForLv(G.level), mmp = maxMpForLv(G.level);
  const _healMasterMul = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('pas_heal_master')) ? 1.5 : 1.0;
  if (itemId === 'hpPot' && G.items.hpPot > 0) {
    G.items.hpPot--;
    const heal = Math.round(mhp * 0.4 * _healMasterMul);
    G.hp = Math.min(mhp, G.hp + heal);
    BT.fx.push({ type:'aura', x:162, y:218, color:'#68f2b8', tick:0, max:24 });
    AudioSys.sfxHeal(); addFloatText(`+${heal} HP`, 162, 178, '#68f2b8');
    setBattleLog(`❤️ 使用了回復藥水，恢復 ${heal} HP！${_healMasterMul > 1 ? '（回復大師×1.5）' : ''}`);
  } else if (itemId === 'mpPot' && G.items.mpPot > 0) {
    G.items.mpPot--;
    const rec = Math.round(mmp * 0.4 * _healMasterMul);
    G.mp = Math.min(mmp, G.mp + rec);
    BT.fx.push({ type:'aura', x:162, y:218, color:'#78c5ff', tick:0, max:24 });
    AudioSys.sfxHeal(); addFloatText(`+${rec} MP`, 162, 178, '#78c5ff');
    setBattleLog(`💙 使用了魔力藥水，恢復 ${rec} MP！${_healMasterMul > 1 ? '（回復大師×1.5）' : ''}`);
  } else if (itemId === 'hiHpPot' && G.items.hiHpPot > 0) {
    G.items.hiHpPot--;
    const heal = Math.round(mhp * 0.8 * _healMasterMul);
    G.hp = Math.min(mhp, G.hp + heal);
    BT.fx.push({ type:'aura', x:162, y:218, color:'#ff85a2', tick:0, max:26 });
    AudioSys.sfxHeal(); addFloatText(`+${heal} HP!`, 162, 178, '#ff85a2');
    setBattleLog(`💖 使用了高級回復藥水，大幅恢復 ${heal} HP！${_healMasterMul > 1 ? '（回復大師×1.5）' : ''}`);
  } else if (itemId === 'hiMpPot' && G.items.hiMpPot > 0) {
    G.items.hiMpPot--;
    const rec = Math.round(mmp * 0.8 * _healMasterMul);
    G.mp = Math.min(mmp, G.mp + rec);
    BT.fx.push({ type:'aura', x:162, y:218, color:'#5ce6ff', tick:0, max:26 });
    AudioSys.sfxHeal(); addFloatText(`+${rec} MP!`, 162, 178, '#5ce6ff');
    setBattleLog(`💎 使用了高級魔力藥水，大幅恢復 ${rec} MP！`);
  } else if (itemId === 'atkElixir' && G.items.atkElixir > 0) {
    G.items.atkElixir--;
    BT.buffs.itemAtk = 3; // Non-stackable: sets/refreshes 3-turn +30% ATK
    BT.fx.push({ type:'aura', x:162, y:218, color:'#ff7b54', tick:0, max:26 });
    AudioSys.sfxHeal(); addFloatText('攻擊 +30%!', 162, 178, '#ff9f43');
    setBattleLog('⚔️ 使用了攻擊強化道具！攻擊力提升 30%（持續 3 回合，效果不疊加）。');
  } else if (itemId === 'defElixir' && G.items.defElixir > 0) {
    G.items.defElixir--;
    BT.buffs.itemDef = 3; // Non-stackable: sets/refreshes 3-turn +30% DEF
    BT.fx.push({ type:'aura', x:162, y:218, color:'#5dade2', tick:0, max:26 });
    AudioSys.sfxHeal(); addFloatText('防禦 +30%!', 162, 178, '#7cc0ff');
    setBattleLog('🛡️ 使用了防禦強化道具！防禦力提升 30%（持續 3 回合，效果不疊加）。');
  } else if (/^pocket(Aoe)?(Water|Fire|Grass|Light|Dark)$/.test(itemId) && (G.items[itemId] || 0) > 0) {
    const isAoe = itemId.startsWith('pocketAoe');
    const elemKey = itemId.replace(/^pocket(Aoe)?/, '').toLowerCase();
    const elemMeta = {
      water: { name: '水', icon: '💧' },
      fire:  { name: '火', icon: '🔥' },
      grass: { name: '草', icon: '🌿' },
      light: { name: '光', icon: '✨' },
      dark:  { name: '暗', icon: '🌑' }
    }[elemKey] || { name: '水', icon: '💧' };
    const pkName = `${elemMeta.name}${isAoe ? '全體' : ''}口袋魔法`;
    G.items[itemId]--;
    const targets = [];
    if (isAoe) {
      if (BT.enemy && BT.enemy.hp > 0) targets.push(BT.enemy);
      if (BT.reinforcements && Array.isArray(BT.reinforcements)) {
        BT.reinforcements.forEach(r => { if (r && r.hp > 0) targets.push(r); });
      }
    } else {
      const t = getActiveEnemyTarget();
      if (t) targets.push(t);
    }
    const baseAtk = Math.max(getPlayerMelee(), getPlayerRanged());
    const col = elemById(elemKey).color;
    BT.fx.push({ type: 'ranged', x1: 190, y1: 212, x2: 462, y2: 210, color: col, isTech: false, tick: 0, max: 24 });
    AudioSys.sfxHit();
    BT.shake = isAoe ? 9 : 6;
    const notes = [];
    let chanceTarget = null;
    targets.forEach((tgt, idx) => {
      let dmg = baseAtk * 0.2; // 主角攻擊力 * 0.2，無視敵人防禦力
      let tag = '';
      if (elemKey === tgt.weak) { dmg *= 1.2; tag = '弱點'; BT.weakHits = (BT.weakHits || 0) + 1; }
      else if (elemKey === tgt.resist) { dmg *= 0.8; tag = '抗性'; }
      if (tgt === BT.enemy && (tgt.brokenTurns || 0) > 0) dmg *= 1.5;
      dmg = Math.max(1, Math.round(dmg));
      tgt.hp = Math.max(0, tgt.hp - dmg);
      triggerHitJuice({ isWeak: tag === '弱點', isKill: tgt.hp <= 0, elemKey, x: 458 - idx * 24, y: 175 + idx * 12 });
      let stunTag = '';
      if (tag === '弱點') stunTag += applyBossBreakHit(tgt);
      const _pkMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
      const _pkStunChance = 0.25 + ((_pkMeal && _pkMeal.buff && _pkMeal.buff.weakStunBonus) ? _pkMeal.buff.weakStunBonus : 0);
      if (tag === '弱點' && tgt.hp > 0 && Math.random() < _pkStunChance) {
        if (tgt === BT.enemy) BT.eStatus.paralyze = 1;
        else tgt.stunned = 1;
        stunTag = '・⚡震懾!';
        addFloatText('⚡無法動彈!', 462 - idx * 24, 134 + idx * 18, '#ffe066');
      }
      if (tag === '弱點' && tgt.hp > 0 && (!chanceTarget || tgt === BT.enemy)) {
        chanceTarget = tgt;
      }
      addFloatText(`-${dmg} ${elemMeta.icon}`, 462 - idx * 24, 158 + idx * 18, col);
      notes.push(`${tgt.name || '敵人'}:${dmg}${tag ? '(' + tag + stunTag + ')' : ''}`);
    });
    setBattleLog(`${elemMeta.icon} 使用了「${pkName}」${isAoe ? '（全體）' : ''}！無視防禦造成 ${notes.join('、')} 傷害！`);
    renderBattleUI();
    if (areAllEnemiesDefeated()) {
      setTimeout(() => { if (BT) handleBattleWin(); }, 650);
    } else if (chanceTarget && chanceTarget.hp > 0 && !BT._chanceActive && !(BT.entity && BT.entity.isMidBoss) && Math.random() < CHANCE_TRIGGER_RATE) {
      setTimeout(() => {
        if (BT) triggerChanceOpportunity(chanceTarget, 'ranged', () => { if (BT) runCompanionAndEnemyTurn(); });
      }, 500);
    } else {
      setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650);
    }
    return;
  } else if (itemId.startsWith('food:') && typeof RECIPE_BY_ID !== 'undefined') {
    const rid = itemId.slice(5);
    const r = RECIPE_BY_ID[rid];
    const fc = (G.homestead && G.homestead.foodCounts && G.homestead.foodCounts[rid]) || 0;
    if (r && r.mode === 'battle' && fc > 0) {
      G.homestead.foodCounts[rid]--;
      const eff = r.effect || {};
      const parts = [];
      if (eff.hpPct) {
        const h = Math.max(1, Math.round(mhp * eff.hpPct));
        G.hp = Math.min(mhp, G.hp + h);
        parts.push(`HP +${h}`);
        addFloatText(`+${h} HP`, 162, 174, '#68f2b8');
      }
      if (eff.mpPct) {
        const m = Math.max(1, Math.round(mmp * eff.mpPct));
        G.mp = Math.min(mmp, G.mp + m);
        parts.push(`MP +${m}`);
        addFloatText(`+${m} MP`, 162, 192, '#78c5ff');
      }
      if (eff.regenTurns) {
        BT.buffs.foodRegen = Math.max(BT.buffs.foodRegen || 0, eff.regenTurns);
        BT.foodRegenPct = Math.max(BT.foodRegenPct || 0, eff.regenPct || 0.05);
        parts.push(`再生 ${eff.regenTurns} 回合`);
      }
      if (eff.mpRegenTurns)    { BT.buffs.foodMpRegen = Math.max(BT.buffs.foodMpRegen || 0, eff.mpRegenTurns); parts.push(`回魔 ${eff.mpRegenTurns} 回合`); }
      if (eff.atkTurns)        { BT.buffs.foodAtk = Math.max(BT.buffs.foodAtk || 0, eff.atkTurns); parts.push(`攻擊+25% ${eff.atkTurns} 回合`); }
      if (eff.lifestealTurns)  { BT.buffs.foodLifesteal = Math.max(BT.buffs.foodLifesteal || 0, eff.lifestealTurns); parts.push(`吸血15% ${eff.lifestealTurns} 回合`); }
      if (eff.shieldTurns)     { BT.buffs.foodShield = Math.max(BT.buffs.foodShield || 0, eff.shieldTurns); BT.foodShieldPct = Math.max(BT.foodShieldPct || 0, eff.shieldPct || 0.25); parts.push(`減傷${Math.round((eff.shieldPct||0.25)*100)}% ${eff.shieldTurns} 回合`); }
      if (eff.guaranteeCrit)   { BT.buffs.foodGuaranteeCrit = 1; parts.push('下次攻擊必定爆擊'); }
      if (eff.defTurns)        { BT.buffs.foodDef = Math.max(BT.buffs.foodDef || 0, eff.defTurns); parts.push(`防禦+15% ${eff.defTurns} 回合`); }
      if (eff.critTurns)       { BT.buffs.foodCrit = Math.max(BT.buffs.foodCrit || 0, eff.critTurns); parts.push(`爆擊+15% ${eff.critTurns} 回合`); }
      if (eff.immuneTurns)     { BT.buffs.foodImmune = Math.max(BT.buffs.foodImmune || 0, eff.immuneTurns); parts.push(`免疫混亂／麻痺 ${eff.immuneTurns} 回合`); }
      if (eff.immConfuseTurns) { BT.buffs.foodImmConfuse = Math.max(BT.buffs.foodImmConfuse || 0, eff.immConfuseTurns); parts.push(`免疫混亂 ${eff.immConfuseTurns} 回合`); }
      if (eff.immAllTurns)     { BT.buffs.foodImmAll = Math.max(BT.buffs.foodImmAll || 0, eff.immAllTurns); parts.push(`全異常免疫 ${eff.immAllTurns} 回合`); }
      if (eff.cureAll) {
        BT.pStatus = { paralyze: 0, poisonStacks: [], confuse: 0 };
        parts.push('解除所有異常狀態');
      } else {
        if (eff.curePoison && BT.pStatus)   { BT.pStatus.poisonStacks = []; parts.push('解除中毒'); }
        if (eff.cureConfuse && BT.pStatus)  { BT.pStatus.confuse = 0; parts.push('解除混亂'); }
        if (eff.cureParalyze && BT.pStatus) { BT.pStatus.paralyze = 0; parts.push('解除麻痺'); }
      }
      BT.fx.push({ type:'aura', x:162, y:218, color:'#ffe066', tick:0, max:26 });
      AudioSys.sfxHeal();
      setBattleLog(`${r.icon} 享用了「${r.name}」：${parts.join('、')}！`, 'heal');
    }
  }
  renderBattleUI();
  setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650);
}

function executePlayerSkill(sk) {
  if (!BT || BT.busy) return;
  BT.busy = true;

  // Check Player Paralysis (1 turn cannot act!)
  if (BT.pStatus && BT.pStatus.paralyze > 0) {
    BT.pStatus.paralyze = 0;
    addFloatText('⚡麻痺無法行動', 162, 160, '#ffe066');
    setBattleLog('⚡ 冒險者處於麻痺狀態，本回合無法行動！', 'enemy');
    renderBattleUI();
    setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650);
    return;
  }

  // Check Player Confusion (50% chance to lose 20 HP & fail skill!)
  if (BT.pStatus && BT.pStatus.confuse > 0) {
    BT.pStatus.confuse--;
    if (Math.random() < 0.5) {
      G.hp = Math.max(0, G.hp - 20);
      AudioSys.sfxHit();
      addFloatText('💫混亂自傷 -20', 162, 160, '#ff66cc');
      setBattleLog(`💫 冒險者陷入混亂！攻擊自己扣除 20 點血量，「${sk.name}」施放失敗！`, 'enemy');
      renderBattleUI();
      updateTopHud();
      if (G.hp <= 0) {
        setTimeout(() => { if (BT) openReviveQuizModal(); }, 500);
      } else {
        setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650);
      }
      return;
    }
  }

  // Deduct cost (melee HP cost = floor(maxHP * pct))
  const realCost = getSkillCost(sk);
  let steamOverload = false;
  if (sk.cat === 'tech' && sk.costType === 'mp' && typeof hasGearSet === 'function' && hasGearSet('royalSteam') && Math.random() < 0.25) {
    steamOverload = true;
    addFloatText('⚙️蒸氣過載!免MP', 148, 146, '#f5b041');
  }
  if (sk.costType === 'hp') G.hp = Math.max(1, G.hp - realCost);
  if (sk.costType === 'mp' && !steamOverload) G.mp = Math.max(0, G.mp - realCost);

  const wep = getWeapon();
  const cls = getClass();
  const atkBuff = (BT.buffs.atk > 0 ? 1.5 : 1.0) * (BT.buffs.rally > 0 ? 1.35 : 1.0) * (BT.buffs.itemAtk > 0 ? 1.3 : 1.0) * (1 + getAccBonus('atkPct') / 100);
  const mealObj = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  const mealCritAdd = (mealObj && mealObj.buff && mealObj.buff.critAdd) ? mealObj.buff.critAdd : 0;
  let critRate = cls.critBase + (BT.buffs.crit > 0 ? 0.20 : 0) + (BT.buffs.foodCrit > 0 ? 0.15 : 0) + mealCritAdd + (sk.bonusCrit || 0) + (wep.effect === 'crit' ? 0.12 : (wep.effect === 'abyssalBite' ? 0.15 : 0)) + (getAccBonus('critBonus') / 100);

  if (sk.cat === 'support') {
    AudioSys.sfxHeal();
    const supDur = (typeof hasGearSet === 'function' && hasGearSet('steelKnight')) ? 4 : 3;
    BT.buffs[sk.buff] = supDur;
    BT.fx.push({ type: 'aura', x: 162, y: 218, color: '#ffe066', tick: 0, max: 26 });
    addFloatText(sk.name + '!', 162, 178, '#ffe066');
    let calCalm = '';
    if (BT.calamity && BT.calamity.active && BT.calamity.family === 'elder' && BT.calamity.sanity > 0) {
      BT.calamity.sanity = Math.max(0, BT.calamity.sanity - 1);
      calCalm = `（理智動搖降至 ${BT.calamity.sanity}/3）`;
    }
    let seraphNote = '';
    if (typeof hasGearSet === 'function' && hasGearSet('seraphLight')) {
      if (BT.setFlags) BT.setFlags.seraphWard = 1;
      seraphNote = '｜✨聖光護佑(減傷20%)';
    }
    setBattleLog(`✨ 施展「${sk.name}」：${sk.effect}！${calCalm}${seraphNote}`);
  } else if (sk.cat === 'heal') {
    AudioSys.sfxHeal();
    BT.fx.push({ type: 'aura', x: 162, y: 218, color: '#68f2b8', tick: 0, max: 26 });
    let calCalm = '';
    if (BT.calamity && BT.calamity.active && BT.calamity.family === 'elder' && BT.calamity.sanity > 0) {
      BT.calamity.sanity = Math.max(0, BT.calamity.sanity - 1);
      calCalm = `（理智動搖降至 ${BT.calamity.sanity}/3）`;
    }
    let seraphNote = '';
    if (typeof hasGearSet === 'function' && hasGearSet('seraphLight')) {
      if (BT.setFlags) BT.setFlags.seraphWard = 1;
      seraphNote = '｜✨聖光護佑(減傷20%)';
    }
    if (sk.restoreMp) {
      const _hmMul = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('pas_heal_master')) ? 1.5 : 1.0;
      const rec = Math.round(maxMpForLv(G.level) * sk.restoreMp * _hmMul);
      G.mp = Math.min(maxMpForLv(G.level), G.mp + rec);
      addFloatText(`+${rec} MP`, 162, 178, '#78c5ff');
      setBattleLog(`✨ 施展「${sk.name}」，回復 ${rec} MP！${_hmMul > 1 ? '（回復大師×1.5）' : ''}${calCalm}${seraphNote}`);
    } else {
      const _hmMul = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('pas_heal_master')) ? 1.5 : 1.0;
      const heal = Math.round(maxHpForLv(G.level) * sk.healPct * _hmMul);
      G.hp = Math.min(maxHpForLv(G.level), G.hp + heal);
      addFloatText(`+${heal} HP`, 162, 178, '#68f2b8');
      setBattleLog(`💚 施展「${sk.name}」，回復 ${heal} HP！${_hmMul > 1 ? '（回復大師×1.5）' : ''}${calCalm}${seraphNote}`);
    }
  } else {
    // 收集目標：若為範圍技能 (sk.aoe) 則打全部存活敵人，否則只打當前指定目標
    const allTargets = [];
    if (sk.aoe) {
      if (BT.enemy && BT.enemy.hp > 0) allTargets.push(BT.enemy);
      if (BT.reinforcements && BT.reinforcements.length) {
        BT.reinforcements.forEach(r => { if (r && r.hp > 0) allTargets.push(r); });
      }
    } else {
      allTargets.push(getActiveEnemyTarget());
    }

    const useElem = sk.fixedElem || wep.element;
    const isRangedAnim = sk.cat === 'magic' || sk.cat === 'tech' || (sk.id === 'normal' && (wep.style === 'staff' || wep.style === 'cannon'));
    if (sk.assassinateChance) {
      BT.heroLunge = 18;
      BT.fx.push({ type: 'assassinate', x: 462, y: 204, color: '#e11d48', tick: 0, max: 24 });
    } else if (isRangedAnim) {
      const col = sk.noElem ? '#c8a2ff' : (sk.fixedElem ? elemById(sk.fixedElem).color : (sk.cat === 'tech' ? '#5ce6ff' : elemById(wep.element).color));
      BT.fx.push({ type: 'ranged', x1: 190, y1: 212, x2: 462, y2: 210, color: col, isTech: sk.cat === 'tech', tick: 0, max: 24 });
    } else {
      BT.heroLunge = 18;
      BT.fx.push({ type: 'slash', x: 462, y: 206, color: elemById(wep.element).color, tick: 0, max: 20 });
    }

    // 主角傷害公式：
    // - 普通攻擊：(主角攻擊力 + 武器攻擊力) * 0.8
    // - 技能攻擊：(主角攻擊力 + 武器攻擊力 + 技能威力) * 1
    const isRangedStat = sk.cat === 'magic' || sk.cat === 'tech' || (sk.id === 'normal' && (wep.style === 'staff' || wep.style === 'cannon'));
    const charAtk = isRangedStat ? getPlayerRanged() : getPlayerMelee();
    const isNormalAtk = (sk.id === 'normal');
    const mealObjAtk = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    const mealAtk = (mealObjAtk && mealObjAtk.buff && mealObjAtk.buff.atkPct) ? (1 + mealObjAtk.buff.atkPct / 100) : 1.0;
    const mealWeakMul = (mealObjAtk && mealObjAtk.buff && mealObjAtk.buff.weakDmgPct) ? (1 + mealObjAtk.buff.weakDmgPct / 100) : 1.0;
    const mealStunChance = 0.25 + ((mealObjAtk && mealObjAtk.buff && mealObjAtk.buff.weakStunBonus) ? mealObjAtk.buff.weakStunBonus : 0);
    const baseAtkBuff = (BT.buffs.atk > 0 ? 1.5 : 1.0) * (BT.buffs.rally > 0 ? 1.35 : 1.0) * (BT.buffs.itemAtk > 0 ? 1.3 : 1.0) * (BT.buffs.foodAtk > 0 ? 1.25 : 1.0) * mealAtk;
    const isBossTarget = !!(BT.entity && (BT.entity.isBigBoss || BT.entity.isMidBoss));

    let totalDmgAll = 0;
    let anyCrit = false;
    let hitNotes = [];
    let statusNote = '';
    let chanceTarget = null;
    const chanceAtkType = isRangedStat ? 'ranged' : 'melee';

    for (let tIdx = 0; tIdx < allTargets.length; tIdx++) {
      const tgt = allTargets[tIdx];
      let raw = (isNormalAtk
        ? (charAtk + wep.atk) * 0.8
        : (charAtk + wep.atk + (sk.power || 0)) * 1
      ) * baseAtkBuff;

      // 屬性剋制判定（魔法非無屬性，與帶有 fixedElem 的砲師技能皆會觸發；中子系列無視抗性）
      let elemTag = '';
      if ((sk.cat === 'magic' && !sk.noElem) || sk.fixedElem) {
        if (useElem === tgt.weak) { raw *= 1.2 * mealWeakMul; elemTag = '弱點'; }
        else if (!sk.ignoreResist && useElem === tgt.resist) { raw *= 0.8; elemTag = '抗性'; }
      }
      // 技能卡：五種屬性強化（×1.5，向上進位）
      if (typeof hasEquippedPassive === 'function' && useElem && hasEquippedPassive(`sc_elem_${useElem}`)) {
        raw = Math.ceil(raw * 1.5);
      }
      if (sk.debuffDef) tgt.defDebuff = 3;

      // Defense mitigation (Tech ignores enemy DEF!)
      let frenzyDefMul = (tgt === BT.enemy && BT.calamity && BT.calamity.active && BT.calamity.frenzy) ? 0.85 : 1.0;
      let enemyDef = tgt.def * frenzyDefMul * (tgt.defDebuff > 0 ? 0.8 : 1.0) * ((BT.eBuffs && BT.eBuffs.def > 0) ? 1.4 : 1.0);
      if (sk.armorBreak) enemyDef *= (1 - sk.armorBreak);
      if (wep.effect === 'pen') enemyDef *= 0.8;
      if (wep.effect === 'voidOverload') enemyDef *= 0.7;
      if (wep.style === 'cannon' && typeof hasGearSet === 'function' && hasGearSet('brassSteam')) enemyDef *= 0.9;
      let dmg = sk.cat === 'tech' ? raw : Math.max(3, raw - enemyDef * 0.45);
      if (wep.effect === 'burn') dmg *= 1.15;
      if (G.classId === 'explorer' && !(typeof hasGearSet === 'function' && hasGearSet('relicHunter'))) dmg *= 0.9; // 探險家可使用全武器（裝備【遺跡獵人】套裝解除 ×0.9 懲罰）
      if (steamOverload) dmg *= 1.15;
      if (BT.setFlags && BT.setFlags.dragonCounter > 0) dmg *= 1.20;

      // 殺手限定武器專屬增傷效果
      let voidBurst = false;
      if (wep.effect === 'voidOverload') {
        if (tIdx === 0) BT.voidHitCount = (BT.voidHitCount || 0) + 1;
        if ((BT.voidHitCount || 0) % 3 === 0) {
          voidBurst = true;
          dmg *= 1.30;
          if (tIdx === 0) addFloatText('⚡虛空過載!', 162, 136, '#e879f9');
        }
      }
      if (wep.effect === 'calamityBreak') {
        const hasShieldOrDef = (tgt === BT.enemy && BT.calamity && BT.calamity.ward > 0) || (BT.eBuffs && BT.eBuffs.def > 0);
        if (hasShieldOrDef) dmg *= 1.40;
        if (tgt === BT.enemy && BT.calamity && BT.calamity.active) dmg *= 1.25;
      }
      if (wep.effect === 'abyssalBite' && tgt.hp < tgt.maxHp * 0.5) {
        dmg *= 1.25;
      }
      if (wep.effect === 'sealResonance') {
        let sc = 0;
        if (tgt.defDebuff > 0) sc++;
        if (tgt === BT.enemy && BT.eStatus) {
          if (BT.eStatus.paralyze > 0) sc++;
          if (BT.eStatus.poisonStacks && BT.eStatus.poisonStacks.length > 0) sc++;
          if (BT.eStatus.confuse > 0) sc++;
        } else if (tgt.stunned > 0) sc++;
        if (tgt === BT.enemy && BT.calamity && BT.calamity.active) {
          if (BT.calamity.ward > 0) sc++;
          if (BT.calamity.spearCharge) sc++;
          if (BT.calamity.frenzy) sc++;
          if (BT.calamity.sanity > 0) sc++;
        }
        if (sc > 0) dmg *= (1 + sc * 0.15);
      }

      const _luckyCardBonus = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_lucky')) ? 0.15 : 0;
      const forcedCrit = (BT.buffs.foodGuaranteeCrit > 0) || voidBurst;
      const isCrit = forcedCrit || (Math.random() < Math.min(1, critRate + _luckyCardBonus));
      const _critMulCard = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_overload')) ? 2.0 : 1.5;
      if (isCrit) { dmg = Math.ceil(dmg * _critMulCard); anyCrit = true; if (BT.buffs.foodGuaranteeCrit > 0) BT.buffs.foodGuaranteeCrit = 0; }
      // 技能卡：深淵凝視（所有技能傷害 ×2，向上進位）
      if (sk.id !== 'normal' && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_gaze')) {
        dmg = Math.ceil(dmg * 2);
      }
      // 技能卡：時光迴響（僅限遠程職業，主動攻擊技能 50% 機率額外追擊 50% 威力並回復 10% 最大 MP）
      if (sk.id !== 'normal' && dmg > 0 && tgt.hp - dmg > 0 && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_chronos_echo') && canClassUseSkillCard(G.classId, 'sc_chronos_echo') && Math.random() < 0.50) {
        const echoDmg = Math.max(1, Math.ceil(dmg * 0.50));
        const echoMp = Math.max(1, Math.ceil(maxMpForLv(G.level) * 0.10));
        dmg += echoDmg;
        G.mp = Math.min(maxMpForLv(G.level), G.mp + echoMp);
        addFloatText(`時光迴響 +${echoDmg}!`, 440, 128, '#82d0f5');
        addFloatText(`+${echoMp} MP`, 176, 152, '#7cc0ff');
        setBattleLog(`⏳ 【時光迴響】發動！額外追擊 ${echoDmg} 傷害並回復 ${echoMp} MP！`, 'heal');
      }

      // 災厄種位格威壓與專屬護盾機制
      let calTag = '';
      if (tgt === BT.enemy && BT.calamity && BT.calamity.active) {
        const cal = BT.calamity;
        if (cal.suppressed) {
          const damp = Math.max(0.15, Math.min(0.50, 0.50 - (cal.diff + 4) * 0.04));
          dmg *= damp;
          calTag += '・威壓減傷';
          addFloatText('RESIST', 465, 118, '#ff7b9c');
        }
        if (cal.family === 'angel' && cal.ward > 0) {
          if (elemTag === '弱點' || sk.cat === 'magic' || sk.cat === 'tech' || isCrit || wep.effect === 'calamityBreak') {
            cal.ward = 0;
            calTag += '・破盾!';
            addFloatText('💥聖盾破碎!', 448, 102, '#ffe066');
            if (cal.spearCharge) {
              cal.spearCharge = false;
              BT.eStatus.paralyze = 1;
              calTag += '・中斷蓄力!';
              setBattleLog(`⚡ 成功擊破聖光護盾並中斷了【滅世聖槍】！${tgt.name}暈眩 1 回合！`);
            }
          } else {
            dmg *= 0.5;
            calTag += '・聖盾減傷';
          }
        }
        if (cal.family === 'elder' && !isRangedStat && BT.eBuffs && BT.eBuffs.def > 0) {
          BT.eBuffs.def = 0;
          calTag += '・斬斷觸手!';
          addFloatText('⚔️斬斷觸手!', 448, 102, '#7ef2c8');
        }
      }
      // 弱點破防期間增傷 ×1.5
      if (tgt === BT.enemy && (tgt.brokenTurns || 0) > 0) {
        dmg *= 1.5;
        calTag += '・💥破防×1.5';
      }
      dmg = Math.max(1, Math.round(dmg));

      // 暗殺秒殺判定（僅單體非 Boss）
      // #8 骸骨巫妖王 Phase 2 機兵護盾：場上有召喚機兵存活時，巫妖王減傷 25%
      if (BT.bossState && BT.bossState.dgId === 8 && tgt === BT.enemy && Array.isArray(BT.reinforcements) && BT.reinforcements.some(r => r && r.kind === 'robot' && r.hp > 0)) {
        dmg = Math.max(1, Math.round(dmg * 0.75));
        calTag += '・機兵護盾-25%';
      }

      if (sk.assassinateChance && !sk.aoe && !isBossTarget && Math.random() < sk.assassinateChance) {
        tgt.hp = 0;
        BT.shake = 16;
        AudioSys.sfxCrit();
        addFloatText('💀 一擊必殺!', 455, 145, '#ff4d6d');
        setBattleLog(`🗡️ 施展「暗殺」潛入敵後——一擊必殺！瞬間解決了 ${tgt.name}${tgt.reinfIdx ? '（增援 #' + tgt.reinfIdx + '）' : ''}！`);
        renderBattleUI();
        if (areAllEnemiesDefeated()) { setTimeout(() => { if (BT) handleBattleWin(); }, 650); }
        else { setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650); }
        return;
      }

      tgt.hp = Math.max(0, tgt.hp - dmg);
      totalDmgAll += dmg;

      // 弱點屬性攻擊：有 25% 機率使敵人陷入無法動彈（1 回合）＋削減 Boss 黃銅護盾
      let weakStunTag = '';
      if (elemTag === '弱點' && tgt.hp > 0) {
        weakStunTag += applyBossBreakHit(tgt);
      }
      if (elemTag === '弱點' && tgt.hp > 0 && Math.random() < mealStunChance) {
        if (tgt === BT.enemy) BT.eStatus.paralyze = 1;
        else tgt.stunned = 1;
        weakStunTag += '・⚡弱點震懾!';
        addFloatText('⚡無法動彈!', 465 - tIdx * 24, 128 + tIdx * 18, '#ffe066');
      }
      if (elemTag === '弱點' && tgt.hp > 0 && (!chanceTarget || tgt === BT.enemy)) {
        chanceTarget = tgt;
      }

      // 浮動傷害數字錯開顯示＋打擊感（卡肉、閃白、擠壓回彈、屬性像素粒子、集中線）
      const fxX = 458 - tIdx * 24;
      const fxY = 175 + tIdx * 12;
      const isWeakHit = (elemTag === '弱點');
      const isResistHit = (elemTag === '抗性');
      const isKillHit = (tgt.hp <= 0);
      if (isWeakHit) BT.weakHits = (BT.weakHits || 0) + 1;
      if (isCrit) BT.critHits = (BT.critHits || 0) + 1;
      triggerHitJuice({
        isCrit,
        isWeak: isWeakHit,
        isKill: isKillHit,
        elemKey: useElem || 'phys',
        x: fxX,
        y: fxY
      });
      const numKind = isCrit ? 'crit' : isWeakHit ? 'weak' : isResistHit ? 'resist' : 'normal';
      const numScale = isCrit ? 1.22 : isWeakHit ? 1.12 : isResistHit ? 0.92 : 1.0;
      const numCol = isCrit ? '#ffe066' : isWeakHit ? '#5effa3' : isResistHit ? '#b8b2cc' : '#ff7b86';
      addFloatText(`${isCrit ? '💥' : isWeakHit ? '✦' : ''}-${dmg}`, 465 - tIdx * 24, 150 + tIdx * 18, numCol, { kind: numKind, scale: numScale });
      hitNotes.push(`${tgt.reinfIdx ? '增援#' + tgt.reinfIdx : tgt.name}:${dmg}${(elemTag || calTag) ? '(' + elemTag + weakStunTag + calTag + ')' : ''}`);
    }

    // 武器吸血 / 回魔（依總傷害計算一次）
    let wepNote = '';
    if (sk.assassinateChance) {
      wepNote = isBossTarget ? '（對Boss無法秒殺）' : '（未觸發秒殺）';
    }
    // 技能卡：靈魂汲取（單次行動結算一次，上限為最大 HP 的 15%）
    if (totalDmgAll > 0 && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_soul_siphon') && canClassUseSkillCard(G.classId, 'sc_soul_siphon')) {
      const capHeal = Math.max(1, Math.ceil(maxHpForLv(G.level) * 0.15));
      const sHeal = Math.min(capHeal, Math.max(1, Math.ceil(totalDmgAll * 0.10)));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + sHeal);
      addFloatText(`+${sHeal} HP`, 162, 168, '#ff9aa2');
      wepNote += `（靈魂汲取 +${sHeal}HP）`;
    }
    // 技能卡：幸運刺擊／幸運射擊（爆擊時返還一半消耗）
    if (anyCrit && (sk.id === 'sc_lucky_stab' || sk.id === 'sc_lucky_shot') && realCost > 0) {
      const refVal = Math.max(1, Math.ceil(realCost * 0.5));
      if (sk.costType === 'hp') {
        G.hp = Math.min(maxHpForLv(G.level), G.hp + refVal);
        addFloatText(`🍀+${refVal} HP`, 148, 152, '#a7f3d0');
        wepNote += `（幸運返還 +${refVal}HP）`;
      } else if (sk.costType === 'mp') {
        G.mp = Math.min(maxMpForLv(G.level), G.mp + refVal);
        addFloatText(`🍀+${refVal} MP`, 176, 152, '#93c5fd');
        wepNote += `（幸運返還 +${refVal}MP）`;
      }
    }
    // 技能卡：深淵凝視（方案 A：每次施放主動攻擊技能後立即反噬損失 15% 最大 HP）
    if (sk.id !== 'normal' && totalDmgAll > 0 && typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_abyss_gaze') && G.hp > 0) {
      const aLoss = Math.max(1, Math.ceil(maxHpForLv(G.level) * 0.15));
      G.hp = Math.max(1, G.hp - aLoss);
      addFloatText(`深淵 -${aLoss}`, 152, 130, '#e879f9');
      wepNote += `（深淵反噬 -${aLoss}HP）`;
    }
    if (wep.effect === 'lifesteal' && totalDmgAll > 0) {
      const ls = Math.max(1, Math.round(totalDmgAll * 0.12));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + ls);
      wepNote += `｜吸血+${ls}`;
    } else if (wep.effect === 'abyssalBite' && totalDmgAll > 0) {
      const ls = Math.max(1, Math.round(totalDmgAll * 0.15));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + ls);
      wepNote += `｜深淵吸血+${ls}`;
    } else if (wep.effect === 'mpLeech') {
      G.mp = Math.min(maxMpForLv(G.level), G.mp + 4);
      wepNote += '｜回魔+4';
    } else if (wep.effect === 'sealResonance') {
      G.mp = Math.min(maxMpForLv(G.level), G.mp + 6);
      wepNote += '｜破印回魔+6';
    }
    if (BT.setFlags && BT.setFlags.dragonCounter > 0) {
      BT.setFlags.dragonCounter = 0;
      wepNote += '｜🔥逆鱗+20%';
    }
    if (steamOverload) {
      wepNote += '｜⚙️過載免MP+15%';
    }
    if (sk.cat === 'magic' && anyCrit && typeof hasGearSet === 'function' && hasGearSet('astralMage')) {
      const mpBack = Math.max(2, Math.round(maxMpForLv(G.level) * 0.12));
      G.mp = Math.min(maxMpForLv(G.level), G.mp + mpBack);
      addFloatText(`🌌回魔+${mpBack}`, 162, 152, '#7cc0ff');
      wepNote += `｜🌌星界爆擊回魔+${mpBack}`;
    }
    if (BT.buffs.foodLifesteal > 0 && totalDmgAll > 0) {
      const fls = Math.max(1, Math.round(totalDmgAll * 0.15));
      G.hp = Math.min(maxHpForLv(G.level), G.hp + fls);
      wepNote += `｜料理吸血+${fls}`;
    }
    if (totalDmgAll > 0 && typeof hasGearSet === 'function' && hasGearSet('frostGale') && Math.random() < 0.25) {
      if (BT.setFlags) BT.setFlags.frostChill = 1;
      addFloatText('❄️寒霜遲緩!', 455, 118, '#63b3ed');
      wepNote += '｜❄️寒霜遲緩(敵傷-20%)';
    }

    // 異常狀態套用（開放法師 mage 與牧師 cleric 皆可觸發）
    if (sk.applyStatus && (G.classId === 'mage' || G.classId === 'cleric')) {
      if (BT.enemy.hp > 0 || (sk.aoe && allTargets.some(t => t.hp > 0))) {
        statusNote = ' ' + applyStatusTo('enemy', sk.applyStatus) + (sk.aoe ? '（群體擴散）' : '');
      }
    }

    BT.shake = sk.aoe ? 14 : 10;
    if (anyCrit) AudioSys.sfxCrit(); else AudioSys.sfxHit();

    if (sk.aoe) {
      setBattleLog(`🌪️ 施展範圍技能「${sk.name}」命中 ${allTargets.length} 名敵人（${hitNotes.join('、')}）！${anyCrit ? '（含爆擊×1.5！）' : ''}${wepNote}${statusNote}`);
    } else {
      setBattleLog(`⚔️ 使用「${sk.name}」造成 ${totalDmgAll} 傷害${anyCrit ? '（爆擊×1.5！）' : ''}${wepNote}${statusNote}`);
    }
    BT._pendingChance = (chanceTarget && chanceTarget.hp > 0 && !BT._chanceActive && !(BT.entity && BT.entity.isMidBoss) && Math.random() < CHANCE_TRIGGER_RATE)
      ? { target: chanceTarget, atkType: chanceAtkType }
      : null;
  }

  renderBattleUI();
  if (areAllEnemiesDefeated()) {
    BT._pendingChance = null;
    setTimeout(() => { if (BT) handleBattleWin(); }, 650);
  } else if (BT._pendingChance) {
    const _pc = BT._pendingChance;
    BT._pendingChance = null;
    setTimeout(() => {
      if (BT) triggerChanceOpportunity(_pc.target, _pc.atkType, () => { if (BT) runCompanionAndEnemyTurn(); });
    }, 500);
  } else {
    setTimeout(() => { if (BT) runCompanionAndEnemyTurn(); }, 650);
  }
}

function tankNameSafe(c) {
  return (c && c.name) ? c.name : '坦克隨從';
}

function runCompanionAndEnemyTurn() {
  if (!BT) return;
  BT._tauntSucceeded = false;
  BT._activeTauntComp = null;

  const comps = G.activeCompanions.map(id => COMPANION_POOL.find(c => c.id === id)).filter(Boolean);
  const basePlayerAtk = getBaseStatForLv(G.level);
  const maxHp = maxHpForLv(G.level);
  const maxMp = maxMpForLv(G.level);
  let compMsg = '';
  let didAttack = false;
  let compChanceTarget = null;

  const _seraphCompBonus = (typeof hasGearSet === 'function' && hasGearSet('seraphLight')) ? 0.15 : 0;

  for (const c of comps) {
    if (areAllEnemiesDefeated()) break;
    let specialTriggered = false;

    // 1. 坦克類隨從：先判定是否觸發嘲諷（50%，熾天使聖光 +15%），若觸發再依稀有度判定嘲諷是否成功
    if (c.role === '坦輔' && !BT._tauntSucceeded && Math.random() < (0.50 + _seraphCompBonus)) {
      specialTriggered = true;
      const successRate = Math.min(0.95, ((typeof getCompanionTauntSuccessRate === 'function')
        ? getCompanionTauntSuccessRate(c)
        : 0.20) + _seraphCompBonus);
      if (Math.random() < successRate) {
        BT._tauntSucceeded = true;
        BT._activeTauntComp = c;
        addFloatText('🛡️嘲諷成功!', 155, 170, '#7cc0ff');
        compMsg += `${c.name}發動嘲諷成功（機率 ${Math.round(successRate * 100)}%）！`;
      } else {
        addFloatText('嘲諷失敗', 155, 170, '#b8b2cc');
        compMsg += `${c.name}嘗試嘲諷但失敗了！`;
      }
    }

    // 1.5 回復類 UR 隨從（回復／神話／輔助）：50% 回復 60% 最大 HP、30% 回復 40% 最大 MP、10% 給予隨機增益（剩餘 10% 協助攻擊）
    const isUrComp = !!(c.rarity === 'UR' || c.rarityKey === 'ur');
    const isUrHealSupport = isUrComp && (c.role === '回復' || c.role === '神話' || c.role === '輔助');
    if (!specialTriggered && isUrHealSupport) {
      const urRoll = Math.random();
      if (urRoll < 0.50) {
        specialTriggered = true;
        const ch = Math.max(1, Math.ceil(maxHp * 0.60));
        G.hp = Math.min(maxHp, G.hp + ch);
        addFloatText(`+${ch} HP`, 165, 185, '#68f2b8');
        compMsg += `${c.name}施放奇蹟治癒，回復 ${ch} HP（60%）！`;
      } else if (urRoll < 0.80) {
        specialTriggered = true;
        const cm = Math.max(1, Math.ceil(maxMp * 0.40));
        G.mp = Math.min(maxMp, G.mp + cm);
        addFloatText(`+${cm} MP`, 165, 198, '#7cc0ff');
        compMsg += `${c.name}灌注魔力，回復 ${cm} MP（40%）！`;
      } else if (urRoll < 0.90) {
        specialTriggered = true;
        const buffPool = [
          { key: 'atk',   label: '攻擊強化 (×1.5)', color: '#ff9b6a' },
          { key: 'def',   label: '防禦強化 (×1.5)', color: '#7cc0ff' },
          { key: 'crit',  label: '爆擊增強 (+20%)', color: '#ffe066' },
          { key: 'aegis', label: '絕對護盾 (減傷40%)', color: '#a7f3d0' }
        ];
        const pick = buffPool[Math.floor(Math.random() * buffPool.length)];
        BT.buffs[pick.key] = Math.max(BT.buffs[pick.key] || 0, 3);
        addFloatText(`✨${pick.label}`, 160, 174, pick.color);
        compMsg += `${c.name}賦予主角隨機增益【${pick.label}】（3 回合）！`;
      }
    }

    // 2. 一般回復類／具備回復能力隨從（未觸發嘲諷與 UR 專屬技能時）：回復量 N:20% / R:30% / SSR:40% 最大 HP
    const healChance = Math.min(0.95, ((c.role === '回復' || c.role === '神話') ? 0.65 : 0.45) + _seraphCompBonus);
    const healThresh = (c.role === '回復' || c.role === '神話') ? 0.92 : 0.85;
    if (!specialTriggered && !isUrHealSupport && c.heal > 0 && G.hp < maxHp * healThresh && Math.random() < healChance) {
      specialTriggered = true;
      const healPct = (typeof getCompanionHealPctByRarity === 'function')
        ? getCompanionHealPctByRarity(c)
        : c.heal;
      const ch = Math.max(1, Math.round(maxHp * healPct));
      G.hp = Math.min(maxHp, G.hp + ch);
      addFloatText(`+${ch} HP`, 165, 185, '#68f2b8');
      compMsg += `${c.name}施放回復，恢復 ${ch} HP（${Math.round(healPct * 100)}%）！`;
    }

    // 3. 一般輔助／神話類隨從（未觸發其他特殊技能時）：機率回復 MP（6%）
    if (!specialTriggered && !isUrHealSupport && (c.role === '輔助' || c.role === '神話') && G.mp < maxMp && Math.random() < Math.min(0.95, 0.35 + _seraphCompBonus)) {
      specialTriggered = true;
      const cm = Math.max(2, Math.round(maxMp * 0.06));
      G.mp = Math.min(maxMp, G.mp + cm);
      addFloatText(`+${cm} MP`, 165, 198, '#7cc0ff');
      compMsg += `${c.name}支援回魔 +${cm} MP！`;
    }

    // 4. 只有在「沒有觸發特殊技能」時才會協助攻擊
    //    攻擊型：主角基礎攻 × 0.5（UR × 0.65）
    //    輔助／回復／坦克類：主角基礎攻 × 0.2（UR × 0.30）
    if (!specialTriggered) {
      const isAtk = (typeof isAttackTypeCompanion === 'function')
        ? isAttackTypeCompanion(c)
        : ['近戰', '爆發', '遠程', '均衡', '科技', '傳說'].includes(c.role);
      const ratio = isAtk ? (isUrComp ? 0.65 : 0.5) : (isUrComp ? 0.30 : 0.2);
      let cDmg = Math.max(1, Math.ceil(basePlayerAtk * ratio * (BT.buffs.rally > 0 ? 1.35 : 1)));
      if (typeof hasEquippedPassive === 'function') {
        if (c.element && hasEquippedPassive(`sc_elem_${c.element}`)) cDmg = Math.ceil(cDmg * 1.5);
        if (hasEquippedPassive('sc_abyss_gaze')) cDmg = Math.ceil(cDmg * 2);
      }
      let tag = '';
      if (c.role === '科技') { cDmg = Math.round(cDmg * (isUrComp ? 1.25 : 1.2)); tag = '（穿甲）'; }
      else if ((c.role === '爆發' || c.role === '近戰' || c.role === '傳說') && Math.random() < (isUrComp ? 0.35 : 0.25)) {
        cDmg = Math.round(cDmg * (isUrComp ? 1.6 : 1.5)); tag = '（爆擊!）';
      }
      const cTgt = getActiveEnemyTarget();
      cTgt.hp = Math.max(0, cTgt.hp - cDmg);
      const cIsWeak = !!(c.element && cTgt.weak && c.element === cTgt.weak);
      if (cIsWeak) {
        BT.weakHits = (BT.weakHits || 0) + 1;
        tag += '（弱點!）';
        if (cTgt.hp > 0) tag += applyBossBreakHit(cTgt);
        addFloatText('弱點!', 470, 152, '#4cff95', { kind: 'weak', scale: 1.15 });
        if (cTgt.hp > 0 && (!compChanceTarget || cTgt === BT.enemy)) compChanceTarget = cTgt;
      }
      triggerHitJuice({ isWeak: cIsWeak, isKill: cTgt.hp <= 0, elemKey: c.element || 'phys', x: 465, y: 175 });
      addFloatText(`-${cDmg}`, 470, 175, cIsWeak ? '#5effa3' : '#a8e6cf', { kind: cIsWeak ? 'weak' : 'normal' });
      compMsg += `${c.name}協助攻擊造成 ${cDmg}${tag} 傷害！`;
      didAttack = true;
    }
  }
  if (compMsg) {
    if (didAttack) AudioSys.sfxHit();
    else if (AudioSys.sfxHeal) AudioSys.sfxHeal();
    setBattleLog(`🐾 ${compMsg}`);
    renderBattleUI();
  }
  if (areAllEnemiesDefeated()) {
    setTimeout(() => { if (BT) handleBattleWin(); }, 600);
    return;
  }

  // 隨從命中弱點時，也有 1/5（20%）機率觸發 Chance 追擊機會（中 Boss 戰除外，僅保留弱點震懾）
  if (compChanceTarget && compChanceTarget.hp > 0 && !BT._chanceActive && !(BT.entity && BT.entity.isMidBoss) && Math.random() < CHANCE_TRIGGER_RATE) {
    setTimeout(() => {
      if (BT) triggerChanceOpportunity(compChanceTarget, 'auto', () => { if (BT) runEnemyTurnQueue(); });
    }, compMsg ? 500 : 120);
    return;
  }

  // Enemy Turn (unified status, lizardman & dungeon pattern handler)
  setTimeout(() => { if (BT) runEnemyTurnQueue(); }, compMsg ? 550 : 120);
}

/* Quiz Revival Modal on Battle Defeat */
function openReviveQuizModal() {
  if (BT && BT.autoTimer) clearTimeout(BT.autoTimer);
  const returnToSafeSpot = (msg) => {
    if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
    if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
    if (typeof AudioSys !== 'undefined' && typeof AudioSys.stopKillerDread === 'function') {
      AudioSys.stopKillerDread();
    }
    G.hp = maxHpForLv(G.level);
    G.mp = maxMpForLv(G.level);
    persist();
    BT = null; DG = null;
    closeModal();
    if (typeof enterTown === 'function') {
      // 戰敗／復活失敗：一律自動傳送至城鎮內冒險者公會門前
      enterTown({ x: 124, y: 342, dir: 'up' });
    } else {
      setMode('town');
    }
    if (typeof updateTopHud === 'function') updateTopHud();
    showToast(msg);
  };
  const isRiftBattle = !!(DG && DG.isRift);
  const canRiftRevive = !isRiftBattle || ((DG.riftRevivesLeft || 0) > 0);
  openModal(`
    <div class="modal-header">
      <h2>${isRiftBattle ? '👁️ 次元裂縫 — 力竭倒下' : '💀 戰鬥失敗 — 答題復活試煉'}</h2>
    </div>
    ${canRiftRevive ? `
      <p style="font-size:13px;margin-top:0;">冒險者力竭倒下了！選擇你的年級與學期並答對 <strong>1 題自然科題目</strong>，即可原地奇蹟復活（恢復 <strong>60% HP 與 60% MP</strong>）繼續戰鬥！${isRiftBattle ? '<br><span style="color:#ff9ef2;font-weight:700;">⚠️ 次元裂縫每場僅限復活 1 次（這是你最後的復活機會）！</span>' : ''}</p>
      <div class="form-row">
        <label>選擇作答題庫（先選國中／高中，再選科目）</label>
        ${buildQuestionBankPickerHtml('reviveSemSel', G.quizSem)}
      </div>
    ` : `
      <p style="font-size:13px;margin-top:0;color:#ff94a8;"><strong>☠ 次元裂縫的復活機會（1/1）已經用盡！</strong><br>你被混亂的裂隙彈回了艾瑟利亞城鎮，本次探索獲得的經驗與金幣將會保留。</p>
    `}
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
      <button class="btn btn-danger" id="btnGiveUpBattle">${canRiftRevive ? '🏳️ 放棄並傳送至公會門前' : '🏘️ 返回艾瑟利亞城鎮'}</button>
      ${canRiftRevive ? '<button class="btn btn-primary" id="btnStartReviveQuiz">🧠 答題原地復活</button>' : ''}
    </div>
  `);
  $('btnGiveUpBattle').onclick = () => {
    const mmWrap = $('minimapWrap');
    if (mmWrap) mmWrap.style.display = '';
    returnToSafeSpot(isRiftBattle ? '👁️ 次元裂縫挑戰結束，已安全傳送回冒險者公會門前並回復狀態。' : '已自動傳送至冒險者公會門前並回復全部狀態。');
  };
  if ($('btnStartReviveQuiz') && canRiftRevive) {
    $('btnStartReviveQuiz').onclick = () => {
      G.quizSem = $('reviveSemSel').value;
      persist();
      launchSingleQuiz(G.quizSem, (correct) => {
        if (correct && BT) {
          if (isRiftBattle && DG) {
            DG.riftRevivesLeft = Math.max(0, (DG.riftRevivesLeft || 0) - 1);
            if (typeof updateDungeonHeader === 'function') updateDungeonHeader();
          }
          G.hp = Math.max(1, Math.round(maxHpForLv(G.level) * 0.6));
          G.mp = Math.max(1, Math.round(maxMpForLv(G.level) * 0.6));
          BT.busy = false;
          persist();
          renderBattleUI();
          setBattleLog(isRiftBattle
            ? '✨ 次元裂縫最後一次復活成功！已恢復 60% HP 與 60% MP！'
            : '✨ 答題復活成功！已恢復 60% HP 與 60% MP，繼續戰鬥！');
          showToast(isRiftBattle ? '✨ 奇蹟復活！（本場裂縫復活機會已用盡）' : '✨ 奇蹟復活！繼續迎戰！');
        } else {
          const mmWrap = $('minimapWrap');
          if (mmWrap) mmWrap.style.display = '';
          returnToSafeSpot('😢 復活失敗，已傳送回冒險者公會門前並回復全部狀態。');
        }
      }, '復活試煉');
    };
  }
}

function handleBattleWin() {
  if (!BT) return;
  if (BT.autoTimer) clearTimeout(BT.autoTimer);
  if (BT._mainEnemyRef) { BT.enemy = BT._mainEnemyRef; delete BT._mainEnemyRef; }
  BT.enemyActionQueue = [];
  if ($('battleWarningBanner')) $('battleWarningBanner').classList.remove('show');
  if ($('battleChanceBanner')) $('battleChanceBanner').classList.remove('show');
  AudioSys.sfxWin();
  G.stats.battlesWon++;
  if (typeof updateQuestProgress === 'function') {
    const mainKind = String((BT.entity && BT.entity.kind) || '').toLowerCase();
    const mainIsElite = !!(BT.entity && (BT.entity.isBigBoss || BT.entity.isMidBoss || BT.entity.isLeader || BT.entity.isElite));
    updateQuestProgress('kill', 1, { kind: mainKind, isElite: mainIsElite });
    if (BT.reinforcements && Array.isArray(BT.reinforcements)) {
      BT.reinforcements.forEach(r => {
        if (!r) return;
        updateQuestProgress('kill', 1, { kind: String(r.kind || '').toLowerCase(), isElite: false });
      });
    }
  }
 const isBig = BT.entity.isBigBoss;
  const isMid = BT.entity.isMidBoss;
  const isCalWin = !!(BT.entity && BT.entity.isCalamity);
  const enemyCount = 1 + ((BT.reinforcements && Array.isArray(BT.reinforcements)) ? BT.reinforcements.length : 0);
  // 依怪物位階套用經驗倍率（不更動原本標準經驗值公式）：低等(史萊姆) ×0.7、中等(蜥蜴人) ×1.0、高等(機器人) ×1.3；菁英魔物額外 ×2.0；災厄種 ×3.5
  const winKind = String((BT.entity && BT.entity.kind) || '').toLowerCase();
  const tierExpMul = (isBig || isMid || isCalWin) ? 1.0 : (winKind === 'slime' ? 0.7 : (winKind === 'robot' ? 1.3 : 1.0));
  const eliteExpMul = isCalWin ? 3.5 : ((BT.entity && BT.entity.isElite) ? 2.0 : 1.0);
  const _winMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
  const mealExpMul = (_winMeal && _winMeal.buff && _winMeal.buff.expPct) ? (1 + _winMeal.buff.expPct / 100) : 1;
  const mealGoldMul = (_winMeal && _winMeal.buff && _winMeal.buff.goldPct) ? (1 + _winMeal.buff.goldPct / 100) : 1;
  const _relicSetMul = (typeof hasGearSet === 'function' && hasGearSet('relicHunter')) ? 1.15 : 1.0;
  const _scExpMul = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_wisdom')) ? 1.25 : 1.0;
  const _scGoldMul = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_scatter_gold')) ? 1.30 : 1.0;
  const expGain = Math.ceil((5 + BT.enemy.lv * 3.6 + BT.enemy.lv * BT.enemy.lv * 0.24) * (isBig ? 3.2 : isMid ? 2.0 : 1.0) * tierExpMul * eliteExpMul * mealExpMul * _relicSetMul * _scExpMul * (1 + getAccBonus('expBonus') / 100)) * enemyCount;
  const goldGain = Math.ceil((15 + BT.enemy.lv * 5) * (isBig ? 3.5 : isCalWin ? 3.5 : isMid ? 2 : 1.2) * mealGoldMul * _relicSetMul * _scGoldMul * (1 + getAccBonus('goldBonus') / 100)) * enemyCount;
  // 消耗 1 場戰前餐場數
  if (_winMeal && G.homestead && G.homestead.activeMeal) {
    G.homestead.activeMeal.battlesLeft--;
    if (G.homestead.activeMeal.battlesLeft <= 0) {
      const endName = G.homestead.activeMeal.name;
      G.homestead.activeMeal = null;
      if (typeof showToast === 'function') showToast(`🍽️ 戰前餐【${endName}】的效果已結束。`);
    }
  }
  let shardGain = isBig ? 5 : isMid ? 3 : 1;
  const rar = rarityForDungeonLv(DG.dungeon.minLv, isBig || isMid);
  G.shardsByRarity[rar.id] = (G.shardsByRarity[rar.id] || 0) + shardGain;

  G.gold += goldGain;
  const wepDropChance = isBig ? 1.0 : isMid ? 0.5 : 0.3;
  const wepDropAmt = isBig ? 3 : isMid ? 2 : 1;
  if (Math.random() < wepDropChance) G.shards.weapon += wepDropAmt;
  else G.shards.armor += Math.min(3, shardGain);
  // 地下城專屬家園收集物掉落（大地圖戰鬥不掉落）
  let hsDrops = [];
  if (!(DG && DG._isWorldBattle) && typeof rollDungeonHomesteadDrop === 'function') {
    const srcType = isBig ? 'bigBoss' : isMid ? 'midBoss' : (BT.entity && BT.entity.isElite ? 'elite' : 'normalMob');
    hsDrops = rollDungeonHomesteadDrop(isCalWin ? 'rareChest' : srcType);
    if (isCalWin && typeof grantHomesteadCollectible === 'function') {
      const guaranteed = grantHomesteadCollectible((DG && DG.dungeon.id >= 5) || Math.random() < 0.60 ? 'starRelic' : 'jadeTile', 1);
      if (guaranteed) hsDrops.push(guaranteed);
    }
    const _cbMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;
    const _tsBonus = (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_treasure_sense')) ? 0.20 : 0;
    const _extraDropChance = (((_cbMeal && _cbMeal.buff && _cbMeal.buff.collectibleBonusPct) ? (_cbMeal.buff.collectibleBonusPct / 100) : 0) + _tsBonus);
    if (_extraDropChance > 0 && Math.random() < _extraDropChance) {
      const extra = rollDungeonHomesteadDrop('normalMob');
      if (extra && extra.length) hsDrops = hsDrops.concat(extra);
    }
  }
  // 尋寶直覺追加：勝戰 20% 機率額外獲得 1 個武器／稀有度碎片
  if (typeof hasEquippedPassive === 'function' && hasEquippedPassive('sc_treasure_sense') && Math.random() < 0.20) {
    G.shards.weapon = (G.shards.weapon || 0) + 1;
    if (G.shardsByRarity && rar && rar.id) {
      G.shardsByRarity[rar.id] = (G.shardsByRarity[rar.id] || 0) + 1;
    }
    shardGain += 1;
  }
  let killerCoreGain = 0;
  if (isCalWin) {
    if (!G.items) G.items = {};
    if (!G.stats) G.stats = { quizCorrect: 0, quizTotal: 0, battlesWon: 0 };
    G.stats.calamityKills = (G.stats.calamityKills || 0) + 1;
    killerCoreGain = Math.random() < 0.45 ? 2 : 1;
    G.items.killerCore = (G.items.killerCore || 0) + killerCoreGain;
  }
  if (isCalWin && typeof showToast === 'function') {
    const titleMap = { angel: '弑神者', mawworm: '深淵行者', elder: '破印賢者' };
    const tName = titleMap[BT.entity.calamityFamily] || '災厄征服者';
    showToast(`🏆 討伐殺手怪物【${BT.enemy.name}】！獲得稱號「${tName}」與 ☠️暗夜魔核 +${killerCoreGain}！`);
  }
  const hsChips = hsDrops.map(d => ({ icon: d.icon, text: `${d.name} +${d.amt}`, border: d.color }));
  if (killerCoreGain > 0) {
    hsChips.unshift({ icon: '☠️', text: `暗夜魔核 +${killerCoreGain}`, border: '#e879f9' });
  }
  // 混合成長制加速：戰鬥勝利推動莊園作物與牧場產出＋隨從遠征隊加速
  if (typeof advanceHomesteadGrowth === 'function') {
    const accel = isBig ? 450 : (isMid || (BT.entity && BT.entity.isElite)) ? 210 : 90;
    advanceHomesteadGrowth(accel, false);
  }
  if (typeof advanceExpeditionGrowth === 'function') {
    const expAccelSec = (isBig || isMid) ? 600 : 300;
    advanceExpeditionGrowth(expAccelSec);
  }
  const levelUpInfo = gainExp(expGain);
  if (typeof hasGearSet === 'function' && hasGearSet('forestTraveler')) {
    const fHp = Math.max(1, Math.round(maxHpForLv(G.level) * 0.15));
    const fMp = Math.max(1, Math.round(maxMpForLv(G.level) * 0.15));
    G.hp = Math.min(maxHpForLv(G.level), G.hp + fHp);
    G.mp = Math.min(maxMpForLv(G.level), G.mp + fMp);
    hsChips.push({ icon: '🌿', text: `森語回復 +${fHp}HP/+${fMp}MP`, border: '#68d391' });
  }

  // Remove defeated enemy from floor
  DG.enemies = DG.enemies.filter(e => e.id !== BT.entity.id);
  let winTitle = '⚔️ 戰鬥勝利！結算報酬';
  let winSubtitle = `擊敗了 ${BT.enemy.name}（Lv.${BT.enemy.lv}）`;
  let winNotice = '';
  const extraLootChips = [];

  if (isMid) {
    DG.midBossDefeated = true;
    winTitle = '🏆 擊敗中 Boss！';
    winNotice = '通往下一層的岩石樓梯已解鎖！';
    extraLootChips.push({ icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${shardGain}`, border: rar.color });
  } else if (isBig) {
    DG.bossDefeated = true;
    if (DG.isRift) {
      winTitle = '👁️ 討伐裂縫深處守門者！';
      winNotice = '後方「🌌 次元裂縫神話寶箱」已解鎖，快上前領取神話級裝備！';
      extraLootChips.push({ icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${shardGain}`, border: rar.color });
    } else {
      const isFirstClearD8 = (DG.dungeon.id === 8 && !G.clearedDungeons.includes(8));
      if (!G.clearedDungeons.includes(DG.dungeon.id)) G.clearedDungeons.push(DG.dungeon.id);
      if (typeof updateQuestProgress === 'function') {
        updateQuestProgress('dungeon_clear', 1, { dungeonId: DG.dungeon.id });
      }
      if (isFirstClearD8 && typeof ensureStoryState === 'function') {
        const st = ensureStoryState();
        if (!st.seenEnding) st.pendingEnding = true;
      }
      const bossAcc = createDungeonBossAccessory(DG.dungeon);
      G.accessories.push(bossAcc);
      const accRarCol = rarityByName(bossAcc.rarity).color;
      winTitle = '👑 討伐大 Boss 勝利！';
      winNotice = `獲得專屬飾品「${bossAcc.name}（${bossAcc.rarity}）」，後方稀有寶箱已解鎖！`;
      extraLootChips.push({ icon: '💍', text: `${bossAcc.name}（${bossAcc.rarity}）`, border: accRarCol });
      extraLootChips.push({ icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${shardGain}`, border: rar.color });
    }
  } else {
    if (isCalWin) {
      winTitle = '☠ 討伐殺手怪物成功！';
      const titleMap = { angel: '弑神者', mawworm: '深淵行者', elder: '破印賢者' };
      winNotice = `獲得稱號「${titleMap[BT.entity.calamityFamily] || '災厄征服者'}」與暗夜魔核 +${killerCoreGain}！`;
    }
    extraLootChips.push({ icon: shardIconHtml(rar.id, 18), text: `${rar.name}碎片 +${shardGain}`, border: rar.color });
  }
  hsChips.forEach(c => extraLootChips.push(c));

  persist();
  if (BT) {
    BT.busy = true;
    BT.autoBattle = false;
    renderBattleUI();
  }
  showBattleWinModal({
    title: winTitle,
    subtitle: winSubtitle,
    notice: winNotice,
    expGain,
    goldGain,
    lootChips: extraLootChips,
    levelUpInfo,
    wasMidBoss: isMid
  });
}

function showBattleWinModal(summary) {
  const goldSvg = '<svg viewBox="0 0 16 16" width="22" height="22" style="vertical-align:-4px;image-rendering:pixelated;flex-shrink:0;" aria-hidden="true"><rect x="5" y="1" width="6" height="1" fill="#2a1e36"/><rect x="3" y="2" width="2" height="1" fill="#2a1e36"/><rect x="11" y="2" width="2" height="1" fill="#2a1e36"/><rect x="2" y="3" width="1" height="2" fill="#2a1e36"/><rect x="13" y="3" width="1" height="2" fill="#2a1e36"/><rect x="1" y="5" width="1" height="6" fill="#2a1e36"/><rect x="14" y="5" width="1" height="6" fill="#2a1e36"/><rect x="2" y="11" width="1" height="2" fill="#2a1e36"/><rect x="13" y="11" width="1" height="2" fill="#2a1e36"/><rect x="3" y="13" width="2" height="1" fill="#2a1e36"/><rect x="11" y="13" width="2" height="1" fill="#2a1e36"/><rect x="5" y="14" width="6" height="1" fill="#2a1e36"/><rect x="5" y="2" width="6" height="12" fill="#f2b824"/><rect x="3" y="3" width="10" height="10" fill="#f2b824"/><rect x="2" y="5" width="12" height="6" fill="#f2b824"/><rect x="5" y="2" width="5" height="2" fill="#fff3a1"/><rect x="3" y="3" width="3" height="3" fill="#fff3a1"/><rect x="2" y="5" width="2" height="3" fill="#ffe066"/><rect x="5" y="12" width="6" height="2" fill="#b87314"/><rect x="11" y="10" width="2" height="3" fill="#b87314"/><rect x="12" y="6" width="2" height="5" fill="#d48c1c"/><rect x="6" y="4" width="4" height="8" fill="#ffe878"/><rect x="7" y="5" width="2" height="6" fill="#c97d12"/><rect x="7" y="5" width="1" height="4" fill="#fff7c2"/></svg>';
  const needExp = (typeof expToNextLv === 'function') ? Math.max(1, expToNextLv(G.level)) : 100;
  const curExp = Math.max(0, Math.min(needExp, G.exp || 0));
  const expPct = Math.round((curExp / needExp) * 100);
  const lootHtml = (summary.lootChips && summary.lootChips.length)
    ? `<div style="margin-top:10px;">
         <div style="font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px;">🎁 獲得戰利品：</div>
         <div style="display:flex;gap:6px;flex-wrap:wrap;">
           ${summary.lootChips.map(c => `<span class="loot-chip" style="padding:4px 9px;font-size:12px;${c.border ? `border-color:${c.border};` : ''}">${c.icon || ''}<span>${c.text}</span></span>`).join('')}
         </div>
       </div>`
    : '';
  const noticeHtml = summary.notice
    ? `<div style="margin-top:8px;padding:7px 10px;background:rgba(229,178,76,0.14);border:1px solid #c9993f;font-size:12px;color:#ffe6a3;font-weight:700;">${summary.notice}</div>`
    : '';
  const lvNote = summary.levelUpInfo
    ? `<div style="margin-top:8px;padding:7px 10px;background:rgba(88,214,141,0.14);border:1px solid #58d68d;font-size:12px;color:#a7f3d0;font-weight:700;">🌟 獲得足夠經驗！即將升級至 Lv.${summary.levelUpInfo.newLv}（點擊確認檢視升級詳情）</div>`
    : '';
  const confirmLabel = summary.levelUpInfo ? '確認並檢視升級 ▸' : '確認並返回地圖';

  const triggerPostBattleStoryAndGuides = (lvInfo) => {
    setTimeout(() => {
      if (MODE !== 'dungeon') return;
      const runGuides = () => {
        if (lvInfo && lvInfo.unlockedClass && typeof maybeTriggerContextualGuide === 'function') {
          if (maybeTriggerContextualGuide('lv30JobChange', () => {
            if (lvInfo.overflowSkills && lvInfo.overflowSkills.length) maybeTriggerContextualGuide('skillSlotFull');
          })) return;
        }
        if (lvInfo && lvInfo.overflowSkills && lvInfo.overflowSkills.length && typeof maybeTriggerContextualGuide === 'function') {
          maybeTriggerContextualGuide('skillSlotFull');
        }
      };
      if (summary.wasMidBoss && DG && DG.dungeon && typeof maybeTriggerDungeonMidBossStory === 'function') {
        if (maybeTriggerDungeonMidBossStory(DG.dungeon.id, runGuides)) return;
      }
      runGuides();
    }, 260);
  };

  const onConfirm = () => {
    closeModal();
    if (summary.levelUpInfo && BT) {
      const info = summary.levelUpInfo;
      info._wasMidBoss = !!summary.wasMidBoss;
      BT.levelUpActive = true;
      BT.levelUpInfo = info;
      BT.fx = BT.fx || [];
      BT.fx.push({ type: 'levelUp', x: 162, y: 198, tick: 0, max: 110 });
      addFloatText('✨ LEVEL UP! HP 全部恢復!', 162, 126, '#fde047');
      setBattleLog(`🌟 主角升至 Lv.${info.newLv}！HP 已全部恢復（${info.newMaxHp}/${info.newMaxHp}）！`, 'heal');
      renderBattleUI();
      showBattleLevelUpModal(info);
      return;
    }
    if (BT) {
      BT = null;
      setMode('dungeon');
      triggerPostBattleStoryAndGuides(null);
    }
  };

  openModal(`
    <div class="modal-header" style="border-bottom-color:rgba(229,178,76,0.45);">
      <h2 style="color:#ffe066;">${summary.title}</h2>
      <button class="close-btn" id="mWinClose">✕</button>
    </div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:10px;">${summary.subtitle}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
      <div class="card-item" style="background:#132433 !important;border:2px solid #6fb8f2 !important;text-align:center;padding:12px 8px;">
        <div style="font-size:11.5px;color:#9cd1ff;font-weight:700;letter-spacing:0.6px;">✨ 獲得經驗值</div>
        <div style="font-size:24px;font-weight:900;color:#eaf6ff;margin:4px 0 2px;text-shadow:0 2px 0 #000;">+${summary.expGain}</div>
        <div style="font-size:10.5px;color:#b8dfff;">EXP</div>
      </div>
      <div class="card-item" style="background:#2b2010 !important;border:2px solid #f0cf86 !important;text-align:center;padding:12px 8px;">
        <div style="font-size:11.5px;color:#ffe6a3;font-weight:700;letter-spacing:0.6px;">${goldSvg} 獲得金幣</div>
        <div style="font-size:24px;font-weight:900;color:#fff4c4;margin:4px 0 2px;text-shadow:0 2px 0 #000;">+${summary.goldGain}</div>
        <div style="font-size:10.5px;color:#f0cf86;">目前持有 ${G.gold} 金幣</div>
      </div>
    </div>
    <div class="card-item" style="padding:8px 10px;margin-bottom:4px;">
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:4px;">
        <span>Lv.${G.level} 經驗條進度</span>
        <span>${curExp} / ${needExp}（${expPct}%）</span>
      </div>
      <div class="bar-track" style="height:10px;margin:0;">
        <div class="bar-fill" style="background:#4aa3e8;width:${expPct}%;"></div>
      </div>
    </div>
    ${lootHtml}
    ${noticeHtml}
    ${lvNote}
    <div style="display:flex;justify-content:flex-end;margin-top:12px;">
      <button class="btn btn-primary" id="btnWinConfirm" style="width:100%;padding:10px;font-size:14px;">${confirmLabel}</button>
    </div>
  `);
  if ($('mWinClose')) $('mWinClose').onclick = onConfirm;
  if ($('btnWinConfirm')) $('btnWinConfirm').onclick = onConfirm;
}

function showBattleLevelUpModal(info) {
  const exitFromLevelUp = () => {
    closeModal();
    if (BT) {
      BT = null;
      setMode('dungeon');
      setTimeout(() => {
        if (MODE !== 'dungeon') return;
        const runGuides = () => {
          if (info && info.unlockedClass && typeof maybeTriggerContextualGuide === 'function') {
            if (maybeTriggerContextualGuide('lv30JobChange', () => {
              if (info.overflowSkills && info.overflowSkills.length) maybeTriggerContextualGuide('skillSlotFull');
            })) return;
          }
          if (info && info.overflowSkills && info.overflowSkills.length && typeof maybeTriggerContextualGuide === 'function') {
            maybeTriggerContextualGuide('skillSlotFull');
          }
        };
        if (info && info._wasMidBoss && DG && DG.dungeon && typeof maybeTriggerDungeonMidBossStory === 'function') {
          if (maybeTriggerDungeonMidBossStory(DG.dungeon.id, runGuides)) return;
        }
        runGuides();
      }, 260);
    }
  };
  const skillHtml = info.unlockedSkills && info.unlockedSkills.length
    ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(86,194,165,0.14);border:1px solid rgba(86,194,165,0.45);font-size:12px;color:#a7f3d0;">
        ✨ <strong>領悟新技能：</strong>${info.unlockedSkills.map(s => `${s.name}（${s.effect}）`).join('、')}
        ${(info.overflowSkills && info.overflowSkills.length) ? `<div style="margin-top:5px;color:#ffe08a;font-size:11.5px;">⚠️ 技能欄已滿（8/8），<strong>${info.overflowSkills.map(s => s.name).join('、')}</strong> 已存入技能庫！隨時可至背包「技能調整」替換舊技能。</div>` : ''}
       </div>`
    : '';
  const classHtml = info.unlockedClass
    ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.5);font-size:12px;color:#fde047;font-weight:700;">
        👑 已達 Lv.30！解鎖進階轉職系統，回城後可進行轉職！
       </div>`
    : '';

  openModal(`
    <div class="modal-header" style="border-bottom-color:rgba(250,204,21,0.35);">
      <h2 style="color:#fde047;">🌟 主角升級！Lv.${info.oldLv} ➔ Lv.${info.newLv}</h2>
      <button class="close-btn" id="mLvUpClose">離開戰鬥</button>
    </div>
    <div style="padding:10px 12px;border-radius:10px;background:linear-gradient(135deg,rgba(250,204,21,0.18),rgba(86,194,165,0.16));border:1px solid rgba(250,204,21,0.5);margin-bottom:10px;">
      <div style="font-size:14px;font-weight:800;color:#fef08a;">💚 升級獎勵：主角 HP 已全部恢復至全滿！</div>
      <div style="font-size:12px;color:#d1fae5;margin-top:3px;">目前狀態：HP ${info.newMaxHp} / ${info.newMaxHp}｜MP ${info.newMaxMp} / ${info.newMaxMp}</div>
    </div>
    <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px;">📈 能力值提升明細：</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
      <div class="card-item" style="padding:8px;">
        <div style="color:var(--muted);">❤️ 最大生命 (Max HP)</div>
        <div style="font-weight:800;color:#86efac;font-size:14px;">${info.oldMaxHp} ➔ ${info.newMaxHp} <span style="color:#fde047;">(+${info.hpDiff})</span></div>
      </div>
      <div class="card-item" style="padding:8px;">
        <div style="color:var(--muted);">💙 最大魔力 (Max MP)</div>
        <div style="font-weight:800;color:#93c5fd;font-size:14px;">${info.oldMaxMp} ➔ ${info.newMaxMp} <span style="color:#fde047;">(+${info.mpDiff})</span></div>
      </div>
      <div class="card-item" style="padding:8px;">
        <div style="color:var(--muted);">⚔️ 近戰攻擊力</div>
        <div style="font-weight:800;color:#fca5a5;font-size:14px;">${info.oldMelee} ➔ ${info.newMelee} <span style="color:#fde047;">(+${info.meleeDiff})</span></div>
      </div>
      <div class="card-item" style="padding:8px;">
        <div style="color:var(--muted);">🏹 遠程攻擊力</div>
        <div style="font-weight:800;color:#fdba74;font-size:14px;">${info.oldRanged} ➔ ${info.newRanged} <span style="color:#fde047;">(+${info.rangedDiff})</span></div>
      </div>
      <div class="card-item" style="padding:8px;grid-column:1 / -1;">
        <div style="color:var(--muted);">🛡️ 基礎防禦力</div>
        <div style="font-weight:800;color:#c4b5fd;font-size:14px;">${info.oldDef} ➔ ${info.newDef} <span style="color:#fde047;">(+${info.defDiff})</span></div>
      </div>
    </div>
    ${skillHtml}
    ${classHtml}
    <div style="margin-top:12px;display:flex;justify-content:flex-end;">
      <button class="btn btn-primary" id="btnLevelUpContinue" style="min-width:160px;font-weight:800;">✨ 確認並離開戰鬥</button>
    </div>
  `);
  $('btnLevelUpContinue').onclick = exitFromLevelUp;
  $('mLvUpClose').onclick = exitFromLevelUp;
  const bd = $('modalBackdrop');
  const onBackdrop = (ev) => {
    if (Date.now() - (window._lastModalSwapMs || 0) < 120) return;
    if (!ev.target || !ev.target.isConnected) return;
    if (ev.target === bd) {
      bd.removeEventListener('click', onBackdrop);
      if (BT && BT.levelUpActive) { BT = null; setMode('dungeon'); }
    }
  };
  bd.addEventListener('click', onBackdrop);
}

function renderBattleBackdrop(d) {
  const th = d.theme || '';
  // 1. Layered Atmospheric Sky / Cavern Ceiling
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, d.wallCol);
  grad.addColorStop(1, d.wallFace || d.wallCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 216);

  // 2. Theme-Specific Scenic Pixel-Art Midground
  if (th.includes('草原') || th.includes('叢林') || th.includes('竹林')) {
    // Sunlit forest canopy / swaying bamboo stalks + hanging vines + mossy stone ruin
    px(ctx, 0, 0, 640, 68, '#163020');
    for (let i = 0; i < 14; i++) {
      const tx = i * 52 + 12;
      px(ctx, tx, 28, th.includes('竹林') ? 10 : 22, 188, i % 2 === 0 ? '#1f422b' : '#2a593a');
      if (th.includes('竹林')) {
        for (let ny = 50; ny < 200; ny += 28) px(ctx, tx - 1, ny, 12, 3, '#6fd47c');
      } else {
        px(ctx, tx - 16, 18, 54, 38, '#204d2e');
        px(ctx, tx - 8, 12, 38, 22, '#357344');
      }
    }
    // Sunbeams slanting diagonally
    ctx.fillStyle = 'rgba(255, 245, 180, 0.08)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(90 + i*150, 0); ctx.lineTo(135 + i*150, 0);
      ctx.lineTo(65 + i*150, 216); ctx.lineTo(15 + i*150, 216);
      ctx.fill();
    }
  } else if (th.includes('海洋') || th.includes('深海')) {
    // Underwater light shafts, sunken temple columns, coral reefs & animated rising bubbles
    ctx.fillStyle = 'rgba(120, 230, 255, 0.09)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(60 + i*130, 0); ctx.lineTo(95 + i*130, 0);
      ctx.lineTo(145 + i*130, 216); ctx.lineTo(80 + i*130, 216);
      ctx.fill();
    }
    // Sunken columns & coral silhouettes
    [70, 210, 440, 560].forEach(cx => {
      px(ctx, cx, 72, 26, 144, '#1b4761');
      px(ctx, cx - 4, 66, 34, 8, '#2d6c8f');
    });
    for (let b = 0; b < 12; b++) {
      const bx = (b * 57 + Math.sin(animTick * 0.04 + b) * 10) % 640;
      const by = (210 - ((animTick * 0.8 + b * 23) % 210));
      px(ctx, bx, by, 4, 4, 'rgba(180, 245, 255, 0.55)');
    }
  } else if (th.includes('沙漠') || th.includes('礦坑')) {
    // Golden desert dunes + twin pyramids OR glowing amber crystal cavern veins
    if (th.includes('沙漠')) {
      px(ctx, 0, 0, 640, 120, '#8c5332');
      px(ctx, 510, 26, 38, 38, '#ffe082'); // desert sun
      // Pyramids
      ctx.fillStyle = '#a87d3e';
      ctx.beginPath(); ctx.moveTo(90, 216); ctx.lineTo(220, 82); ctx.lineTo(350, 216); ctx.fill();
      ctx.fillStyle = '#c99c53';
      ctx.beginPath(); ctx.moveTo(290, 216); ctx.lineTo(410, 108); ctx.lineTo(530, 216); ctx.fill();
    } else {
      for (let i = 0; i < 8; i++) {
        const cx = 30 + i * 82;
        px(ctx, cx, 130 + (i%3)*12, 18, 86, '#3b2b1d');
        px(ctx, cx + 4, 140 + (i%2)*14, 10, 22, '#ffb84d'); // glowing amber crystal
        px(ctx, cx + 6, 142 + (i%2)*14, 4, 10, '#fff2b2');
      }
    }
  } else if (th.includes('蒸氣')) {
    // Rotating brass gears, vertical copper pipes & rising white steam puffs!
    [110, 320, 530].forEach((gx, idx) => {
      const gy = 98 + (idx % 2) * 26;
      const r = idx === 1 ? 46 : 34;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(animTick * (idx === 1 ? -0.01 : 0.014));
      ctx.fillStyle = '#9c6c33';
      for (let t = 0; t < 8; t++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-6, -r - 8, 12, 12);
      }
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.wallCol;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // Vertical copper pipes + steam clouds
    [40, 200, 440, 600].forEach(pxx => { px(ctx, pxx, 0, 14, 216, '#6e4526'); px(ctx, pxx + 3, 0, 4, 216, '#b57b45'); });
    for (let s = 0; s < 6; s++) {
      const sx = 46 + (s % 4) * 180;
      const sy = 190 - ((animTick * 0.9 + s * 35) % 160);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(sx, sy, 12 + (s%3)*4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (th.includes('科技') || th.includes('賽博')) {
    // Cyber server towers, glowing neon circuit lines & holographic horizon grid
    for (let i = 0; i < 10; i++) {
      const bx = i * 66 + 6, bh = 95 + (i * 37) % 85;
      px(ctx, bx, 216 - bh, 52, bh, '#0f1c2e');
      px(ctx, bx + 4, 216 - bh + 8, 44, 3, d.accentCol || '#4ef2f2');
      for (let ly = 216 - bh + 20; ly < 204; ly += 14) {
        px(ctx, bx + 8, ly, 12, 3, (ly + i) % 2 === 0 ? '#4ef2f2' : '#ff4fd8');
        px(ctx, bx + 28, ly, 16, 3, 'rgba(78,242,242,0.45)');
      }
    }
  } else if (th.includes('冰原')) {
    // Shimmering aurora ribbons, crystalline ice spires & drifting snowflakes
    ctx.fillStyle = 'rgba(100, 255, 210, 0.16)';
    ctx.fillRect(0, 24, 640, 26);
    ctx.fillStyle = 'rgba(130, 200, 255, 0.16)';
    ctx.fillRect(0, 44, 640, 22);
    for (let i = 0; i < 7; i++) {
      const ix = 20 + i * 94;
      ctx.fillStyle = i % 2 === 0 ? '#7ec4db' : '#a8e3f5';
      ctx.beginPath(); ctx.moveTo(ix, 216); ctx.lineTo(ix + 24, 78 + (i%3)*22); ctx.lineTo(ix + 54, 216); ctx.fill();
    }
    for (let f = 0; f < 18; f++) {
      const fx = (f * 39 + animTick * 0.4) % 640;
      const fy = (f * 27 + animTick * 0.7) % 216;
      px(ctx, fx, fy, 3, 3, 'rgba(255,255,255,0.75)');
    }
  } else if (th.includes('火山') || th.includes('混沌')) {
    // Glowing magma rivers, obsidian peaks & rising ember sparks
    ctx.fillStyle = '#381512';
    ctx.beginPath(); ctx.moveTo(0, 216); ctx.lineTo(130, 84); ctx.lineTo(270, 216); ctx.fill();
    ctx.beginPath(); ctx.moveTo(310, 216); ctx.lineTo(480, 68); ctx.lineTo(640, 216); ctx.fill();
    px(ctx, 0, 198, 640, 18, '#ff5924');
    px(ctx, 0, 204, 640, 6, '#ffd452');
    for (let em = 0; em < 16; em++) {
      const ex = (em * 43 + Math.sin(animTick * 0.05 + em) * 14) % 640;
      const ey = 210 - ((animTick * 1.1 + em * 29) % 200);
      px(ctx, ex, ey, 3, 3, em % 2 === 0 ? '#ffe066' : '#ff6b35');
    }
  } else if (th.includes('天空') || th.includes('雷電') || th.includes('星界')) {
    // Twinkling starfield / clouds + floating temple arches
    for (let st = 0; st < 28; st++) {
      const sx = (st * 73) % 640, sy = (st * 41) % 165;
      const br = (animTick + st * 9) % 40 < 20 ? '#fff' : '#a8c6ff';
      px(ctx, sx, sy, 2, 2, br);
    }
    // Cloud banks or nebula horizon
    for (let cl = 0; cl < 7; cl++) {
      ctx.fillStyle = th.includes('星界') ? 'rgba(168,148,255,0.22)' : 'rgba(255,255,255,0.24)';
      ctx.beginPath(); ctx.arc(50 + cl * 96, 194 + (cl%2)*10, 34, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Dark / Swamp / Void Cathedral: Glowing blood moon or void eclipse + gothic stone arches
    ctx.fillStyle = th.includes('沼澤') ? '#a86ef2' : '#d62839';
    ctx.beginPath(); ctx.arc(320, 74, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.wallCol;
    if (th.includes('終焉')) { ctx.beginPath(); ctx.arc(328, 70, 28, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 6; i++) {
      const ax = 20 + i * 114;
      px(ctx, ax, 54, 24, 162, '#1c1224');
      px(ctx, ax + 4, 62, 16, 154, d.wallFace || '#2b1b36');
    }
  }

  // 3. Perspective Stone Battle Arena Floor with Beveled Tiles & Soft Horizon Shadow
  px(ctx, 0, 212, 640, 148, d.floorCol);
  px(ctx, 0, 210, 640, 8, 'rgba(0,0,0,0.42)');
  // Perspective grid flagstones
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let gy = 224; gy < 360; gy += 22) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(640, gy); ctx.stroke();
  }
  for (let gx = -80; gx <= 720; gx += 64) {
    ctx.beginPath(); ctx.moveTo(320 + (gx - 320) * 0.55, 212); ctx.lineTo(gx, 360); ctx.stroke();
  }
  // Desaturate & soften background sky/floor saturation so GBA 64x64 characters pop cleanly!
  ctx.fillStyle = 'rgba(28, 28, 38, 0.38)';
  ctx.fillRect(0, 0, 640, 360);

  // Pokémon Diamond/Pearl (Gen 4 NDS) Stepped Pixel-Rimmed Battle Platforms
  const drawDpPad = (cx, cy, rx, ry) => {
    ctx.fillStyle = 'rgba(16, 22, 34, 0.55)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, rx + 4, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.wallFace || '#3c4d63';
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, rx + 1, ry + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.floorCol || '#5c7a6e';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 3, ry - 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = d.accentCol || '#9ad4c4';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 7, ry - 5, 0, 0, Math.PI * 2); ctx.stroke();
  };
  drawDpPad(162, 260, 112, 23);
  drawDpPad(458, 224, 98, 22);
}

function renderBattleScene() {
  if (!BT || !DG) return;
  const isFrozen = (BT.hitStop || 0) > 0;
  if (isFrozen) BT.hitStop--;

  ctx.save();
  ctx.scale(1.5, 1.5);
  renderBattleBackdrop(DG.dungeon);

  const shakePow = BT.shake > 0 ? Math.min(12, BT.shake * 0.65) : 0;
  const sx = BT.shake > 0 ? Math.round((Math.random() - 0.5) * shakePow * (BT.shakeDx || 1) * 1.8) : 0;
  const sy = BT.shake > 0 ? Math.round((Math.random() - 0.5) * shakePow * (BT.shakeDy || 0.5) * 1.5) : 0;
  if (BT.shake > 0 && !isFrozen) BT.shake--;
  else if (BT.shake > 0 && isFrozen) BT.shake = Math.max(1, BT.shake - 0.25);

  // Smooth Diagonal Melee Lunge Offsets (paused during Hitstop for tactile "meat-cut" feel!)
  let heroDx = 0, heroDy = 0;
  if (BT.heroLunge > 0) {
    const p = Math.sin((BT.heroLunge / 18) * Math.PI);
    heroDx = Math.round(p * 125);
    heroDy = -Math.round(p * 24);
    if (!isFrozen) BT.heroLunge--;
  }
  let enemyDx = 0, enemyDy = 0;
  if (BT.enemyLunge > 0) {
    const p = Math.sin((BT.enemyLunge / 16) * Math.PI);
    enemyDx = -Math.round(p * 110);
    enemyDy = Math.round(p * 20);
    if (!isFrozen) BT.enemyLunge--;
  }

  // Hit squash/stretch & knockback offsets
  const sqRatio = BT.enemySquash > 0 ? Math.sin((BT.enemySquash / 10) * Math.PI) : 0;
  if (BT.enemySquash > 0 && !isFrozen) BT.enemySquash--;
  const eFlash = BT.enemyFlash > 0;
  if (BT.enemyFlash > 0) BT.enemyFlash--;
  const hFlash = BT.heroFlash > 0;
  if (BT.heroFlash > 0) BT.heroFlash--;
  const kbX = sqRatio > 0 ? Math.round(sqRatio * 10) : 0;
  const kbY = sqRatio > 0 ? -Math.round(sqRatio * 4) : 0;

  // Enemy (or Custom 64x64 Boss Model!) on upper-right diagonal battle pad + Reinforcements
  const isBoss = BT.entity.isMidBoss || BT.entity.isBigBoss;
  if (BT.reinforcements && BT.reinforcements.length) {
    const rOffsets = [{ x: 332, y: 130, sc: 2.75 }, { x: 486, y: 134, sc: 2.75 }];
    BT.reinforcements.forEach((r, idx) => {
      if (r.hp <= 0) return;
      const pos = rOffsets[idx % rOffsets.length];
      drawEnemyBattleSprite(ctx, pos.x + sx + Math.round(enemyDx * 0.7), pos.y + sy + Math.round(enemyDy * 0.7), pos.sc, r.kind, r.tint, r.pal, r.dgId, r.dpId);
    });
  }
  if (BT.enemy.hp > 0) {
    ctx.save();
    if (sqRatio > 0) {
      ctx.translate(458 + sx + enemyDx + kbX, 224 + sy + enemyDy + kbY);
      ctx.scale(1 + sqRatio * 0.16, 1 - sqRatio * 0.14);
      ctx.translate(-(458 + sx + enemyDx + kbX), -(224 + sy + enemyDy + kbY));
    }
    if (eFlash) {
      try { ctx.filter = 'brightness(3.8) contrast(0.6)'; } catch {}
    }
    if (BT.entity && BT.entity.isCalamity && typeof drawDpCalamitySprite === 'function') {
      if (typeof drawCalamityAura === 'function') {
        try { ctx.filter = 'none'; } catch {}
        drawCalamityAura(ctx, 458 + sx + enemyDx, 224 + sy + enemyDy, 86, 17, animTick, BT.enemy.tint || '#b06ef3');
        if (eFlash) { try { ctx.filter = 'brightness(3.8) contrast(0.6)'; } catch {} }
      }
      drawDpCalamitySprite(ctx, BT.enemy.dpId || BT.entity.dpId, 458 + sx + enemyDx + kbX, 228 + sy + enemyDy + kbY, 2.35, false);
    } else if (isBoss) {
      drawBossBattleSprite(ctx, 394 + sx + enemyDx + kbX, 106 + sy + enemyDy + kbY, 2.0, BT.enemy.name, BT.entity.isBigBoss, animTick, DG.dungeon.accentCol || '#ffe066', BT.enemy.dpId || BT.entity.dpId);
    } else {
      if (BT.entity && BT.entity.isElite) {
        try { ctx.filter = 'none'; } catch {}
        drawEliteAura(ctx, 458 + sx + enemyDx, 224 + sy + enemyDy, 80, 15, animTick);
        if (eFlash) { try { ctx.filter = 'brightness(3.8) contrast(0.6)'; } catch {} }
      }
      drawEnemyBattleSprite(ctx, 415 + sx + enemyDx + kbX, 148 + sy + enemyDy + kbY, 3.3, BT.enemy.kind, BT.enemy.tint, BT.enemy.pal, BT.enemy.dgId, BT.enemy.dpId);
    }
    try { ctx.filter = 'none'; } catch {}
    ctx.restore();
  }
  if (BT.reinforcements && BT.reinforcements.length) {
    const tgt = getActiveEnemyTarget();
    const tPos = (tgt === BT.enemy) ? { x: 455, y: 130 }
      : (BT.reinforcements[0] === tgt) ? { x: 372, y: 114 }
      : { x: 526, y: 118 };
    const bob = Math.round(Math.sin(animTick * 0.16) * 3);
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#24160e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tPos.x, tPos.y + 10 + bob);
    ctx.lineTo(tPos.x - 7, tPos.y + bob);
    ctx.lineTo(tPos.x + 7, tPos.y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // GBA FireRed/LeafGreen Back-View Upper-Body Hero standing cleanly ON the foreground elliptical disc!
  ctx.save();
  if (hFlash) {
    try { ctx.filter = 'brightness(2.8) sepia(0.4) hue-rotate(-30deg)'; } catch {}
  }
  drawHeroBattleBackSprite(ctx, 98 + heroDx + (hFlash ? -5 : 0), 138 + heroDy + (hFlash ? 3 : 0), 2.0, G.gender, G.classId, BT.heroLunge > 0 ? 1 : 0);
  try { ctx.filter = 'none'; } catch {}
  ctx.restore();
  const comps = G.activeCompanions.map(id => COMPANION_POOL.find(c => c.id === id)).filter(Boolean);
  comps.forEach((c, idx) => {
    const cxPos = idx === 0 ? 34 : 212;
    const cyPos = idx === 0 ? 202 : 210;
    drawCompanionBattleBackSprite(ctx, cxPos, cyPos, 1.18, c, animTick + idx * 11);
  });

  // Render Distinct Melee Slash, Ranged Beam/Orb, Enemy Claw & Aura FX!
  BT.fx = (BT.fx || []).filter(f => f.tick < f.max);
  BT.fx.forEach(f => {
    if (!isFrozen) f.tick++;
    const prog = f.tick / f.max;
    if (f.type === 'levelUp') {
      ctx.save();
      const alpha = Math.max(0, 1 - prog * 0.85);
      // Rising golden holy pillar
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(f.x - 30, f.y - 115, 60, 130);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(f.x - 14, f.y - 125, 28, 140);
      // Expanding golden shockwave rings
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 8, 22 + prog * 42, 8 + prog * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Rising golden star motes
      for (let i = 0; i < 14; i++) {
        const ang = i * 0.9 + prog * 5;
        const rx = Math.cos(ang) * (18 + (i % 3) * 10);
        const ry = -prog * (70 + (i % 4) * 18) + (i % 5) * 8;
        px(ctx, f.x + rx, f.y + ry, i % 2 === 0 ? 4 : 3, i % 2 === 0 ? 4 : 3, i % 3 === 0 ? '#ffffff' : '#fde047');
      }
      ctx.restore();
    } else if (f.type === 'assassinate') {
      ctx.save();
      const alpha = Math.max(0, 1 - prog * 0.75);
      ctx.globalAlpha = alpha;
      // Expanding dark crimson shockwave ring
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 6, 16 + prog * 48, 8 + prog * 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      // X-cross lethal shadow slash
      const span = 34 * Math.min(1, prog * 1.7);
      ctx.strokeStyle = '#1e0a1a';
      ctx.lineWidth = 9 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.moveTo(f.x - span, f.y - span); ctx.lineTo(f.x + span, f.y + span);
      ctx.moveTo(f.x + span, f.y - span); ctx.lineTo(f.x - span, f.y + span);
      ctx.stroke();
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 4 * (1 - prog * 0.4);
      ctx.beginPath();
      ctx.moveTo(f.x - span, f.y - span); ctx.lineTo(f.x + span, f.y + span);
      ctx.moveTo(f.x + span, f.y - span); ctx.lineTo(f.x - span, f.y + span);
      ctx.stroke();
      for (let sp = 0; sp < 10; sp++) {
        const a = sp * 0.628 + prog * 2.5;
        const r = 10 + prog * 42;
        px(ctx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 4, 4, sp % 2 === 0 ? '#fda4af' : '#9f1239');
      }
      ctx.restore();
    } else if (f.type === 'chanceFinish') {
      ctx.save();
      const isKill = !!f.isKill;
      const fadeOut = Math.max(0, 1 - Math.pow(Math.max(0, prog - 0.18) / 0.82, 1.35));

      // 1. 瞬間翠綠白光切入閃屏（僅前 24% 幀）＋放射光芒
      if (prog < 0.24) {
        const flashK = 1 - prog / 0.24;
        ctx.fillStyle = `rgba(110, 255, 175, ${(flashK * (isKill ? 0.38 : 0.22)).toFixed(2)})`;
        ctx.fillRect(0, 0, 640, 360);
      }

      // 2. 雙層擴散衝擊波（地面橢圓氣浪 ＋ 傾斜能量環）
      ctx.globalAlpha = fadeOut * 0.9;
      ctx.strokeStyle = '#4cff95';
      ctx.lineWidth = Math.max(1, 5.5 * (1 - prog * 0.72));
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 16, 20 + prog * (isKill ? 102 : 76), 7 + prog * 28, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = Math.max(1, 3.2 * (1 - prog * 0.65));
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, 12 + prog * (isKill ? 78 : 58), 8 + prog * (isKill ? 42 : 30), -0.35, 0, Math.PI * 2);
      ctx.stroke();

      // 3. 弧形尖鋒月牙揮砍（兩段交錯弧斬，取代生硬直線／長方形）
      const drawCrescentSlash = (angle, sweepStart, sweepEnd, radius, maxThick, localProg, flipY) => {
        if (localProg <= 0 || localProg >= 1) return;
        const head = sweepStart + (sweepEnd - sweepStart) * Math.min(1, Math.pow(localProg, 0.52));
        const tail = sweepStart + (sweepEnd - sweepStart) * Math.max(0, (localProg - 0.28) / 0.72);
        const span = head - tail;
        if (span <= 0.03) return;
        const fade = Math.max(0, 1 - Math.pow(localProg, 1.45));
        const steps = 16;

        const buildBlade = (thickScale, rOffset) => {
          const outerPts = [];
          const innerPts = [];
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const a = tail + span * u;
            // 兩端尖銳收斂、中前段飽滿的刀弧厚度
            const profile = Math.sin(u * Math.PI) * Math.pow(u, 0.35);
            const th = maxThick * thickScale * profile;
            const rO = radius + rOffset + th * 0.55;
            const rI = Math.max(2, radius + rOffset - th * 0.95);
            outerPts.push([Math.cos(a) * rO, Math.sin(a) * rO * 0.62 * flipY]);
            innerPts.push([Math.cos(a) * rI, Math.sin(a) * rI * 0.62 * flipY]);
          }
          ctx.beginPath();
          ctx.moveTo(outerPts[0][0], outerPts[0][1]);
          for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i][0], outerPts[i][1]);
          for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i][0], innerPts[i][1]);
          ctx.closePath();
          ctx.fill();
        };

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(angle);
        ctx.globalAlpha = fade * 0.96;
        // 殘影外暈
        ctx.fillStyle = 'rgba(18, 95, 52, 0.55)';
        buildBlade(1.45, -3);
        // 翠綠刀弧主體
        ctx.fillStyle = '#4cff95';
        buildBlade(1.05, 0);
        // 黃銅金銳邊
        ctx.fillStyle = '#ffe066';
        buildBlade(0.62, 2);
        // 純白鋒芯
        ctx.fillStyle = '#ffffff';
        buildBlade(0.32, 3.5);
        ctx.restore();
      };

      const p1 = Math.min(1, prog / 0.68);
      const p2 = Math.min(1, Math.max(0, (prog - 0.10) / 0.72));
      drawCrescentSlash(-0.55, -1.75, 1.35, isKill ? 74 : 58, isKill ? 24 : 18, p1, 1);
      drawCrescentSlash( 0.62, -1.65, 1.45, isKill ? 70 : 54, isKill ? 21 : 16, p2, -1);

      // 4. 中心十字星芒閃光（命中瞬間爆亮）
      if (prog < 0.55) {
        const starK = 1 - prog / 0.55;
        const rBig = (isKill ? 44 : 32) * (0.45 + prog * 1.15);
        const rSm = rBig * 0.22;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(prog * 0.8);
        ctx.globalAlpha = starK;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = (i % 2 === 0) ? rBig : rSm;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. 高速火花曳光（線狀飛散粒子）
      const streakCnt = isKill ? 22 : 14;
      for (let i = 0; i < streakCnt; i++) {
        const seed = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
        const rnd = seed - Math.floor(seed);
        const ang = (Math.PI * 2 * i) / streakCnt + (rnd - 0.5) * 0.35;
        const spd = (isKill ? 88 : 62) * (0.55 + rnd * 0.75);
        const ease = 1 - Math.pow(1 - prog, 2.2);
        const dist = 6 + spd * ease;
        const len = Math.max(2, (16 + rnd * 14) * (1 - prog * 0.78));
        const grav = prog * prog * 28;
        const x2 = f.x + Math.cos(ang) * dist;
        const y2 = f.y + Math.sin(ang) * dist + grav;
        const x1 = x2 - Math.cos(ang) * len;
        const y1 = y2 - Math.sin(ang) * len;
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.95);
        ctx.strokeStyle = (i % 3 === 0) ? '#ffffff' : (i % 2 === 0) ? '#4cff95' : '#ffe066';
        ctx.lineWidth = (i % 3 === 0) ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // 6. 翠金結晶碎屑 ＋ 上升餘燼粒子
      const shardCnt = isKill ? 18 : 11;
      for (let i = 0; i < shardCnt; i++) {
        const seed = Math.sin(i * 41.31 + 19.7) * 19412.31;
        const rnd = seed - Math.floor(seed);
        const ang = (Math.PI * 2 * i) / shardCnt + 0.25 + (rnd - 0.5) * 0.5;
        const r = (isKill ? 96 : 68) * (0.4 + rnd * 0.85) * (1 - Math.pow(1 - prog, 2.6));
        const sx = f.x + Math.cos(ang) * r;
        const sy = f.y + Math.sin(ang) * r - prog * 18 * (i % 2 === 0 ? 1 : -0.4);
        const sz = (i % 3 === 0 ? 5.5 : 3.5) * (1 - prog * 0.65);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(prog * (4 + rnd * 5) * (i % 2 === 0 ? 1 : -1));
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = (i % 3 === 0) ? '#ffffff' : (i % 2 === 0) ? '#4cff95' : '#ffe066';
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.65, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    } else if (f.type === 'slash' || f.type === 'enemySlash') {
      // Enhanced double-crescent slash arc + shockwave + 10 dynamic sparks
      ctx.save();
      const alpha = Math.max(0, 1 - prog * 0.65);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 12 + prog * 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7 * (1 - prog * 0.55);
      ctx.beginPath();
      const startA = f.type === 'slash' ? -1.2 : 1.9;
      ctx.arc(f.x, f.y, 26 + prog * 20, startA, startA + 2.1 * prog);
      ctx.stroke();
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 20 + prog * 20, startA - 0.3, startA + 1.9 * prog);
      ctx.stroke();
      for (let sp = 0; sp < 10; sp++) {
        const a = sp * 0.628 + prog * 2.4;
        const r = 12 + prog * 34;
        px(ctx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, sp % 3 === 0 ? 5 : 3, sp % 3 === 0 ? 5 : 3, sp % 2 === 0 ? '#ffffff' : f.color);
      }
      ctx.restore();
    } else if (f.type === 'ranged') {
      // Ranged Magic Orb / Tech Plasma Laser Beam + Impact Explosion!
      if (f.isTech) {
        // High-energy continuous laser beam
        const alpha = 1 - prog;
        ctx.fillStyle = f.color;
        ctx.globalAlpha = Math.max(0.2, alpha);
        ctx.fillRect(f.x1, f.y1 - 7, (f.x2 - f.x1) * Math.min(1, prog * 1.8), 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(f.x1, f.y1 - 3, (f.x2 - f.x1) * Math.min(1, prog * 1.8), 6);
        ctx.globalAlpha = 1;
      } else {
        // Streaking elemental energy orb + glowing trail
        const cx = f.x1 + (f.x2 - f.x1) * Math.min(1, prog * 1.35);
        const cy = f.y1 + (f.y2 - f.y1) * Math.min(1, prog * 1.35) - Math.sin(prog * Math.PI) * 18;
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
        px(ctx, cx - 18, cy - 3, 12, 6, f.color);
      }
      if (prog > 0.65) {
        const bp = (prog - 0.65) / 0.35;
        ctx.strokeStyle = f.color; ctx.lineWidth = 4 * (1 - bp);
        ctx.beginPath(); ctx.arc(f.x2, f.y2, 12 + bp * 38, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (f.type === 'aura') {
      // Rising shimmering support/heal magic ring
      ctx.strokeStyle = f.color; ctx.lineWidth = 3 * (1 - prog);
      ctx.beginPath(); ctx.ellipse(f.x, f.y - prog * 34, 28 + prog * 10, 8, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        px(ctx, f.x - 20 + i * 14, f.y - prog * 48 - (i%2)*8, 3, 3, '#fff');
      }
    }
  });

  // Pixel Elemental Particles Layer
  if (Array.isArray(BT.particles) && BT.particles.length) {
    BT.particles = BT.particles.filter(p => p.life > 0);
    BT.particles.forEach(p => {
      if (!isFrozen) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.96;
        p.life--;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 18));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    });
  }

  // High-contrast radial speed lines on Crits / KO Finishers (center stays completely clear!)
  if (BT.speedLineTick > 0) {
    BT.speedLineTick--;
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, BT.speedLineTick / 12);
    ctx.strokeStyle = BT.speedLineTick % 2 === 0 ? '#fff6cc' : '#ff9e4d';
    ctx.lineWidth = 2.5;
    const cx = 320, cy = 180;
    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20 + ((BT.speedLineTick * 0.13) % 0.4);
      const r1 = 175 + (i % 3) * 24;
      const r2 = 410;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating combat numbers (steady vertical drift, subtle settle-in, crisp outline for easy reading)
  BT.floats = BT.floats.filter(f => f.life > 0);
  BT.floats.forEach(f => {
    if (!isFrozen) {
      f.x += (f.vx || 0);
      f.y += (f.vy !== undefined ? f.vy : -0.45);
      f.vy = (f.vy !== undefined ? f.vy : -0.45) * 0.975;
      f.life--;
    }
    const maxL = f.maxLife || 62;
    const age = maxL - f.life;
    const baseSc = f.scale || 1.0;
    const pop = age < 6 ? (1 + (1 - age / 6) * 0.14) : 1.0;
    const fontPx = Math.round(15 * baseSc * pop);
    const alpha = age < 4 ? Math.min(1, 0.6 + age * 0.1) : (f.life < 16 ? Math.max(0, f.life / 16) : 1);
    const rx = Math.round(f.x);
    const ry = Math.round(f.y);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${fontPx}px sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#140e0a';
    ctx.strokeText(f.text, rx, ry);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, rx, ry);
    ctx.restore();
  });
  ctx.restore();
}