/* Fußball-Welt-Simulator – Saison: Spielplan, Pokale, Europapokal, Auf-/Abstieg, Jahreswechsel, Auszeichnungen */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, D = FS.D, C = FS.Comp, W = FS.W, G = FS.Gen, M = FS.Match; let S = null; FS._subs.push(s => S = s);
  const Se = FS.Season = {}, E = FS.Euro = {};
  const INTL = [4, 9, 14, 33];
  const lgClubs = lg => Object.values(S.clubs).filter(c => c.lg === lg).map(c => c.id);
  const byLvl = ids => ids.slice().sort((a, b) => S.clubs[b].lvl - S.clubs[a].lvl);
  const hist = (key, o) => (S.hist[key] || (S.hist[key] = [])).push(o);
  const topScorer = comp => { const k = Object.keys(comp.sc).sort((a, b) => comp.sc[b] - comp.sc[a])[0], p = k && S.pl[k]; return p ? [p.n, comp.sc[k], p.id] : null; };
  FS.budget = rep => 2 * Math.exp((rep - 60) * 0.115);
  const MONEY = lg => { const l = W.L[lg]; if (!l) return 0.45; if (lg === 'ENG1') return 1.6; if (lg === 'KSA1') return 1.5; if (W.TOP5.indexOf(l.c) >= 0) return l.tier === 1 ? 1 : l.tier === 2 ? (lg === 'ENG2' ? 0.5 : 0.36) : 0.16; return 0.6; };
  Se.lf = lg => { const l = W.L[lg]; if (!l) return 0.5; if (W.TOP5.indexOf(l.c) >= 0) return l.tier === 1 ? 1 : l.tier === 2 ? 0.5 : 0.35; return { POR: 0.8, NED: 0.8, BRA: 0.72, BEL: 0.72, TUR: 0.72 }[l.c] || 0.62; };

  // ---------- Spieltage einer Liga verteilen ----------
  Se.dates = function (nR, start, brk, Y) {
    const weeks = []; for (let w = start || 0; w <= 41; w++) if (INTL.indexOf(w) < 0 && (!brk || brk.indexOf(w) < 0)) weeks.push(w);
    let d;
    if (weeks.length >= nR) { d = []; for (let i = 0; i < nR; i++) d.push(D.sat(weeks[nR === 1 ? 0 : Math.round(i * (weeks.length - 1) / (nR - 1))], Y)); }
    else { d = weeks.map(w => D.sat(w, Y)); const ex = nR - weeks.length; for (let j = 0; j < ex; j++) d.push(D.sat(weeks[1 + Math.floor((j + 0.5) * (weeks.length - 1) / ex) % (weeks.length - 1)], Y) - 4); d.sort((a, b) => a - b); }
    return d;
  };

  // ---------- neue Saison aufbauen ----------
  Se.build = function () {
    const Y = S.year, sat = w => D.sat(w, Y), wed = w => D.sat(w, Y) - 3, thu = w => D.sat(w, Y) - 2, tue = w => D.sat(w, Y) - 4;
    S.roll = D.mk(Y + 1, 7, 20); S.po = {};
    // Ligen
    Object.keys(W.L).forEach(id => {
      const l = W.L[id], teams = lgClubs(id); if (teams.length < 2) return;
      const legs = l.legs || 2, nR = legs * (teams.length % 2 ? teams.length : teams.length - 1);
      C.league(id, l.n, teams, Se.dates(nR, l.start, l.brk, Y), { c: l.c, tier: l.tier, det: l.det || 0, legs: legs, lg: 1, key: id });
    });
    // nationale Pokale
    const field = (c, n) => { const t = W.leaguesOf(c); let f = lgClubs(t[0]).concat(lgClubs(t[1])); let t3 = []; t.slice(2).forEach(x => t3 = t3.concat(lgClubs(x))); f = f.concat(R.shuffle(t3)); const v = Object.keys(S.virt).filter(k => S.virt[k].c === c); f = f.concat(R.shuffle(v)); return f.slice(0, n); };
    const cup = (c, id, name, def, low) => { const comp = C.make(id, 'K', name, { c: c, cup: 1, key: id, det: 1, lowHome: low ? 1 : 0 }); const f = field(c, 64); comp.teams = f; C.ko(comp, f, def, 'draw'); };
    cup('GER', 'GERC', 'DFB-Pokal', [{ d: [sat(1)], n: '1. Runde' }, { d: [wed(12)], n: '2. Runde' }, { d: [wed(17)] }, { d: [wed(27)] }, { d: [wed(37)] }, { d: [sat(41) + 1] }], 1);
    cup('ENG', 'ENGC', 'FA Cup', [{ d: [sat(22) + 1], n: '3. Runde' }, { d: [sat(26) + 1], n: '4. Runde' }, { d: [wed(30)] }, { d: [sat(32) + 1] }, { d: [sat(37) + 1] }, { d: [sat(41) + 1] }], 0);
    cup('ENG', 'ENGL', 'Ligapokal (EFL Cup)', [{ d: [wed(2)], n: '1. Runde' }, { d: [tue(6)], n: '2. Runde' }, { d: [tue(11)] }, { d: [wed(19)] }, { d: [wed(23), wed(26)], legs: 2 }, { d: [sat(29) + 1] }], 0);
    cup('ESP', 'ESPC', 'Copa del Rey', [{ d: [wed(12)], n: '1. Runde' }, { d: [wed(19)], n: '2. Runde' }, { d: [wed(23)] }, { d: [wed(26)] }, { d: [wed(28), wed(31)], legs: 2 }, { d: [sat(36)] }], 1);
    cup('ITA', 'ITAC', 'Coppa Italia', [{ d: [sat(1) + 1], n: '1. Runde' }, { d: [wed(7)], n: '2. Runde' }, { d: [wed(18)] }, { d: [tue(26)] }, { d: [wed(34), tue(37)], legs: 2 }, { d: [wed(40)] }], 0);
    cup('FRA', 'FRAC', 'Coupe de France', [{ d: [sat(20)], n: '1. Hauptrunde' }, { d: [wed(23)], n: '2. Hauptrunde' }, { d: [wed(26)] }, { d: [tue(30)] }, { d: [tue(35)] }, { d: [sat(41) + 1] }], 1);
    // Supercups
    W.TOP5.forEach(c => {
      const ord = S.last[c + '1'] || byLvl(lgClubs(c + '1')), a = ord[0]; let b = S.lastCup[W.CUPS[c].id]; if (!b || b === a || !S.clubs[b]) b = ord[1];
      if (!S.clubs[a] || !S.clubs[b]) return;
      const comp = C.make(c + 'S', 'K', W.CUPS[c].sup, { c: c, cup: 1, key: c + 'S', det: 1, minor: 1 }); comp.teams = [a, b]; C.ko(comp, [a, b], [{ d: [sat(0) - 7], n: 'Finale' }], 'raw');
    });
    E.build(Y);
    // Wettbewerbe der anderen Kontinente
    const X = cf => Object.values(S.clubs).filter(c => c.x === cf).map(c => c.id), top = (lg, n) => (S.last[lg] || byLvl(lgClubs(lg))).filter(id => S.clubs[id] && S.clubs[id].lg === lg).slice(0, n);
    const noisy = (ids, n) => ids.map(id => [S.clubs[id].lvl + R.gauss() * 2.5, id]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
    const gd = [6, 8, 11, 13, 16, 18].map(tue), ko2 = (a, b) => ({ d: [tue(a), tue(b)], legs: 2 });
    const world = (id, cf, teams, nG, koDef) => C.groups(id, W.TITLES[id], byLvl(teams), nG, { legs: 2, dates: gd, adv: 2, koDef: koDef, key: id, c: cf, det: 1, wc: 1 });
    world('LIB', 'CONMEBOL', top('BRA1', 7).concat(top('ARG1', 6), noisy(X('CONMEBOL'), 19)), 8, [ko2(28, 29), ko2(31, 32), ko2(35, 36), { d: [sat(40)] }]);
    world('AFCCL', 'AFC', top('KSA1', 4).concat(top('JPN1', 4), noisy(X('AFC'), 8)), 4, [ko2(28, 29), ko2(35, 36), { d: [sat(39)] }]);
    world('CAFCL', 'CAF', noisy(X('CAF'), 16), 4, [ko2(28, 29), ko2(35, 36), { d: [sat(39) + 1] }]);
    world('CONCL', 'CONCACAF', top('MEX1', 5).concat(top('USA1', 5), noisy(X('CONCACAF'), 6)), 4, [ko2(28, 29), ko2(35, 36), { d: [sat(40) + 1] }]);
    FS.Nat.plan(Y);
    FS.news('info', 'Die Saison ' + FS.seasonName(Y) + ' beginnt. Das Transferfenster ist bis Ende August geöffnet.', '', 1);
  };

  // ---------- Europapokal ----------
  E.ranking = () => W.EURO.slice().sort((a, b) => E.coef(b) - E.coef(a));
  E.coef = c => (S.uefa.cc[c] || []).reduce((a, b) => a + b, 0);
  E.clubCoef = id => (S.uefa.club[id] || []).reduce((a, b) => a + b, 0) + (S.uefa.cur[id] || 0);
  E.build = function (Y) {
    const sat = w => D.sat(w, Y), rank = E.ranking();
    const best2 = W.EURO.slice().sort((a, b) => (S.uefa.cc[b] || [0]).slice(-1)[0] - (S.uefa.cc[a] || [0]).slice(-1)[0]).slice(0, 2);
    let cl = [], el = [], ecl = []; const meta = {};
    rank.forEach((c, i) => {
      const lg = c + '1', list = (S.last[lg] || byLvl(lgClubs(lg))).filter(id => S.clubs[id]);
      let nCL = W.UEFA.cl[i] + (best2.indexOf(c) >= 0 ? 1 : 0), nEL = W.UEFA.el[i]; const nECL = W.UEFA.ecl[i];
      const put = (arr, id, k) => { arr.push(id); meta[id] = i * 100 + k; };
      list.splice(0, nCL).forEach((id, k) => put(cl, id, k));
      const cw = W.CUPS[c] && S.lastCup[W.CUPS[c].id];
      if (cw && S.clubs[cw] && cl.indexOf(cw) < 0) { put(el, cw, 3); const x = list.indexOf(cw); if (x >= 0) list.splice(x, 1); nEL--; }
      list.splice(0, nEL).forEach((id, k) => put(el, id, 4 + k)); list.splice(0, nECL).forEach((id, k) => put(ecl, id, 8 + k));
    });
    // Titelverteidiger rücken auf
    const promote = (id, to, from) => { if (!id || !S.clubs[id] || to.indexOf(id) >= 0) return; from.forEach(a => { const x = a.indexOf(id); if (x >= 0) a.splice(x, 1); }); to.push(id); meta[id] = -1; };
    promote(S.eu.UCL, cl, [el, ecl]); promote(S.eu.UEL, cl, [el, ecl]); promote(S.eu.UECL, el, [ecl]);
    const trim = (arr, into) => { while (arr.length > 36) { let wi = 0; arr.forEach((id, k) => { if (meta[id] > meta[arr[wi]]) wi = k; }); const id = arr.splice(wi, 1)[0]; if (into) into.push(id); } };
    trim(cl, el); trim(el, ecl); trim(ecl, null);
    S.uefa.cur = {}; S.uefa.n = {};
    [cl, el, ecl].forEach(a => a.forEach(id => { const c = S.clubs[id].c; S.uefa.n[c] = (S.uefa.n[c] || 0) + 1; S.uefa.cur[id] = 0; }));
    cl.forEach(id => S.uefa.cur[id] = 3);
    const mk = (id, name, teams, nR, day, weeks, fin) => { if (teams.length < 24) return; const dd = weeks.map(w => sat(w) - day); C.swiss(id, name, teams, nR, dd, { direct: 8, po: 16, key: id, eu: 1, det: 2, c: 'UEFA', koDef: [{ d: [sat(28) - day, sat(29) - day], legs: 2, n: 'Play-offs' }, { d: [sat(31) - day, sat(32) - day], legs: 2, n: 'Achtelfinale' }, { d: [sat(35) - day, sat(36) - day], legs: 2, n: 'Viertelfinale' }, { d: [sat(38) - day, sat(39) - day], legs: 2, n: 'Halbfinale' }, { d: [fin], n: 'Finale' }] }); };
    mk('UCL', 'Champions League', cl, 8, 3, [6, 8, 11, 13, 16, 18, 24, 25], sat(42));
    mk('UEL', 'Europa League', el, 8, 2, [6, 8, 11, 13, 16, 18, 24, 25], sat(41) - 3);
    mk('UECL', 'Conference League', ecl, 6, 2, [8, 11, 13, 16, 18, 19], sat(42) - 3);
    if (S.eu.UCL && S.eu.UEL && S.clubs[S.eu.UCL] && S.clubs[S.eu.UEL] && S.eu.UCL !== S.eu.UEL) { const comp = C.make('USC', 'K', 'UEFA-Supercup', { c: 'UEFA', cup: 1, key: 'USC', det: 2, minor: 1 }); comp.teams = [S.eu.UCL, S.eu.UEL]; C.ko(comp, comp.teams, [{ d: [sat(1) - 3], n: 'Finale' }], 'raw'); }
  };
  M.after.push((f, comp) => {
    if (!comp.eu) return; const cur = S.uefa.cur;
    if (f.hg > f.ag) cur[f.h] = (cur[f.h] || 0) + 2; else if (f.hg < f.ag) cur[f.a] = (cur[f.a] || 0) + 2; else { cur[f.h] = (cur[f.h] || 0) + 1; cur[f.a] = (cur[f.a] || 0) + 1; }
    if (f.ko && f.w != null && f.kr > 0) cur[f.w] = (cur[f.w] || 0) + (comp.key === 'UCL' ? 1.5 : 1);
  });
  // Rekorde: höchste Siege, torreichste Spiele, Serien in der Liga (zählt mit, sobald gespielt wird)
  M.after.push((f, comp) => {
    if (comp.friendly || FS.T(f.h).virt || FS.T(f.a).virt) return; const rec = S.rec || (S.rec = { fees: [] }), y = D.p(Math.max(S.day, f.d)).y;
    const put = (key, v) => { const l = rec[key] || (rec[key] = []); if (l.length < 10 || v > l[l.length - 1][0]) { l.push([v, f.hg, f.ag, f.h, f.a, comp.n, y]); l.sort((a, b) => b[0] - a[0]); if (l.length > 10) l.pop(); } };
    put('big', Math.abs(f.hg - f.ag) * 100 + f.hg + f.ag); put('most', f.hg + f.ag);
    if (comp.lg) { const st = rec.st || (rec.st = {}); [[f.h, f.hg - f.ag], [f.a, f.ag - f.hg]].forEach(x => { const s = st[x[0]] || (st[x[0]] = [0, 0, 0, 0, 0, 0]); if (x[1] > 0) { s[0]++; s[1]++; } else if (x[1] === 0) { s[0] = 0; s[1]++; } else { s[0] = 0; s[1] = 0; } if (s[0] > s[2]) { s[2] = s[0]; s[3] = y; } if (s[1] > s[4]) { s[4] = s[1]; s[5] = y; } }); }
  });
  E.roll = function () {
    const sum = {}; Object.keys(S.uefa.cur).forEach(id => { const c = S.clubs[id]; if (!c) return; sum[c.c] = (sum[c.c] || 0) + S.uefa.cur[id]; const a = S.uefa.club[id] || (S.uefa.club[id] = []); a.push(S.uefa.cur[id]); if (a.length > 5) a.shift(); });
    Object.keys(S.uefa.club).forEach(id => { if (S.uefa.cur[id] == null) { const a = S.uefa.club[id]; a.push(0); if (a.length > 5) a.shift(); if (!a.some(Boolean)) delete S.uefa.club[id]; } });
    W.EURO.forEach(c => { const a = S.uefa.cc[c] || (S.uefa.cc[c] = []); a.push(Math.round((sum[c] || 0) / Math.max(1, S.uefa.n[c] || 1) * 100) / 100); if (a.length > 5) a.shift(); });
  };

  // ---------- Klub-WM (alle vier Jahre) ----------
  Se.clubWM = function (Ey) {
    const used = {}, out = [], add = id => { if (id && S.clubs[id] && !used[id] && (used[id] = 1)) out.push(id); };
    const winners = (key, n) => (S.hist[key] || []).slice(-4).map(h => h.w).filter(id => typeof id === 'number').slice(-n);
    const fill = (pool, n, cap) => { const per = {}; out.slice().forEach(id => { }); pool.forEach(id => { if (out.length >= n || used[id]) return; const c = S.clubs[id].c; if (cap && (per[c] || 0) >= cap) return; per[c] = (per[c] || 0) + 1; add(id); }); };
    winners('UCL', 4).forEach(add); const eur = Object.values(S.clubs).filter(c => W.EURO.indexOf(c.c) >= 0 && !c.x).map(c => c.id).sort((a, b) => E.clubCoef(b) + S.clubs[b].lvl * 0.3 - E.clubCoef(a) - S.clubs[a].lvl * 0.3); fill(eur, 12, 2);
    winners('LIB', 4).forEach(add); fill(byLvl(lgClubs('BRA1').concat(lgClubs('ARG1'), Object.values(S.clubs).filter(c => c.x === 'CONMEBOL').map(c => c.id))), 18, 4);
    [['AFCCL', ['KSA1', 'JPN1'], 'AFC', 22], ['CAFCL', [], 'CAF', 26], ['CONCL', ['MEX1', 'USA1'], 'CONCACAF', 30]].forEach(x => { winners(x[0], 2).forEach(add); let pool = Object.values(S.clubs).filter(c => c.x === x[2]).map(c => c.id); x[1].forEach(l => pool = pool.concat(lgClubs(l))); fill(byLvl(pool), x[3], 2); });
    fill(byLvl(Object.values(S.clubs).filter(c => c.x === 'OFC').map(c => c.id)), 31); fill(byLvl(lgClubs('USA1')), 32);
    fill(eur, 32);
    const t0 = D.mk(Ey, 6, 14), comp = C.groups('CWC' + Ey, 'Klub-WM ' + Ey, byLvl(out), 8, { dates: [t0, t0 + 4, t0 + 8], legs: 1, adv: 2, koDef: [14, 19, 24, 29].map(x => ({ d: [t0 + x] })), neutral: 1, key: 'CWC', yr: Ey, det: 2, c: 'FIFA', intl: 1, cwc: 1 });
    FS.news('info', 'Die Klub-WM ' + Ey + ' beginnt am ' + D.full(t0) + ' mit 32 Vereinen.', 'comp/' + comp.id, 1);
  };

  // ---------- Ende eines Vereinswettbewerbs ----------
  const squadAward = (cid, yr, text, tb) => { const c = S.clubs[cid]; if (c) c.sq.forEach(id => { const p = S.pl[id]; if (!p) return; if (text) p.aw.push([yr, text]); p.tb = (p.tb || 0) + tb; }); };
  C.onEnd.push(comp => {
    if (comp.natc || comp.w == null || typeof comp.w !== 'number' && !FS.isVirt(comp.w)) return;
    const Ey = S.year + 1, w = S.clubs[comp.w], ts = topScorer(comp), wn = FS.tn(comp.w);
    if (comp.pof) return;
    if (comp.lg) {
      hist(comp.key, { y: Ey, w: comp.w, ru: comp.ru, ts: ts });
      w.tr.push([comp.key, Ey]);
      const big = comp.tier === 1 && W.TOP5.indexOf(comp.c) >= 0;
      if (comp.tier === 1) FS.news('title', wn + ' ist ' + (W.L[comp.key].c === 'GER' ? 'Deutscher Meister' : 'Meister in ' + W.L[comp.key].n) + ' ' + FS.seasonName(S.year) + '.', 'comp/' + comp.id, big ? 1 : 0);
      squadAward(comp.w, Ey, comp.tier === 1 ? 'Meister ' + W.L[comp.key].n : null, big ? 5 : comp.tier === 1 ? 2 : 0);
      if (ts && comp.tier <= 2) { const p = S.pl[ts[2]]; if (p) { if (comp.tier === 1) p.aw.push([Ey, 'Torschützenkönig ' + W.L[comp.key].n]); if (big) p.tb = (p.tb || 0) + 3; } }
      return;
    }
    if (comp.cwc) { hist('CWC', { y: comp.yr, w: comp.w, ru: comp.ru, ts: ts }); w.tr.push(['CWC', comp.yr]); squadAward(comp.w, comp.yr, 'Klub-Weltmeister', 4); FS.news('title', wn + ' gewinnt die Klub-WM ' + comp.yr + '.', 'comp/' + comp.id, 1); return; }
    if (!comp.key) return;
    hist(comp.key, { y: Ey, w: comp.w, ru: comp.ru, ts: ts });
    if (w) w.tr.push([comp.key, Ey]);
    const fin = comp.ko && S.fx[comp.ko.rounds[comp.ko.rounds.length - 1].ties[0].f1], sc = fin ? ' (' + M.scoreFor(fin, comp.w) + ' gegen ' + FS.tn(comp.ru) + ')' : '';
    if (comp.eu) { S.eu[comp.key] = comp.w; squadAward(comp.w, Ey, comp.n + '-Sieger', comp.key === 'UCL' ? 10 : comp.key === 'UEL' ? 4 : 2); if (w) w.prize = (w.prize || 0) + (comp.key === 'UCL' ? 25 : 8); FS.news('title', wn + ' gewinnt die ' + comp.n + sc + '.', 'comp/' + comp.id, 1); }
    else if (comp.wc) { squadAward(comp.w, Ey, comp.n + '-Sieger', 3); FS.news('title', wn + ' gewinnt die ' + comp.n + sc + '.', 'comp/' + comp.id); }
    else if (comp.cup) { if (!comp.minor) { S.lastCup[comp.key] = comp.w; squadAward(comp.w, Ey, comp.n + '-Sieger', 2); } FS.news('title', wn + ' gewinnt ' + (/^(DFB|FA|Liga)/.test(comp.n) ? 'den ' : /^(UEFA|Super|Community)/.test(comp.n) ? 'den ' : 'die ') + comp.n + sc + '.', 'comp/' + comp.id, comp.minor ? 0 : 1); }
  });

  // ---------- Relegation und Aufstiegsspiele ----------
  Se.playoffs = function () {
    const Y = S.year, base = Math.max(S.day + 3, D.sat(41, Y) + 3);
    W.PYR.forEach((r, i) => {
      if (S.po[i]) return; const hi = S.comps[r.hi], los = r.lo.map(l => S.comps[l]);
      if (!hi || !hi.st || los.some(l => !l || !l.st)) return; S.po[i] = 1;
      const tb = c => C.table(c).map(x => x.t), c0 = W.L[r.hi].c;
      if (r.rel) { const a = tb(hi)[r.rel[0] - 1], b = tb(los[0])[r.rel[1] - 1]; const comp = C.make('PO' + i, 'K', 'Relegation ' + W.L[r.hi].n, { c: c0, pof: 1, det: 1, cup: 0, tier: W.L[r.hi].tier }); comp.teams = [a, b]; C.ko(comp, [a, b], [{ d: [base, base + 4], legs: 2, n: 'Relegation' }], 'raw'); }
      const po4 = (id, name, teams) => { const comp = C.make(id, 'K', name, { c: c0, pof: 1, det: 1, tier: W.L[r.hi].tier }); comp.teams = teams; C.ko(comp, teams, [{ d: [base, base + 3], legs: 2, n: 'Halbfinale' }, { d: [base + 8], n: 'Finale' }], 'seed'); };
      if (r.po) los.forEach(l => po4('PO' + i + l.id, 'Aufstiegs-Play-off ' + l.n, r.po.map(p => tb(l)[p - 1])));
      if (r.poAll) { const sec = los.map(l => C.table(l)[1]), th = los.map(l => C.table(l)[2]).sort((x, y) => y.pts - x.pts); po4('PO' + i + 'X', 'Aufstiegs-Play-off Serie C', sec.sort((x, y) => y.pts - x.pts).map(x => x.t).concat([th[0].t])); }
    });
  };
  // setzt Auf- und Abstieg um; gibt Text-Meldungen zurück
  function moves() {
    W.PYR.forEach((r, i) => {
      const hi = S.comps[r.hi]; if (!hi) return; const los = r.lo.map(l => S.comps[l]).filter(Boolean); if (!los.length) return;
      const ht = C.table(hi).map(x => x.t), size = {}; los.forEach(l => size[l.id] = l.teams.length);
      let down = ht.slice(ht.length - r.down), up = [];
      los.forEach(l => { const t = C.table(l).map(x => x.t); up = up.concat(t.slice(0, r.up).map(id => [id, l.id])); const p = S.comps['PO' + i + l.id]; if (p && p.w != null) up.push([p.w, l.id]); });
      const px = S.comps['PO' + i + 'X']; if (px && px.w != null) up.push([px.w, S.clubs[px.w].lg]);
      const rel = S.comps['PO' + i]; if (rel && rel.w != null && S.clubs[rel.w].lg !== r.hi) { up.push([rel.w, S.clubs[rel.w].lg]); down.push(rel.ru); }
      up.forEach(u => { S.clubs[u[0]].lg = r.hi; S.clubs[u[0]].mv = 1; size[u[1]]--; });
      const want = {}; los.forEach(l => want[l.id] = l.teams.length);
      R.shuffle(down).forEach(id => { const tgt = los.map(l => l.id).sort((a, b) => (size[a] - want[a]) - (size[b] - want[b]))[0]; S.clubs[id].lg = tgt; S.clubs[id].mv = -1; size[tgt]++; });
      if (Se._mv) Se._mv.push([r.hi, up.map(u => u[0]), down.slice()]);
      if (W.L[r.hi].tier === 1) FS.news('info', 'Aufsteiger in die ' + W.L[r.hi].n + ': ' + up.map(u => S.clubs[u[0]].n).join(', ') + '. Absteiger: ' + down.map(id => S.clubs[id].n).join(', ') + '.', 'comp/' + r.hi);
    });
  }

  const U_prio = c => c.natc ? (c.big ? 100 : c.key && !c.nlg ? 86 : 60) : c.cwc ? 97 : c.key === 'UCL' ? 95 : c.key === 'UEL' ? 80 : c.key === 'UECL' ? 76 : c.cup ? 70 - Math.max(0, W.TOP5.indexOf(c.c)) - (W.TOP5.indexOf(c.c) < 0 ? 9 : 0) : c.wc ? 45 : 30;

  // ---------- Auszeichnungen ----------
  function awards(Ey) {
    const list = [];
    for (const id in S.pl) {
      const p = S.pl[id]; if (p.ret || p.s[4] < 15 || !p.cl) continue; const c = S.clubs[p.cl]; if (!c) continue;
      const lf = Se.lf(c.lg), avg = p.s[3] / p.s[4] / 10, gw = [0, 1.6, 1, 0.8][p.pos];
      let sc = ((avg - 6.3) * 24 + p.s[1] * gw + p.s[2] * 0.6 + (p.pos === 0 ? (avg - 6.3) * 14 : 0)) * (lf >= 1 ? 1 : Math.pow(lf, 2.4)) + (p.r - 80) * 1.3 + (p.tb || 0) + p.t[1] * 0.6 + (p.t[0] ? (p.t[2] / p.t[0] / 10 - 6.3) * 4 : 0);
      list.push([sc, p, c]);
    }
    list.sort((a, b) => b[0] - a[0]); if (!list.length) return;
    const info = x => [x[1].n, x[2].n, x[1].id, x[1].nat, x[1].s[1], x[1].s[2]];
    const b = list[0]; b[1].aw.push([Ey, 'Ballon d’Or']);
    hist('BDO', { y: Ey, p: list.slice(0, 10).map(info) });
    FS.news('aw', b[1].n + ' (' + b[2].n + ') gewinnt den Ballon d’Or ' + Ey + ' vor ' + (list[1] ? list[1][1].n : '–') + ' und ' + (list[2] ? list[2][1].n : '–') + '.', 'player/' + b[1].id, 1);
    const yb = list.filter(x => Ey - x[1].by <= 21)[0]; if (yb) { yb[1].aw.push([Ey, 'Golden Boy']); hist('GB', { y: Ey, p: [info(yb)] }); }
    const xi = []; [[0, 1], [1, 4], [2, 3], [3, 3]].forEach(q => list.filter(x => x[1].pos === q[0]).slice(0, q[1]).forEach(x => { xi.push(info(x)); x[1].aw.push([Ey, 'Weltauswahl des Jahres']); }));
    hist('XI', { y: Ey, p: xi });
    // Torjäger des Jahres über alle ersten Ligen
    const gs = list.map(x => [x[1].s[1] * (0.5 + Se.lf(x[2].lg) * 0.5), x]).sort((a, b) => b[0] - a[0])[0]; if (gs && gs[1][1].s[1] > 0) { gs[1][1].aw.push([Ey, 'Goldener Schuh']); hist('GS', { y: Ey, p: [info(gs[1])] }); }
  }

  // ---------- Jahreswechsel ----------
  Se.end = function () {
    const Y = S.year, Ey = Y + 1;
    // 1. Abschlusstabellen merken
    const pos = {}, nIn = {};
    Object.keys(W.L).forEach(lg => { const c = S.comps[lg]; if (!c) return; const t = C.table(c).map(x => x.t); S.last[lg] = t; t.forEach((id, i) => { pos[id] = i + 1; nIn[id] = t.length; }); });
    awards(Ey);
    // 2. Vereine: Bilanz, Ansehen, Geld
    const expRank = {}; Object.keys(W.L).forEach(lg => { const c = S.comps[lg]; if (!c) return; c.teams.slice().sort((a, b) => S.clubs[b].rep - S.clubs[a].rep).forEach((id, i) => expRank[id] = i + 1); });
    const euR = {}; ['UCL', 'UEL', 'UECL'].forEach(k => { const c = S.comps[k]; if (c) c.teams.forEach(id => euR[id] = [k, C.reached(c, id)]); });
    const cupR = {}; Object.values(W.CUPS).forEach(k => { const c = S.comps[k.id]; if (c) c.teams.forEach(id => { if (typeof id === 'number') cupR[id] = C.reached(c, id); }); });
    if (FS.Career && S.car) { try { FS.Career.seasonEnd(Y, pos, cupR, euR); } catch (e) { console.error(e); } }
    // Saisonrückblick festhalten (bevor alles für die neue Saison zurückgesetzt wird)
    const t0 = D.mk(Y, 7, 20), rv = { y: Y, lg: {}, cups: [], sur: [], dis: [], mv: [], ret: [], aw: {} };
    Object.keys(W.L).forEach(lg => { const c = S.comps[lg]; if (!c) return; const t = C.table(c), h = (S.hist[lg] || []).slice(-1)[0]; if (t[0]) rv.lg[lg] = [t[0].t, t[0].pts, t[1] ? t[1].t : null, t[1] ? t[1].pts : 0, h && h.y === Ey && h.ts ? h.ts : null]; });
    S.corder.forEach(id => { const c = S.comps[id]; if (!c || c.lg || c.pof || c.qkey || c.friendly || c.minor || !c.st || c.w == null || c.end < t0) return; const f = c.ko && c.ko.rounds.length ? S.fx[c.ko.rounds[c.ko.rounds.length - 1].ties[0].f1] : null; rv.cups.push([c.n, c.w, c.ru, c.key || c.id, f ? M.scoreFor(f, c.w) : '', U_prio(c)]); });
    rv.cups.sort((a, b) => b[5] - a[5]);
    const dl = []; Object.keys(W.L).forEach(lg => { if (W.L[lg].tier !== 1 || !S.comps[lg]) return; S.comps[lg].teams.forEach(id => { if (pos[id]) dl.push([id, expRank[id], pos[id], (expRank[id] - pos[id]) / nIn[id] * (W.TOP5.indexOf(W.L[lg].c) >= 0 ? 1.5 : 1)]); }); });
    dl.sort((a, b) => b[3] - a[3]); rv.sur = dl.slice(0, 5).map(x => x.slice(0, 3)); rv.dis = dl.slice(-5).reverse().map(x => x.slice(0, 3));
    ['BDO', 'GS', 'GB', 'XI'].forEach(k => { const h = (S.hist[k] || []).slice(-1)[0]; if (h && h.y === Ey) rv.aw[k] = k === 'BDO' ? h.p.slice(0, 3) : h.p; });
    const tt = S.tm.filter(t => t[0] >= t0 && t[5] > 0).sort((a, b) => b[5] - a[5]).slice(0, 5); rv.tr = tt.map(t => [t[2], t[3], t[4], t[5], t[1]]);
    if (S.fav && S.clubs[S.fav] && pos[S.fav]) rv.fav = [S.fav, S.clubs[S.fav].lg, pos[S.fav], expRank[S.fav], cupR[S.fav] || '', euR[S.fav] ? euR[S.fav][0] + ': ' + euR[S.fav][1] : ''];
    Object.values(S.clubs).forEach(c => {
      const p = pos[c.id], n = nIn[c.id]; let rep = c.rep;
      if (p) {
        c.hist.push([Y, c.lg, p, cupR[c.id] || '', euR[c.id] ? euR[c.id][0] + ': ' + euR[c.id][1] : '']); if (c.hist.length > 60) c.hist.shift();
        rep += (expRank[c.id] - p) / n * 3.2;
        const tier = W.L[c.lg].tier; if (p === 1 && tier === 1) rep += 1.2;
        // Trainer: bei klarer Enttäuschung muss er gehen
        const miss = (p - expRank[c.id]) / n;
        if (Se.coachEnd) Se.coachEnd(c, miss, p); else if (c.coach && !(S.car && S.car.mode === 'coach' && S.car.club === c.id) && (miss > 0.3 && R.rnd() < 0.7 || miss > 0.15 && R.rnd() < 0.25 || R.rnd() < 0.04)) { const old = c.coach; if (old.r > 55) S.coaches.push({ n: old.n, r: Math.max(45, old.r - 1), y: 0 }); c.coach = G.coach(c.lvl, c.c); if (c.rep >= 80 || c.id === S.fav) FS.news('coach', c.n + ' trennt sich von Trainer ' + old.n + '. Neuer Trainer: ' + c.coach.n + '.', 'club/' + c.id); }
        else if (c.coach) c.coach.r = FS.clamp(c.coach.r + (miss < -0.15 ? 1 : miss > 0.2 ? -1 : 0), 40, 95);
      }
      const eu = euR[c.id]; if (eu) { const st = eu[1], bonus = { 'Sieger': 2.2, 'Finale': 1.5, 'Halbfinale': 1.1, 'Viertelfinale': 0.7, 'Achtelfinale': 0.4 }[st] || 0; rep += bonus * (eu[0] === 'UCL' ? 1 : eu[0] === 'UEL' ? 0.5 : 0.3); c.prize = (c.prize || 0) + (eu[0] === 'UCL' ? 22 : eu[0] === 'UEL' ? 8 : 4) + bonus * (eu[0] === 'UCL' ? 22 : 7); }
      rep += (c.lvl - rep) * 0.22;
      if (c.lg === 'ENG1' && rep < 90) rep += 0.45; // das viele Fernsehgeld hält die Premier League oben
      c.rep = FS.clamp(Math.round(rep * 10) / 10, 40, 97);
      c.fl = ''; c.fm = 0; c.mv = 0;
    });
    // 3. Auf- und Abstieg
    Se._mv = []; moves(); rv.mv = Se._mv;
    Object.values(S.clubs).forEach(c => {
      if (c.mv > 0) c.rep = Math.min(97, c.rep + 1); else if (c.mv < 0) c.rep = Math.max(40, c.rep - 1.5);
      const inc = FS.budget(c.rep) * MONEY(c.lg) + (c.prize || 0); c.prize = 0;
      c.bud = Math.min(c.bud * 0.6 + inc, inc * 2.5 + 30); /* nicht ausgegebenes Geld bleibt nur zum Teil – sonst werden die Kassen über die Jahre immer voller */
      c.yth = FS.clamp(c.yth + R.gauss() * 1.5 + (c.rep - 8 - c.yth) * 0.05, 30, 95);
      const big = W.L[c.lg] && W.L[c.lg].tier <= 2;
      if (big && R.rnd() < 0.012) { const add = R.int(80, 240); c.bud += add; c.rep = Math.min(97, c.rep + 3); c.inv = Ey; FS.news('info', 'Ein Investor steigt bei ' + c.n + ' ein und stellt ' + add + ' Mio. € für Transfers bereit.', 'club/' + c.id, c.rep > 72 ? 1 : 0); }
      else if (big && R.rnd() < 0.01) { c.bud = 0; c.rep = Math.max(40, c.rep - 2.5); c.crisis = 1; FS.news('info', c.n + ' steckt in Geldnot und muss Spieler verkaufen.', 'club/' + c.id); } else c.crisis = 0;
    });
    E.roll();
    // 4. Spieler: Bilanz sichern, Entwicklung, Karriereende, Verträge
    const natLvl = {}; Object.keys(S.nats).forEach(k => natLvl[k] = S.nats[k].yth);
    for (const id in S.pl) {
      const p = S.pl[id]; if (p.ret) continue;
      const s = FS.cs(p); if (s[0] > 0) { p.car.push([Y, p.cl, s[0], s[1], s[2], s[4] ? Math.round(s[3] / s[4]) : 0]); }
      if (p.loan) FS.Transfer.loanReturn(p);
      const age = Ey - p.by;
      G.develop(p, age);
      p.s = [0, 0, 0, 0, 0, 0, 0]; if (p.s0) delete p.s0; p.t = [0, 0, 0]; p.tb = 0; p.sus = 0;
      const c = p.cl ? S.clubs[p.cl] : null;
      if (G.retires(p, age)) {
        if (p.pk >= 84) rv.ret.push([p.n, age, p.pk, p.id, p.nat]);
        if (c) { const x = c.sq.indexOf(p.id); if (x >= 0) c.sq.splice(x, 1); }
        if (p.pk >= 87) FS.news('info', p.n + ' beendet mit ' + age + ' Jahren seine Karriere.', 'player/' + p.id, p.pk >= 90 ? 1 : 0);
        if (p.pk >= 78 && R.rnd() < 0.22) S.coaches.push({ n: p.n, r: FS.clamp(Math.round(52 + (p.pk - 75) * 0.8 + R.gauss() * 6), 45, 88), y: 0, ex: [p.id, Math.round(p.pk)], by: p.by, st: 1, yt: 1 }); /* ex: war früher Spieler */
        if (G.notable(p) || (S.car && S.car.pid === p.id)) { p.ret = Ey; p.lc = p.cl; p.cl = 0; } else delete S.pl[id];
        continue;
      }
      if (c && p.con <= Ey) {
        const keep = p.r >= c.lvl - 9 || (age <= 23 && p.pot >= c.lvl - 3) || (G.KEEPSQ && age <= 33 && c.sq.length <= G.KEEPSQ && p.r >= c.lvl - 14); /* kleiner Kader: der Verein behält auch schwächere, erfahrene Spieler */
        const own = S.car && S.car.pid === p.id;
        if (own && keep && !p.want) { p.con = Ey + 2; S.car.note = 'Dein Vertrag bei ' + c.n + ' wurde um zwei Jahre verlängert.'; FS.news('tr', p.n + ' bleibt bei ' + c.n + ': Der Vertrag wurde bis ' + (Ey + 2) + ' verlängert. Wenn du weg willst, äußere einen Wechselwunsch.', 'career', 1); } /* Karriere: ohne Wechselwunsch verlängert der Verein von allein – sonst stünde dein Spieler plötzlich ohne Verein da */
        else if (keep && !own && p.nr !== Ey && R.rnd() < 0.92) p.con = Ey + R.int(1, 4);
        else { const x = c.sq.indexOf(p.id); if (x >= 0) c.sq.splice(x, 1); p.cl = 0; p.free = Ey; if (p.r >= 84) FS.news('tr', p.n + ' verlässt ' + c.n + ' ablösefrei – sein Vertrag läuft aus.', 'player/' + p.id); }
      } else if (!c) {
        const nl = natLvl[p.nat] || 60;
        if (S.car && S.car.pid === p.id) { /* der eigene Spieler bleibt immer in der Datenbank */ } else if ((age >= 24 && p.r < nl - 13 && R.rnd() < 0.5) || (age >= 30 && p.r < 60) || (p.free && Ey - p.free >= 2 && p.r < nl - 6)) { delete S.pl[id]; continue; }
      }
    }
    if (S.coaches.length > 120) S.coaches.splice(0, S.coaches.length - 120);
    // 5. Nachwuchs und Kaderpflege
    Object.values(S.clubs).forEach(c => { const yl = G.youth(c); if (S.car && FS.Career && FS.Career.youthIn) FS.Career.youthIn(c, yl); });
    FS.Transfer.pools(); Object.values(S.clubs).forEach(c => FS.Transfer.tidy(c));
    FS.Nat.newYear();
    // 6. alte Wettbewerbe entfernen
    S.corder.slice().forEach(id => { const c = S.comps[id]; if (!c) return; if (!c.intl) C.drop(id); else if (c.friendly || (c.st && c.end < S.day - 330)) C.drop(id); });
    Object.keys(S.days).forEach(d => { if (+d < S.day - 400 && !S.days[d].length) delete S.days[d]; });
    Object.keys(S.qual).forEach(k => { if (+k.slice(-4) < Ey) delete S.qual[k]; });
    S.tm = S.tm.filter(t => t[0] > S.day - 400);
    rv.ret.sort((a, b) => b[2] - a[2]); rv.ret = rv.ret.slice(0, 12);
    (S.review || (S.review = [])).push(rv); if (S.review.length > 40) S.review.shift();
    S.year = Ey;
    Se.refresh();
    Se.build();
    if (FS.Career && S.car && FS.Career.seasonStart) FS.Career.seasonStart();
  };
  Se.refresh = function () { Object.values(S.clubs).forEach(c => { c.lvl = Math.round(M.level(c.id) * 10) / 10; }); };

  // ---------- Trainerentlassungen während der Saison ----------
  Se.sackings = function () {
    Object.keys(W.L).forEach(lg => {
      const comp = S.comps[lg]; if (!comp || comp.st || W.L[lg].tier > 2) return; const tb = C.table(comp); if (!tb[0] || tb[0].p < 9) return;
      const exp = {}; comp.teams.slice().sort((a, b) => S.clubs[b].rep - S.clubs[a].rep).forEach((id, i) => exp[id] = i + 1);
      tb.forEach(r => {
        const c = S.clubs[r.t]; if (!c || !c.coach || c.coach.mid === S.year || (S.car && S.car.mode === 'coach' && S.car.club === c.id)) return;
        const miss = (r.pos - exp[r.t]) / tb.length, bad = (c.fl || '').split('N').length - 1 >= 4;
        if (!((miss > 0.35 && R.rnd() < 0.16) || (miss > 0.2 && bad && R.rnd() < 0.18) || (r.pos > tb.length - 3 && exp[r.t] < tb.length - 5 && R.rnd() < 0.15))) return;
        const old = c.coach; c.coach = G.coach(c.lvl, c.c); c.coach.mid = S.year; if (old.r > 55) S.coaches.push({ n: old.n, r: Math.max(45, old.r - 2), y: 0 }); c.fm = Math.max(c.fm || 0, 0) + 2; // neuer Trainer, neuer Schwung
        if (c.rep >= 74 || c.id === S.fav) FS.news('coach', c.n + ' entlässt Trainer ' + old.n + ' nach Platz ' + r.pos + '. Neuer Trainer: ' + c.coach.n + '.', 'club/' + c.id, c.rep >= 84 || c.id === S.fav ? 1 : 0);
      });
    });
  };

  // ---------- ein Tag ----------
  const Sim = FS.Sim = {};
  Sim.day = function () {
    S.day++;
    if (S.day >= S.roll) Se.end();
    const p = D.p(S.day), Ey = S.year + 1;
    if (p.m === 5 && p.d === 25) { FS.Nat.summer(Ey); if (Ey % 4 === 1) Se.clubWM(Ey); }
    if (p.d === 1 || p.d === 15) { Se.refresh(); if (p.m >= 10 || p.m <= 4) Se.sackings(); }
    const list = S.days[S.day]; let played = 0;
    if (list && list.length) {
      const touched = {};
      list.slice().forEach(id => { const f = S.fx[id]; if (!f || f.done) return; M.play(f); touched[f.c] = 1; played++; });
      Object.keys(touched).forEach(cid => { const c = S.comps[cid]; if (c) C.advance(c); });
      Se.playoffs();
    }
    FS.Transfer.day(p);
    if (FS.Career && S.car) FS.Career.day(p);
    return played;
  };
  // ---------- einzelne Spiele oder ganze Wettbewerbe vorziehen (der Rest der Welt bleibt am heutigen Tag) ----------
  const openOf = comp => comp.fx.map(id => S.fx[id]).filter(f => f && !f.done).sort((x, y) => x.d - y.d || x.id - y.id);
  Sim.open = openOf;
  Sim.playFx = function (fid, force, me) {
    const f = S.fx[fid]; if (!f || f.done) return 0; const comp = S.comps[f.c]; if (!comp) return 0; let n = 0;
    if (!me && !force && FS.Career && FS.Career.mine(f)) return 0; // Karriere: das eigene Spiel spielt man selbst
    const one = (g, F) => { M.now = Math.max(S.day, g.d); M.force = F || null; try { M.play(g); } finally { M.now = 0; M.force = null; } n++; C.advance(comp); };
    if (f.leg === 2 && comp.ko) { const rd = comp.ko.rounds[f.kr], t = rd && rd.ties.filter(x => x.f2 === f.id)[0], f1 = t && S.fx[t.f1]; if (f1 && !f1.done) one(f1); } // erst das Hinspiel
    M.keep = 1; try { one(f, force); } finally { M.keep = 0; } Se.playoffs(); return n;
  };
  // nächster Spieltag bzw. nächste Runde eines Wettbewerbs
  Sim.round = function (comp) {
    const open = openOf(comp), e = open[0]; if (!e) return 0; let n = 0;
    const set = e.kr != null ? open.filter(f => f.kr === e.kr && (f.leg || 1) === (e.leg || 1)) : e.r ? open.filter(f => f.kr == null && f.r === e.r) : open.filter(f => f.d === e.d);
    set.forEach(f => { n += Sim.playFx(f.id); }); return n;
  };
  // welche Spiele gehören zum nächsten Spieltag / zur nächsten Runde?
  Sim.roundSet = function (comp) { const open = openOf(comp), e = open[0]; if (!e) return []; return e.kr != null ? open.filter(f => f.kr === e.kr && (f.leg || 1) === (e.leg || 1)) : e.r ? open.filter(f => f.kr == null && f.r === e.r) : open.filter(f => f.d === e.d); };
  // Auslosung ändern: welche Teams lassen sich noch tauschen? (Gruppen vor dem ersten Spiel, K.-o.-Runde: Paarungen ohne gespieltes Spiel)
  Sim.swappable = function (comp) {
    if (!comp || comp.st) return null;
    if (comp.k === 'G' && comp.stage === 'grp' && comp.groups && !comp.fx.some(id => S.fx[id] && S.fx[id].done)) return { kind: 'grp', teams: comp.groups.reduce((a, g) => a.concat(g), []) };
    if (comp.stage === 'ko' && comp.ko && comp.ko.cur >= 0) { const rd = comp.ko.rounds[comp.ko.cur], ts = []; rd.ties.forEach(t => { if (t.w == null && !(S.fx[t.f1] || {}).done) ts.push(t.a, t.b); }); if (ts.length >= 4) return { kind: 'ko', teams: ts, n: rd.n }; }
    return null;
  };
  Sim.swap = function (comp, a, b) {
    const sw = Sim.swappable(comp); if (!sw || a === b || sw.teams.indexOf(a) < 0 || sw.teams.indexOf(b) < 0) return false; const x = t => t === a ? b : t === b ? a : t;
    if (sw.kind === 'grp') { const ga = comp.groups.findIndex(g => g.indexOf(a) >= 0), gb = comp.groups.findIndex(g => g.indexOf(b) >= 0); if (ga === gb) return false; comp.groups = comp.groups.map(g => g.map(x)); comp.fx.forEach(id => { const f = S.fx[id]; if (f && !f.done && f.kr == null) { f.h = x(f.h); f.a = x(f.a); } }); }
    else { const rd = comp.ko.rounds[comp.ko.cur], ta = rd.ties.filter(t => t.a === a || t.b === a)[0], tb = rd.ties.filter(t => t.a === b || t.b === b)[0]; if (!ta || !tb || ta === tb) return false; [ta, tb].forEach(t => { t.a = x(t.a); t.b = x(t.b); [t.f1, t.f2].forEach(id => { const f = S.fx[id]; if (f) { f.h = x(f.h); f.a = x(f.a); } }); }); }
    delete C._tc[comp.id]; return true;
  };
  // alle restlichen Spiele eines Wettbewerbs bis zum Sieger
  Sim.comp = function (comp) { let n = 0; for (let i = 0; i < 600 && !comp.st; i++) { const k = Sim.round(comp); if (!k) break; n += k; } return n; };

  // alle Wettbewerbe eines Landes (Ligen, Pokal, Relegation) bis zum Ende spielen
  Sim.countryComps = k => Object.values(S.comps).filter(c => k === '@nat' ? c.natc : k === '@uefa' ? c.c === 'UEFA' && !c.natc : k === '@welt' ? (c.wc || c.cwc) && !c.natc : c.c === k && !c.natc);
  Sim.country = function (k) { let n = 0; for (let i = 0; i < 12; i++) { let m = 0; Sim.countryComps(k).filter(c => !c.st).forEach(c => { m += Sim.comp(c); }); Se.playoffs(); n += m; if (!m) break; } return n; };

  Sim.nextMatchDay = function (from) { let d = from == null ? S.day + 1 : from; for (let i = 0; i < 400; i++, d++) { const l = S.days[d]; if (l && l.some(id => S.fx[id] && !S.fx[id].done)) return d; } return S.day + 1; };

  // ---------- neues Spiel aus den Stammdaten ----------
  FS.newGame = function (seed) {
    if (seed != null) R.seed(seed);
    const DB = FS.DB, s = { v: FS.VERSION, year: DB.year, day: D.mk(DB.year, 7, 20), clubs: {}, pl: {}, pid: 0, comps: {}, corder: [], fx: {}, fid: 0, days: {}, news: [], hist: {}, virt: {}, coaches: [], tm: [], rec: { fees: [] }, fav: null, uefa: { cc: {}, club: {}, cur: {}, n: {} }, last: {}, lastCup: {}, eu: {}, po: {}, nats: {}, hosts: {}, qual: {}, nl: {} };
    FS.setState(s);
    DB.clubs.forEach(a => {
      const rep = a[5];
      s.clubs[a[0]] = { id: a[0], n: a[1], sn: a[2], c: a[3], lg: a[4], rep: rep, lvl: rep, bud: Math.round(FS.budget(rep) * MONEY(a[4]) * 1.5), col: [a[6], a[7]], sta: a[8], cap: a[9], coach: { n: a[10] || '', r: FS.clamp(Math.round(rep - 2 + R.gauss() * 4), 48, 93), y: DB.year }, yth: FS.clamp(Math.round(rep - 8 + R.gauss() * 6), 32, 92), sq: [], tr: [], hist: [], fnd: a[13] || 0, x: a[14] || '' };
    });
    DB.players.forEach(a => { const p = G.player({ n: a[1], nat: a[2], pos: a[3], by: a[4], r: a[5], pot: a[6], cl: a[0], con: DB.year + 1 + (FS.hash(a[1]) % 4) }); p.j = DB.year - 1; });
    Object.values(s.clubs).forEach(c => { if (!c.coach.n) c.coach.n = G.name(c.c); });
    // Vorjahrestabellen (für Europapokal und Supercup der ersten Saison)
    const lt = {}; DB.clubs.forEach(a => { (lt[a[4]] || (lt[a[4]] = [])).push(a); });
    Object.keys(lt).forEach(lg => { s.last[lg] = lt[lg].slice().sort((x, y) => (x[11] || 9) - (y[11] || 9) || (x[12] || 99) - (y[12] || 99) || y[5] - x[5]).map(a => a[0]); });
    W.EURO.forEach(c => { const v = W.UEFA.start[c] || 5; s.uefa.cc[c] = [v, v, v, v, v]; });
    Object.values(s.clubs).forEach(c => { if (W.EURO.indexOf(c.c) >= 0 && c.rep >= 72) s.uefa.club[c.id] = [1, 1, 1, 1, 1].map(() => Math.round((c.rep - 68) * 0.9)); });
    Object.keys(W.AMATEUR).forEach(c => { const have = {}; Object.values(s.clubs).forEach(k => have[k.n] = 1); W.AMATEUR[c].filter(n => !have[n]).forEach((n, i) => { s.virt['v:' + c + ':' + i] = { n: n, c: c, r: R.int(50, 58) }; }); });
    FS.Transfer.pools(); Object.values(s.clubs).forEach(c => FS.Transfer.tidy(c, 1));
    Se.refresh();
    FS.Nat.init();
    // geschätzte Länderspiele und -tore der heutigen Nationalspieler
    Object.keys(s.nats).forEach(code => FS.Nat.squad(code).forEach((p, i) => {
      const age = DB.year - p.by, h = FS.hash(p.n + 'caps') % 100 / 100; if (age < 20) return;
      p.i[0] = Math.max(0, Math.round((age - 19.5) * (i < 14 ? 7.5 : 4) * (0.55 + h * 0.7) * FS.clamp((p.r - 76) / 9, 0.12, 1)));
      p.i[1] = Math.round(p.i[0] * [0, 0.03, 0.11, 0.36][p.pos] * (0.6 + (FS.hash(p.n + 'ig') % 100) / 110) * Math.max(0.4, (p.r - 60) / 25));
    }));
    Se.build();
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
