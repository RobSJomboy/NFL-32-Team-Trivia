// NFL 32 Team Trivia - shared engine: teams, stat math, renderer, transport.
// Used by index.html (control) and display.html (OBS). Keep this file pure ASCII.
window.T32 = (() => {
  const HUB_DEFAULT = 'https://jomboy-relay.jomboymedia.workers.dev';
  const W = 1920, H = 1080;
  const NAVY = '#0b3f78', SKY = '#19b2ec';

  // id, city, nickname, primary, secondary  (logos/<id>.png come from the JMF TRIVIA ALL 32 TEAM folder)
  const TEAMS = [
    ['ARI','Arizona','Cardinals','#97233f','#ffb612'], ['ATL','Atlanta','Falcons','#a71930','#101820'],
    ['BAL','Baltimore','Ravens','#241773','#9e7c0c'],   ['BUF','Buffalo','Bills','#00338d','#c60c30'],
    ['CAR','Carolina','Panthers','#0085ca','#101820'],  ['CHI','Chicago','Bears','#0b162a','#c83803'],
    ['CIN','Cincinnati','Bengals','#fb4f14','#101820'], ['CLE','Cleveland','Browns','#311d00','#ff3c00'],
    ['DAL','Dallas','Cowboys','#003594','#869397'],     ['DEN','Denver','Broncos','#fb4f14','#002244'],
    ['DET','Detroit','Lions','#0076b6','#b0b7bc'],      ['GB','Green Bay','Packers','#203731','#ffb612'],
    ['HOU','Houston','Texans','#03202f','#a71930'],     ['IND','Indianapolis','Colts','#002c5f','#a2aaad'],
    ['JAX','Jacksonville','Jaguars','#006778','#d7a22a'],['KC','Kansas City','Chiefs','#e31837','#ffb81c'],
    ['LV','Las Vegas','Raiders','#101820','#a5acaf'],   ['LAC','Los Angeles','Chargers','#0080c6','#ffc20e'],
    ['LAR','Los Angeles','Rams','#003594','#ffa300'],   ['MIA','Miami','Dolphins','#008e97','#fc4c02'],
    ['MIN','Minnesota','Vikings','#4f2683','#ffc62f'],  ['NE','New England','Patriots','#002244','#c60c30'],
    ['NO','New Orleans','Saints','#101820','#d3bc8d'],  ['NYG','New York','Giants','#0b2265','#a71930'],
    ['NYJ','New York','Jets','#125740','#ffffff'],      ['PHI','Philadelphia','Eagles','#004c54','#a5acaf'],
    ['PIT','Pittsburgh','Steelers','#101820','#ffb612'],['SF','San Francisco','49ers','#aa0000','#b3995d'],
    ['SEA','Seattle','Seahawks','#002244','#69be28'],   ['TB','Tampa Bay','Buccaneers','#d50a0a','#34302b'],
    ['TEN','Tennessee','Titans','#0c2340','#4b92db'],   ['WAS','Washington','Commanders','#5a1414','#ffb612'],
  ].map(([id, city, nick, c1, c2]) => ({ id, city, nick, c1, c2 }));
  const TEAM = Object.fromEntries(TEAMS.map(t => [t.id, t]));

  // ---------- dataset (jomboytrivia.com Football Pinpoint, PFR player ids) ----------
  const IDX = { PID:0, TID:1, YEAR:2, POS:3, G:4, CMP:5, ATT:6, PYD:7, PTD:8, INT:9, CAR:10, RYD:11, RTD:12, REC:13, TGT:14, RECYD:15, RECTD:16, KRYD:17, KRTD:18, PRYD:19, PRTD:20, FL:21, TWOPT:22 };
  const STATS = {
    pass_yds:    { label:'Passing Yards',   short:'PASS YDS', col:IDX.PYD },
    pass_td:     { label:'Passing TDs',     short:'PASS TD',  col:IDX.PTD },
    pass_int:    { label:'Interceptions',   short:'INT',      col:IDX.INT },
    completions: { label:'Completions',     short:'CMP',      col:IDX.CMP },
    rush_yds:    { label:'Rushing Yards',   short:'RUSH YDS', col:IDX.RYD },
    rush_td:     { label:'Rushing TDs',     short:'RUSH TD',  col:IDX.RTD },
    carries:     { label:'Carries',         short:'CARRIES',  col:IDX.CAR },
    rec_yds:     { label:'Receiving Yards', short:'REC YDS',  col:IDX.RECYD },
    rec_td:      { label:'Receiving TDs',   short:'REC TD',   col:IDX.RECTD },
    receptions:  { label:'Receptions',      short:'REC',      col:IDX.REC },
    targets:     { label:'Targets',         short:'TGT',      col:IDX.TGT },
    scrimmage_yds:{ label:'Scrimmage Yards', short:'SCRIM YDS', col:null },
    ap_yds:      { label:'All-Purpose Yards',short:'AP YDS',  col:null },
    total_td:    { label:'Total TDs (non-pass)', short:'TOT TD', col:null },
    fantasy_std: { label:'Fantasy Pts (Std)', short:'FPTS', col:null },
    fantasy_ppr: { label:'Fantasy Pts (PPR)', short:'PPR',  col:null },
    games:       { label:'Games Played',    short:'GP',       col:IDX.G },
  };
  const STAT_GROUPS = [
    ['Passing', ['pass_yds','pass_td','pass_int','completions']],
    ['Rushing', ['rush_yds','rush_td','carries']],
    ['Receiving', ['rec_yds','rec_td','receptions','targets']],
    ['Combined', ['scrimmage_yds','ap_yds','total_td','fantasy_std','fantasy_ppr','games']],
  ];
  function statValue(r, stat) {
    switch (stat) {
      case 'scrimmage_yds': return r[IDX.RYD] + r[IDX.RECYD];
      case 'ap_yds': return r[IDX.RYD] + r[IDX.RECYD] + r[IDX.KRYD] + r[IDX.PRYD];
      case 'total_td': return r[IDX.RTD] + r[IDX.RECTD] + r[IDX.KRTD] + r[IDX.PRTD];
      case 'fantasy_std': case 'fantasy_ppr': {
        const v = r[IDX.PYD]/25 + r[IDX.PTD]*4 - r[IDX.INT]*2 + r[IDX.RYD]/10 + r[IDX.RTD]*6 + r[IDX.RECYD]/10 + r[IDX.RECTD]*6
          + r[IDX.TWOPT]*2 - r[IDX.FL]*2 + (stat === 'fantasy_ppr' ? r[IDX.REC] : 0);
        return Math.round(v * 10) / 10;
      }
      default: { const d = STATS[stat]; return d && d.col != null ? r[d.col] : 0; }
    }
  }
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const lastName = s => { const p = norm(s).split(' ').filter(x => !/^(jr|sr|ii|iii|iv|v)$/.test(x)); return p[p.length - 1] || ''; };
  const pfrUrl = id => id ? `https://www.pro-football-reference.com/players/${id[0]}/${id}.htm` : '';

  function rankRows(rows) {
    let i = 0;
    while (i < rows.length) {
      let j = i; while (j < rows.length && rows[j].val === rows[i].val) j++;
      for (let k = i; k < j; k++) { rows[k].rank = i + 1; rows[k].dr = (j - i > 1 ? 'T' : '') + (i + 1); }
      i = j;
    }
    return rows;
  }
  function cutTop(ranked, n) {
    let cut = Math.min(n, ranked.length);
    if (cut > 0 && cut < ranked.length) { const b = ranked[cut - 1].rank; while (cut < ranked.length && ranked[cut].rank === b) cut++; }
    return ranked.slice(0, cut);
  }
  // Exact port of jomboytrivia's list builder - used for the Pinpoint round, so lists match the website.
  function computeList(DS, setup) {
    const { stat, yearMin, yearMax, poolTab = 'all', confValues = [], teamCodes = [], posCodes = [], listSize = 100 } = setup;
    let allowed = null;
    if (poolTab === 'team' && teamCodes.length) { const s = new Set(teamCodes); allowed = new Set(); DS.teamIndex.forEach((c, i) => s.has(c) && allowed.add(i)); }
    else if (poolTab === 'conf' && confValues.length) { const s = new Set(confValues); allowed = new Set(); DS.teamIndex.forEach((c, i) => DS.teams[c] && s.has(DS.teams[c].conf) && allowed.add(i)); }
    const pos = posCodes.length ? new Set(posCodes) : null;
    if (pos && (pos.has(1) || pos.has(4))) { pos.add(1); pos.add(4); }
    const agg = new Map();
    for (const r of DS.offense) {
      const y = r[IDX.YEAR];
      if (y < yearMin || y > yearMax) continue;
      if (allowed && !allowed.has(r[IDX.TID])) continue;
      if (r[IDX.POS] === 5) continue;
      if (pos && !pos.has(r[IDX.POS])) continue;
      const v = statValue(r, stat);
      if (v === 0 && stat !== 'games') continue;
      agg.set(r[IDX.PID], (agg.get(r[IDX.PID]) || 0) + v);
    }
    const ranked = [];
    agg.forEach((val, pi) => { const id = DS.playerIndex[pi], p = DS.players[id]; if (p && p.n) ranked.push({ id, name: p.n, val: Math.round(val * 10) / 10 }); });
    ranked.sort((a, b) => b.val - a.val);
    rankRows(ranked);
    return { top: cutTop(ranked, listSize), full: ranked };
  }
  function subtitleFor(yMin, yMax, first, last) {
    if (yMin <= first && yMax >= last) return 'All-Time';
    if (yMin === yMax) return 'In ' + yMin;
    if (yMax >= last) return 'Since ' + yMin;
    if (yMin % 10 === 0 && yMax === yMin + 9) return 'The ' + yMin + 's';
    return yMin + '-' + yMax;
  }

  // ---------- Season table: one row per player-season, trades summed, corrections applied ----------
  // Returns Map pid -> [{y, teams:[codes], v:[...23 cols], fix:{field:true}}]
  const PATCH_COL = { cmp:IDX.CMP, att:IDX.ATT, pyd:IDX.PYD, ptd:IDX.PTD, int:IDX.INT, car:IDX.CAR, ryd:IDX.RYD, rtd:IDX.RTD, rec:IDX.REC, tgt:IDX.TGT, recyd:IDX.RECYD, rectd:IDX.RECTD };
  function buildSeasons(DS, patch, verified) {
    const tmp = new Map();
    for (const r of DS.offense) {
      const k = r[0] * 10000 + r[2];
      let a = tmp.get(k); if (!a) tmp.set(k, a = { pi: r[0], y: r[2], rows: [], tm2: null });
      if (DS.teamIndex[r[1]] === '2TM') a.tm2 = r; else a.rows.push(r);
    }
    const out = new Map();
    for (const a of tmp.values()) {
      const v = a.tm2 ? a.tm2.slice() : a.rows.reduce((s, r) => { for (let i = 4; i < r.length; i++) s[i] += r[i]; return s; }, a.rows[0].map((x, i) => i < 4 ? x : 0));
      const id = DS.playerIndex[a.pi];
      const s = { y: a.y, teams: a.rows.map(r => DS.teamIndex[r[1]]), v, fix: {}, ok: !!(verified && verified[id] && verified[id].includes(a.y)) };
      const p = patch && patch[id + '|' + a.y];
      if (p) for (const f in p) { s.v[PATCH_COL[f]] = p[f]; s.fix[f] = 1; }
      let L = out.get(id); if (!L) out.set(id, L = []); L.push(s);
    }
    for (const L of out.values()) L.sort((a, b) => a.y - b.y);
    return out;
  }
  // single-season leaderboard off the corrected season table (Triple Threat)
  function seasonBoard(DS, seasons, stat, year) {
    const rows = [];
    for (const [id, L] of seasons) {
      const s = L.find(x => x.y === year); if (!s) continue;
      const val = statValue(s.v, stat);
      if (!val) continue;
      const p = DS.players[id]; if (!p) continue;
      rows.push({ id, name: p.n, val: Math.round(val * 10) / 10, teams: s.teams, fixed: Object.keys(s.fix).length > 0, ok: s.ok });
    }
    rows.sort((a, b) => b.val - a.val);
    return rankRows(rows);
  }

  // ---------- Stat Draft metrics ----------
  // Each returns {v, txt, state:'pass'|'fail'|'unknown', note}
  const pct1 = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;   // PFR shows one decimal; 62.99 shows as 63.0
  const METRICS = {
    car:     { label:'Rushing attempts', unit:'att', get: s => s.v[IDX.CAR] },
    att:     { label:'Pass attempts', unit:'att', get: s => s.v[IDX.ATT] },
    cmp:     { label:'Completions', unit:'cmp', get: s => s.v[IDX.CMP] },
    cmp_pct: { label:'Completion %', unit:'%', min:'att', get: s => pct1(s.v[IDX.CMP], s.v[IDX.ATT]) },
    ypc:     { label:'Yards per rush attempt', unit:'Y/A', min:'car', get: s => s.v[IDX.CAR] ? Math.round(s.v[IDX.RYD] / s.v[IDX.CAR] * 10) / 10 : 0 },
    pyd:     { label:'Passing yards', unit:'yds', get: s => s.v[IDX.PYD] },
    ptd:     { label:'Passing TDs', unit:'TD', get: s => s.v[IDX.PTD] },
    ryd:     { label:'Rushing yards', unit:'yds', get: s => s.v[IDX.RYD] },
    rtd:     { label:'Rushing TDs', unit:'TD', get: s => s.v[IDX.RTD] },
    rec:     { label:'Receptions', unit:'rec', get: s => s.v[IDX.REC] },
    tgt:     { label:'Targets', unit:'tgt', get: s => s.v[IDX.TGT] },
    recyd:   { label:'Receiving yards', unit:'yds', get: s => s.v[IDX.RECYD] },
    rectd:   { label:'Receiving TDs', unit:'TD', get: s => s.v[IDX.RECTD] },
    scrim:   { label:'Scrimmage yards', unit:'yds', get: s => s.v[IDX.RYD] + s.v[IDX.RECYD] },
    g:       { label:'Games played', unit:'G', get: s => s.v[IDX.G] },
    gs:      { label:'Games started', unit:'GS', manual:true },
    av:      { label:'Approximate Value (PFR)', unit:'AV', manual:true },
    yac:     { label:'Yards after catch', unit:'YAC', manual:true },
  };
  function judgeSeason(def, s) {
    const m = METRICS[def.metric];
    const v = m.get(s);
    if (def.minN && m.min) { const base = m.min === 'att' ? s.v[IDX.ATT] : s.v[IDX.CAR]; if (base < def.minN) return { v, state:'fail', note:`under ${def.minN} ${m.min}` }; }
    if (def.metric === 'tgt') {
      const rec = s.v[IDX.REC];
      if (s.y < 1992) return { v:null, state: rec >= def.thr ? 'pass' : (rec >= def.thr * 0.45 ? 'unknown' : 'fail'), note:'targets not tracked before 1992' + (rec >= def.thr ? ` - ${rec} catches clears it` : '') };
      if (!s.fix.tgt && s.y >= 2003 && s.y <= 2008 && s.v[IDX.TGT] === rec && rec > 0)
        return { v:null, state: rec >= def.thr ? 'pass' : (rec >= def.thr * 0.45 ? 'unknown' : 'fail'), note:'targets missing in source' + (rec >= def.thr ? ` - ${rec} catches clears it` : ' - check PFR') };
    }
    return { v, state: v >= def.thr ? 'pass' : 'fail' };
  }
  function careerCount(def, L) {
    const rows = L.map(s => ({ y: s.y, teams: s.teams, fix: s.fix, ok: s.ok, ...judgeSeason(def, s) }));
    return { rows, pass: rows.filter(r => r.state === 'pass').length, unknown: rows.filter(r => r.state === 'unknown').length };
  }

  // ---------- small utils ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const ord = n => { n = +n; const s = ['th','st','nd','rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  const fmt = v => v == null || v === '' ? '' : typeof v === 'string' ? v : Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const shortName = n => { const p = String(n || '').trim().split(/\s+/); if (p.length < 2) return n; return p[0][0] + '. ' + p.slice(1).join(' '); };
  const logo = (id, base = '') => id && TEAM[id] ? `${base}logos/${id}.png` : `${base}logos/JMF.png`;

  // ================== RENDERER ==================
  // view = { lay:{x,b,s}, hdr, pop, lt, reels, feud, recall, board, ticker }  (all optional)
  function createStage(host, opts = {}) {
    const base = opts.base || '';
    host.innerHTML = `<div class="t32-stage" style="width:${W}px;height:${H}px">
      <div class="t32-stack"><div class="t32-l" data-l="pop"></div><div class="t32-l" data-l="hdr"></div><div class="t32-l" data-l="main"></div></div>
      <div class="t32-l t32-bug" data-l="bug"></div><div class="t32-l t32-res" data-l="res"></div><div class="t32-l t32-tick" data-l="ticker"></div></div>`;
    const stage = host.firstElementChild, stack = stage.querySelector('.t32-stack');
    const L = k => stage.querySelector(`[data-l="${k}"]`);
    const keys = {};
    const LG = id => logo(id, base);

    function swap(layer, key, html, after) {
      const el = L(layer);
      if (key == null) { if (keys[layer] != null) { const old = el.firstElementChild; keys[layer] = null; if (old) { old.classList.add('out'); setTimeout(() => { if (keys[layer] == null) el.innerHTML = ''; }, 380); } } return null; }
      if (keys[layer] === key && el.firstElementChild) { // same moment: update in place without replaying the entrance
        if (el._html !== html) { el.firstElementChild.outerHTML = html; el._html = html; el.firstElementChild.classList.add('still'); fitAll(el); after && after(el.firstElementChild, false); }
        return el.firstElementChild;
      }
      keys[layer] = key; el._html = html; el.innerHTML = html; fitAll(el); after && after(el.firstElementChild, true);
      return el.firstElementChild;
    }
    function fitAll(el) {
      el.querySelectorAll('[data-fit]').forEach(n => {
        const max = +n.dataset.fit; n.style.fontSize = ''; let fs = parseFloat(getComputedStyle(n).fontSize), guard = 0;
        while (n.scrollWidth > max && fs > 14 && guard++ < 60) { fs -= 2; n.style.fontSize = fs + 'px'; }
      });
    }
    const teamChip = (t, extra = '') => t ? `<div class="chip ${extra}" style="--c1:${t.c1};--c2:${t.c2}"><img src="${LG(t.id)}" alt=""><span>${esc(t.label || t.nick)}</span>${t.score != null ? `<b>${esc(t.score)}</b>` : ''}</div>` : '';

    // --- lower third ---
    function ltHTML(v) {
      const t = v.team ? TEAM[v.team] : null, c1 = t ? t.c1 : NAVY, c2 = t ? t.c2 : SKY;
      const R = v.right;
      const right = !R ? '' : `<div class="lt-score tone-${R.tone || 'ok'}"><div class="big" data-fit="230">${esc(R.big)}</div><div class="sm">${esc(R.small || '')}</div></div>`;
      return `<div class="lt k-${v.kind || 'x'}" style="--c1:${c1};--c2:${c2}">
        <div class="lt-logo"><img src="${LG(v.team)}" alt=""></div>
        <div class="lt-body"><div class="lt-top">${esc(v.top || '')}</div><div class="lt-main" data-fit="${v.right ? 860 : 1100}">${esc(v.main || '')}</div>${v.sub ? `<div class="lt-sub">${esc(v.sub)}</div>` : ''}</div>
        ${right}</div>`;
    }
    // --- triple threat reels ---
    function reelsHTML(v) {
      const sc = t => t ? `<div class="chip ${t.act ? 'act' : ''}" style="--c1:${t.c1};--c2:${t.c2}"><img src="${LG(t.id)}" alt=""><span>${esc(t.label)}</span><b>${esc(t.score)}</b></div>` : '';
      return `<div class="reels">${v.score ? sc(v.score[0]) : ''}${v.items.map((it, i) => `<div class="reel" ${it.w ? `style="width:${it.w}px"` : ''}><div class="reel-tab">${esc(it.label)}</div><div class="reel-win"><div class="reel-strip" data-i="${i}">${
        (v.spinning ? it.strip : [it.pick]).map(x => `<div class="reel-cell">${esc(x)}</div>`).join('')}</div></div></div>`).join('')}
        ${v.target ? `<div class="reel-note">${esc(v.target)}</div>` : ''}${v.score ? sc(v.score[1]) : ''}</div>`;
    }
    function animateReels(el, fresh) {
      if (!fresh) return;
      el.querySelectorAll('.reel-strip').forEach((s, i) => {
        const n = s.children.length; if (n < 2) return;
        const cell = 112; s.style.transform = 'translateY(0)';
        const dur = 2200 + i * 600;
        s.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-(n - 1) * cell}px)` }],
          { duration: dur, easing: 'cubic-bezier(.12,.62,.18,1)', fill: 'forwards' });
      });
    }
    // --- family feud ---
    function feudHTML(v) {
      const n = v.answers.length, rows = Math.max(1, Math.ceil(n / 2));
      const slots = v.answers.map((a, i) => a.shown
        ? `<div class="fd-slot on"><span class="fd-a" data-fit="440">${esc(a.a)}</span><span class="fd-p">${esc(a.pd ?? a.p)}</span></div>`
        : `<div class="fd-slot"><span class="fd-n">${i + 1}</span></div>`).join('');
      const side = (t, act) => t ? `<div class="fd-team ${act ? 'act' : ''}" style="--c1:${t.c1};--c2:${t.c2}"><img src="${LG(t.id)}" alt=""><span>${esc(t.label || t.nick)}</span><b>${esc(t.score ?? 0)}</b></div>` : '<div class="fd-team empty"></div>';
      const strip = v.tally ? `<div class="fd-strip" style="grid-template-columns:repeat(${v.tally.length},1fr)">${v.tally.map(t => `<div class="fd-tt ${t.act ? 'act' : ''} ${t.out ? 'dead' : ''}" style="--c1:${TEAM[t.id] ? TEAM[t.id].c1 : NAVY}"><img src="${LG(t.id)}" alt=""><b>${t.r}</b><i>${'X'.repeat(Math.min(3, t.x))}</i></div>`).join('')}</div>` : '';
      const side4 = S => `<div class="fd-s4 ${S.on ? 'act' : ''} ${S.lost ? 'dead' : ''}"><div class="fd-s4n">${esc(S.name)}</div><div class="fd-s4l">${S.ids.map((id, i) => `<img class="${S.on && i === S.cur ? 'cur' : ''}" src="${LG(id)}" alt="">`).join('')}</div><b>${esc(S.score)}</b></div>`;
      const top = v.mode === 'teams'
        ? `<div class="fd-top">${side4(v.L)}<div class="fd-bank"><span>BANK</span><b>${esc(v.bank)}</b></div>${side4(v.R)}</div>`
        : v.mode === 'all'
        ? `<div class="fd-top">${side(v.on, true)}<div class="fd-bank"><span>FOUND</span><b>${esc(v.found)}</b></div><div class="fd-team empty"></div></div>`
        : `<div class="fd-top">${side(v.a, v.turn === 0)}<div class="fd-bank"><span>BANK</span><b>${esc(v.bank)}</b></div>${side(v.b, v.turn === 1)}</div>`;
      return `<div class="feud">${top}
        ${v.q ? `<div class="fd-q" data-fit="1160">${esc(v.q)}</div>` : ''}
        <div class="fd-grid" style="grid-template-rows:repeat(${rows},78px)">${slots}</div>${strip}
        ${v.x ? `<div class="fd-x" data-x="${v.xKey}"><div class="fd-xs">${'<i>X</i>'.repeat(v.x)}</div>${v.miss ? `<div class="fd-miss">${esc(v.miss)}</div>` : ''}</div>` : ''}</div>`;
    }
    // --- roster roulette board: the champion's Super Bowl starters, offense | defense ---
    function rosterHTML(v) {
      const col = (h, L) => `<div class="ro-col"><div class="ro-h">${h}</div>${L.map(r => `<div class="ro-row ${r.name ? 'on' : ''}"><span class="ro-p">${esc(r.pos)}</span><span class="ro-n">${esc(r.name || '')}</span>${r.by ? `<img src="${LG(r.by)}" alt="">` : ''}</div>`).join('')}</div>`;
      const strip = `<div class="fd-strip" style="grid-template-columns:repeat(${v.strip.length},1fr)">${v.strip.map(t => `<div class="fd-tt ${t.act ? 'act' : ''} ${t.out ? 'dead' : ''}" style="--c1:${TEAM[t.id] ? TEAM[t.id].c1 : NAVY}"><img src="${LG(t.id)}" alt=""><b>${t.r}</b><i>${t.out ? 'OUT' : ''}</i></div>`).join('')}</div>`;
      return `<div class="feud roster"><div class="ro-top"><img src="${LG(v.team)}" alt=""><div><div class="ro-t" data-fit="900">${esc(v.title)}</div><div class="ro-s">${esc(v.sub)}</div></div><div class="fd-bank"><span>NAMED</span><b>${esc(v.found)}</b></div></div>
        <div class="ro-cols">${col('OFFENSE', v.off)}${col('DEFENSE', v.def)}</div>${v.extra && v.extra.length ? `<div class="ro-extra">ALSO NAMED: ${esc(v.extra.join(' / '))}</div>` : ''}${strip}
        ${v.x ? `<div class="fd-x" data-x="${v.xKey}"><div class="fd-xs"><i>X</i></div></div>` : ''}</div>`;
    }
    // --- football recall ---
    function recallHTML(v) {
      const cards = v.chain.map(c => `<div class="rc-card ${c.tone || ''}"><div class="rc-y">${esc(c.y)}</div><div class="rc-a" data-fit="230">${esc(c.a)}</div></div>`).join('');
      const pr = v.prompt ? `<div class="rc-card prompt ${v.prompt.tone || ''}"><div class="rc-y">${esc(v.prompt.y)}</div><div class="rc-a" data-fit="230">${esc(v.prompt.a || '?')}</div></div>` : '';
      return `<div class="recall"><div class="rc-side">${teamChip(v.a, (v.turn === 0 ? 'act ' : '') + (v.aOut ? 'dead' : ''))}</div>
        <div class="rc-chain">${cards}${pr}</div>
        <div class="rc-side">${teamChip(v.b, (v.turn === 1 ? 'act ' : '') + (v.bOut ? 'dead' : ''))}</div></div>`;
    }
    // --- stat draft board ---
    function boardHTML(v) {
      const t = v.team ? TEAM[v.team] : null;
      return `<div class="dboard" style="--c1:${t ? t.c1 : NAVY};--c2:${t ? t.c2 : SKY}">
        <div class="db-logo"><img src="${LG(v.team)}" alt=""></div>
        ${v.cells.map(c => `<div class="db-cell ${c.cur ? 'cur' : ''} ${c.name ? 'filled' : ''}"><div class="db-pos">${esc(c.pos)}</div><div class="db-stat">${esc(c.stat)}</div><div class="db-name" data-fit="150">${esc(c.name || '')}</div><div class="db-n">${esc(c.n ?? '')}</div></div>`).join('')}
        <div class="db-total"><span>TOTAL</span><b>${esc(v.total)}</b></div></div>`;
    }
    // --- ticker ---
    function tickerItems(v) {
      const items = v.items.map(it => { const t = TEAM[it.team]; return `<span class="tk-i tone-${it.tone || ''}"><img src="${LG(it.team)}" alt=""><b>${esc(t ? t.nick : it.team)}</b>${it.who ? `<i>${esc(it.who)}</i>` : ''}${it.txt ? `<em>${esc(it.txt)}</em>` : ''}</span>`; }).join('');
      return `${items}<span class="tk-gap"></span>${items}<span class="tk-gap"></span>`;
    }
    function tickerHTML(v) {
      return `<div class="tick tk-${v.tone || 'safe'}"><div class="tk-lab"><img src="${LG('')}" alt=""><span>${esc(v.title)}</span></div><div class="tk-track"><div class="tk-run">${tickerItems(v)}</div></div></div>`;
    }
    function runTicker(el, progress = 0) {
      const run = el.querySelector('.tk-run'); if (!run) return;
      requestAnimationFrame(() => {
        const w = run.scrollWidth / 2; if (!w) return;
        run.getAnimations().forEach(a => a.cancel());
        const dur = Math.max(8000, w / 95 * 1000);
        const a = run.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-w}px)` }], { duration: dur, iterations: Infinity });
        a.currentTime = progress * dur;
      });
    }
    function tickerProgress(el) {
      const run = el && el.querySelector('.tk-run'); const a = run && run.getAnimations()[0];
      if (!a || !a.effect) return 0; const d = a.effect.getTiming().duration; return d ? ((a.currentTime || 0) % d) / d : 0;
    }

    function render(view) {
      view = view || {};
      const lay = view.lay || {};
      const tkOn = view.ticker && view.ticker.items && view.ticker.items.length;
      const sc = (+lay.s || 100) / 100, x = (+lay.x || 0) - (view.results && lay.mode === 'c' ? 330 : 0), y = +lay.y || 0;
      if (lay.mode === 'c') {
        stack.classList.add('ctr');
        stack.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)';
        Object.assign(stack.style, { left: '50%', top: '50%', bottom: 'auto', transformOrigin: '50% 50%', transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${sc})` });
      } else {
        stack.classList.remove('ctr');
        Object.assign(stack.style, { left: (72 + x) + 'px', top: 'auto', bottom: (92 - y) + 'px', transformOrigin: '0 100%', transform: `scale(${sc})` });
      }
      const RS = view.results, resL = L('res');
      resL.classList.toggle('pbl', !!(RS && RS.pb));
      { const RL = view.resLay || {}, rs = (+RL.s || 100) / 100, pb = !!(RS && RS.pb);
        resL.style.transformOrigin = pb ? '100% 0' : '100% 50%';
        resL.style.transform = `translate(${+RL.x || 0}px, ${+RL.y || 0}px)${pb ? '' : ' translateY(-50%)'} scale(${rs})`; }
      if (RS && RS.pb) {
        const P = RS.pb, prev = resL._pbSeen || new Set(), seen = new Set();
        const rowH = (r, out) => { const k = r.team + (out ? ':o' : ':s'); seen.add(k);
          return `<div class="pb-r ${out ? 'out' : r.lock ? 'lock' : 'in'}${prev.has(k) ? '' : ' new'}" style="--c1:${TEAM[r.team] ? TEAM[r.team].c1 : NAVY}"><img src="${LG(r.team)}" alt=""><div class="pb-w"><i>${esc(TEAM[r.team] ? TEAM[r.team].nick : r.team)}</i><b data-fit="232">${esc(r.name)}</b></div><em>${esc(r.rk)}</em></div>`; };
        const col = (rows, out) => `<div class="pb-c"><div class="pb-h ${out ? 'out' : 'adv'}">${out ? 'Eliminated' : 'Safe'}<b>${rows.length}</b></div>${rows.length ? rows.map(r => rowH(r, out)).join('') : `<div class="pb-e">${out ? 'Nobody yet' : 'Waiting on picks'}</div>`}</div>`;
        const html = `<div class="res pb"><div class="pb-t"><span data-fit="700">${esc(P.title)}</span><small>Top ${P.keep} move on${P.left ? ` &middot; ${P.left} still to go` : ''}</small></div><div class="pb-cols">${col(P.safe)}${col(P.out, true)}</div></div>`;
        swap('res', 'res:pb', html); resL._pbSeen = seen;
      } else swap('res', RS ? 'res:' + RS.key : null, RS ? (() => {
        const rows = (L, out) => `<div class="res-g ${L.length > 8 ? 'two' : ''}">${L.map(id => `<div class="res-r ${out ? 'out' : ''}" style="--c1:${TEAM[id] ? TEAM[id].c1 : NAVY}"><img src="${LG(id)}" alt=""><span>${esc(TEAM[id] ? TEAM[id].nick : id)}</span></div>`).join('')}</div>`;
        return `<div class="res"><div class="res-t">${esc(RS.title)}</div>${RS.adv.length ? `<div class="res-h adv">${esc(RS.advWord || 'Advanced')}<b>${RS.adv.length}</b></div>${rows(RS.adv)}` : ''}${RS.out.length ? `<div class="res-h out">Eliminated<b>${RS.out.length}</b></div>${rows(RS.out, true)}` : ''}</div>`;
      })() : '');
      const B = view.bug;
      swap('bug', B ? 'bug:' + B.text : null, B ? `<div class="bug"><img src="${LG('')}" alt=""><span>${esc(B.text)}</span></div>` : '');
      const P = view.pop;
      swap('pop', P ? P.key : null, P ? `<div class="pop tone-${P.tone || 'out'}" style="--c1:${TEAM[P.team] ? TEAM[P.team].c1 : NAVY}"><img src="${LG(P.team)}" alt=""><span class="pop-team">${esc(P.name)}</span><span class="pop-word">${esc(P.word)}</span></div>` : '');
      const Hd = view.hdr;
      swap('hdr', Hd ? Hd.key || Hd.text : null, Hd ? `<div class="hdr"><img src="${LG('')}" alt=""><span class="hdr-r">${esc(Hd.round || '')}</span><span class="hdr-t" data-fit="1180">${esc(Hd.text)}</span></div>` : '');
      const M = view.lt ? ['lt', view.lt] : view.reels ? ['reels', view.reels] : view.feud ? ['feud', view.feud] : view.roster ? ['roster', view.roster] : view.recall ? ['recall', view.recall] : view.board ? ['board', view.board] : null;
      if (!M) swap('main', null);
      else if (M[0] === 'lt') swap('main', 'lt:' + M[1].key, ltHTML(M[1]));
      else if (M[0] === 'reels') swap('main', 'reels:' + M[1].key, reelsHTML(M[1]), animateReels);
      else if (M[0] === 'feud') swap('main', 'feud:' + M[1].key, feudHTML(M[1]));
      else if (M[0] === 'roster') swap('main', 'roster:' + M[1].key, rosterHTML(M[1]));
      else if (M[0] === 'recall') swap('main', 'recall:' + M[1].key, recallHTML(M[1]));
      else swap('main', 'board:' + M[1].key, boardHTML(M[1]));
      const T = view.ticker;
      const tk = tkOn ? T : null, tkL = L('ticker');
      const tkKey = tk ? 'tk:' + tk.tone + ':' + tk.title : null;
      const sig = tk ? JSON.stringify(tk.items) : '';
      if (tk && keys.ticker === tkKey && tkL.firstElementChild) {
        if (sig !== keys._tksig) { // same ticker, new names: fade the strip out, swap, fade back in where it was
          keys._tksig = sig;
          const run = tkL.querySelector('.tk-run'), prog = tickerProgress(tkL);
          run.style.transition = 'opacity .35s ease'; run.style.opacity = '0';
          clearTimeout(tkL._ft); tkL._ft = setTimeout(() => { run.innerHTML = tickerItems(tk); tkL._html = null; runTicker(tkL, prog); run.style.opacity = '1'; }, 360);
        }
      } else {
        const el = swap('ticker', tkKey, tk ? tickerHTML(tk) : '');
        keys._tksig = sig;
        if (el) runTicker(tkL);
      }
    }
    return { render, el: stage };
  }
  function fitStage(host) {
    const fit = () => { const p = host.parentElement; const s = Math.min(p.clientWidth / W, p.clientHeight / H) || 1; host.style.transform = `scale(${s})`; };
    fit(); window.addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host.parentElement);
    return fit;
  }

  // ================== TRANSPORT (Jomboy relay WebSocket + stored state, plus BroadcastChannel) ==================
  const hubOf = params => (params.get('hub') || HUB_DEFAULT).replace(/\/$/, '');
  function publisher(hub, getRoom, onStatus) {
    let bc = null, bcRoom = null, inflight = 0;
    return async payload => {
      const room = getRoom();
      if (bcRoom !== room) { try { bc && bc.close(); bc = new BroadcastChannel('t32-' + room); bcRoom = room; } catch { bc = null; } }
      try { bc && bc.postMessage(payload); } catch {}
      const my = ++inflight;
      onStatus('sending...', '');
      try {
        const r = await fetch(`${hub}/r/${encodeURIComponent(room)}`, { method: 'POST', body: JSON.stringify(payload), signal: AbortSignal.timeout(6000) });
        const j = await r.json().catch(() => ({}));
        if (my !== inflight) return;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        onStatus(`on air - ${j.sent ?? 0} screen${j.sent === 1 ? '' : 's'} listening`, 'ok');
      } catch { if (my === inflight) onStatus('relay unreachable - OBS will not update', 'bad'); }
    };
  }
  function subscribe(hub, room, apply) {
    try { new BroadcastChannel('t32-' + room).onmessage = e => apply(e.data); } catch {}
    const url = `${hub}/r/${encodeURIComponent(room)}`;
    let backoff = 2000;
    const open = () => {
      try {
        const ws = new WebSocket(url.replace(/^http/, 'ws'));
        ws.onopen = () => { backoff = 2000; };
        ws.onmessage = ev => { try { apply(JSON.parse(ev.data)); } catch {} };
        ws.onclose = () => { setTimeout(open, backoff); backoff = Math.min(backoff * 2, 30000); };
      } catch { setTimeout(open, backoff); }
    };
    open();
    const poll = () => fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.text()).then(t => t && t !== 'null' && apply(JSON.parse(t))).catch(() => {});
    poll(); setInterval(poll, 30000);
  }

  return { W, H, NAVY, SKY, TEAMS, TEAM, IDX, STATS, STAT_GROUPS, statValue, norm, lastName, pfrUrl, rankRows, cutTop, computeList, subtitleFor,
    buildSeasons, seasonBoard, METRICS, judgeSeason, careerCount, esc, ord, fmt, shortName, logo,
    createStage, fitStage, hubOf, publisher, subscribe };
})();
