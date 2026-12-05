/* Fußball-Welt-Simulator – Nationalmannschaften: Kader, Weltrangliste, Qualifikationen, Turniere */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, D = FS.D, C = FS.Comp, W = FS.W; let S = null; FS._subs.push(s => { S = s; N._by = null; });
  const N = FS.Nat = {}; N._by = null; N._byDay = -1;

  N.index = function () {
    if (N._by && N._byDay === S.day) return N._by;
    const by = {}; for (const id in S.pl) { const p = S.pl[id]; if (p.ret) continue; (by[p.nat] || (by[p.nat] = [])).push(p); }
    N._by = by; N._byDay = S.day; return by;
  };
  N.players = code => N.index()[code] || [];
  N.select = function (code) {
    const n = S.nats[code], Q = [3, 8, 7, 5], by = [[], [], [], []], y = D.p(S.day).y;
    N.players(code).forEach(p => { if (p.inj > S.day + 4 || y - p.by < 16 || p.nq) return; /* p.nq: aus dem Nationalteam zurückgetreten */ by[p.pos].push(p); });
    const sq = [], rest = [];
    for (let k = 0; k < 4; k++) { by[k].sort((a, b) => (b.r + Math.min(b.i[0], 40) * 0.02) - (a.r + Math.min(a.i[0], 40) * 0.02)); by[k].forEach((p, i) => (i < Q[k] ? sq : rest).push(p)); }
    rest.sort((a, b) => b.r - a.r); rest.slice(0, 3).forEach(p => { if (p.pos > 0) sq.push(p); });
    n.sq = sq.map(p => p.id); n.sqD = S.day;
    n.lvl = Math.round(FS.Match.level(code) * 10) / 10;
  };
  N.squad = function (code) {
    const n = S.nats[code]; if (!n) return [];
    if (!n.sq || S.day - n.sqD > 25) N.select(code);
    const out = []; for (let i = 0; i < n.sq.length; i++) { const p = S.pl[n.sq[i]]; if (p && !p.ret) out.push(p); } return out;
  };
  N.ranking = () => Object.keys(S.nats).sort((a, b) => S.nats[b].elo - S.nats[a].elo);
  N.rank = code => N.ranking().indexOf(code) + 1;
  const byElo = list => list.slice().sort((a, b) => S.nats[b].elo - S.nats[a].elo);

  // Weltrangliste nach jedem Länderspiel anpassen
  FS.Match.after.push((f, comp) => {
    if (!FS.isNat(f.h)) return; const a = S.nats[f.h], b = S.nats[f.a]; if (!a || !b) return;
    const k = comp.kf || 20, gd = Math.abs(f.hg - f.ag), gm = gd <= 1 ? 1 : gd === 2 ? 1.5 : 1.75 + (gd - 3) / 8;
    const ex = 1 / (1 + Math.pow(10, -((a.elo - b.elo) + (f.n ? 0 : 70)) / 400)), res = f.pk ? 0.5 : f.hg > f.ag ? 1 : f.hg < f.ag ? 0 : 0.5;
    const d = k * gm * (res - ex); a.elo += d; b.elo -= d;
  });

  // ---------- Termine ----------
  N.windows = Y => ({ aut: [4, 9, 14].reduce((o, w) => o.concat([D.sat(w, Y) - 2, D.sat(w, Y) + 1]), []), mar: [D.sat(33, Y) - 2, D.sat(33, Y) + 1], jun: [D.mk(Y + 1, 6, 4), D.mk(Y + 1, 6, 8)] });
  N.host = function (key, year) {
    const k = key + year; if (S.hosts[k]) return S.hosts[k];
    let h = (W.HOSTS[key] || {})[year];
    if (!h) {
      const cf = { EM: 'UEFA', COPA: 'CONMEBOL', AFCON: 'CAF', ASIA: 'AFC', GOLD: 'CONCACAF' }[key];
      const pool = byElo(cf ? W.byConf(cf) : W.list.filter(c => !W.BANNED[c])).slice(0, key === 'WM' ? 28 : 14);
      const recent = {}; Object.keys(S.hosts).forEach(x => { if (x.indexOf(key) === 0) S.hosts[x].forEach(c => recent[c] = 1); });
      const ok = pool.filter(c => !recent[c]); h = [R.pick(ok.length ? ok : pool)];
    }
    S.hosts[k] = h; return h;
  };

  // Qualifikation in Gruppen; slots = wie viele Teams sich qualifizieren
  function quali(id, name, key, teams, slots, dates, o) {
    if (!teams.length || slots <= 0) return null;
    const sorted = byElo(teams), n = sorted.length;
    const nG = (dates.length >= 18 || n <= 7) ? 1 : Math.ceil(n / 5);
    const legs = (dates.length >= 18 || n <= 6 || nG > 1) ? 2 : 1;
    return C.groups(id, name, sorted, nG, Object.assign({ dates: dates, legs: legs, q: slots, qkey: key, natc: 1, intl: 1, kf: 35, det: 1 }, o || {}));
  }
  // Wer ist qualifiziert? Gruppensieger zuerst, dann beste Zweite, …
  function qualiResult(comp) {
    const lv = []; comp.groups.forEach((gr, gi) => C.table(comp, gi).forEach((r, i) => (lv[i] || (lv[i] = [])).push(r)));
    let out = []; lv.forEach(a => { a.sort((x, y) => y.pts / Math.max(1, y.p) - x.pts / Math.max(1, x.p) || (y.gf - y.ga) - (x.gf - x.ga)); out = out.concat(a.map(r => r.t)); });
    return out.slice(0, comp.q);
  }

  // legt zu Saisonbeginn alle Länderspiel-Wettbewerbe an, die in dieser Saison starten
  N.plan = function (Y) {
    const E = Y + 1, w = N.windows(Y), w2 = N.windows(Y + 1), T = E + 1;
    if (E % 2 === 1) {
      // Herbst: Nations League (Europa)
      const koDef = [{ d: [w.jun[0]], n: 'Halbfinale', neutral: 1 }, { d: [w.jun[1]], n: 'Finale' }];
      ['A', 'B', 'C', 'D'].forEach(lg => { const t = S.nl[lg]; C.groups('NL' + lg + E, 'Nations League ' + lg + ' ' + FS.seasonName(Y), byElo(t), lg === 'D' ? 2 : 4, Object.assign({ dates: w.aut, legs: 2, natc: 1, intl: 1, kf: 30, det: lg === 'A' ? 2 : 1, nlg: lg, key: lg === 'A' ? 'NL' : null, yr: E, adv: 1 }, lg === 'A' ? { koDef: koDef } : {})); });
      // Qualifikation für das Turnier im nächsten Sommer+1
      const qd = w.mar.concat(w.jun, w2.aut);
      if (T % 4 === 0) {
        const hosts = N.host('EM', T); S.qual['EM' + T] = hosts.slice();
        quali('EMQ' + T, 'EM-Qualifikation ' + T, 'EM' + T, W.byConf('UEFA').filter(c => hosts.indexOf(c) < 0), 24 - hosts.length, qd);
      } else {
        const hosts = N.host('WM', T); S.qual['WM' + T] = hosts.slice();
        Object.keys(W.WMSLOTS).forEach(cf => {
          const hs = hosts.filter(c => W.C[c].cf === cf), teams = W.byConf(cf).filter(c => hosts.indexOf(c) < 0);
          const dates = cf === 'CONMEBOL' ? w.aut.concat(w.mar, w.jun, w2.aut, w2.mar) : qd;
          quali('WMQ' + cf + T, 'WM-Qualifikation ' + W.CONF[cf] + ' ' + T, 'WM' + T, teams, W.WMSLOTS[cf] - hs.length, dates, cf === 'OFC' ? { legs: 1 } : null);
        });
      }
    }
    S.tourn = S.tourn || {};
    N.friendlies(Y, w.aut.concat(w.mar, w.jun));
  };
  // Testspiele für alle, die an einem Länderspieltag frei haben
  N.friendlies = function (Y, dates) {
    const comp = C.make('FR' + (Y + 1), 'F', 'Testspiele ' + FS.seasonName(Y), { natc: 1, intl: 1, kf: 10, friendly: 1 });
    dates.forEach(d => {
      const busy = {}; (S.days[d] || []).forEach(id => { const f = S.fx[id]; busy[f.h] = busy[f.a] = 1; });
      const free = byElo(W.list.filter(c => !busy[c] && !W.BANNED[c])).map((c, i) => [i + R.gauss() * 14, c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      for (let i = 0; i + 1 < free.length; i += 2) { const sw = R.rnd() < 0.5; C.fx(comp, sw ? free[i + 1] : free[i], sw ? free[i] : free[i + 1], d, { r: 0 }); }
    });
  };

  // Turnier im Sommer anlegen (am 25. Mai)
  function tourn(key, E, teams, hosts, nG, o) {
    const t0 = D.mk(E, 6, 11) + (o.off || 0), seeded = hosts.filter(h => teams.indexOf(h) >= 0).concat(byElo(teams.filter(c => hosts.indexOf(c) < 0)));
    const ko = { 32: [17, 22, 27, 32, 38], 16: [16, 21, 26, 31], 8: [15, 20, 25], 4: [14, 18] }[o.koN].map(x => ({ d: [t0 + x] }));
    const c = C.groups(key + E, W.TITLES[key] + ' ' + E, seeded, nG, { dates: [t0, t0 + 5, t0 + 10], legs: 1, adv: 2, thirds: o.thirds || 0, koDef: ko, neutral: 1, natc: 1, intl: 1, kf: 50, det: 2, key: key, yr: E, hosts: hosts, big: o.big || 0 });
    FS.news('info', 'Die Gruppen für ' + c.n + ' sind ausgelost. Gastgeber: ' + hosts.map(h => W.C[h].n).join(', ') + '.', 'comp/' + c.id, 1);
    return c;
  }
  const fillElo = (list, pool, n) => { const out = list.slice(0, n); byElo(pool).forEach(c => { if (out.length < n && out.indexOf(c) < 0) out.push(c); }); return out; };
  const topNoise = (cf, n, must) => { const l = byElo(W.byConf(cf)).map((c, i) => [i + (i < n - 5 ? 0 : R.gauss() * 2.5), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]); const out = (must || []).filter(c => l.indexOf(c) >= 0); l.forEach(c => { if (out.length < n && out.indexOf(c) < 0) out.push(c); }); return out; };
  N.summer = function (E) {
    if (E % 4 === 2) { const h = N.host('WM', E); tourn('WM', E, fillElo(S.qual['WM' + E] || [], W.list.filter(c => !W.BANNED[c]), 48), h, 12, { thirds: 8, koN: 32, big: 1 }); }
    else if (E % 4 === 0) {
      const h = N.host('EM', E); tourn('EM', E, fillElo(S.qual['EM' + E] || [], W.byConf('UEFA'), 24), h, 6, { thirds: 4, koN: 16, big: 1, off: 1 });
      const hc = N.host('COPA', E); tourn('COPA', E, W.byConf('CONMEBOL').concat(byElo(W.byConf('CONCACAF')).slice(0, 6)), hc, 4, { koN: 8, off: 2 });
    } else {
      tourn('GOLD', E, topNoise('CONCACAF', 16, N.host('GOLD', E)), N.host('GOLD', E), 4, { koN: 8, off: 3 });
      tourn('AFCON', E, topNoise('CAF', 24, N.host('AFCON', E)), N.host('AFCON', E), 6, { thirds: 4, koN: 16, off: 2 });
      if (E % 4 === 3) tourn('ASIA', E, topNoise('AFC', 24, N.host('ASIA', E)), N.host('ASIA', E), 6, { thirds: 4, koN: 16, off: 1 });
    }
  };

  // ---------- Ende eines Wettbewerbs ----------
  C.onEnd.push(comp => {
    if (!comp.natc) return;
    if (comp.qkey) { // Qualifikation
      const q = qualiResult(comp); S.qual[comp.qkey] = (S.qual[comp.qkey] || []).concat(q);
      FS.news('info', comp.n + ' beendet. Qualifiziert: ' + q.map(c => W.C[c].n).join(', ') + '.', 'comp/' + comp.id);
      return;
    }
    if (comp.nlg) {
      if (comp.nlg !== 'A') return;
      // Auf- und Abstieg zwischen den vier Ligen
      const L = ['A', 'B', 'C', 'D'], tabs = {}; L.forEach(l => { const c = S.comps['NL' + l + comp.yr]; tabs[l] = c ? c.groups.map((gr, gi) => C.table(c, gi).map(r => r.t)) : []; });
      for (let i = 0; i < 3; i++) {
        const up = tabs[L[i + 1]].map(t => t[0]), down = tabs[L[i]].map(t => t[t.length - 1]).slice(0, up.length);
        S.nl[L[i]] = S.nl[L[i]].filter(c => down.indexOf(c) < 0).concat(up); S.nl[L[i + 1]] = S.nl[L[i + 1]].filter(c => up.indexOf(c) < 0).concat(down);
      }
    }
    if (!comp.key || comp.w == null) return;
    const sc = Object.keys(comp.sc).sort((a, b) => comp.sc[b] - comp.sc[a])[0], sp = sc && S.pl[sc];
    (S.hist[comp.key] || (S.hist[comp.key] = [])).push({ y: comp.yr, w: comp.w, ru: comp.ru, ts: sp ? [sp.n, comp.sc[sc], sp.id] : null, host: comp.hosts });
    const n = S.nats[comp.w]; (n.tr || (n.tr = [])).push([comp.key, comp.yr]);
    const fin = comp.ko && S.fx[comp.ko.rounds[comp.ko.rounds.length - 1].ties[0].f1];
    FS.news('title', W.C[comp.w].n + ' gewinnt ' + (comp.key === 'NL' ? 'die Nations League' : 'die ' + W.TITLES[comp.key] + ' ' + comp.yr).replace('die Afrika-Cup', 'den Afrika-Cup').replace('die Asien-Cup', 'den Asien-Cup').replace('die Gold Cup', 'den Gold Cup') + (fin ? ' – ' + FS.Match.scoreFor(fin, comp.w) + ' im Finale gegen ' + W.C[comp.ru].n : '') + '.', 'comp/' + comp.id, 1);
    if (sp) { sp.aw.push([comp.yr, 'Torschützenkönig ' + W.TITLES[comp.key]]); }
    if (comp.big || comp.key === 'COPA' || comp.key === 'AFCON') N.squad(comp.w).forEach(p => { p.aw.push([comp.yr, comp.key === 'WM' ? 'Weltmeister' : comp.key === 'EM' ? 'Europameister' : W.TITLES[comp.key] + '-Sieger']); p.tb = (p.tb || 0) + (comp.key === 'WM' ? 14 : comp.key === 'EM' ? 10 : 6); });
  });

  // ---------- Jahreswechsel ----------
  N.newYear = function () {
    const leagueCountries = {}; Object.keys(W.L).forEach(k => leagueCountries[W.L[k].c] = 1);
    N._by = null; const by = N.index();
    Object.keys(S.nats).forEach(code => {
      const n = S.nats[code];
      n.yth = FS.clamp(n.yth + R.gauss() * 0.9 + (n.y0 - n.yth) * 0.04, 40, 93);
      if (R.rnd() < 0.02) { const up = R.rnd() < 0.5; n.yth = FS.clamp(n.yth + (up ? 3 : -3), 40, 93); n.y0 += up ? 1.5 : -1.5; } // goldene oder verlorene Generation
      if (!leagueCountries[code]) FS.Gen.homeYouth(code, n.yth > 70 ? 4 : 3); else if (W.TOP5.indexOf(code) < 0) FS.Gen.homeYouth(code, 1);
    });
    N._by = null; const by2 = N.index();
    Object.keys(S.nats).forEach(code => { S.nats[code].yth -= 5; FS.Gen.fillNation(code, by2[code] || []); S.nats[code].yth += 5; S.nats[code].sq = null; });
    N._by = null;
  };
  N.init = function () {
    S.nats = {}; S.hosts = {}; S.qual = {};
    W.list.forEach(c => { const k = W.C[c]; S.nats[c] = { elo: 1000 + (k.r - 40) * 22, yth: k.r, y0: k.r, lvl: k.r, tr: [] }; });
    N._by = null; const by = N.index();
    W.list.forEach(c => FS.Gen.fillNation(c, by[c] || []));
    N._by = null;
    const eu = byElo(W.byConf('UEFA')); S.nl = { A: eu.slice(0, 16), B: eu.slice(16, 32), C: eu.slice(32, 48), D: eu.slice(48) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
