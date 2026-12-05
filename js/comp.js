/* Fußball-Welt-Simulator – Wettbewerbe: Liga, Gruppenphase, Ligaphase (Europapokal), K.-o.-Runden */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R; let S = null; FS._subs.push(s => { S = s; C._tc = {}; });
  const C = FS.Comp = {}; C._tc = {}; C.onEnd = [];
  const RN = { 2: 'Finale', 4: 'Halbfinale', 8: 'Viertelfinale', 16: 'Achtelfinale', 32: 'Runde der letzten 32', 64: 'Runde der letzten 64', 128: 'Runde der letzten 128' };
  C.GL = 'ABCDEFGHIJKLMNOP';

  C.make = (id, k, name, o) => { const c = Object.assign({ id: id, k: k, n: name, teams: [], fx: [], sc: {}, as: {}, left: 0, st: 0 }, o || {}); S.comps[id] = c; S.corder.push(id); return c; };
  C.fx = (comp, h, a, day, o) => { if (day <= S.day) day = S.day + 1; const f =Object.assign({ id: ++S.fid, c: comp.id, h: h, a: a, d: day }, o); S.fx[f.id] = f; (S.days[day] || (S.days[day] = [])).push(f.id); comp.fx.push(f.id); comp.left++; return f; };
  C.drop = id => { const c = S.comps[id]; if (!c) return; c.fx.forEach(fid => { const f = S.fx[fid]; if (!f) return; const dl = S.days[f.d]; if (dl) { const i = dl.indexOf(fid); if (i >= 0) dl.splice(i, 1); if (!dl.length) delete S.days[f.d]; } delete S.fx[fid]; }); delete S.comps[id]; const i = S.corder.indexOf(id); if (i >= 0) S.corder.splice(i, 1); delete C._tc[id]; };

  // Jeder gegen jeden: Liste von Runden mit Paarungen [heim, auswärts]
  C.rr = function (teams, legs) {
    const t = R.shuffle(teams.slice()); if (t.length % 2) t.push(null);
    const n = t.length, base = [];
    for (let r = 0; r < n - 1; r++) {
      const rd = [];
      for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a == null || b == null) continue; rd.push(i === 0 ? (r % 2 ? [b, a] : [a, b]) : (i % 2 ? [a, b] : [b, a])); }
      base.push(rd); t.splice(1, 0, t.pop());
    }
    R.shuffle(base);
    const out = [];
    for (let l = 0; l < (legs || 2); l++) base.forEach(rd => out.push(rd.map(p => l % 2 ? [p[1], p[0]] : [p[0], p[1]])));
    return out;
  };

  C.league = function (id, name, teams, dates, o) {
    const comp = C.make(id, 'L', name, o); comp.teams = teams.slice();
    const rds = C.rr(teams, comp.legs || 2); comp.rounds = rds.length;
    rds.forEach((rd, r) => rd.forEach(p => C.fx(comp, p[0], p[1], dates[Math.min(r, dates.length - 1)], { r: r + 1 })));
    return comp;
  };

  // ---------- Tabelle ----------
  C.table = function (comp, grp) {
    const key = grp == null ? '*' : grp, cc = C._tc[comp.id] || (C._tc[comp.id] = {}); if (cc[key]) return cc[key];
    const rows = {}, teams = grp == null ? comp.teams : comp.groups[grp];
    teams.forEach(t => rows[t] = { t: t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    for (let i = 0; i < comp.fx.length; i++) {
      const f = S.fx[comp.fx[i]]; if (!f || !f.done || f.kr != null) continue; if (grp != null && f.g !== grp) continue;
      const a = rows[f.h], b = rows[f.a]; if (!a || !b) continue;
      a.p++; b.p++; a.gf += f.hg; a.ga += f.ag; b.gf += f.ag; b.ga += f.hg;
      if (f.hg > f.ag) { a.w++; b.l++; a.pts += 3; } else if (f.hg < f.ag) { b.w++; a.l++; b.pts += 3; } else { a.d++; b.d++; a.pts++; b.pts++; }
    }
    const pen = comp.pen || {}; Object.keys(pen).forEach(t => { if (rows[t]) rows[t].pts -= pen[t]; });
    const out = Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || (FS.T(y.t).r - FS.T(x.t).r));
    out.forEach((r, i) => r.pos = i + 1);
    return cc[key] = out;
  };
  C.pos = (comp, t) => { const tb = C.table(comp); for (let i = 0; i < tb.length; i++) if (tb[i].t === t) return i + 1; return 0; };
  FS.Match.after.push((f, comp) => { if (comp && comp.id) { delete C._tc[comp.id]; comp.left--; } });

  // ---------- Gruppenphase ----------
  // teams: stärkste zuerst (Töpfe); o: {legs, dates, adv, thirds, koDef, neutral}
  C.groups = function (id, name, teams, nG, o) {
    const comp = C.make(id, 'G', name, o); comp.teams = teams.slice(); comp.stage = 'grp';
    const groups = []; for (let i = 0; i < nG; i++) groups.push([]);
    const conf = t => FS.isNat(t) ? FS.country(t).cf : FS.T(t).c;
    for (let pot = 0; pot * nG < teams.length; pot++) {
      const part = R.shuffle(teams.slice(pot * nG, pot * nG + nG)), free = []; for (let i = 0; i < nG; i++) free.push(i);
      R.shuffle(free);
      part.forEach(t => {
        // Gruppe mit den wenigsten Teams aus demselben Verband/Land wählen
        let bi = 0, bv = 1e9; free.forEach((gi, k) => { if (groups[gi].length > pot) return; let v = groups[gi].filter(x => conf(x) === conf(t)).length * 10 + k * 0.01; if (v < bv) { bv = v; bi = gi; } });
        groups[bi].push(t);
      });
    }
    comp.groups = groups;
    groups.forEach((gr, gi) => { const rds = C.rr(gr, comp.legs || 1); rds.forEach((rd, r) => rd.forEach(p => C.fx(comp, p[0], p[1], o.dates[Math.min(r, o.dates.length - 1)], { r: r + 1, g: gi, n: o.neutral ? 1 : 0 }))); });
    return comp;
  };
  // Reihenfolge der Weitergekommenen: Gruppensieger, Zweite, beste Dritte – jeweils nach Punkten
  C.qualified = function (comp) {
    const lv = [[], [], [], []];
    comp.groups.forEach((gr, gi) => C.table(comp, gi).forEach((r, i) => { if (i < 4) lv[i].push(r); }));
    const ord = a => a.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
    let out = []; const adv = comp.adv || 2;
    for (let i = 0; i < adv; i++) out = out.concat(ord(lv[i]).map(r => r.t));
    if (comp.thirds) out = out.concat(ord(lv[adv]).slice(0, comp.thirds).map(r => r.t));
    return out;
  };

  // ---------- Ligaphase wie im Europapokal: jeder spielt n Spiele gegen verschiedene Gegner ----------
  C.swiss = function (id, name, teams, nR, dates, o) {
    const comp = C.make(id, 'S', name, o); comp.teams = teams.slice(); comp.stage = 'grp'; comp.rounds = nR;
    const played = {}, home = {}; teams.forEach(t => { played[t] = {}; home[t] = 0; });
    const ctry = t => FS.T(t).c;
    for (let r = 0; r < nR; r++) {
      let pairs = null;
      for (let att = 0; att < 400 && !pairs; att++) {
        const pool = R.shuffle(teams.slice()), res = []; let ok = true;
        while (pool.length) {
          const a = pool.shift(); let j = -1;
          for (let k = 0; k < pool.length; k++) { const b = pool[k]; if (played[a][b]) continue; if (att < 250 && ctry(a) === ctry(b)) continue; j = k; break; }
          if (j < 0) { ok = false; break; }
          res.push([a, pool.splice(j, 1)[0]]);
        }
        if (ok) pairs = res;
      }
      if (!pairs) { const pool = R.shuffle(teams.slice()); pairs = []; while (pool.length > 1) pairs.push([pool.shift(), pool.shift()]); }
      pairs.forEach(p => { let a = p[0], b = p[1]; if (home[a] > home[b] || (home[a] === home[b] && R.rnd() < 0.5)) { const t = a; a = b; b = t; } home[a]++; played[a][b] = played[b][a] = 1; C.fx(comp, a, b, dates[r], { r: r + 1 }); });
    }
    return comp;
  };

  // ---------- K.-o.-Runden ----------
  const order = n => { let a = [1, 2]; while (a.length < n) { const s = a.length * 2 + 1, b = []; a.forEach(x => { b.push(x, s - x); }); a = b; } return a; };
  C.bracket = list => order(list.length).map(i => list[i - 1]);
  const tierOf = id => { if (typeof id !== 'number') return 9; const c = S.clubs[id], l = c && FS.W.L[c.lg]; return l ? l.tier : 5; };
  // def: Liste der Runden {d:[tag1,tag2], legs, n}; mode: 'draw' (jede Runde gelost), 'seed' (Setzliste, fester Baum), 'raw' (Paare wie übergeben)
  C.ko = function (comp, entrants, def, mode) {
    comp.ko = { rounds: def.map(r => ({ n: r.n || '', d: r.d, legs: r.legs || 1, enter: r.enter || null, neutral: r.neutral || 0, ties: [] })), cur: -1, mode: mode || 'draw', lowHome: comp.lowHome || 0 };
    comp.stage = 'ko';
    let ent = entrants.slice(); if (mode === 'seed') ent = C.bracket(ent); else if (mode !== 'raw') R.shuffle(ent);
    build(comp, 0, ent);
  };
  function build(comp, idx, ent) {
    const ko = comp.ko, rd = ko.rounds[idx]; ko.cur = idx;
    if (!rd.n) rd.n = RN[ent.length] || ('Runde ' + (idx + 1));
    const last = idx === ko.rounds.length - 1;
    for (let i = 0; i + 1 < ent.length; i += 2) {
      let a = ent[i], b = ent[i + 1]; const tie = { a: a, b: b };
      if (rd.legs === 2) {
        tie.f1 = C.fx(comp, b, a, rd.d[0], { kr: idx }).id;
        tie.f2 = C.fx(comp, a, b, rd.d[1], { kr: idx, ko: 1, leg: 2 }).id;
      } else {
        let h = a, w = b; if (ko.lowHome && tierOf(b) > tierOf(a)) { h = b; w = a; } else if (ko.mode === 'draw' && !ko.lowHome && R.rnd() < 0.5) { h = b; w = a; }
        const neutral = last || rd.neutral || comp.neutral ? 1 : 0;
        tie.f1 = C.fx(comp, h, w, rd.d[0], { kr: idx, ko: 1, n: neutral, fin: last ? 1 : 0 }).id;
      }
      rd.ties.push(tie);
    }
  }
  C.koAdvance = function (comp) {
    const ko = comp.ko, rd = ko.rounds[ko.cur]; let open = false;
    rd.ties.forEach(t => {
      if (t.w != null) return;
      const f = S.fx[t.f2 || t.f1]; if (f && f.done) t.w = f.w; else open = true;
      if (t.f2) { const f1 = S.fx[t.f1], f2 = S.fx[t.f2]; if (f1.done && !f2.agg) f2.agg = [f1.ag, f1.hg]; }
    });
    if (open) return;
    const win = rd.ties.map(t => t.w);
    if (ko.cur === ko.rounds.length - 1) { const t = rd.ties[0]; comp.w = t.w; comp.ru = t.w === t.a ? t.b : t.a; C.finish(comp); return; }
    const nx = ko.rounds[ko.cur + 1]; let ent = win;
    if (nx.enter && nx.enter.length) ent = ko.mode === 'seed' ? C.bracket(nx.enter.concat(win)) : win.concat(nx.enter);
    if (ko.mode === 'draw') ent = R.shuffle(ent.slice());
    build(comp, ko.cur + 1, ent);
  };
  C.finish = function (comp) { if (comp.st) return; comp.st = 1; comp.end = S.day; C.onEnd.forEach(f => f(comp)); };

  // nach jedem Spieltag aufrufen
  C.advance = function (comp) {
    if (comp.st) return;
    if (comp.k === 'L') { if (comp.left <= 0) { const tb = C.table(comp); comp.w = tb[0].t; comp.ru = tb[1] && tb[1].t; C.finish(comp); } return; }
    if (comp.stage === 'grp') {
      if (comp.left > 0) return;
      if (!comp.koDef) { const tb = comp.k === 'S' ? C.table(comp) : null; if (tb) { comp.w = tb[0].t; comp.ru = tb[1].t; } C.finish(comp); return; }
      if (comp.k === 'S') {
        const tb = C.table(comp).map(r => r.t), d = comp.direct || 8, po = tb.slice(d, d + (comp.po || 16)), raw = [];
        for (let i = 0; i < po.length / 2; i++) raw.push(po[i], po[po.length - 1 - i]);
        const def = comp.koDef.map((r, i) => Object.assign({}, r, i === 1 ? { enter: tb.slice(0, d) } : {}));
        C.ko(comp, raw, def, 'raw'); comp.ko.mode = 'seed';
      } else {
        const q = C.qualified(comp), need = Math.round(Math.log2(q.length));
        C.ko(comp, q, comp.koDef.slice(comp.koDef.length - need), 'seed');
      }
      return;
    }
    if (comp.ko) C.koAdvance(comp);
  };
  // letzte gespielte Runde eines Teams in einem Wettbewerb mit K.-o.-Phase (für Vereinsgeschichte)
  C.reached = function (comp, t) {
    if (comp.w === t) return 'Sieger';
    if (comp.ko) for (let i = comp.ko.rounds.length - 1; i >= 0; i--) { const rd = comp.ko.rounds[i]; if (rd.ties.some(x => x.a === t || x.b === t)) return rd.n; }
    if (comp.teams.indexOf(t) >= 0) return comp.k === 'S' ? 'Ligaphase' : comp.k === 'G' ? 'Gruppenphase' : '';
    return '';
  };
})(typeof window !== 'undefined' ? window : globalThis);
