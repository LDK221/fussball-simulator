/* Fußball-Welt-Simulator – Karriere, Teil 2: Fitness für alle Teams, Form und Stimmung, Training, Jugend, Gegner-Vorschau,
   Standards und Kapitän, Geld vom Vorstand, Pressekonferenz, Spieler-Ziele, Leihe, Nationalteam, Karriereende.
   Grundsatz: alles läuft von allein (der Co-Trainer kümmert sich) – du kannst eingreifen, musst aber nicht. */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, W = FS.W, C = FS.Comp, M = FS.Match, T = FS.Transfer, R = FS.R, U = FS.UI, Car = FS.Career; let S = null; FS._subs.push(s => S = s);
  const START = [1, 4, 3, 3], age = p => D.p(S.day).y - p.by, fitOf = Car.fit, r1 = v => Math.round(v * 10) / 10;
  const coach = () => S && S.car && S.car.mode === 'coach' ? S.car : null;
  const mineP = p => { const car = S.car; return car.mode !== 'coach' ? false : car.club ? p.cl === car.club : car.nat ? p.nat === car.nat : false; };
  const co = () => S.car.co || (S.car.co = { xi: 1, tac: 1, yth: 1 });

  // ---------- Wirkung im Spiel: Fitness (alle Teams), Form und Stimmung (eigenes Team) ----------
  M.fitOf = p => S && S.car ? fitOf(p) : 100;
  M.mod = function (p) {
    const car = S && S.car; if (!car) return 0; let m = 0; const f = fitOf(p); if (f < 80) m -= (80 - f) * 0.15;
    if ((p.fo || p.mo != null) && mineP(p)) { m += (p.fo || 0) * 0.3; if (p.mo != null) m -= p.mo < 45 ? (45 - p.mo) * 0.05 : 0; }
    return m;
  };
  // Taktik des Gegners in deinen Spielen: er wählt wie ein vernünftiger Trainer nach dem Stärkeverhältnis
  const tacFor = d => d > 5 ? { m: 2, s: 3 } : d > 2 ? { m: 1, s: 1 } : d >= -2 ? { m: 1, s: 0 } : d >= -5 ? { m: 1, s: 2 } : { m: 0, s: 2 };
  M.kiTac = (X, Y, side, f) => tacFor((X.att + X.def - Y.att - Y.def) / 2 + (f.n ? 0 : side ? -1 : 1));
  // Co-Trainer: müde Spieler deutlich abwerten, Spieler in Form bevorzugen, Unzufriedene öfter bringen
  Car.effMod = function (p) { const f = fitOf(p); let m = f < 85 ? -(85 - f) * 0.3 : 0; if (mineP(p)) { m += (p.fo || 0) * 0.3; if (p.mo != null && p.mo < 55) m += (55 - p.mo) * 0.04; } return m; };

  // wer spielt, wird müde – gilt für alle Vereine und Nationalteams der Karriere-Welt
  M.after.push((f, comp, A, B) => {
    const car = S && S.car; if (!car) return; const end = f.et ? 120 : 90, k0 = comp.friendly ? 0.6 : 1, my = car.mode === 'coach' ? car.club || car.nat : null;
    [A, B].forEach((X, sd) => {
      if (!X || X.virt) return; const min = {}, l = f.l && f.l[sd];
      if (l && l.length) {
        const ev = (f.ev || []).filter(e => e[2] === sd), inAt = {}; ev.forEach(e => { if (e[1] === 's') inAt[e[3]] = e[0]; });
        for (let i = 0; i < l.length; i += 2) min[l[i]] = end - (inAt[l[i]] || 0);
        ev.forEach(e => { if (e[1] === 's') { if (min[e[3]] == null) min[e[3]] = end - e[0]; if (min[e[4]] != null) min[e[4]] -= end - e[0]; } else if ((e[1] === 'r' || e[1] === 'yr') && min[e[3]] != null) min[e[3]] -= Math.max(0, end - e[0]); });
      } else X.p.forEach(p => { min[p.id] = end; });
      const press = (sd ? f.a : f.h) === my && car.tac && car.tac.s === 1 ? 1.2 : 1;
      Object.keys(min).forEach(id => { const p = S.pl[id]; if (!p) return; const a = age(p), cost = 24 * Math.max(0, min[id]) / 90 * press * k0 * (a >= 31 ? 1 + (a - 30) * 0.06 : 1) * (p.pos === 0 ? 0.35 : 1); p.fit = Math.max(0, r1(fitOf(p) - cost)); p.fd = S.day; });
    });
  });

  // ---------- Training (nur Verein): Automatisch, Locker, Normal, Hart ----------
  const RATE = [5.6, 4.5, 3.4], TRN = ['Locker', 'Normal', 'Hart'];
  Car.trainMode = function () {
    const car = S.car, t = car.train == null ? 3 : car.train; if (t < 3) return t;
    const f = Car.next(S.day, S.day + 6), d = f ? f.d - S.day : 9; if (d <= 2) return 0;
    const c = S.clubs[car.club], top = c ? c.sq.map(id => S.pl[id]).filter(Boolean).sort((a, b) => b.r - a.r).slice(0, 15) : []; let s = 0; top.forEach(p => { s += fitOf(p); });
    if (top.length && s / top.length < 84) return 0; return d >= 5 ? 2 : 1;
  };
  // tägliche Erholung und Training des eigenen Kaders
  Car.rest = function () {
    const car = S.car, c = S.clubs[car.club]; if (!c) return; const m = Car.trainMode(), wk = S.day % 7 === 0;
    c.sq.forEach(id => {
      const p = S.pl[id]; if (!p) return;
      if (p.fit != null) { p.fit = r1(p.fit + 4.5 * Math.max(0, S.day - 1 - (p.fd == null ? S.day - 1 : p.fd)) + RATE[m]); p.fd = S.day; if (p.fit >= 100) { delete p.fit; delete p.fd; } }
      if (!wk) return;
      if (p.mo != null) p.mo = r1(p.mo + (70 - p.mo) * 0.04);
      if (m > 0 && p.pot > p.r && age(p) <= 24 && !(p.inj > S.day)) { p.tg = (p.tg || 0) + (m === 2 ? 0.06 : 0.02); if (p.tg >= 1) { p.tg = 0; p.r = Math.min(p.pot, p.r + 1); if (p.r > p.pk) p.pk = p.r; (car.trUp || (car.trUp = [])).unshift([S.day, p.id]); if (car.trUp.length > 6) car.trUp.pop(); } }
    });
  };

  // ---------- Form und Stimmung nach jedem eigenen Spiel ----------
  M.after.push((f, comp) => {
    const car = coach(); if (!car) return; const t = car.club || car.nat; if (t == null || (f.h !== t && f.a !== t) || !f.l) return;
    const sd = f.h === t ? 0 : 1, gf = sd ? f.ag : f.hg, ga = sd ? f.hg : f.ag, res = gf > ga ? 1 : gf < ga ? -1 : 0, pool = FS.pool(t) || [], note = {}, l = f.l[sd], subIn = {};
    for (let i = 0; i < l.length; i += 2) note[l[i]] = l[i + 1];
    (f.ev || []).forEach(e => { if (e[2] === sd && e[1] === 's') subIn[e[3]] = 1; });
    const cap = Car.std().cap, capOn = cap && note[cap] != null, lvl = car.club ? S.clubs[car.club].lvl : 0;
    pool.forEach(p => {
      const played = note[p.id] != null, sub = !played && subIn[p.id];
      const fo = FS.clamp((p.fo || 0) * 0.7 + (played ? (note[p.id] / 10 - 6.5) * 0.6 : 0), -3, 3); if (Math.abs(fo) < 0.05) delete p.fo; else p.fo = Math.round(fo * 100) / 100;
      if (!car.club || comp.friendly) return;
      let mo = p.mo == null ? 70 : p.mo;
      if (played) mo += 2.5 + res + (capOn && res > 0 ? 0.5 : 0); else if (sub) mo += 1 + res * 0.5;
      else if (!(p.inj > S.day)) { const a = age(p); mo -= p.pos === 0 ? 0.3 : a <= 21 ? 0.5 : p.r >= lvl ? 2 : p.r >= lvl - 4 ? 1.2 : 0.6; }
      p.mo = r1(FS.clamp(mo, 0, 100));
      if (p.mo < 28 && !p.want) { p.want = S.year; p.moW = 1; FS.news('tr', p.n + ' ist unzufrieden: Er spielt ihm zu selten und will den Verein verlassen.', 'career', 1); }
      else if (p.moW && p.mo > 50) { p.want = 0; delete p.moW; }
    });
  });

  // ---------- Standards und Kapitän: festgelegt oder vom Co-Trainer bestimmt ----------
  Car.std = function () {
    const car = S.car, out = { pk: 0, fk: 0, cap: 0, auto: { pk: 1, fk: 1, cap: 1 } }; if (!car || car.mode !== 'coach') return out;
    const xi = ((car.xi || {}).ids || []).map(id => S.pl[id]).filter(Boolean), st = car.std || {}, inXi = id => !!id && xi.some(p => p.id === id); if (!xi.length) return out;
    const fp = xi.filter(p => p.pos > 0), base = fp.length ? fp : xi, best = (fn, not) => { const l = base.filter(p => p.id !== not).sort((a, b) => fn(b) - fn(a)); return l[0] ? l[0].id : base[0].id; };
    out.auto.pk = !inXi(st.pk); out.pk = out.auto.pk ? best(p => p.r + [0, 0, 2, 4][p.pos]) : st.pk;
    out.auto.fk = !inXi(st.fk); out.fk = out.auto.fk ? best(p => p.r + [0, 1, 4, 2][p.pos], out.pk) : st.fk;
    out.auto.cap = !inXi(st.cap); out.cap = out.auto.cap ? xi.slice().sort((a, b) => (age(b) * 0.7 + b.r * 0.5 + Math.min(6, S.year - (b.j || S.year))) - (age(a) * 0.7 + a.r * 0.5 + Math.min(6, S.year - (a.j || S.year))))[0].id : st.cap;
    return out;
  };
  Car.stdOf = k => Car.std()[k];

  // ---------- Co-Trainer: Tipp zur Taktik, Aufstellung und Taktik vor dem Spiel ----------
  const TAC_M = ['Defensiv', 'Normal', 'Offensiv'], TAC_S = ['Ausgewogen', 'Pressing', 'Konter', 'Ballbesitz'];
  Car.tip = function (f) {
    const t = Car.team(), opp = f.h === t ? f.a : f.h, d = M.level(t) - M.level(opp) + (f.n ? 0 : f.h === t ? 1 : -1);
    const xi = ((S.car.xi || {}).ids || []).map(id => S.pl[id]).filter(Boolean); let fa = 100; if (xi.length) { fa = 0; xi.forEach(p => { fa += fitOf(p); }); fa /= xi.length; }
    let m = 1, s = 0, txt;
    if (d > 5) { m = 2; s = 3; txt = 'Wir sind klar stärker: offensiv und mit viel Ballbesitz.'; } else if (d > 2) { s = 1; txt = 'Wir sind etwas stärker: früh stören (Pressing).'; } else if (d >= -2) { txt = 'Etwa gleich stark: normal und ausgewogen.'; } else if (d >= -5) { s = 2; txt = 'Der Gegner ist etwas stärker: auf Konter spielen.'; } else { m = 0; s = 2; txt = 'Der Gegner ist klar stärker: hinten dicht und kontern.'; }
    if (s === 1 && fa < 82) { s = 0; txt = 'Wir sind etwas stärker, aber müde: lieber ohne Pressing.'; }
    return { m: m, s: s, txt: txt };
  };
  Car.pre = function (f) { const car = S.car; if (!car || car.mode !== 'coach') return; const c = co(); if (c.xi || Car.valid()) Car.auto(); if (c.tac && f) { const tp = Car.tip(f); car.tac = { m: tp.m, s: tp.s }; } };
  Car.manual = function (k) { const c = co(); if (!c[k]) return; c[k] = 0; if (U) U.toast(k === 'xi' ? 'Du stellst jetzt selbst auf – der Co-Trainer hält sich raus.' : 'Du bestimmst die Taktik jetzt selbst.'); };

  // ---------- Pressekonferenz vor großen Spielen (nur Verein; ohne Antwort spricht der Pressesprecher) ----------
  const PQ = ['Die Reporter fragen: „Wie geht das Spiel aus?“'], PA = ['„Wir gewinnen das.“', '„Der Gegner ist stark. Wir bleiben bescheiden.“', '„Ich erwarte mehr von meiner Mannschaft.“'];
  const PT = ['Selbstbewusst: bessere Stimmung im Team. Bei einem Sieg freut sich der Vorstand, bei einer Niederlage wird es teurer.', 'Bescheiden: Eine Niederlage kostet weniger Vertrauen.', 'Druck: Die Elf ist heute besser in Form, aber die Stimmung sinkt etwas.'];
  const big = function (f) {
    const car = S.car, comp = S.comps[f.c]; if (!comp || comp.friendly) return false; if (f.fin) return true;
    const my = S.clubs[car.club], oc = S.clubs[f.h === car.club ? f.a : f.h]; if (!my || !oc) return false;
    if (comp.lg) { const tb = C.table(comp), a = tb.filter(x => x.t === my.id)[0], b = tb.filter(x => x.t === oc.id)[0]; return !!a && !!b && a.p >= 6 && ((a.pos <= 5 && b.pos <= 5) || (a.pos >= tb.length - 4 && b.pos >= tb.length - 4)); }
    return oc.lvl >= my.lvl - 3;
  };
  Car.pressAnswer = function (a) {
    const car = S.car, pr = car.press; if (!pr || pr.a >= 0) return; pr.a = a; const c = S.clubs[car.club]; if (!c) return;
    const sq = c.sq.map(id => S.pl[id]).filter(Boolean), xi = {}; ((car.xi || {}).ids || []).forEach(id => { xi[id] = 1; });
    if (a === 0) sq.forEach(p => { p.mo = Math.min(100, (p.mo == null ? 70 : p.mo) + 3); });
    else if (a === 2) sq.forEach(p => { p.mo = Math.max(0, (p.mo == null ? 70 : p.mo) - 2); if (xi[p.id]) p.fo = FS.clamp((p.fo || 0) + 0.6, -3, 3); });
  };
  M.after.push(f => {
    const car = coach(); if (!car || !car.press || car.press.fid !== f.id) return; const t = car.club, a = car.press.a;
    if (t && a >= 0 && car.conf != null) { const sd = f.h === t ? 0 : 1, gf = sd ? f.ag : f.hg, ga = sd ? f.hg : f.ag; car.conf = FS.clamp(car.conf + (a === 0 ? (gf > ga ? 1.5 : gf < ga ? -2 : 0) : a === 1 && gf < ga ? 1 : 0), 0, 100); }
    car.press = null;
  });

  // ---------- Jugend: neue Talente zum Saisonstart ----------
  Car.youthIn = function (c, list) {
    const car = coach(); if (!car || car.club !== c.id) return; car.youth = { y: S.year, ids: list.map(p => p.id), done: 0 };
    if (list.length) { const b = list.slice().sort((x, y) => y.pot - x.pot)[0]; FS.news('tr', list.length + ' Talente kommen aus der Jugend von ' + c.n + '. Das größte: ' + b.n + ' (kann ' + b.pot + ' werden).', 'career', 1); }
  };
  // Rat des Co-Trainers: 0 behalten, 1 verleihen, 2 abgeben
  Car.youthAdvice = function (p, c) { if (p.pot >= c.lvl + 2 && p.r >= c.lvl - 14) return 0; if (p.pot >= c.lvl - 5) return 1; return 2; };
  const dropXi = id => { const xi = S.car.xi; if (xi && xi.ids) { const i = xi.ids.indexOf(id); if (i >= 0) xi.ids.splice(i, 1); } };
  // einen Verein für eine Leihe finden: ein kleinerer Verein, bei dem der Spieler wirklich spielt
  const loanClub = function (p, own) {
    if (!T._clubs) T.pools(); const small = T._clubs.filter(d => W.L[d.lg]); let best = null, bs = 1e9;
    for (let i = 0; i < 60; i++) { const d = R.pick(small); if (!d || d.id === own || d.sq.length >= 29 || d.lvl > p.r + 7) continue; const sc = Math.abs(d.lvl - (p.r + 2)) + R.rnd() * 2; if (sc < bs) { bs = sc; best = d; } }
    return best && bs < 16 ? best : null;
  };
  const doLoan = function (p, d) { const c = S.clubs[p.cl], a = age(p); FS.clubCut(p); c.sq.splice(c.sq.indexOf(p.id), 1); d.sq.push(p.id); p.cl = d.id; p.loan = [c.id, S.year + 1]; p.tw = S.day; S.tm.push([S.day, p.id, p.n, c.id, d.id, 0, p.r, a, 'L']); };
  Car.loanOut = function (p) { const car = S.car, c = S.clubs[car.club]; if (!c || p.cl !== c.id || p.loan) return null; const d = loanClub(p, c.id); if (!d) return null; doLoan(p, d); dropXi(p.id); FS.news('tr', p.n + ' (' + age(p) + ') wird von ' + c.n + ' für eine Saison an ' + d.n + ' ausgeliehen.', 'player/' + p.id); return d; };
  Car.release = function (p) { const c = S.clubs[S.car.club]; if (!c || p.cl !== c.id) return false; FS.clubCut(p); const x = c.sq.indexOf(p.id); if (x >= 0) c.sq.splice(x, 1); p.cl = 0; p.free = S.year; p.loan = null; p.want = 0; dropXi(p.id); return true; };

  // ---------- Spielerkarriere: Saisonziel, Leihe, Nationalteam, Karriereende ----------
  Car.setPGoal = function () {
    const car = S.car, p = S.pl[car.pid]; if (!p || p.ret || !p.cl || !S.clubs[p.cl]) { car.pg = null; return; }
    const k = Car.rank(p, S.clubs[p.cl]), lv = k <= START[p.pos] ? 0 : k <= START[p.pos] + 2 ? 1 : 2;
    car.pg = p.pos === 3 ? { k: 'g', n: [14, 8, 4][lv] } : p.pos === 2 ? { k: 'ga', n: [10, 6, 3][lv] } : { k: 'sp', n: [26, 16, 7][lv] }; car.pg.y = S.year;
  };
  const pgVal = (pg, p) => pg.k === 'g' ? p.s[1] : pg.k === 'ga' ? p.s[1] + p.s[2] : p.s[0];
  const pgTxt = pg => pg.n + (pg.k === 'g' ? ' Tore' : pg.k === 'ga' ? ' Tore und Vorlagen' : ' Einsätze');
  Car.loanGo = function (o) { const car = S.car, p = S.pl[car.pid], d = S.clubs[o.c]; if (!p || !d || !p.cl || p.loan) return false; doLoan(p, d); car.off = []; car.newOffer = 0; FS.news('tr', p.n + ' wechselt für eine Saison auf Leihbasis zu ' + d.n + '.', 'career', 1); FS.Season.refresh(); Car.setPGoal(); return true; };
  Car.toCoach = function () {
    const car = S.car, p = S.pl[car.pid]; if (!p || !p.ret || car.mode !== 'player') return false;
    car.was = { pid: p.id, n: p.n }; car.mode = 'coach'; car.name = p.n; car.club = null; car.nat = null; car.cr = FS.clamp(Math.round(56 + (p.pk - 70) * 0.5), 52, 76); car.last = { c: 0, rep: FS.clamp(p.pk - 14, 55, 78) };
    car.free = S.day; car.jobs = []; car.rec = [0, 0, 0, 0, 0]; car.sr = [0, 0, 0, 0, 0]; car.hist = []; car.off = []; car.prop = []; car.since = S.year; car.xi = null; car.pg = null;
    FS.news('coach', p.n + ' beginnt nach dem Karriereende als Trainer.', 'career', 1); Car.jobOffers(3, 0); car.newOffer = 0; car.note = ''; return true;
  };

  // ---------- täglicher Ablauf ----------
  Car.day2 = function (pd) {
    const car = S.car; if (!car) return;
    if (car.mode === 'coach' && car.club) {
      const c = S.clubs[car.club];
      if (car.press && (!S.fx[car.press.fid] || S.fx[car.press.fid].done)) car.press = null;
      if (!car.press && S.day - (car.pressD == null ? -99 : car.pressD) >= 30) { const f = Car.next(S.day, S.day + 3); if (f && big(f)) { car.press = { fid: f.id, a: -1 }; car.pressD = S.day; } }
      // Jugend: im Sommer kümmert sich der Co-Trainer – wenn du das nicht selbst machen willst
      const y = car.youth; if (y && !y.done && c && T.window(pd) === 1 && S.day % 5 === 0) { y.done = 1; if (co().yth) y.ids.forEach(id => { const p = S.pl[id]; if (!p || p.cl !== c.id || p.loan || c.sq.length <= 22) return; const a = Car.youthAdvice(p, c); if (a === 1) Car.loanOut(p); else if (a === 2 && p.pot < c.lvl - 9) Car.release(p); }); }
    } else if (car.mode === 'player') {
      const p = S.pl[car.pid]; if (!p) return;
      if (p.ret) { if (!car.retN) { car.retN = 1; car.newOffer = 1; car.note = p.n + ' hat seine Karriere beendet.'; } return; }
      const nt = S.nats[p.nat], inSq = !!nt && (nt.sq || []).indexOf(p.id) >= 0;
      if (inSq && !car.natIn) { car.natIn = 1; FS.news('info', p.n + ' wird zum ersten Mal für die Nationalmannschaft nominiert (' + FS.tn(p.nat) + ').', 'career', 1); car.newOffer = 1; car.note = 'Du wurdest zum ersten Mal für die Nationalmannschaft nominiert!'; }
      if (p.i[0] > 0 && !car.cap1) { car.cap1 = 1; FS.news('info', p.n + ' hat sein erstes Länderspiel für ' + FS.tn(p.nat) + ' gemacht.', 'career', 1); }
      // Leihe: junge Spieler ohne Einsätze bekommen Angebote kleinerer Vereine
      if (p.cl && !p.loan && age(p) <= 22 && T.window(pd) && !(car.off || []).some(o => o.loan) && R.rnd() < 0.05) {
        const c = S.clubs[p.cl]; if (c && Car.rank(p, c) > START[p.pos] + 2) { const d = loanClub(p, c.id); if (d && Car.rank(p, d) <= START[p.pos] + 1) { car.off.push({ id: ++car.oid, c: d.id, loan: 1, fee: 0, exp: S.day + 14, role: 'Leihe · ' + Car.role(p, d), yrs: 1 }); car.newOffer = 1; car.note = d.n + ' möchte dich für eine Saison ausleihen.'; FS.news('tr', d.n + ' möchte ' + p.n + ' für eine Saison ausleihen. Du entscheidest.', 'career', 1); } }
      }
    }
  };

  // ---------- Erweiterungen bestehender Abläufe ----------
  { const o = Car.start; Car.start = function (x) { const car = o(x); car.co = { xi: 1, tac: 1, yth: 1 }; if (car.mode === 'player') { const p = S.pl[car.pid]; if (p && p.i[0] > 0) { car.natIn = 1; car.cap1 = 1; } Car.setPGoal(); } return car; }; }
  { const o = Car.playerSeason; Car.playerSeason = function (Y, pos) { const car = S.car, p = S.pl[car.pid], pre = p && !p.ret ? { g: p.s[1], a: p.s[2], sp: p.s[0], v: r1(FS.val(p)), ok: car.pg ? (pgVal(car.pg, p) >= car.pg.n ? 1 : 0) : null, gt: car.pg ? pgTxt(car.pg) : '' } : null; o(Y, pos); if (pre && car.ph && car.ph.length) Object.assign(car.ph[car.ph.length - 1], pre); }; }
  { const o = Car.seasonEnd; Car.seasonEnd = function (Y, pos, cupR, euR) {
    const car = S.car, cid = car && car.mode === 'coach' ? car.club : 0, gl = car && car.goal, n0 = car ? (car.titles || []).length : 0; o(Y, pos, cupR, euR);
    // Geld vom Vorstand: wer das Ziel erreicht, bekommt mehr für Transfers – wer es verfehlt, weniger
    if (cid && car.club === cid && gl && pos[cid]) { const c = S.clubs[cid], p = pos[cid], won = (car.titles || []).length - n0; let d = p <= gl.min ? Math.max(2, c.bud * 0.15) + (gl.min - p) * Math.max(0.5, c.bud * 0.02) : -Math.min(c.bud * 0.2, c.bud * 0.05 * (p - gl.min)); d = r1(d + won * Math.max(3, c.bud * 0.1)); c.bud = Math.max(0, r1(c.bud + d)); car.budMsg = { y: S.year, d: d, ok: p <= gl.min ? 1 : 0 }; }
  }; }
  { const o = Car.seasonStart; Car.seasonStart = function () { o(); const car = S.car; if (car && car.mode === 'player') Car.setPGoal(); }; }
  const leave = () => { const car = S.car, c = car && car.club && S.clubs[car.club]; if (c) c.sq.forEach(id => { const p = S.pl[id]; if (p) { delete p.mo; delete p.fo; delete p.moW; delete p.tg; } }); if (car) { car.youth = null; car.press = null; car.std = null; car.budMsg = null; car.trUp = null; } };
  ['fire', 'takeJob'].forEach(k => { const o = Car[k]; Car[k] = function (a) { leave(); return o(a); }; });

  // =====================================================================================================
  if (!U) return; // ohne Oberfläche (Tests) ist hier Schluss
  const esc = U.esc, done = msg => { FS.Store.save(); U.render(true); if (msg) U.toast(msg); };
  const pn = id => { const p = S.pl[id]; return p ? esc(p.n) : '–'; };
  const seg = (act, cur, list, extra) => '<span class="seg">' + list.map(x => '<button class="btn sm' + (cur === x[1] ? ' on' : '') + '" data-act="' + act + '" data-v="' + x[1] + '"' + (extra || '') + '>' + x[0] + '</button>').join('') + '</span>';
  Car.coBtn = () => co().xi ? '<span class="chk small">✓ Der Co-Trainer stellt vor jedem Spiel auf</span>' : '<span class="mut small">Du stellst selbst auf.</span>';
  { const o = U.acts.carauto; U.acts.carauto = el => { co().xi = 1; o(el); FS.Store.save(); }; }

  // Gegner-Vorschau mit Tipp des Co-Trainers (pm = im Fenster vor dem Anpfiff)
  Car.preview = function (f, pm) {
    const car = S.car; if (!car || car.mode !== 'coach') return ''; const t = Car.team(), opp = f.h === t ? f.a : f.h, oc = typeof opp === 'number' ? S.clubs[opp] : null, pool = FS.pool(opp) || [], comp = S.comps[f.c] || {};
    const lm = Math.round(M.level(t)), lo = Math.round(M.level(opp)), tp = Car.tip(f), tc = Car.tac(), day = Math.max(S.day, f.d);
    const star = pool.slice().sort((a, b) => b.r - a.r)[0], sc = oc ? pool.filter(p => p.s[1] > 0).sort((a, b) => b.s[1] - a.s[1])[0] : null, out = pool.filter(p => p.inj > day || (p.sus && oc)).sort((a, b) => b.r - a.r).slice(0, 4);
    const pos = oc && comp.lg ? C.pos(comp, opp) : 0, same = tc.m === tp.m && tc.s === tp.s;
    let h = '<div class="prev"><div class="row wrap sp"><div class="row wrap">' + U.team(opp, 24) + (pos ? '<span class="pill">Platz ' + pos + '</span>' : '') + (oc && oc.fl ? U.form(oc.fl) : '') + '</div><div class="small">Stärke: wir <b>' + lm + '</b> · Gegner <b>' + lo + '</b> ' + (lm - lo > 2 ? '<span class="chk">wir sind stärker</span>' : lo - lm > 2 ? '<span class="cx-bad">Gegner ist stärker</span>' : '<span class="mut">etwa gleich</span>') + '</div></div>';
    h += '<div class="small mut" style="margin-top:6px">' + (star ? 'Bester Spieler: <b class="lk" data-go="player/' + star.id + '">' + esc(star.n) + '</b> (' + Math.round(star.r) + ')' : '') + (sc ? ' · Torjäger: <b>' + esc(sc.n) + '</b> (' + sc.s[1] + (sc.s[1] === 1 ? ' Tor)' : ' Tore)') : '') + (out.length ? ' · Es fehlen: ' + out.map(p => esc(p.n) + ' (' + Math.round(p.r) + ')').join(', ') : pool.length ? ' · Beim Gegner fehlt kein wichtiger Spieler.' : '') + (Car.oppTxt ? Car.oppTxt(opp) : '') + '</div>';
    h += '<div class="tipbox"><b>Co-Trainer:</b> ' + tp.txt + ' <span class="mut">(' + TAC_M[tp.m] + ' · ' + TAC_S[tp.s] + ')</span> ' + (co().tac ? '<span class="chk small">✓ wird so eingestellt</span>' : same ? '<span class="chk small">✓ so ist es eingestellt</span>' : '<button class="btn sm" data-act="cartip" data-id="' + f.id + '">Tipp übernehmen</button>') + '</div>';
    const pr = car.press;
    if (pr && pr.fid === f.id) h += '<div class="tipbox"><b>Pressekonferenz.</b> ' + PQ[0] + (pr.a >= 0 ? ' Du hast gesagt: <b>' + PA[pr.a] + '</b>' : '<div class="row wrap" style="margin-top:6px">' + PA.map((a, i) => '<button class="btn sm" data-act="carpress" data-v="' + i + '" title="' + esc(PT[i]) + '">' + a + '</button>').join('') + '</div><div class="mut small" style="margin-top:4px">' + PT.join(' ') + ' Ohne Antwort spricht der Pressesprecher – dann passiert nichts.</div>') + '</div>';
    return h + '</div>';
  };
  // Karte nach „Nächstes Spiel“: Vorschau und Nachricht des Vorstands zum Geld
  Car.x1 = function (car, t, c) {
    const f = Car.next(); let h = ''; const sr = car.sr || [0, 0, 0], lh = (car.hist || []).slice(-1)[0];
    if (fresh() && lh && lh.y === S.year - 1) h += '<div class="carnote good"><b>Die Saison ' + esc(FS.seasonName(S.year)) + ' hat begonnen.</b> Letzte Saison: ' + (lh.pos ? 'Platz ' + lh.pos + (lh.min ? ' (Ziel: mindestens Platz ' + lh.min + ')' : '') : esc(lh.tn)) + (lh.tit && lh.tit.length ? ' · Titel: ' + esc(lh.tit.join(', ')) : '') + '. Mit „Mein nächstes Spiel“ oben geht es weiter.</div>';
    if (f) { Car.pre(f); h += U.card('Gegner-Vorschau', Car.preview(f)); }
    const b = car.budMsg; if (c && b && b.y === S.year && b.d) h += '<div class="carnote ' + (b.d > 0 ? 'good' : 'bad') + '">Vorstand: ' + (b.ok ? 'Saisonziel erreicht' : 'Saisonziel verfehlt') + ' – das Transferbudget wurde um <b>' + FS.money(Math.abs(b.d)) + '</b> ' + (b.d > 0 ? 'erhöht' : 'gekürzt') + '.</div>';
    return h;
  };
  // Karte vor dem Kader: Co-Trainer, Training, Standards, Stimmung, Jugend
  Car.x2 = function (car, t, c) {
    const cc = co(), tg = (k, txt) => '<button class="btn sm' + (cc[k] ? ' on' : '') + '" data-act="carco" data-k="' + k + '">' + (cc[k] ? '✓ ' : '') + txt + '</button>';
    let h = '<div class="dirbox"><div class="b">Was der Co-Trainer für dich erledigt</div><div class="row wrap mt">' + tg('xi', 'Aufstellung') + tg('tac', 'Taktik') + (c ? tg('yth', 'Jugend') : '') + '</div><div class="mut small mt">Grün heißt: Das läuft von allein. Du kannst jederzeit selbst eingreifen – dann hält er sich bei diesem Punkt raus.</div></div>';
    if (c) { const tm = car.train == null ? 3 : car.train, m = Car.trainMode();
      h += '<div class="dirbox"><div class="row wrap sp"><div class="b">Training</div>' + seg('cartrain', tm, [['Automatisch', 3], ['Locker', 0], ['Normal', 1], ['Hart', 2]]) + '</div><div class="mut small mt">Heute: <b>' + TRN[m] + '</b>. Locker = schnelle Erholung. Hart = junge Spieler werden schneller besser, aber alle erholen sich langsamer. Automatisch: vor Spielen locker, in freien Wochen hart.</div>' +
        ((car.trUp || []).length ? '<div class="small mt">Im Training besser geworden: ' + car.trUp.filter(x => S.pl[x[1]]).map(x => pn(x[1]) + ' (' + Math.round(S.pl[x[1]].r) + ')').join(', ') + '</div>' : '') + '</div>'; }
    // Standards und Kapitän
    const st = Car.std(), xi = ((car.xi || {}).ids || []).map(id => S.pl[id]).filter(Boolean).sort((a, b) => b.r - a.r), cur = car.std || {};
    const sel = (k, lab) => '<label class="mut small">' + lab + ' <select class="sel" data-chg="carstd" data-k="' + k + '"><option value="0">Co-Trainer: ' + pn(st[k]) + '</option>' + xi.map(p => '<option value="' + p.id + '"' + (!st.auto[k] && cur[k] === p.id ? ' selected' : '') + '>' + esc(p.n) + ' (' + Math.round(p.r) + ')</option>').join('') + '</select></label>';
    if (xi.length) h += '<div class="dirbox"><div class="b">Standards und Kapitän</div><div class="row wrap mt">' + sel('pk', 'Elfmeter') + sel('fk', 'Freistoß') + sel('cap', 'Kapitän') + '</div><div class="mut small mt">Der Elfmeterschütze schießt alle Elfmeter, der Freistoßschütze trifft ab und zu direkt. Steht der Kapitän bei einem Sieg auf dem Platz, steigt die Stimmung stärker.</div></div>';
    if (c) {
      // Stimmung und Form
      const sq = c.sq.map(id => S.pl[id]).filter(Boolean), sad = sq.filter(p => p.mo != null && p.mo < 45).sort((a, b) => a.mo - b.mo).slice(0, 6), hot = sq.filter(p => p.fo > 0.6).sort((a, b) => b.fo - a.fo).slice(0, 5), cold = sq.filter(p => p.fo < -0.6).sort((a, b) => a.fo - b.fo).slice(0, 5);
      let avg = 0, n = 0; sq.forEach(p => { avg += p.mo == null ? 70 : p.mo; n++; }); avg = n ? Math.round(avg / n) : 70;
      h += '<div class="dirbox"><div class="row wrap sp"><div class="b">Stimmung und Form</div><span class="small">Stimmung im Kader: <b>' + avg + ' von 100</b></span></div><div class="small mt">' +
        (sad.length ? '<div>Unzufrieden (spielen zu selten): ' + sad.map(p => '<b class="lk" data-go="player/' + p.id + '">' + esc(p.n) + '</b> ' + Math.round(p.mo) + (p.want ? ' <span class="pill r">will weg</span>' : '') + (p.prom ? ' <span class="pill y">Einsätze versprochen</span>' : Car.promise ? ' <button class="btn sm" data-act="carprom" data-id="' + p.id + '">Einsätze versprechen</button>' : '')).join(', ') + '</div>' : '<div class="mut">Niemand ist unzufrieden.</div>') +
        (hot.length ? '<div>In Form: ' + hot.map(p => esc(p.n)).join(', ') + '</div>' : '') + (cold.length ? '<div>Außer Form: ' + cold.map(p => esc(p.n)).join(', ') + '</div>' : '') +
        '</div><div class="mut small mt">Wer oft spielt und gute Noten bekommt, wird stärker. Wer lange nur auf der Bank sitzt, wird unzufrieden, spielt schwächer und will irgendwann weg. Der Co-Trainer achtet beim Aufstellen darauf.</div></div>';
      // Jugend
      const y = car.youth, ys = y && y.y === S.year ? y.ids.map(id => S.pl[id]).filter(p => p && p.cl === c.id && !p.ret) : [];
      if (ys.length) h += '<div class="dirbox"><div class="b">Jugend – neue Talente dieser Saison</div><table class="mt"><thead><tr><th>Spieler</th><th>Pos</th><th class="n">Alter</th><th class="c">Stärke</th><th class="c">Talent</th><th>Rat des Co-Trainers</th><th></th></tr></thead><tbody>' + ys.map(p => { const a = Car.youthAdvice(p, c); return '<tr><td><b class="lk" data-go="player/' + p.id + '">' + esc(p.n) + '</b></td><td>' + esc(FS.POSN[p.pos]) + '</td><td class="n">' + age(p) + '</td><td class="c">' + Math.round(p.r) + '</td><td class="c">' + Math.round(p.pot) + '</td><td class="small">' + ['Behalten – großes Talent', 'Verleihen, damit er spielt', 'Reicht wohl nicht für uns'][a] + '</td><td class="r"><button class="btn sm" data-act="caryl" data-id="' + p.id + '">Verleihen</button> <button class="btn sm" data-act="caryr" data-id="' + p.id + '">Abgeben</button></td></tr>'; }).join('') + '</tbody></table><div class="mut small mt">' + (cc.yth ? 'Der Co-Trainer verleiht im Sommer von allein, wen er verleihen würde.' : 'Du entscheidest selbst.') + ' Verliehene Spieler kommen nach einer Saison zurück.</div></div>';
    }
    return U.card('Co-Trainer und Mannschaft', h);
  };
  // Spieler: Saisonziel und Entwicklung als Kurve
  Car.x3 = function (car, p, c) {
    const ph = (car.ph || []).slice(), pts = ph.map(x => ({ y: x.y, r: x.r, v: x.v, g: x.g })); pts.push({ y: S.year, r: Math.round(p.r), v: r1(FS.val(p)), g: p.s[1], now: 1 });
    let h = '';
    const pg = car.pg; if (pg && pg.y === S.year && c) { const v = pgVal(pg, p), pc = Math.min(100, Math.round(v / pg.n * 100)); h += '<div class="b">Saisonziel: ' + pgTxt(pg) + '</div><div class="row sp small"><span class="mut">bisher ' + v + '</span><b>' + (v >= pg.n ? '✓ geschafft' : pc + ' %') + '</b></div><div class="confbar"><i style="width:' + pc + '%"></i></div>'; }
    if (pts.length >= 2) {
      const Wd = 600, Hd = 150, lo = Math.min.apply(null, pts.map(x => x.r)) - 2, hi = Math.max.apply(null, pts.map(x => x.r)) + 2, X = i => 30 + i * (Wd - 60) / (pts.length - 1), Y = r => Hd - 26 - (r - lo) / (hi - lo) * (Hd - 52);
      h += '<div class="b mt">Deine Entwicklung</div><svg viewBox="0 0 ' + Wd + ' ' + Hd + '" style="width:100%;max-width:640px;height:auto;display:block"><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="' + pts.map((x, i) => X(i).toFixed(1) + ',' + Y(x.r).toFixed(1)).join(' ') + '"/>' + pts.map((x, i) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x.r).toFixed(1) + '" r="4" fill="var(--acc)"/><text x="' + X(i).toFixed(1) + '" y="' + (Y(x.r) - 9).toFixed(1) + '" text-anchor="middle" fill="var(--txt)" font-size="13" font-weight="700">' + x.r + '</text><text x="' + X(i).toFixed(1) + '" y="' + (Hd - 6) + '" text-anchor="middle" fill="var(--mut)" font-size="11">' + (x.now ? 'jetzt' : esc(FS.seasonName(x.y))) + '</text>').join('') + '</svg>';
      h += '<table class="mt"><thead><tr><th>Saison</th><th class="c">Stärke</th><th class="n">Tore</th><th class="n">Marktwert</th><th>Saisonziel</th></tr></thead><tbody>' + ph.slice().reverse().map(x => '<tr><td>' + esc(FS.seasonName(x.y)) + '</td><td class="c">' + x.r + '</td><td class="n">' + (x.g == null ? '–' : x.g) + '</td><td class="n">' + (x.v == null ? '–' : FS.money(x.v)) + '</td><td class="small">' + (x.gt ? esc(x.gt) + (x.ok ? ' <span class="chk">✓</span>' : ' <span class="cx-bad">✗</span>') : '–') + '</td></tr>').join('') + '</tbody></table>';
    } else h += '<div class="mut small mt">Die Kurve deiner Entwicklung erscheint nach der ersten Saison.</div>';
    return U.card('Ziel und Entwicklung', h);
  };
  // Spieler: Rückblick zum Karriereende
  Car.x4 = function (car, p) {
    const cl = []; (p.car || []).forEach(x => { if (x[1] && cl.indexOf(x[1]) < 0) cl.push(x[1]); }); let sp = 0, to = 0; (p.car || []).forEach(x => { sp += x[2]; to += x[3]; });
    return U.card('Karriereende – dein Rückblick', '<div class="small">' + esc(p.n) + ' hört auf. In dieser Welt (seit ' + esc(FS.seasonName(FS.DB.year)) + '): <b>' + sp + ' Spiele</b> und <b>' + to + ' Tore</b>. Beste Stärke: <b>' + Math.round(p.pk) + '</b>. Länderspiele: <b>' + p.i[0] + '</b>. Titel: <b>' + (car.titles || []).length + '</b>.</div><div class="row wrap mt">' + cl.map(id => S.clubs[id] ? U.team(id, 22) : '').join('') + '</div><div class="row wrap mt"><button class="btn primary" data-act="cartocoach">Als Trainer weitermachen</button><span class="mut small">Du bekommst Angebote von Vereinen und beginnst eine Trainerlaufbahn in derselben Welt.</span></div>');
  };

  // neue Saison, aber noch kein eigenes Spiel gespielt?
  const fresh = () => { const car = S.car; if (!car) return false; if (car.mode === 'coach') { const r = car.sr || [0, 0, 0]; return !!(car.club || car.nat) && r[0] + r[1] + r[2] === 0 && (car.hist || []).length > 0; } const p = S.pl[car.pid]; return !!p && !p.ret && p.s[0] === 0 && (p.car || []).length > 0 && (car.ph || []).length > 0; };
  // Saisonrückblick: klarer Hinweis, wie es in die neue Saison weitergeht
  setTimeout(() => { const o = U.pages.history; if (!o) return; U.pages.history = function (tab, arg) { const h = o(tab, arg); return S && S.car && (tab === 'rueckblick' || !tab) && fresh() ? '<div class="carnote good"><div class="row wrap sp"><span><b>Die Saison ' + esc(FS.seasonName(S.year)) + ' hat begonnen.</b> Deine Karriere geht einfach weiter.</span><span class="row wrap"><button class="btn primary" data-act="cargo">Weiter zu meinem nächsten Spiel</button><button class="btn" data-go="career">Zur Karriere</button></span></div></div>' + h : h; }; }, 0);
  U.acts.carco = el => { const c = co(), k = el.dataset.k; c[k] = c[k] ? 0 : 1; if (k === 'xi' && c.xi) Car.auto(); done(c[k] ? 'Das übernimmt jetzt der Co-Trainer.' : 'Das machst du jetzt selbst.'); };
  U.acts.cartrain = el => { S.car.train = +el.dataset.v; done('Training: ' + (S.car.train === 3 ? 'Automatisch' : TRN[S.car.train]) + '.'); };
  U.acts.carstd = el => { const st = S.car.std = S.car.std || {}; st[el.dataset.k] = +el.value || 0; done(); };
  U.acts.cartip = el => { const f = S.fx[+el.dataset.id]; if (!f) return; const tp = Car.tip(f); S.car.tac = { m: tp.m, s: tp.s }; done('Taktik übernommen: ' + TAC_M[tp.m] + ' · ' + TAC_S[tp.s] + '.'); };
  U.acts.carpress = el => { Car.pressAnswer(+el.dataset.v); FS.Store.save(); const pm = el.closest('.prev'); if (pm && S.car.press) { const f = S.fx[S.car.press.fid]; if (f) { pm.outerHTML = Car.preview(f, 1); U.toast('Antwort gegeben.'); return; } } U.render(true); };
  U.acts.caryl = el => { const p = S.pl[+el.dataset.id]; if (!p) return; const d = Car.loanOut(p); FS.Season.refresh(); done(d ? p.n + ' spielt eine Saison für ' + d.n + '.' : 'Im Moment will ihn kein Verein ausleihen.'); };
  U.acts.caryr = el => { const p = S.pl[+el.dataset.id]; if (!p || !confirm(p.n + ' wirklich abgeben? Er ist dann ohne Verein.')) return; Car.release(p); FS.Season.refresh(); done(p.n + ' hat den Verein verlassen.'); };
  U.acts.cartocoach = () => { if (!confirm('Als Trainer weitermachen?')) return; if (Car.toCoach()) { U.go('career'); done('Du bist jetzt Trainer und suchst einen Verein.'); } };
})(typeof window !== 'undefined' ? window : globalThis);
