/* Fußball-Welt-Simulator – Spielberechnung: Aufstellung, Tore, Karten, Verletzungen, Noten */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R; let S = null; FS._subs.push(s => S = s);
  const M = FS.Match = {}; M.after = [];
  const BASE = 1.2, K = 0.072;
  const SQ = x => { const a = Math.abs(x); return a <= 0.55 ? x : (x < 0 ? -1 : 1) * (0.55 + (a - 0.55) * 0.7); }; /* sehr große Unterschiede wirken etwas schwächer: weniger Kantersiege */
  const FORM = [[4, 3, 3], [4, 4, 2], [3, 5, 2], [4, 5, 1], [3, 4, 3], [5, 3, 2]];

  // Kader eines Teams (Verein oder Nationalelf)
  FS.pool = tid => { if (typeof tid === 'number') { const c = S.clubs[tid]; return c ? c.sq.map(id => S.pl[id]).filter(Boolean) : []; } if (tid[0] === 'v') return null; return FS.Nat.squad(tid); };

  // beste Elf: probiert mehrere Systeme und nimmt das stärkste
  M.FORM = FORM;
  M.xi = function (tid, rot, peek) {
    const T = FS.T(tid);
    if (T.virt) return { virt: 1, att: T.r, def: T.r, p: [], bench: [], avg: T.r };
    const pool = FS.pool(tid), day = M.now || S.day, by = [[], [], [], []];
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (p.inj > day) continue;
      if (p.sus && !T.nat) { if (!peek) p.sus = 0; continue; }
      let e = p.r + (peek ? 0 : R.gauss() * 1.3) + (!peek && M.mod ? M.mod(p) * 2 : 0); /* Karriere: auch andere Trainer schonen müde Spieler */ if (rot && !peek && R.rnd() < rot) e -= 25;
      by[p.pos].push([e, p]);
    }
    if (!peek && M.adjust) M.adjust(by, tid, T);
    for (let k = 0; k < 4; k++) by[k].sort((a, b) => b[0] - a[0]);
    // Karriere: der Trainer hat die Elf selbst aufgestellt – diese Spieler kommen in jeder Reihe zuerst
    const cu = !peek && M.lineups && M.lineups[tid] ? M.lineups[tid] : null;
    if (cu) { const want = {}; cu.ids.forEach((id, i) => { want[id] = 1000 - i; }); for (let k = 0; k < 4; k++) { by[k].forEach(x => { if (want[x[1].id]) x[0] = 200 + want[x[1].id]; }); by[k].sort((a, b) => b[0] - a[0]); } }
    let best = null, bs = -1;
    for (let f = 0; f < FORM.length; f++) {
      const F = FORM[f]; let s = 0;
      for (let k = 1; k < 4; k++) for (let i = 0; i < F[k - 1]; i++) s += by[k][i] ? by[k][i][0] : 38;
      if (!peek && M.favF) s += M.favF(tid, f);
      if (s > bs) { bs = s; best = F; }
    }
    if (cu && FORM[cu.f]) best = FORM[cu.f];
    const xi = [], used = {};
    if (cu) { const av = {}; for (let k = 0; k < 4; k++) by[k].forEach(x => { av[x[1].id] = x[1]; }); cu.ids.forEach(id => { const p = av[id]; if (p && !used[id] && xi.length < 11) { xi.push(p); used[id] = 1; } }); } // genau die gewünschten Spieler
    else {
    if (by[0][0]) { xi.push(by[0][0][1]); used[by[0][0][1].id] = 1; }
    for (let k = 1; k < 4; k++) for (let i = 0; i < best[k - 1]; i++) if (by[k][i]) { xi.push(by[k][i][1]); used[by[k][i][1].id] = 1; }
    }
    const bench = []; for (let k = 0; k < 4; k++) by[k].forEach(x => { if (!used[x[1].id]) bench.push(x[1]); });
    // Stärke aus den Positionen
    let a = 0, aw = 0, d = 0, dw = 0, sum = 0;
    for (let i = 0; i < xi.length; i++) {
      const p = xi[i], r = p.r + (!peek && M.mod ? M.mod(p) : 0); sum += r; // Karriere: müde Spieler sind schwächer, Form und Stimmung zählen mit
      if (p.pos === 3) { a += r; aw += 1; } else if (p.pos === 2) { a += r * 0.5; aw += 0.5; d += r * 0.45; dw += 0.45; } else if (p.pos === 1) { a += r * 0.12; aw += 0.12; d += r; dw += 1; } else { d += r * 1.5; dw += 1.5; }
    }
    const miss = 11 - xi.length; // fehlende Spieler zählen als sehr schwach
    let att = aw ? a / aw : 40, def = dw ? d / dw : 40; if (miss > 0) { att -= miss * 2.5; def -= miss * 2.5; } if (!xi.some(p => p.pos === 0)) def -= 6;
    let mod = 0;
    if (T.club) { const c = T.club; if (c.coach) mod += (c.coach.r - 70) * 0.04; if (c.fm) mod += c.fm * 0.22; }
    return { p: xi, bench: bench, att: att + mod, def: def + mod, avg: xi.length ? sum / xi.length : 40, f: best, cu: cu };
  };
  // Stärke eines Teams ohne Zufall (für Anzeigen, Setzlisten, Transfers)
  M.level = tid => { const x = M.xi(tid, 0, 1); return x.virt ? x.att : (x.att + x.def) / 2; };

  const SW = [0.002, 0.11, 0.46, 1], AW = [0.02, 0.35, 1, 0.8], CW = [0.15, 1, 0.9, 0.5];
  const pickBy = (xi, w) => R.weighted(xi, p => w[p.pos] * Math.pow(Math.max(1, p.r - 38) / 40, 1.45));

  function addGoals(f, side, X, n, t0, t1, ev, tally) {
    for (let i = 0; i < n; i++) {
      const min = R.int(t0, t1); let type = 'g', sc = 0, as = 0;
      if (!X.virt && X.p.length) {
        const r = R.rnd(), gone = id => ev.some(e => (e[1] === 'r' || e[1] === 'yr') && e[3] === id && e[0] <= min); // wer vom Platz geflogen ist, trifft danach nicht mehr
        if (r < 0.025) type = 'o';
        else { let s = pickBy(X.p, SW); for (let k = 0; k < 8 && gone(s.id); k++) s = pickBy(X.p, SW); sc = s.id; const cu = X.cu, on = id => id && id !== sc && X.p.some(q => q.id === id) && !gone(id); if (r < 0.105) { type = 'p'; if (cu && on(cu.pk)) sc = cu.pk; } /* Elfmeter schießt der festgelegte Schütze */ else if (cu && cu.fk && r > 0.94 && (cu.fk === sc || on(cu.fk))) sc = cu.fk; /* direkter Freistoß */ else if (R.rnd() < 0.72) { const a = R.weighted(X.p, p => p.id === sc || gone(p.id) ? 0 : AW[p.pos] * Math.pow(Math.max(1, p.r - 38) / 40, 2)); if (a) as = a.id; } }
      }
      ev.push([min, type, side, sc, as]);
      if (sc) tally.g[sc] = (tally.g[sc] || 0) + 1; if (as) tally.a[as] = (tally.a[as] || 0) + 1;
    }
  }
  function shootout(A, B) {
    const pa = FS.clamp(0.76 + (A.att - B.def) * 0.004, 0.62, 0.88), pb = FS.clamp(0.76 + (B.att - A.def) * 0.004, 0.62, 0.88);
    let a = 0, b = 0;
    for (let i = 0; i < 5; i++) { if (R.rnd() < pa) a++; if (R.rnd() < pb) b++; if (Math.abs(a - b) > 4 - i) break; }
    while (a === b) { if (R.rnd() < pa) a++; if (R.rnd() < pb) b++; }
    return [a, b];
  }

  M.play = function (f) {
    const comp = S.comps[f.c] || {}, nat = FS.isNat(f.h);
    let rotH = comp.friendly ? 0.3 : nat ? 0.03 : 0.13, rotA = rotH;
    if (comp.cup) { const dh = FS.T(f.h).r - FS.T(f.a).r; if (dh > 7) rotH = 0.3; else if (dh < -7) rotA = 0.3; }
    if (M.fitOf && S.car) { rotH *= 0.25; rotA *= 0.25; } /* Karriere: dort zwingt die Fitness alle Trainer zum Rotieren – die zufällige Rotation fällt fast weg */
    if (M.rot) { rotH = M.rot(rotH, f, comp, f.h, f.a); rotA = M.rot(rotA, f, comp, f.a, f.h); }
    M.ctx = { f: f, comp: comp };
    const A = M.xi(f.h, rotH), B = M.xi(f.a, rotA); M.ctx = null;
    if (!nat) { const dd = M.now || S.day; A.p.forEach(p => { p.ls = dd; }); B.p.forEach(p => { p.ls = dd; }); }
    // Fortsetzung nach einem Eingriff des Trainers: alles bis Minute RS.t steht fest, nur der Rest wird neu gespielt
    const RS = M.resume && M.resume.id === f.id ? M.resume : null, frac = RS ? Math.max(0, 93 - RS.t) / 93 : 1, t0 = RS ? Math.min(92, RS.t + 1) : 1;
    const hadv = f.n ? 0 : 1.7 + (M.hadvX ? M.hadvX(f) : 0), dh = RS && RS.fm ? RS.fm[0] : R.gauss() * 2.1, da = RS && RS.fm ? RS.fm[1] : R.gauss() * 2.1; M.lastForm = [dh, da];
    let cupA = 0, cupB = 0; if (comp.cup && !f.n) { const d = A.att + A.def - B.att - B.def; if (d < -10) cupA = 1.6; } // Pokal: der Kleine wächst zu Hause über sich hinaus
    let lh = BASE * Math.exp(SQ(FS.clamp(K * ((A.att + dh + hadv + cupA) - (B.def + da)), -1.7, 1.5))) * (M.wxF ? M.wxF(f) : 1);
    let la = BASE * Math.exp(SQ(FS.clamp(K * ((B.att + da + cupB) - (A.def + dh + hadv * 0.6 + cupA)), -1.7, 1.5))) * (M.wxF ? M.wxF(f) : 1);
    // Taktik des selbst geführten Teams: m = Ausrichtung (0 defensiv, 1 normal, 2 offensiv), s = Spielweise (0 ausgewogen, 1 Pressing, 2 Konter, 3 Ballbesitz)
    let cardX = [1, 1];
    [[A, B, 0], [B, A, 1]].forEach(x => { const tc = (x[0].cu && x[0].cu.tac) || (M.kiTac && x[1].cu && x[1].cu.tac && !x[0].virt ? M.kiTac(x[0], x[1], x[2], f) : null); if (!tc) return; /* Karriere: auch der Gegner wählt eine passende Taktik */ let own = 1, opp = 1; const stronger = x[0].att + x[0].def > x[1].att + x[1].def + 1.5, weaker = x[0].att + x[0].def < x[1].att + x[1].def - 1.5;
      if (tc.m === 2) { own *= 1.18; opp *= 1.16; } else if (tc.m === 0) { own *= 0.8; opp *= 0.8; }
      if (tc.s === 1) { own *= 1.08; opp *= stronger ? 0.94 : weaker ? 1.08 : 1; cardX[x[2]] = 1.4; } else if (tc.s === 2) { own *= weaker ? 1.1 : stronger ? 0.92 : 1; opp *= weaker ? 0.95 : 1; } else if (tc.s === 3) { own *= stronger ? 1.03 : 0.95; opp *= stronger ? 0.87 : weaker ? 1.04 : 0.95; }
      if (x[2] === 0) { lh *= own; la *= opp; } else { la *= own; lh *= opp; } });
    [A, B].forEach((X, i) => { const q = X.cu && X.cu.pk && S.pl[X.cu.pk]; if (!q) return; const x = 1 + FS.clamp((q.r - 76) * 0.002, -0.02, 0.03); if (i) la *= x; else lh *= x; }); // ein sicherer Elfmeterschütze bringt ein paar Tore mehr
    const ev = [], tally = { g: {}, a: {} };
    const F = M.force; // vom Nutzer festgelegtes Ergebnis
    // Karten zuerst: ein Platzverweis schwächt die eigene Mannschaft für den Rest des Spiels (weniger eigene Tore, mehr Gegentore)
    [A, B].forEach((X, side) => {
      if (X.virt || !X.p.length) return;
      // Karten: höchstens zwei Gelbe je Spieler, die zweite ist Gelb-Rot; nach einem Platzverweis gibt es keine Karte mehr
      const yc = {}, off = {}, ny = R.poisson(1.8 * frac * cardX[side] * (M.refF ? M.refF(f) : 1)); if (RS) RS.ev.forEach(e => { if (e[2] !== side) return; if (e[1] === 'y') yc[e[3]] = e[0]; else if (e[1] === 'yr' || e[1] === 'r') off[e[3]] = 1; });
      for (let i = 0; i < ny; i++) {
        let p = R.weighted(X.p, q => off[q.id] ? 0 : CW[q.pos] * (yc[q.id] ? 0.25 : 1)); if (!p) break;
        if (yc[p.id]) { const m2 = Math.min(94, Math.max(RS ? t0 : 0, yc[p.id] + R.int(4, 40))); ev.push([m2, 'yr', side, p.id, 0]); off[p.id] = 1; if (!nat) { p.s[5]++; p.s[6]++; p.sus = 1; } }
        else { const m1 = RS ? R.int(Math.min(89, t0), 90) : R.int(8, 88); yc[p.id] = m1; ev.push([m1, 'y', side, p.id, 0]); if (!nat) { p.s[5]++; if (comp.lg && p.s[5] % 5 === 0) p.sus = 1; /* fünfte Gelbe: ein Spiel Sperre */ } }
      }
      if (R.rnd() < 0.035 * frac) { const p = R.weighted(X.p, q => off[q.id] || yc[q.id] ? 0 : CW[q.pos]); if (p) { off[p.id] = 1; ev.push([RS ? R.int(Math.min(89, t0), 90) : R.int(20, 90), 'r', side, p.id, 0]); if (!nat) { p.s[6]++; p.sus = 1; } } }
    });
    const redMin = [0, 0]; ev.forEach(e => { if ((e[1] === 'r' || e[1] === 'yr') && (!redMin[e[2]] || e[0] < redMin[e[2]])) redMin[e[2]] = e[0]; }); if (RS) RS.ev.forEach(e => { if ((e[1] === 'r' || e[1] === 'yr') && (!redMin[e[2]] || e[0] < redMin[e[2]])) redMin[e[2]] = e[0]; });
    redMin.forEach((m, side) => { if (!m) return; const sh = FS.clamp((93 - Math.max(m, t0 - 1)) / Math.max(1, 94 - t0), 0, 1), own = 1 - 0.32 * sh, opp = 1 + 0.38 * sh; if (side === 0) { lh *= own; la *= opp; } else { la *= own; lh *= opp; } });
    let hg = F ? F.h : R.poisson(lh * frac), ag = F ? F.a : R.poisson(la * frac);
    if (!F && !RS && M.shape) { const x = M.shape(hg, ag); hg = x[0]; ag = x[1]; }
    addGoals(f, 0, A, hg, t0, 93, ev, tally); addGoals(f, 1, B, ag, t0, 93, ev, tally);
    if (RS) RS.ev.forEach(e => { ev.push(e.slice()); if (e[1] === 'g' || e[1] === 'p' || e[1] === 'o') { if (e[2]) ag++; else hg++; if (e[3]) tally.g[e[3]] = (tally.g[e[3]] || 0) + 1; if (e[4] && e[1] === 'g') tally.a[e[4]] = (tally.a[e[4]] || 0) + 1; }
      else { const q = S.pl[e[3]]; if (!q) return; if (e[1] === 'y') { if (!nat) q.s[5]++; } else if (e[1] === 'yr') { if (!nat) { q.s[5]++; q.s[6]++; q.sus = 1; } } else if (e[1] === 'r') { if (!nat) { q.s[6]++; q.sus = 1; } } else if (e[1] === 'i') { if (!M.now || M.now <= S.day + 1) q.inj = S.day + e[4]; } } });
    f.hg = hg; f.ag = ag;
    // Verlängerung und Elfmeterschießen
    if (f.ko) {
      const th = hg + (f.agg ? f.agg[0] : 0), ta = ag + (f.agg ? f.agg[1] : 0);
      if (th === ta && F) { let pk = shootout(A, B); if ((pk[0] > pk[1]) !== (F.w !== 'a')) pk = [pk[1], pk[0]]; f.pk = pk; f.et = 1; f.w = pk[0] > pk[1] ? f.h : f.a; }
      else if (th === ta) {
        const eh = R.poisson(lh * 0.3), ea = R.poisson(la * 0.3);
        addGoals(f, 0, A, eh, 91, 120, ev, tally); addGoals(f, 1, B, ea, 91, 120, ev, tally);
        f.hg += eh; f.ag += ea; f.et = 1;
        if (eh === ea) { f.pk = shootout(A, B); f.w = f.pk[0] > f.pk[1] ? f.h : f.a; } else f.w = eh > ea ? f.h : f.a;
      } else f.w = th > ta ? f.h : f.a;
    }
    // Karten, Verletzungen
    [A, B].forEach((X, side) => {
      if (X.virt || !X.p.length) return;
      const tired = M.fitOf ? X.p.filter(q => M.fitOf(q) < 60).length : 0; // müde Spieler verletzen sich leichter
      if (R.rnd() < (nat ? 0.08 : 0.2) * frac * (1 + tired * 0.12)) { /* etwa 9 bis 10 Verletzungen je Verein und Saison, die meisten kurz */
        const onP = X.p.filter(q => !ev.some(e => e[2] === side && e[3] === q.id && (e[1] === 'r' || e[1] === 'yr'))), ip = onP.length ? onP : X.p, p = tired ? R.weighted(ip, q => M.fitOf(q) < 60 ? 4 : 1) : R.pick(ip), r = R.rnd(), /* wer vom Platz geflogen ist, verletzt sich nicht mehr */ days = r < 0.55 ? R.int(3, 10) : r < 0.83 ? R.int(11, 28) : r < 0.96 ? R.int(29, 70) : R.int(71, 230);
        if (!M.now || M.now <= S.day + 1) p.inj = S.day + days; ev.push([RS ? R.int(Math.min(89, t0), 90) : R.int(5, 88), 'i', side, p.id, days]); // vorgezogene Spiele: Verletzung nur als Ereignis, sonst würde der Spieler in anderen Wettbewerben monatelang fehlen
        if (days > 45 && p.r >= 84) FS.news('inj', p.n + ' (' + FS.tn(nat ? (p.cl || f.h) : (side ? f.a : f.h)) + ') fällt lange aus – etwa ' + Math.round(days / 7) + ' Wochen.', 'player/' + p.id);
      }
    });
    ev.sort((a, b) => a[0] - b[0]);
    if (M.keep || (comp.det || 0) >= 1 || nat || f.fin || comp.cup || comp.pof) f.ev = ev; // M.keep: einzeln angesehenes Spiel, immer mit allen Ereignissen
    // Noten und Statistik
    const keep = M.keep || (comp.det || 0) >= 2 || nat || f.fin; if (keep) { f.l = [[], []]; f.fm = [A.f ? A.f.join('-') : '', B.f ? B.f.join('-') : '']; }
    const res = f.hg > f.ag ? 1 : f.hg < f.ag ? -1 : 0;
    [A, B].forEach((X, side) => {
      if (X.virt) return;
      const conc = side ? f.hg : f.ag, rr = side ? -res : res;
      // nach einem Eingriff zählen auch die Spieler mit, die vorher auf dem Platz standen
      let plist = X.p; if (RS && RS.old && RS.old[side]) { plist = []; RS.old[side].forEach(id => { const q = S.pl[id]; if (q) plist.push(q); }); X.p.forEach(q => { if (plist.indexOf(q) < 0) plist.push(q); }); }
      for (let i = 0; i < plist.length; i++) {
        const p = plist[i], gl = tally.g[p.id] || 0, as = tally.a[p.id] || 0;
        let n = 6.3 + R.gauss() * 0.55 + gl * 0.9 + as * 0.5 + rr * 0.25 + (p.r - X.avg) * 0.03;
        if (p.pos <= 1) n += (conc === 0 ? 0.5 : 0) - conc * 0.18;
        n = Math.round(FS.clamp(n, 3.5, 10) * 10);
        if (nat) { p.i[0]++; p.i[1] += gl; p.t[0]++; p.t[1] += gl; p.t[2] += n; }
        else { const s = p.s; s[0]++; s[1] += gl; s[2] += as; s[3] += n; s[4]++; }
        if (keep) f.l[side].push(p.id, n);
        if (gl && comp.sc) comp.sc[p.id] = (comp.sc[p.id] || 0) + gl;
        if (as && comp.as) comp.as[p.id] = (comp.as[p.id] || 0) + as;
      }
      const nb = X.cu && X.cu.own ? 0 : Math.max(0, Math.min(X.bench.length, (M.subN ? M.subN() : 3) + (f.et ? 1 : 0)) - (RS ? RS.used[side] : 0)); // Einwechselspieler (beim selbst geführten Team wechselt nur der Trainer)
      if (nb) { const subs = M.subPick ? M.subPick(X, side, nb, ev, f, RS, side ? f.a : f.h) : R.shuffle(X.bench.filter(p => p.pos > 0 && !(RS && RS.gone[p.id]))).slice(0, nb); subs.forEach(p => { if (nat) p.i[0]++; else { p.s[0]++; if (M.debut) M.debut(p, side ? f.a : f.h); } });
        { const gone = {}; subs.forEach(p => { let m = M.subMin ? M.subMin(X, t0, f.et) : R.int(Math.max(46, t0), Math.max(t0, f.et ? 105 : 86)); const lastEv = {}; ev.forEach(e => { if (e[2] === side) { lastEv[e[3]] = Math.max(lastEv[e[3]] || 0, e[0]); if (e[4] && e[1] === 'g') lastEv[e[4]] = Math.max(lastEv[e[4]] || 0, e[0]); } }); const oc = X.p.filter(q => q.pos > 0 && !gone[q.id] && (lastEv[q.id] || 0) < m && !ev.some(e => e[3] === q.id && (e[1] === 'r' || e[1] === 'yr' || e[1] === 's'))); let out = M.subOut ? M.subOut(oc, p, X, ev, side) : R.pick(oc);
          { const hq = ev.filter(e => e[1] === 'i' && e[2] === side && e[0] >= t0 - 1 && e[0] < 90 && !gone[e[3]] && (lastEv[e[3]] || 0) <= e[0])[0], hp = hq && X.p.filter(q => q.id === hq[3] && q.pos > 0 && q.pos === p.pos)[0] || (hq && X.p.filter(q => q.id === hq[3] && q.pos > 0)[0]); if (hp) { out = hp; m = hq[0] + 1; } } // wer sich verletzt, wird sofort ausgewechselt
          if (out) { gone[out.id] = 1; ev.push([m, 's', side, p.id, out.id]); if (M.subDone) M.subDone(p, m, side, ev, comp, nat, f, keep, RS); } }); ev.sort((a, b) => a[0] - b[0]); }
      }
    });
    if (M.keep && f.ev) { // einzeln angesehenes Spiel: Wechsel einsortieren, Statistik dazu
      f.ev.sort((a, b) => a[0] - b[0]);
      const sh = (gl, l) => gl + R.poisson(4 + l * 4.2), on = (gl, l, s) => Math.min(s, gl + R.poisson(1.4 + l * 1.3));
      const s0 = sh(f.hg, lh), s1 = sh(f.ag, la);
      f.st = [Math.round(FS.clamp(50 + (A.att + A.def - B.att - B.def) * 0.8 + R.gauss() * 5, 27, 73)), s0, s1, on(f.hg, lh, s0), on(f.ag, la, s1), R.poisson(2.5 + lh * 1.6), R.poisson(2.5 + la * 1.6), R.poisson(11), R.poisson(11)];
    }
    // Formkurve der Vereine
    if (!nat) [[f.h, res], [f.a, -res]].forEach(x => { const c = S.clubs[x[0]]; if (!c) return; c.fl = (c.fl || '') + (x[1] > 0 ? 'S' : x[1] < 0 ? 'N' : 'U'); if (c.fl.length > 5) c.fl = c.fl.slice(-5); let v = 0; for (let i = 0; i < c.fl.length; i++) v += c.fl[i] === 'S' ? 1 : c.fl[i] === 'N' ? -1 : 0; c.fm = v; });
    f.done = 1;
    for (let i = 0; i < M.after.length; i++) M.after[i](f, comp, A, B);
    return f;
  };
  // Ergebnis aus Sicht eines Teams (Sieger zuerst)
  M.scoreFor = (f, t) => f.a === t ? f.ag + ':' + f.hg + (f.pk ? ' i. E. (' + f.pk[1] + ':' + f.pk[0] + ')' : f.et ? ' n. V.' : '') : M.score(f);
  // Ergebnis als Text
  M.score = f => f.done ? f.hg + ':' + f.ag + (f.pk ? ' i. E. (' + f.pk[0] + ':' + f.pk[1] + ')' : f.et ? ' n. V.' : '') : '–:–';
})(typeof window !== 'undefined' ? window : globalThis);
