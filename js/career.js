/* Fußball-Welt-Simulator – Karriere: als Trainer (Verein ODER Nationalteam) oder als Spieler */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, W = FS.W, C = FS.Comp, M = FS.Match, T = FS.Transfer, G = FS.Gen, R = FS.R, U = FS.UI; let S = null; FS._subs.push(s => S = s);
  const Car = FS.Career = {};
  const MIN = [2, 6, 6, 4], IDEAL = [3, 8, 8, 6], START = [1, 4, 3, 3], LINE = ['Tor', 'Abwehr', 'Mittelfeld', 'Sturm'], IN = ['im Tor', 'in der Abwehr', 'im Mittelfeld', 'im Sturm'], NOM = ['Das Tor', 'Die Abwehr', 'Das Mittelfeld', 'Der Sturm'];
  const age = p => D.p(S.day).y - p.by;
  const lastDay = c => { let d = 0; (c.fx || []).forEach(id => { const f = S.fx[id]; if (f && f.d > d) d = f.d; }); return d || 1e9; }; // letzter Spieltag eines Wettbewerbs
  const squad = c => { const by = [[], [], [], []]; c.sq.forEach(id => { const p = S.pl[id]; if (p) by[p.pos].push(p); }); by.forEach(a => a.sort((x, y) => y.r - x.r)); return by; };

  // Sportdirektoren großer Vereine (Stand: mein Wissen bis Mitte 2026 – kann veraltet sein, der Name lässt sich in der Karriere ändern).
  // [Teil des Vereinsnamens, Name, Können]
  const DIRS = [['bayern m', 'Max Eberl', 86], ['dortmund', 'Ole Book', 80], ['leverkusen', 'Simon Rolfes', 88], ['rb leipzig', 'Marcel Schäfer', 80], ['eintracht frankfurt', 'Markus Krösche', 91], ['stuttgart', 'Fabian Wohlgemuth', 84], ['freiburg', 'Klemens Hartenbach', 83], ['werder', 'Clemens Fritz', 75], ['mönchengladbach', 'Rouven Schröder', 78], ['union berlin', 'Horst Heldt', 74], ['hoffenheim', 'Andreas Schicker', 82], ['mainz', 'Niko Bungert', 77], ['augsburg', 'Benni Weber', 70], ['hamburger', 'Claus Costa', 73], ['1. fc köln', 'Thomas Kessler', 73], ['pauli', 'Andreas Bornemann', 78], ['schalke', 'Youri Mulder', 68],
    ['manchester city', 'Hugo Viana', 88], ['liverpool', 'Richard Hughes', 88], ['arsenal', 'Andrea Berta', 90], ['chelsea', 'Paul Winstanley', 80], ['manchester united', 'Jason Wilcox', 74], ['tottenham', 'Johan Lange', 76], ['newcastle', 'Ross Wilson', 78], ['aston villa', 'Roberto Olabe', 82], ['brighton', 'Jason Ayto', 80], ['brentford', 'Phil Giles', 86],
    ['real madrid', 'Juni Calafat', 92], ['fc barcelona', 'Deco', 84], ['atlético madrid', 'Mateu Alemany', 86], ['athletic', 'Mikel González', 80], ['villarreal', 'Miguel Ángel Tena', 80], ['sevilla', 'Antonio Cordón', 76], ['betis', 'Manu Fajardo', 80], ['real sociedad', 'Erik Bretos', 72],
    ['inter mai', 'Piero Ausilio', 88], ['ac mai', 'Igli Tare', 82], ['juventus', 'Marco Ottolini', 76], ['neapel', 'Giovanni Manna', 86], ['as rom', 'Frederic Massara', 82], ['atalanta', "Tony D'Amico", 86], ['lazio', 'Angelo Fabiani', 72], ['florenz', 'Fabio Paratici', 82], ['bologna', 'Giovanni Sartori', 92],
    ['paris saint', 'Luís Campos', 92], ['marseille', 'Medhi Benatia', 80], ['monaco', 'Thiago Scuro', 80], ['lyon', 'Matthieu Louis-Jean', 72], ['ajax', 'Jordi Cruyff', 76], ['psv', 'Earnest Stewart', 82], ['benfica', 'Mário Branco', 78], ['sporting', 'Bernardo Palmeiro', 76]];
  Car.dirFor = function (c) { const n = c.n.toLowerCase(), d = DIRS.filter(x => n.indexOf(x[0]) >= 0)[0]; return d ? { n: d[1], r: d[2], real: 1 } : { n: G.name(c.c), r: FS.clamp(Math.round(c.rep - 6 + R.gauss() * 5), 50, 88) }; };

  // ---------- Grundlagen ----------
  Car.team = () => { const c = S.car; if (!c) return null; if (c.mode === 'coach') return c.club || c.nat; const p = S.pl[c.pid]; return p && p.cl ? p.cl : null; };
  Car.mine = function (f) {
    const c = S && S.car; if (!c || !f) return false;
    if (c.mode === 'coach') { const t = c.club || c.nat; return f.h === t || f.a === t; }
    const p = S.pl[c.pid]; if (!p || p.ret || p.inj > Math.max(S.day, f.d)) return false;
    if (p.cl && (f.h === p.cl || f.a === p.cl)) return true;
    return (f.h === p.nat || f.a === p.nat) && !!S.nats[p.nat] && (S.nats[p.nat].sq || []).indexOf(p.id) >= 0;
  };
  Car.next = function (from, to) { for (let d = from == null ? S.day - 40 : from, e = to == null ? S.day + 420 : to; d <= e; d++) { const l = S.days[d]; if (!l) continue; for (let i = 0; i < l.length; i++) { const f = S.fx[l[i]]; if (f && !f.done && Car.mine(f)) return f; } } return null; };
  // muss die Simulation anhalten? (eigenes Spiel morgen oder ein neues Angebot)
  Car.block = function () { if (!S || !S.car) return null; if (S.car.newOffer) return true; return Car.next(S.day - 40, S.day + 1); };
  Car.start = function (o) {
    const car = { mode: o.mode, since: S.year, log: [], off: [], oid: 0 };
    if (o.mode === 'coach' && o.club) { const c = S.clubs[o.club]; car.club = c.id; car.name = (c.coach && c.coach.n) || G.name(c.c); if (!c.coach) c.coach = { n: car.name, r: Math.round(c.rep - 2), y: S.year }; car.dir = Car.dirFor(c); S.fav = c.id; }
    else if (o.mode === 'coach') { car.nat = o.nat; car.name = (FS.NATCOACH && FS.NATCOACH[o.nat]) || 'Nationaltrainer'; }
    else { car.pid = o.pid; }
    car.rec = [0, 0, 0, 0, 0]; car.sr = [0, 0, 0, 0, 0]; car.hist = []; car.titles = []; car.jobs = []; car.prop = [];
    S.car = car; if (car.mode === 'coach') { Car.auto(); if (car.club) { car.conf = 60; car.cg = 0; car.cr = S.clubs[car.club].coach.r; Car.setGoal(); } } return car;
  };
  Car.end = () => { delete S.car; };

  // ---------- Aufstellung ----------
  Car.avail = (p, t) => !(p.inj > S.day) && !(p.sus && typeof t === 'number');
  // Co-Trainer: beste Elf nach Stärke und Frische – müde Spieler bekommen eine Pause
  Car.eff = p => p.r + (Car.effMod ? Car.effMod(p) : 0);
  Car.auto = function () {
    const t = Car.team(); if (t == null) return; const by = [[], [], [], []]; (FS.pool(t) || []).forEach(p => { if (Car.avail(p, t)) by[p.pos].push(p); }); by.forEach(l => l.sort((a, b) => Car.eff(b) - Car.eff(a)));
    let bf = 0, bs = -1e9; M.FORM.forEach((F, i) => { let s = 0; for (let k = 1; k < 4; k++) for (let j = 0; j < F[k - 1]; j++) s += by[k][j] ? Car.eff(by[k][j]) : 38; if (s > bs) { bs = s; bf = i; } });
    const F = M.FORM[bf], ids = []; if (by[0][0]) ids.push(by[0][0].id); for (let k = 1; k < 4; k++) for (let j = 0; j < F[k - 1]; j++) if (by[k][j]) ids.push(by[k][j].id);
    S.car.xi = { f: bf, ids: ids };
  };
  Car.valid = function () {
    const t = Car.team(), xi = S.car.xi; if (!xi || !M.FORM[xi.f]) return 'Es gibt noch keine Aufstellung.';
    const pool = FS.pool(t) || [], by = {}; pool.forEach(p => { by[p.id] = p; }); const cnt = [0, 0, 0, 0];
    for (let i = 0; i < xi.ids.length; i++) { const p = by[xi.ids[i]]; if (!p) return 'Ein aufgestellter Spieler ist nicht mehr im Kader.'; if (!Car.avail(p, t)) return p.n + ' ist ' + (p.inj > S.day ? 'verletzt' : 'gesperrt') + '.'; cnt[p.pos]++; }
    // Notfall: sind in einer Reihe nicht genug Spieler einsatzfähig, darf sie kleiner sein – sonst könnte das Spiel nie angepfiffen werden
    const can = [0, 0, 0, 0]; pool.forEach(p => { if (Car.avail(p, t)) can[p.pos]++; }); const short = (k, need) => cnt[k] < need && cnt[k] === can[k];
    const F = M.FORM[xi.f]; if (cnt[0] !== 1 && !short(0, 1)) return 'Du brauchst genau einen Torwart.';
    for (let k = 1; k < 4; k++) if (cnt[k] !== F[k - 1] && !short(k, F[k - 1])) return 'Im System ' + F.join('-') + ' brauchst du ' + F[k - 1] + ' Spieler für ' + LINE[k] + ' (jetzt ' + cnt[k] + ').';
    return '';
  };

  // ---------- Fitness: wer spielt, wird müde und muss sich erholen (die Regeln für alle Vereine stehen in career2.js) ----------
  const fitOf = p => p.fit == null ? 100 : Math.min(100, p.fit + 4.5 * Math.max(0, S.day - (p.fd == null ? S.day : p.fd))); // erholt sich von allein: 4,5 Punkte am Tag
  Car.fit = fitOf;

  // ---------- Taktik und Eingreifen im laufenden Spiel ----------
  const TAC_M = ['Defensiv', 'Normal', 'Offensiv'], TAC_S = ['Ausgewogen', 'Pressing', 'Konter', 'Ballbesitz'];
  const TAC_MT = ['Defensiv: weniger Gegentore, aber auch weniger eigene Tore.', 'Normal: keine Besonderheit.', 'Offensiv: mehr eigene Tore, aber hinten offener.'];
  const TAC_ST = ['', 'Pressing: mehr eigene Tore und mehr Gelbe Karten – gut gegen Schwächere, riskant gegen Stärkere.', 'Konter: gut gegen stärkere Gegner, schlecht gegen schwächere.', 'Ballbesitz: gut gegen schwächere Gegner (weniger Gegentore), gegen stärkere bringt es wenig.'];
  Car.tac = () => { const t = S.car && S.car.tac; return t ? { m: t.m, s: t.s } : { m: 1, s: 0 }; };
  // wer steht in Minute t auf dem Platz? je Seite: on (jetzt auf dem Platz), all (alle bisher eingesetzten), gone (dürfen nicht mehr rein), used (Wechsel), hurt
  Car.pitch = function (f, t) {
    const out = [];
    for (let sd = 0; sd < 2; sd++) {
      const l = f.l ? f.l[sd] : [], inAll = {}, ev = (f.ev || []).filter(e => e[2] === sd); ev.forEach(e => { if (e[1] === 's') inAll[e[3]] = 1; });
      const start = []; for (let i = 0; i < l.length; i += 2) if (!inAll[l[i]]) start.push(l[i]);
      const on = start.slice(), all = start.slice(), gone = {}, hurt = {}, yel = {}; let used = 0;
      ev.forEach(e => { if (e[0] > t) return; if (e[1] === 's') { const i = on.indexOf(e[4]); if (i >= 0) on.splice(i, 1); gone[e[4]] = 1; on.push(e[3]); all.push(e[3]); used++; } else if (e[1] === 'r' || e[1] === 'yr') { const i = on.indexOf(e[3]); if (i >= 0) on.splice(i, 1); gone[e[3]] = 1; } else if (e[1] === 'i') hurt[e[3]] = 1; else if (e[1] === 'y') yel[e[3]] = 1; });
      out.push({ on: on, all: all, gone: gone, used: used, hurt: hurt, yel: yel });
    }
    return out;
  };
  // Spiel ab Minute t neu weiterspielen. o: { ids: eigene Spieler auf dem Platz, subs: [[rein, raus], …], tac }
  Car.replay = function (fid, t, o) {
    const sn = Car._snap; if (!sn || sn.fid !== fid) return false;
    const f0 = S.fx[fid], tid = Car.team(), own = f0.h === tid ? 0 : 1, opp = own ? f0.h : f0.a, st = Car.pitch(f0, t), ev = f0.ev.filter(e => e[0] <= t).map(e => e.slice());
    (o.subs || []).forEach(x => { ev.push([t, 's', own, x[0], x[1]]); st[own].gone[x[1]] = 1; st[own].all.push(x[0]); st[own].used++; });
    FS.setState(structuredClone(sn.S)); S.car.tac = { m: o.tac.m, s: o.tac.s };
    M.lineups = {}; M.lineups[tid] = { ids: o.ids.slice(), f: S.car.xi ? S.car.xi.f : 0, tac: o.tac, own: o.co ? 0 : 1, fit: 1, pk: Car.stdOf ? Car.stdOf('pk') : 0, fk: Car.stdOf ? Car.stdOf('fk') : 0 }; M.lineups[opp] = { ids: st[1 - own].on, f: -1 };
    M.resume = { id: fid, t: t, ev: ev, old: [st[0].all, st[1].all], gone: Object.assign({}, st[0].gone, st[1].gone), used: [st[0].used, st[1].used], fm: sn.fm };
    try { FS.Sim.playFx(fid, null, true); } finally { M.lineups = null; M.resume = null; }
    return true;
  };
  // eigenes Spiel spielen (ohne Oberfläche); snap = Schnappschuss für späteres Eingreifen anlegen
  Car.playMine = function (f, snap) {
    const car = S.car, sn = snap && car.mode === 'coach' ? { fid: f.id, S: structuredClone(S) } : null; Car._snap = null;
    if (car.mode === 'coach') { if (Car.pre) Car.pre(f); M.lineups = {}; M.lineups[Car.team()] = { ids: car.xi.ids.slice(), f: car.xi.f, tac: Car.tac(), own: 0, fit: 1, pk: Car.stdOf ? Car.stdOf('pk') : 0, fk: Car.stdOf ? Car.stdOf('fk') : 0 }; }
    let n = 0; try { n = FS.Sim.playFx(f.id, null, true); } finally { M.lineups = null; }
    if (sn && n) { sn.fm = M.lastForm; Car._snap = sn; } return n;
  };

  // ---------- Sportdirektor: sinnvolle Käufe und Verkäufe für den eigenen Verein ----------
  const FOR = ['für das Tor', 'für die Abwehr', 'für das Mittelfeld', 'für den Sturm'], r1 = v => Math.round(v * 10) / 10;
  const doDeal = function (k, pl, other, fee, why) {
    const car = S.car, c = S.clubs[car.club], a = age(pl), from = k === 'in' ? other : c, to = k === 'in' ? c : other;
    T.move(pl, to, fee, 1); S.tm.push([S.day, pl.id, pl.n, from ? from.id : 0, to.id, r1(fee), pl.r, a]);
    car.log.unshift({ d: S.day, k: k, pid: pl.id, n: pl.n, r: Math.round(pl.r), a: a, c: other ? other.id : 0, fee: r1(fee), why: why }); if (car.log.length > 40) car.log.length = 40;
    FS.news('tr', 'Sportdirektor ' + car.dir.n + (k === 'in' ? ' holt ' : ' verkauft ') + pl.n + (other ? (k === 'in' ? ' von ' : ' an ') + other.n : '') + (fee > 0 ? ' für ' + FS.money(fee) : ' ablösefrei') + '. ' + why, 'player/' + pl.id, 1);
  };
  // Geschäft ausführen – oder, wenn du mitreden willst, erst vorschlagen
  Car.deal = function (k, pl, other, fee, why) { const car = S.car; if (!car.ask) { doDeal(k, pl, other, fee, why); return; } (car.prop || (car.prop = [])).push({ id: ++car.oid, k: k, pid: pl.id, c: other ? other.id : 0, fee: r1(fee), why: why, exp: S.day + 9 }); car.newOffer = 1; car.note = 'Der Sportdirektor braucht deine Entscheidung.'; };
  Car.propOk = function (id) {
    const car = S.car, x = (car.prop || []).filter(o => o.id === id)[0]; if (!x) return 'Der Vorschlag ist nicht mehr da.'; car.prop = car.prop.filter(o => o !== x);
    const c = S.clubs[car.club], pl = S.pl[x.pid], other = x.c ? S.clubs[x.c] : null; if (!pl || pl.ret) return 'Der Spieler ist nicht mehr zu haben.';
    if (x.k === 'in') { if ((pl.cl || 0) !== x.c) return pl.n + ' hat inzwischen den Verein gewechselt.'; if (x.fee > c.bud) return 'Dafür reicht das Geld nicht mehr.'; if (c.sq.length >= 30) return 'Der Kader ist voll.'; }
    else { if (pl.cl !== c.id) return pl.n + ' ist nicht mehr bei uns.'; if (!other || other.bud < x.fee) return 'Der Käufer hat das Geld nicht mehr.'; }
    doDeal(x.k, pl, other, x.fee, x.why); return '';
  };
  Car.propNo = function (id) { const car = S.car; car.prop = (car.prop || []).filter(o => o.id !== id); };
  // Kann der Sportdirektor diesen Wunschspieler holen? Gibt { ok, fee } oder { why } zurück.
  Car.wishCheck = function (q) {
    const car = S.car, c = S.clubs[car.club], sk = car.dir.r; if (!q || q.ret) return { why: 'Er spielt nicht mehr.' }; if (q.cl === c.id) return { why: 'Er spielt schon bei uns.' };
    if (q.loan) return { why: 'Er ist gerade verliehen.' }; if (q.tw && S.day - q.tw < 150) return { why: 'Er hat gerade erst den Verein gewechselt.' };
    if (c.sq.length >= 29) return { why: 'Unser Kader ist voll – erst muss jemand gehen.' }; if (q.r > c.lvl + 11) return { why: 'Er ist eine Nummer zu groß für uns und will nicht kommen.' };
    let fee = 0;
    if (q.cl) { const sel = S.clubs[q.cl]; if (!sel) return { why: 'Er ist nicht zu haben.' }; const kp = q.r >= sel.lvl + 1.5, bigger = c.rep >= sel.rep + 2;
      if (kp && !bigger && !sel.crisis && !q.want) return { why: sel.n + ' gibt ihn nicht ab – er ist dort ein Schlüsselspieler und der Verein steht nicht unter uns.' };
      if (squad(sel)[q.pos].length <= MIN[q.pos]) return { why: sel.n + ' hat auf seiner Position zu wenige Spieler und gibt ihn nicht ab.' };
      fee = FS.val(q) * (1.3 + (kp ? 0.5 : 0)) * (sel.crisis ? 0.7 : 1) * (q.con <= S.year + 1 ? 0.75 : 1) * (q.want ? 0.85 : 1) * (1.08 - (sk - 50) / 45 * 0.2);
      if (fee > c.bud) return { fee: fee, why: 'Zu teuer: ' + sel.n + ' verlangt etwa ' + FS.money(fee) + ', wir haben ' + FS.money(c.bud) + '.' }; }
    return { ok: 1, fee: fee };
  };
  // Wunschspieler anmelden: in der Transferphase sofort, sonst beim nächsten Fenster
  Car.wishPlayer = function (q) { const car = S.car, r = Car.wishCheck(q); if (!r.ok) return r; if (T.window(D.p(S.day))) { doDeal('in', q, q.cl ? S.clubs[q.cl] : null, r.fee, 'Dein Wunschspieler.'); r.done = 1; } else { car.wish = car.wish || { pos: -1, pid: 0 }; car.wish.pid = q.id; } return r; };

  // ---------- Trainerlaufbahn: Ziel des Vorstands, Vertrauen, Entlassung, Jobangebote ----------
  Car.setGoal = function () {
    const car = S.car, c = car && car.club && S.clubs[car.club]; if (!c) return; const lg = S.comps[c.lg]; if (!lg) return;
    const ts = lg.teams.slice().sort((a, b) => S.clubs[b].rep - S.clubs[a].rep), n = ts.length, e = ts.indexOf(c.id) + 1, safe = Math.max(1, n - 3), t2 = W.L[c.lg] && W.L[c.lg].tier > 1; let min, txt;
    if (e <= 2) { min = e === 1 ? 2 : 4; txt = t2 ? 'Um den Aufstieg spielen' : e === 1 ? 'Um die Meisterschaft spielen' : 'Ganz oben mitspielen'; } else if (e <= 6) { min = Math.min(e + 3, safe); txt = t2 ? 'Oben mitspielen' : 'Um die internationalen Plätze spielen'; } else if (e >= n - 4) { min = safe; txt = 'Klassenerhalt'; } else { min = Math.min(e + 4, safe); txt = 'Gesichertes Mittelfeld'; }
    car.goal = { y: S.year, exp: e, min: min, n: n, txt: txt };
  };
  const hist = function (t, out, p, tit, cup, eu) { const car = S.car, c = typeof t === 'number' ? S.clubs[t] : null, lg = c && S.comps[c.lg], g = car.goal || {}, sr = car.sr || [0, 0, 0, 0, 0]; if (!sr[0] && !sr[1] && !sr[2] && !(tit && tit.length)) return; if (p == null && lg) { try { p = C.pos(lg, c.id); } catch (e) { p = 0; } } (car.hist || (car.hist = [])).push({ y: S.year, t: t, tn: FS.tn(t), lg: lg ? lg.n : '', pos: p || 0, n: g.n || 0, min: g.min || 0, txt: g.txt || '', rec: sr.slice(), out: out || '', tit: tit || [], cup: cup || '', eu: eu || '' }); if (car.hist.length > 60) car.hist.shift(); car.sr = [0, 0, 0, 0, 0]; };
  M.after.push((f, comp) => {
    const car = S && S.car; if (!car || car.mode !== 'coach') return; const t = car.club || car.nat; if (t == null || (f.h !== t && f.a !== t)) return;
    const me = f.h === t ? 0 : 1, gf = me ? f.ag : f.hg, ga = me ? f.hg : f.ag, res = gf > ga ? 1 : gf < ga ? -1 : 0;
    [car.rec || (car.rec = [0, 0, 0, 0, 0]), car.sr || (car.sr = [0, 0, 0, 0, 0])].forEach(r => { r[res > 0 ? 0 : res < 0 ? 2 : 1]++; r[3] += gf; r[4] += ga; });
    if (!car.club || comp.friendly) return; car.cg = (car.cg || 0) + 1;
    const d = FS.T(t).r - FS.T(me ? f.h : f.a).r; let dv = res > 0 ? 1.4 + (d < -3 ? 1.5 : 0) : res === 0 ? (d > 3 ? -1.3 : d < -3 ? 1 : -0.4) : (d > 3 ? -3.4 : d < -3 ? -1.2 : -2.2);
    if (comp.lg && car.goal) { const row = C.table(comp).filter(x => x.t === t)[0]; if (row && row.p >= 6) dv += row.pos <= car.goal.min ? 0.2 : -Math.min(1.2, (row.pos - car.goal.min) * 0.3); }
    car.conf = FS.clamp((car.conf == null ? 60 : car.conf) + dv, 0, 100);
  });
  Car.jobOffers = function (n, up) {
    const car = S.car; car.jobs = car.jobs || []; const base = car.club ? S.clubs[car.club].rep : car.last ? car.last.rep : 70, ruf = car.ru == null ? 0 : (car.ru - 50) / 7, lo = up ? base + 1.5 : base - 14 + ruf, hi = up ? base + 9 + Math.max(0, ruf) : base - 2 + ruf; /* guter Ruf: bessere Vereine fragen an */
    const okc = c => c.id !== car.club && W.L[c.lg] && !(car.last && car.last.c === c.id) && !car.jobs.some(o => o.c === c.id); let cand = Object.values(S.clubs).filter(c => okc(c) && c.rep >= lo && c.rep <= hi);
    if (!cand.length && !up) cand = Object.values(S.clubs).filter(c => okc(c) && c.rep <= base).sort((a, b) => b.rep - a.rep).slice(0, 12);
    R.shuffle(cand).slice(0, n).forEach(c => car.jobs.push({ id: ++car.oid, c: c.id, exp: S.day + (up ? 40 : 90) })); if (cand.length) { car.newOffer = 1; car.note = car.note || 'Du hast ein Jobangebot.'; }
  };
  Car.fire = function () {
    const car = S.car, c = S.clubs[car.club]; if (!c) return; const old = c.coach; hist(c.id, 'entlassen');
    c.coach = G.coach(c.lvl, c.c); c.coach.mid = S.year; c.fm = Math.max(c.fm || 0, 0) + 2;
    car.cr = Math.max(45, (old ? old.r : 70) - 2); car.last = { c: c.id, rep: c.rep }; car.club = null; car.free = S.day; car.xi = null; car.goal = null; car.dir = null; car.fired = (car.fired || 0) + 1; car.prop = []; car.wish = null; car.conf = null; car.jobs = [];
    FS.news('coach', c.n + ' entlässt Trainer ' + car.name + '. Neuer Trainer: ' + c.coach.n + '.', 'career', 1);
    car.note = 'Du wurdest entlassen.'; car.newOffer = 1; Car.jobOffers(3, 0);
  };
  Car.takeJob = function (id) {
    const car = S.car, o = (car.jobs || []).filter(x => x.id === id)[0], c = o && S.clubs[o.c]; if (!c) return false;
    if (car.club) { const oc = S.clubs[car.club]; if (oc.coach) car.cr = oc.coach.r; hist(oc.id, 'gewechselt'); oc.coach = G.coach(oc.lvl, oc.c); oc.coach.mid = S.year; FS.news('coach', car.name + ' verlässt ' + oc.n + ' und wird Trainer von ' + c.n + '. Neuer Trainer bei ' + oc.n + ': ' + oc.coach.n + '.', 'career', 1); }
    else FS.news('coach', car.name + ' ist neuer Trainer von ' + c.n + '.', 'career', 1);
    const old = c.coach; if (old && old.r > 55) S.coaches.push({ n: old.n, r: old.r, y: 0 });
    c.coach = { n: car.name, r: Math.round(car.cr || 70), y: S.year, mid: S.year };
    car.club = c.id; car.cd = S.day; car.free = 0; car.dir = Car.dirFor(c); car.conf = 60; car.cg = 0; car.jobs = []; car.prop = []; car.wish = null; car.dw = null; car.sr = [0, 0, 0, 0, 0]; car.newOffer = 0; S.fav = c.id; Car.setGoal(); Car.auto(); return true;
  };
  // Saisonabschluss (aus Se.end, bevor die Wettbewerbe gelöscht werden)
  Car.seasonEnd = function (Y, pos, cupR, euR) {
    const car = S.car; if (!car) return; if (car.mode !== 'coach') { if (Car.playerSeason) Car.playerSeason(Y, pos); return; } const t = car.club || car.nat; if (t == null) return; const tit = [];
    S.corder.forEach(id => { const c = S.comps[id]; if (!c || c.friendly || c.pof || c.qkey) return; const won = c.lg ? pos[t] === 1 && S.clubs[t] && S.clubs[t].lg === id : !!c.st && c.w === t && !(car.cd > lastDay(c)); if (!won) return; const key = id + ':' + (c.end || Y); if ((car.titles || (car.titles = [])).some(x => x.k === key)) return; car.titles.push({ k: key, y: Y, n: c.n, t: FS.tn(t) }); tit.push(c.n); });
    if (!car.club) { hist(t, '', 0, tit); return; }
    const c = S.clubs[car.club], p = pos[c.id], g = car.goal;
    if (p && g) car.conf = FS.clamp((car.conf == null ? 60 : car.conf) + (p <= g.min ? 5 + Math.min(8, (g.min - p) * 2) : -(5 + (p - g.min) * 2)) + tit.length * 10, 0, 100);
    hist(c.id, '', p, tit, cupR[c.id] || '', euR[c.id] ? euR[c.id][0] + ': ' + euR[c.id][1] : '');
    if (g && car.conf < 18 && !tit.length && p > g.min + 1 && (car.cg || 0) >= 12) { Car.fire(); return; }
    if (car.conf >= 72 || tit.length) Car.jobOffers(tit.length ? 2 : 1, 1);
  };
  Car.seasonStart = function () { const car = S.car; if (car && car.mode === 'coach' && car.club) { Car.setGoal(); if (Car.valid()) Car.auto(); } };
  Car.director = function (p) {
    const car = S.car, c = S.clubs[car.club], w = T.window(p); if (!c || !w) return;
    const key = S.year + (w === 1 ? 's' : 'w'); if (!car.dw || car.dw.k !== key) car.dw = { k: key, in: 0, out: 0 };
    if (!T._by || T._day !== S.day) T.pools();
    const sk = car.dir.r, lg = S.comps[c.lg]; let gap = 0, pos = 0, exp = 0;
    if (lg) { const tb = C.table(lg), row = tb.filter(r => r.t === c.id)[0]; if (row && row.p >= 8) { exp = lg.teams.slice().sort((a, b) => S.clubs[b].rep - S.clubs[a].rep).indexOf(c.id) + 1; pos = row.pos; gap = (pos - exp) / tb.length; } }
    const urgent = gap > 0.18, maxIn = w === 1 ? 4 : urgent ? 2 : 1, maxOut = w === 1 ? 4 : 2;
    car.prop = (car.prop || []).filter(x => x.exp >= S.day && S.pl[x.pid]); const pend = {}; car.prop.forEach(x => { pend[x.pid] = 1; });
    if (car.wish && car.wish.pid) { const q = S.pl[car.wish.pid], r = q ? Car.wishCheck(q) : { why: 'Er ist nicht mehr zu haben.' }; car.wish.pid = 0; if (r.ok) { car.dw.in++; doDeal('in', q, q.cl ? S.clubs[q.cl] : null, r.fee, 'Dein Wunschspieler.'); } else { car.wishMsg = (q ? q.n + ': ' : '') + r.why; FS.news('tr', 'Sportdirektor ' + car.dir.n + (q ? ' zu deinem Wunschspieler ' + q.n : '') + ': ' + r.why, 'career', 1); } }
    // --- Große Vereine klopfen an: im Sommer kann ein Schlüsselspieler gehen (sonst würde der eigene Kader über die Jahre zu stark)
    if (w === 1 && !car.dw.big && R.rnd() < 0.06) {
      car.dw.big = 1; const stars = c.sq.map(id => S.pl[id]).filter(q => q && !q.loan && !pend[q.id] && q.r >= c.lvl + 2.5 && age(q) <= 30 && !(q.tw && S.day - q.tw < 300)).sort((a, b) => b.r - a.r), q = stars[Math.floor(R.rnd() * Math.min(3, stars.length))];
      if (q && squad(c)[q.pos].length > MIN[q.pos]) { const fee = FS.val(q) * (1.45 + (sk - 50) / 45 * 0.4), can = T._clubs.filter(d => d.id !== c.id && d.rep >= c.rep + 3 && d.lvl >= q.r - 4 && d.sq.length < 30 && d.bud >= fee).sort((a, b) => b.rep - a.rep), d = can[Math.floor(R.rnd() * Math.min(4, can.length))];
        if (d) { car.dw.out++; Car.deal('out', q, d, fee, d.n + ' wollte ihn unbedingt, und er wollte dorthin. Die Ablöse war zu gut, um Nein zu sagen.'); } }
    }
    // --- Verkauf: Überzählige, Unzufriedene, Alte – nie unter die Mindestbesetzung
    if (car.dw.out < maxOut && R.rnd() < (c.sq.length > 27 ? 0.8 : 0.5)) {
      const by = squad(c), cand = [];
      by.forEach((line, k) => line.forEach((q, rank) => {
        if (q.loan || pend[q.id] || line.length <= MIN[k] + 1 || (q.tw && S.day - q.tw < 200)) return; const a = age(q); let why = '', pr = 0;
        if (q.want && rank >= 1) { why = 'Er wollte den Verein verlassen.'; pr = 5; }
        else if (rank >= IDEAL[k] && !(a <= 22 && q.pot >= c.lvl)) { why = 'Wir waren ' + IN[k] + ' überbesetzt.'; pr = 3; }
        else if (a >= 32 && rank >= START[k]) { why = 'Mit ' + a + ' Jahren und ohne Stammplatz war jetzt der richtige Zeitpunkt.'; pr = 3; }
        else if (q.r < c.lvl - 9 && a > 23 && rank >= START[k] + 1) { why = 'Für unser Niveau hat es nicht mehr gereicht.'; pr = 2; }
        else if (urgent && c.bud < 8 && rank >= START[k] + 2 && FS.val(q) > 4) { why = 'Der Verkauf schafft Geld für nötige Verstärkungen.'; pr = 2; }
        if (why) cand.push([pr + FS.val(q) / 50 + R.gauss() * (96 - sk) / 20, q, why]);
      }));
      cand.sort((x, y) => y[0] - x[0]); const pick = cand[0];
      if (pick) {
        const q = pick[1], fee = FS.val(q) * (0.8 + (sk - 50) / 45 * 0.4 + R.rnd() * 0.15) * (age(q) >= 32 ? 0.8 : 1); let best = null, bs = -1e9;
        for (let i = 0; i < 70; i++) { const d = R.pick(T._clubs); if (!d || d.id === c.id || d.sq.length >= 30 || d.bud < fee || d.lvl < q.r - 6 || d.lvl > q.r + 5) continue; const sc = d.rep + R.gauss() * 3; if (sc > bs) { bs = sc; best = d; } }
        if (best) { car.dw.out++; Car.deal('out', q, best, fee, pick[2]); }
      }
    }
    // --- Kauf: schwächste Reihe verstärken, passend zur Tabellenlage
    const wp = car.wish && car.wish.pos >= 0 ? car.wish.pos : -1;
    if ((car.dw.in < maxIn || (wp >= 0 && car.dw.in < maxIn + 1)) && c.sq.length < 28 && (wp >= 0 || R.rnd() < (urgent ? 0.7 : 0.45))) {
      const by = squad(c), lvl = c.lvl; let k0 = 1, worst = 1e9, depth = false;
      for (let k = 0; k < 4; k++) { let s = 0, ag = 0; for (let i = 0; i < START[k]; i++) { s += by[k][i] ? by[k][i].r : lvl - 12; ag += by[k][i] ? age(by[k][i]) : 26; } const v = s / START[k] - lvl + (by[k].length < IDEAL[k] ? -2.5 : 0) + (by[k].length <= MIN[k] ? -5 : 0) + (ag / START[k] >= 31 ? -1.5 : 0) + (by[k].length >= IDEAL[k] + 2 ? 4 : 0) + R.gauss() * (96 - sk) / 14; if (v < worst) { worst = v; k0 = k; depth = by[k].length < IDEAL[k] && !(s / START[k] < lvl - 1.5); } }
      if (wp >= 0) { k0 = wp; worst = -9; depth = false; }
      const talent = worst > 1 && !urgent; if (talent && !(sk >= 78 && R.rnd() < 0.35)) return; // Kader passt: nur gute Direktoren holen dann noch ein Talent
      const st = by[k0][START[k0] - 1], minR = talent ? lvl - 12 : depth ? lvl - 7 : Math.max(st ? st.r + 1 : lvl - 6, urgent ? lvl - 2 : lvl - 6), maxR = lvl + 6, cap = c.bud * (urgent ? 0.9 : 0.6);
      const pool = T._by[k0]; let best = null, bs = -1e9, bfee = 0, n = 20 + sk;
      for (let i = 0; i < n; i++) {
        const q = pool[Math.floor(R.rnd() * pool.length)]; if (!q || q.cl === c.id || q.ret || q.loan || !S.pl[q.id] || pend[q.id]) continue; const a = age(q);
        if (q.r < minR || q.r > maxR || a > 32 || (q.tw && S.day - q.tw < 150)) continue; if (talent && (a > 21 || q.pot < lvl + 3)) continue;
        let fee = 0;
        if (q.cl) {
          const sel = S.clubs[q.cl]; if (!sel) continue; const surplus = q.r < sel.lvl - 4, bigger = c.rep >= sel.rep + 2; if (!surplus && c.rep < sel.rep - 1) continue;
          if (squad(sel)[q.pos].length <= MIN[q.pos]) continue; const kp = q.r >= sel.lvl + 1.5; if (kp && !bigger && !sel.crisis && !(q.want && c.rep >= sel.rep - 1)) continue;
          fee = FS.val(q) * (1.2 + (kp ? 0.45 : 0) + R.rnd() * 0.3) * (sel.crisis ? 0.7 : 1) * (q.con <= S.year + 1 ? 0.75 : 1) * (q.want ? 0.85 : 1) * (1.08 - (sk - 50) / 45 * 0.2); if (fee > cap) continue;
        } else if (q.r > lvl + 5) continue;
        const est = q.r + (a <= 23 ? (q.pot - q.r) * (urgent ? 0.15 : 0.4) : 0) - (a >= 30 ? (a - 29) * 1.3 : 0) + (urgent && a >= 24 && a <= 30 ? 1 : 0) + R.gauss() * (96 - sk) / 9, sc = est - fee / (c.bud + 1) * 3 + (q.nat === c.c ? 0.5 : 0);
        if (sc > bs) { bs = sc; best = q; bfee = fee; }
      }
      if (best) {
        const from = best.cl ? S.clubs[best.cl] : null, a = age(best);
        const why = wp >= 0 ? 'Du wolltest eine Verstärkung ' + FOR[k0] + '.' : talent ? 'Ein Talent für die Zukunft (kann ' + best.pot + ' werden).' : urgent ? 'Wir stehen auf Platz ' + pos + ' statt etwa ' + exp + ' – ' + IN[k0] + ' brauchten wir sofort Hilfe.' : depth ? 'Der Kader war ' + IN[k0] + ' zu dünn besetzt.' : (NOM[k0] + ' war unsere schwächste Reihe') + (a <= 23 ? ' – und er wird noch besser.' : '.');
        car.dw.in++; Car.deal('in', best, from, bfee, why); if (wp >= 0) car.wish.pos = -1;
      }
    }
  };

  // ---------- Spielerkarriere ----------
  // Rolle im Verein: wie viele auf deiner Position sind besser?
  Car.rank = (p, c) => c.sq.map(id => S.pl[id]).filter(q => q && q.id !== p.id && q.pos === p.pos && q.r > p.r).length + 1;
  Car.role = (p, c) => { const k = Car.rank(p, c); return k <= START[p.pos] ? 'Stammspieler' : k <= START[p.pos] + 2 ? 'Herausforderer' : 'Ergänzungsspieler'; };
  // Saisonabschluss des eigenen Spielers: Titel und Entwicklung festhalten (das Training läuft von allein)
  Car.playerSeason = function (Y, pos) {
    const car = S.car, p = S.pl[car.pid]; if (!p || p.ret) return; const tit = [];
    S.corder.forEach(id => { const c = S.comps[id]; if (!c || c.friendly || c.pof || c.qkey) return; const key = id + ':' + (c.end || Y); if ((car.titles || (car.titles = [])).some(x => x.k === key)) return; let t = null;
      if (c.lg) { if (p.cl && pos[p.cl] === 1 && S.clubs[p.cl].lg === id) t = p.cl; } else if (c.st && c.w != null) { if (c.w === p.cl && !(p.tw > lastDay(c))) t = p.cl; /* nur Titel, bei denen du schon im Verein warst */ else if (c.w === p.nat && S.nats[p.nat] && (S.nats[p.nat].sq || []).indexOf(p.id) >= 0) t = p.nat; }
      if (t != null) { car.titles.push({ k: key, y: Y, n: c.n, t: FS.tn(t) }); tit.push(c.n); } });
    (car.ph || (car.ph = [])).push({ y: Y, r: Math.round(p.r), tit: tit }); if (car.ph.length > 30) car.ph.shift();
  };

  // ---------- Spielerkarriere: Angebote anderer Vereine ----------
  Car.offers = function (p0) {
    const car = S.car, p = S.pl[car.pid]; if (!p || p.ret) return;
    car.off = (car.off || []).filter(o => o.exp >= S.day && S.clubs[o.c] && (o.ext ? o.c === p.cl : o.c !== p.cl));
    if (p.loan) return; // während einer Leihe gibt es keine Angebote
    // der eigene Verein bietet im letzten Vertragsjahr eine Verlängerung an – wenn er dich behalten will
    if (p.cl && p.con <= S.year + 1 && car.extY !== S.year && R.rnd() < 0.04) { const c = S.clubs[p.cl], a = age(p); car.extY = S.year; if (p.r >= c.lvl - 9 || (a <= 23 && p.pot >= c.lvl - 3)) { car.off.push({ id: ++car.oid, c: c.id, ext: 1, fee: 0, exp: S.day + 45, role: Car.role(p, c), yrs: a >= 32 ? 1 : R.int(2, 4) }); car.newOffer = 1; car.note = c.n + ' bietet dir einen neuen Vertrag an.'; FS.news('tr', c.n + ' bietet ' + p.n + ' einen neuen Vertrag an. Du entscheidest.', 'career', 1); } else FS.news('tr', c.n + ' verlängert den Vertrag mit ' + p.n + ' nicht – im Sommer bist du ablösefrei.', 'career', 1); }
    const w = T.window(p0), free = !p.cl; if ((!w && !free) || car.off.filter(o => !o.ext).length >= 3) return;
    const ch = free ? 0.3 : (w === 1 ? 0.07 : 0.045) * (p.want ? 3 : 1) * (p.con <= S.year + 1 ? 1.6 : 1); if (R.rnd() >= ch) return;
    if (!T._clubs) T.pools(); const cur = p.cl ? S.clubs[p.cl] : null, kp = cur && p.r >= cur.lvl + 1.5; let best = null, bs = -1e9, bfee = 0;
    for (let i = 0; i < 90; i++) {
      const d = R.pick(T._clubs); if (!d || d.id === p.cl || d.sq.length >= 30 || d.lvl < p.r - 8 || d.lvl > p.r + 5 || car.off.some(o => o.c === d.id)) continue;
      if (cur && kp && d.rep < cur.rep + 2 && !p.want && !cur.crisis && !p.rc) continue;
      let fee = cur ? FS.val(p) * (1.1 + (kp ? 0.45 : 0) + R.rnd() * 0.3) * (p.con <= S.year + 1 ? 0.75 : 1) * (p.want ? 0.8 : 1) : 0; if (p.rc && fee > p.rc) fee = p.rc; /* Ausstiegsklausel */ if (fee > d.bud) continue; /* mit Wechselwunsch lässt dich der Verein günstiger gehen */
      const sc = d.rep + R.gauss() * 4; if (sc > bs) { bs = sc; best = d; bfee = fee; }
    }
    if (!best) return;
    car.off.push({ id: ++car.oid, c: best.id, fee: Math.round(bfee * 10) / 10, exp: S.day + 12, role: Car.role(p, best), yrs: R.int(2, 5) }); car.newOffer = 1; car.note = '';
    FS.news('tr', best.n + ' macht ein Angebot für ' + p.n + (bfee > 0 ? ' (' + FS.money(bfee) + ')' : '') + '. Du entscheidest.', 'career', 1);
  };
  Car.accept = function (id) { const car = S.car, o = (car.off || []).filter(x => x.id === id)[0], p = S.pl[car.pid], c = o && S.clubs[o.c]; if (!o || !p || !c) return false; if (o.loan && Car.loanGo) return Car.loanGo(o); if (o.ext) { p.con = S.year + 1 + o.yrs; p.want = 0; car.off = car.off.filter(x => x !== o); return true; } T.move(p, c, Math.min(o.fee, Math.max(0, c.bud))); p.con = S.year + o.yrs; car.off = []; car.newOffer = 0; FS.Season.refresh(); return true; };
  Car.decline = function (id) { const car = S.car; car.off = (car.off || []).filter(x => x.id !== id); };

  Car.day = function (p) {
    const car = S.car; if (!car) return;
    if (car.mode === 'coach') {
      car.jobs = (car.jobs || []).filter(o => o.exp >= S.day && S.clubs[o.c]);
      if (car.club) { Car.rest(); if (T.window(p) && (S.day % 3 === 0)) Car.director(p); if (car.conf != null && car.conf < 8 && (car.cg || 0) >= 14) { const lg = S.comps[S.clubs[car.club].lg]; if (lg && !lg.st) Car.fire(); } }
      else if (!car.nat && !car.jobs.length && S.day % 12 === 0) Car.jobOffers(2, 0);
    } else if (car.mode === 'player') Car.offers(p);
    if (Car.day2) Car.day2(p);
  };

  // =====================================================================================================
  if (!U) return; // ohne Oberfläche (Tests) ist hier Schluss
  const esc = U.esc, $ = id => document.getElementById(id), kpi = (v, t) => '<div class="kpi"><b>' + v + '</b><span>' + t + '</span></div>';
  const done = msg => { FS.Store.save(); U.render(true); if (msg) U.toast(msg); };

  const fitH = p => { if (!S.car || S.car.mode !== 'coach') return ''; const v = Math.round(fitOf(p)); return '<span class="fit ' + (v >= 80 ? 'fg' : v >= 60 ? 'fy' : 'fr') + '" title="Fitness">' + v + '%</span>'; };
  const tacHtml = (tc, iv) => { const b = (k, i, n) => '<button class="btn sm' + (tc[k] === i ? ' on' : '') + '" ' + (iv ? 'data-iv="' + k + '"' : 'data-act="cartac" data-k="' + k + '"') + ' data-v="' + i + '">' + n + '</button>'; return '<div class="tac"><div class="row wrap"><span class="mut small">Ausrichtung</span><span class="seg">' + TAC_M.map((n, i) => b('m', i, n)).join('') + '</span><span class="mut small">Spielweise</span><span class="seg">' + TAC_S.map((n, i) => b('s', i, n)).join('') + '</span></div><div class="mut small">' + TAC_MT[tc.m] + ' ' + TAC_ST[tc.s] + '</div></div>'; };
  // Fenster „Eingreifen“ im laufenden Spiel: wechseln und Taktik ändern
  Car.intervene = function (fid, t, sc, back) {
    const el = $('lvCoach'), sn = Car._snap, f = S.fx[fid]; if (!el || !sn || sn.fid !== fid || !f) return false;
    const tid = Car.team(), own = f.h === tid ? 0 : 1, st = Car.pitch(f, t)[own], nat = typeof tid !== 'number', tac0 = Car.tac(), iv = { on: st.on.slice(), subs: [], tac: Car.tac(), sel: 0, co: S.car.coSub !== 0 };
    const fit = id => { const q = sn.S.pl[id]; return q && !(q.inj > sn.S.day) && !(q.sus && !nat); };
    const btn = (p, kind, extra) => '<button class="cx-p' + (iv.sel === p.id ? ' on' : '') + '" data-iv="' + kind + '" data-id="' + p.id + '"><span class="mut small" style="width:22px">' + FS.POS[p.pos] + '</span>' + U.face(p, 24) + '<span class="nm">' + esc(p.n) + '</span>' + (extra || '') + fitH(p) + '<b>' + Math.round(p.r) + '</b></button>';
    const draw = () => {
      const left = 5 - st.used - iv.subs.length, onP = iv.on.map(id => S.pl[id]).filter(Boolean).sort((a, b) => a.pos - b.pos || b.r - a.r), cnt = [0, 0, 0, 0]; onP.forEach(p => cnt[p.pos]++);
      const bn = (FS.pool(tid) || []).filter(p => iv.on.indexOf(p.id) < 0 && !st.gone[p.id] && !iv.subs.some(x => x[1] === p.id) && fit(p.id)).sort((a, b) => a.pos - b.pos || b.r - a.r);
      el.innerHTML = '<div class="iv"><div class="row wrap sp"><b>Eingreifen · ' + t + '. Minute · Stand ' + sc + '</b><span class="mut small">noch ' + left + ' Wechsel · auf dem Platz ' + cnt[1] + '-' + cnt[2] + '-' + cnt[3] + '</span></div>' + tacHtml(iv.tac, 1) +
        '<div class="iv-grid"><div><div class="cx-h"><b>Auf dem Platz</b><span class="mut small">1. anklicken, wer raus soll</span></div>' + onP.map(p => btn(p, 'out', (st.hurt[p.id] ? '<span class="pill r">angeschlagen</span>' : '') + (st.yel[p.id] ? '<span><i class="cd y"></i></span>' : ''))).join('') + '</div><div><div class="cx-h"><b>Bank</b><span class="mut small">2. anklicken, wer rein soll</span></div>' + (bn.map(p => btn(p, 'in')).join('') || '<div class="mut small">Niemand mehr auf der Bank.</div>') + '</div></div>' +
        (iv.subs.length ? '<div class="small" style="margin:6px 0">' + iv.subs.map(x => esc(S.pl[x[0]].n) + ' für ' + esc(S.pl[x[1]].n)).join(' · ') + ' <button class="btn sm" data-iv="reset">Wechsel zurücknehmen</button></div>' : '') +
        '<div class="mut small">Bringst du einen Stürmer für einen Verteidiger, wird dein Team offensiver – und umgekehrt. </div><div class="row wrap" style="margin-top:6px"><button class="btn sm' + (iv.co ? ' on' : '') + '" data-iv="co">' + (iv.co ? '✓ ' : '') + 'Co-Trainer darf danach weiter wechseln</button><span class="mut small">' + (iv.co ? 'Er nutzt die übrigen Wechsel selbst (insgesamt höchstens fünf), deine Eingewechselten bleiben drin.' : 'Es wechselt nur noch du selbst.') + '</span></div><div class="row wrap" style="justify-content:center;margin-top:8px"><button class="btn primary" data-iv="go">✓ Übernehmen und weiterspielen</button><button class="btn" data-iv="cancel">Abbrechen</button></div></div>';
    };
    el.onclick = e => {
      const b = e.target.closest('[data-iv]'); if (!b) return; e.stopPropagation(); const k = b.dataset.iv, id = +b.dataset.id;
      if (k === 'm' || k === 's') iv.tac[k] = +b.dataset.v;
      else if (k === 'co') iv.co = !iv.co;
      else if (k === 'out') iv.sel = iv.sel === id ? 0 : id;
      else if (k === 'in') { const o = S.pl[iv.sel], n = S.pl[id]; if (!o) { U.toast('Klick zuerst links an, wer raus soll.'); return; } if (5 - st.used - iv.subs.length <= 0) { U.toast('Du hast schon fünfmal gewechselt.'); return; } if ((o.pos === 0) !== (n.pos === 0)) { U.toast('Ein Torwart kann nur gegen einen Torwart getauscht werden.'); return; } iv.on[iv.on.indexOf(o.id)] = n.id; iv.subs.push([n.id, o.id]); iv.sel = 0; }
      else if (k === 'reset') { iv.on = st.on.slice(); iv.subs = []; iv.sel = 0; }
      else if (k === 'cancel') { back(); return; }
      else if (k === 'go') {
        if (!iv.subs.length && iv.tac.m === tac0.m && iv.tac.s === tac0.s && !Car._talkNew) { back(); return; } Car._talkNew = 0;
        const keep = Car._snap; try { Car.replay(fid, t, { ids: iv.on, subs: iv.subs, tac: iv.tac, co: iv.co }); S.car.coSub = iv.co ? 1 : 0; } catch (x) { console.error(x); U.toast('Fehler: ' + x.message); return; }
        FS.Store.save(); U.render(true); Car._snap = keep; U.live(fid, { own: own, from: t }); return;
      }
      draw();
    };
    draw(); return true;
  };
  U.acts.cartac = el => { if (Car.manual) Car.manual('tac'); const t = Car.tac(); t[el.dataset.k] = +el.dataset.v; S.car.tac = t; reXi(); };
  // Aufstellungs-Editor (Karriere-Seite und Fenster vor dem Anpfiff)
  Car.xiHtml = function () {
    const t = Car.team(), xi = S.car.xi || { f: 0, ids: [] }, pool = (FS.pool(t) || []).slice().sort((a, b) => b.r - a.r), F = M.FORM[xi.f] || M.FORM[0], sel = {}; xi.ids.forEach(id => { sel[id] = 1; });
    const need = [1, F[0], F[1], F[2]], err = Car.valid();
    let h = '<div class="carxi"><div class="row wrap sp"><div class="row wrap"><label class="mut small">System <select class="sel" data-chg="carform">' + M.FORM.map((f, i) => '<option value="' + i + '"' + (i === xi.f ? ' selected' : '') + '>' + f.join('-') + '</option>').join('') + '</select></label><button class="btn sm" data-act="carauto">Co-Trainer fragen</button>' + (Car.coBtn ? Car.coBtn() : '') + (1 ? '<span class="mut small">Die Prozentzahl ist die Fitness. Unter 80 % spielt ein Spieler schwächer, unter 60 % verletzt er sich leichter.</span>' : '') + '</div><span class="' + (err ? 'cx-bad' : 'chk') + '">' + (err ? '' + esc(err) : '✓ Aufstellung steht') + '</span>' + (!err && xi.ids.filter(id => S.pl[id] && fitOf(S.pl[id]) < 80).length ? '<span class="cx-bad">' + xi.ids.filter(id => S.pl[id] && fitOf(S.pl[id]) < 80).length + ' müde Spieler in der Elf</span>' : '') + '</div><div class="cx-grid">';
    for (let k = 0; k < 4; k++) {
      const line = pool.filter(p => p.pos === k), n = line.filter(p => sel[p.id]).length;
      h += '<div><div class="cx-h"><b>' + LINE[k] + '</b><span class="' + (n === need[k] ? 'chk' : 'cx-bad') + '">' + n + ' / ' + need[k] + '</span></div>' + line.map(p => { const ok = Car.avail(p, t); return '<button class="cx-p' + (sel[p.id] ? ' on' : '') + (ok ? '' : ' off') + '" data-act="cartog" data-id="' + p.id + '"' + (ok ? '' : ' disabled') + '>' + U.face(p, 24) + '<span class="nm">' + esc(p.n) + '</span>' + (ok ? fitH(p) : '<span class="pill r">' + (p.inj > S.day ? 'verletzt' : 'gesperrt') + '</span>') + '<b>' + Math.round(p.r) + '</b></button>'; }).join('') + '</div>';
    }
    return h + '</div>' + tacHtml(Car.tac(), 0) + '</div>';
  };
  const reXi = () => { document.querySelectorAll('.carxi').forEach(el => { el.outerHTML = Car.xiHtml(); }); FS.Store.save(); };
  U.acts.carform = el => { if (Car.manual) Car.manual('xi'); S.car.xi = S.car.xi || { f: 0, ids: [] }; S.car.xi.f = +el.value; reXi(); };
  U.acts.carauto = () => { Car.auto(); reXi(); U.toast(S.car.club ? 'Der Co-Trainer hat aufgestellt – müde Spieler bekommen eine Pause.' : 'Der Co-Trainer hat die beste Elf aufgestellt.'); };
  U.acts.cartog = el => {
    const id = +el.dataset.id, xi = S.car.xi = S.car.xi || { f: 0, ids: [] }, i = xi.ids.indexOf(id), p = S.pl[id]; if (!p) return; if (Car.manual) Car.manual('xi');
    if (i >= 0) xi.ids.splice(i, 1); else { const F = M.FORM[xi.f], need = [1, F[0], F[1], F[2]][p.pos], have = xi.ids.map(x => S.pl[x]).filter(q => q && q.pos === p.pos); if (have.length >= need) { const out = have.sort((a, b) => a.r - b.r)[0]; xi.ids.splice(xi.ids.indexOf(out.id), 1); } xi.ids.push(id); }
    reXi();
  };

  // eigenes Spiel anpfeifen
  Car.kick = function (f, inst) {
    const car = S.car;
    const coach = car.mode === 'coach'; if (coach) { const err = Car.valid(); if (err) { U.toast('Aufstellung: ' + err); return; } }
    try { Car.playMine(f, !inst); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; }
    const keep = Car._snap; FS.Store.save(); U.render(true); Car._snap = keep; if (inst) U.match(f.id); else U.live(f.id, coach ? { own: f.h === Car.team() ? 0 : 1 } : null);
  };
  ['simfx', 'siminst'].forEach(k => { const o = U.acts[k]; U.acts[k] = el => { const f = S.fx[+el.dataset.id]; if (f && !f.done && S.car && Car.mine(f)) { if (!U.busy) Car.kick(f, k === 'siminst'); return; } o(el); }; });
  { const o = U.acts.simone; U.acts.simone = el => { const comp = S.comps[el.dataset.id], f = comp && FS.Sim.open(comp)[0]; if (f && S.car && Car.mine(f)) { U.match(f.id); return; } o(el); }; }
  // Fenster vor dem Anpfiff: bei eigenen Spielen die Aufstellung dazu
  { const o = U.prematch; U.prematch = function (f) {
    let h = o(f); if (!S.car || !Car.mine(f)) return h;
    if (S.car.mode === 'coach') { if (Car.pre) Car.pre(f); else if (Car.valid()) Car.auto(); h = h.replace('<div class="pm-go">', '<div class="pm-mine">' + (Car.preview ? Car.preview(f, 1) : '') + '<div class="b" style="margin-bottom:6px">Deine Aufstellung</div>' + Car.xiHtml() + '</div><div class="pm-go">'); }
    else { const p = S.pl[S.car.pid]; h = h.replace('<div class="pm-go">', '<div class="pm-mine center">' + U.face(p, 40) + ' <b>Dein Spiel</b> – ' + esc(p.n) + '<div class="mut small" style="margin-top:6px">' + (Car.predict ? Car.predict(p, f) : 'Der Trainer entscheidet, ob du spielst.') + '</div></div><div class="pm-go">'); }
    return h;
  }; }
  Car.afterLive = function (f, feed) {
    const car = S.car; if (!car || car.mode !== 'player' || !f.l) return; const p = S.pl[car.pid]; if (!p) return;
    for (let s = 0; s < 2; s++) for (let i = 0; i < f.l[s].length; i += 2) if (f.l[s][i] === p.id) { const gl = (f.ev || []).filter(e => e[3] === p.id && (e[1] === 'g' || e[1] === 'p')).length, as = (f.ev || []).filter(e => e[4] === p.id && e[1] === 'g').length; feed('goal', '★', '<b>Deine Leistung:</b> Note ' + U.note(f.l[s][i + 1]) + (gl ? ' · ' + gl + (gl === 1 ? ' Tor' : ' Tore') : '') + (as ? ' · ' + as + (as === 1 ? ' Vorlage' : ' Vorlagen') : ''), ''); return; }
    const sub = (f.ev || []).some(e => e[1] === 's' && e[3] === p.id); feed('info', '★', sub ? '<b>Du wurdest eingewechselt.</b>' : '<b>Du hast heute nicht gespielt</b> – der Trainer hat andere aufgestellt.', '');
  };
  // Simulation hat angehalten
  Car.stopped = function () {
    const car = S.car; if (!car) return;
    if (car.newOffer) { const msg = car.note || 'Ein Verein hat ein Angebot gemacht!'; car.newOffer = 0; car.note = ''; FS.Store.save(); U.go(car.mode === 'player' && (car.off || []).length ? 'career/angebote' : 'career'); U.toast(msg); return; }
    const f = Car.next(S.day - 40, S.day + 1); if (f) { U.match(f.id); U.toast('Dein Spiel steht an.'); }
  };
  // Knopf oben: bis zum nächsten eigenen Spiel
  { const b = $('btnCareer'); if (b) b.onclick = () => { if (!S || !S.car || U.busy) return; if (S.car.mode === 'coach' && !S.car.club && !S.car.nat) { U.go('career'); U.toast('Du bist ohne Verein – nimm ein Angebot an oder spule vor.'); return; } if (Car.block()) Car.stopped(); else U.sim('career'); };
    const r0 = U.render; U.render = function (k) { r0(k); const x = $('btnCareer'); if (x) x.style.display = S && S.car ? '' : 'none'; }; }

  // ---------- Karriere-Welt: eigener Spielstand, beginnt immer in der Saison 2026/27 ----------
  const inCar = () => /^career/.test(FS.Store.slot), cSlot = () => FS.Store.cslot || 'career', mSlot = () => FS.Store.mslot || 'main';
  Car._has = false; const chk = () => FS.Store.has(cSlot()).then(h => { Car._has = h; }); Car._chk = chk; chk().then(() => { if (U.route()[0] === 'career' || !S) U.render(true); });
  const worldBar = () => inCar() ? '<div class="carworld"><span><b>Eigene Fußballwelt nur für diese Karriere.</b> Alle Ergebnisse, Tabellen und Transfers hier gehören nur zu dieser Karriere (Start ' + FS.seasonName(FS.DB.year) + '). Deine normale Welt ist ein anderer Spielstand und ändert sich dadurch nicht. Oben rechts siehst du, in welcher Welt du gerade bist.</span><button class="btn sm" data-act="carmain">Zur normalen Welt</button></div>' : '';
  const entry = () => '<h1>Karriere</h1><p class="mut">Die Karriere läuft in einer <b>eigenen Welt</b>. Sie beginnt immer in der Saison ' + FS.seasonName(FS.DB.year) + ' mit den echten Kadern und hat nichts mit deiner normalen Welt zu tun – dort ändert sich nichts.</p><div class="grid g2e"><section class="card carpick"><div style="font-size:44px"></div><h2>' + (Car._has ? 'Karriere fortsetzen' : 'Neue Karriere') + '</h2><p class="mut">' + (Car._has ? 'Du hast eine laufende Karriere. Mach dort weiter, wo du aufgehört hast.' : 'Werde Trainer eines Vereins oder eines Nationalteams – oder spiele als echter Spieler.') + '</p><div class="row wrap">' + (Car._has ? '<button class="btn primary" data-act="carcont">Karriere fortsetzen</button><button class="btn danger" data-act="carnew">Neue Karriere starten</button>' : '<button class="btn primary" data-act="carnew">Karriere starten</button>') + '</div></section><section class="card carpick"><div style="font-size:44px"></div><h2>Normale Welt</h2><p class="mut">Hier schaust du der Fußballwelt zu und greifst ein, wo du willst. Sie läuft unabhängig von der Karriere weiter.</p></section></div>';
  const busy = (txt, fn) => { $('busy').hidden = false; $('busyT').textContent = txt; $('busyS').textContent = ''; $('busyBar').style.width = '60%'; setTimeout(() => { Promise.resolve().then(fn).catch(e => { console.error(e); U.toast('Fehler: ' + e.message); }).then(() => { $('busy').hidden = true; }); }, 60); };
  U.acts.carcont = () => { if (U.busy) return; busy('Karriere wird geladen …', () => FS.Store.use(cSlot()).then(ok => { if (!ok) { Car._has = false; return FS.Store.use(mSlot()).then(() => { U.render(true); U.toast('Die Karriere konnte nicht geladen werden.'); }); } U.go('career'); U.render(); })); };
  U.acts.carnew = () => { if (U.busy) return; if (Car._has && !confirm('Neue Karriere starten? Die bisherige Karriere wird gelöscht.')) return; busy('Die Karriere-Welt wird aufgebaut …', () => FS.Store.save().then(() => { FS.Store.setSlot(cSlot()); FS.newGame(Date.now() >>> 0); Car._has = true; return FS.Store.save(); }).then(() => { U.go('career'); U.render(); })); };
  U.acts.carmain = () => { if (U.busy) return; busy('Normale Welt wird geladen …', () => FS.Store.use(mSlot()).then(() => chk()).then(() => { U.go(''); U.render(); })); };
  { const s0 = U.pages.start; U.pages.start = () => s0().replace('data-act="newgame">Neue Welt starten</button>', 'data-act="newgame">Neue Welt starten</button> <button class="btn" style="font-size:17px;padding:13px 26px" data-act="' + (Car._has ? 'carcont' : 'carnew') + '">' + (Car._has ? 'Karriere fortsetzen' : 'Karriere starten') + '</button>'); }
  { const r1 = U.render; U.render = function (k) { r1(k); if (S && inCar()) { const d = $('hdrDate'); if (d) d.textContent += ' · Karriere-Welt'; } }; }

  // ---------- Seiten ----------
  const startPage = function (tab, arg) {
    if (tab === 'trainer') {
      const lgs = Object.keys(W.L).filter(k => S.comps[k]), cur = arg && W.L[arg] ? arg : 'GER1', cs = Object.values(S.clubs).filter(c => c.lg === cur).sort((a, b) => b.rep - a.rep), byC = {}; lgs.forEach(k => (byC[W.L[k].c] || (byC[W.L[k].c] = [])).push(k));
      return '<h1>Trainerkarriere – Verein wählen</h1><p class="mut">Du übernimmst den echten Trainer und damit seinen Verein. <span class="lk" data-go="career/natio">Lieber ein Nationalteam?</span></p><div class="row wrap mb"><label class="field">Liga<select class="sel" data-chg="carlg">' + Object.keys(byC).map(c => '<optgroup label="' + esc(W.C[c].n) + '">' + byC[c].sort((a, b) => W.L[a].tier - W.L[b].tier).map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(S.comps[k].n) + '</option>').join('') + '</optgroup>').join('') + '</select></label><button class="btn" data-go="career">Zurück</button></div><section class="card flat"><table><thead><tr><th>Verein</th><th>Trainer</th><th class="c">Stärke</th><th class="n">Budget</th><th></th></tr></thead><tbody>' + cs.map(c => '<tr><td>' + U.team(c.id, 22) + '</td><td class="b">' + esc(c.coach ? c.coach.n : '–') + '</td><td class="c">' + U.rt(c.lvl) + '</td><td class="n">' + FS.money(c.bud) + '</td><td class="n"><button class="btn sm primary" data-act="carcoach" data-id="' + c.id + '">Übernehmen</button></td></tr>').join('') + '</tbody></table></section>';
    }
    if (tab === 'natio') {
      const ns = W.list.filter(c => S.nats[c] && !W.BANNED[c]).sort((a, b) => S.nats[b].lvl - S.nats[a].lvl).slice(0, 80);
      return '<h1>Trainerkarriere – Nationalteam wählen</h1><p class="mut">Als Nationaltrainer hast du keinen Verein – beides gleichzeitig geht nicht. Den Kader beruft der Verband, du stellst die Elf auf.</p><div class="row mb"><button class="btn" data-go="career">Zurück</button></div><section class="card flat"><table><thead><tr><th>Land</th><th>Trainer</th><th class="c">Stärke</th><th></th></tr></thead><tbody>' + ns.map(c => '<tr><td>' + U.flag(c) + ' ' + esc(W.C[c].n) + '</td><td class="b">' + esc((FS.NATCOACH && FS.NATCOACH[c]) || 'Nationaltrainer') + '</td><td class="c">' + U.rt(S.nats[c].lvl) + '</td><td class="n"><button class="btn sm primary" data-act="carnat" data-id="' + c + '">Übernehmen</button></td></tr>').join('') + '</tbody></table></section>';
    }
    if (tab === 'spieler') {
      const q = (Car._q || '').toLowerCase(), all = Object.values(S.pl).filter(p => !p.ret && p.cl && (!q || p.n.toLowerCase().indexOf(q) >= 0)).sort((a, b) => b.r - a.r).slice(0, 40);
      return '<h1>Spielerkarriere – Spieler wählen</h1><p class="mut">Du übernimmst einen Spieler, schaust jedes seiner Spiele und entscheidest über Angebote anderer Vereine.</p><div class="row wrap mb"><input id="carQ" placeholder="Name eintippen, z. B. Musiala" value="' + esc(Car._q || '') + '" style="width:300px"><button class="btn" data-act="carfind">Suchen</button><button class="btn" data-go="career">Zurück</button></div><section class="card flat"><table><thead><tr><th>Spieler</th><th>Verein</th><th class="n">Alter</th><th class="c">Stärke</th><th></th></tr></thead><tbody>' + (all.map(p => '<tr><td><span class="plc">' + U.face(p, 26) + U.pl(p) + '</span></td><td>' + U.team(p.cl, 18) + '</td><td class="n">' + age(p) + '</td><td class="c">' + U.rt(p.r) + '</td><td class="n"><button class="btn sm primary" data-act="carplayer" data-id="' + p.id + '">Übernehmen</button></td></tr>').join('') || '<tr><td colspan="5" class="mut">Niemand gefunden.</td></tr>') + '</tbody></table></section>';
    }
    return '<h1>Karriere</h1><p class="mut">Hier spielst du selbst mit. Es läuft immer nur eine Karriere – Trainer im Verein, Nationaltrainer oder Spieler. Wähle jetzt, als wer du spielst.</p><div class="grid g2e"><section class="card carpick"><div style="font-size:0"></div><h2>Trainerkarriere</h2><p class="mut">Übernimm einen echten Trainer und seinen Verein. Vor jedem Spiel stellst du die Elf selbst auf oder fragst den Co-Trainer. In den Transferphasen kümmert sich der Sportdirektor um sinnvolle Käufe und Verkäufe.</p><div class="row wrap"><button class="btn primary" data-go="career/trainer">Verein übernehmen</button><button class="btn" data-go="career/natio">Nationalteam übernehmen</button></div></section><section class="card carpick"><div style="font-size:0"></div><h2>Spielerkarriere</h2><p class="mut">Übernimm einen echten Spieler. Die Simulation hält vor jedem seiner Spiele an, du schaust es live. Kommt ein Angebot, entscheidest du selbst, ob er wechselt.</p><div class="row wrap"><button class="btn primary" data-go="career/spieler">Spieler wählen</button></div></section></div>';
  };
  const nextCard = function () {
    const f = Car.next(); if (!f) return U.card('Nächstes Spiel', '<div class="mut">Im Moment steht kein Spiel im Kalender – die Saison ist für dich vorbei oder es ist Pause. Mit dem Knopf spulst du bis zu deinem nächsten Spiel vor. Kommt unterwegs ein Angebot, hält die Zeit kurz an.</div><button class="btn primary mt" data-act="cargo">Bis zum nächsten Spiel vorspulen</button>');
    const comp = S.comps[f.c] || {}, soon = f.d <= S.day + 1;
    return U.card('Nächstes Spiel', '<div class="row wrap sp"><div>' + (U.fxHead ? U.fxHead(f) : '<div class="mut small">' + esc(comp.n || '') + ' · ' + D.fmt(f.d) + '</div>') + '<div class="row" style="margin-top:6px;font-size:17px">' + U.team(f.h, 26) + '<span class="mut">–</span>' + U.team(f.a, 26) + '</div></div><div class="row wrap">' + (soon ? '<button class="btn primary" data-fx="' + f.id + '">Zum Spiel</button>' : '<button class="btn primary" data-act="cargo">Bis zu diesem Spiel vorspulen</button><button class="btn" data-fx="' + f.id + '">Vorschau</button>') + '</div></div>');
  };
  // Rückblick auf die ganze Laufbahn des eigenen Spielers
  const plLauf = function (car, p) {
    const rows = (p.car || []).slice(), s = FS.cs(p), ti = car.titles || [], ph = {}; (car.ph || []).forEach(x => { ph[x.y] = x; }); if (!p.ret && s[0] > 0) rows.push([S.year, p.cl, s[0], s[1], s[2], s[4] ? Math.round(s[3] / s[4]) : 0, 1]);
    let g = 0, t = 0, a = 0; rows.forEach(x => { g += x[2]; t += x[3]; a += x[4]; });
    return U.card('Deine Laufbahn', '<div class="kpis mb">' + kpi(g, 'Spiele') + kpi(t, 'Tore') + kpi(a, 'Vorlagen') + kpi(p.i ? p.i[0] : 0, 'Länderspiele') + kpi(p.i ? p.i[1] : 0, 'Länderspieltore') + kpi(ti.length, 'Titel seit Karrierestart') + '</div>' + (ti.length ? '<div class="mb">' + ti.slice().reverse().map(x => '<span class="pill g">' + esc(x.n) + ' ' + FS.seasonName(x.y) + ' · ' + esc(x.t) + '</span>').join(' ') + '</div>' : '') +
      (rows.length ? '<table><thead><tr><th>Saison</th><th>Verein</th><th class="n">Spiele</th><th class="n">Tore</th><th class="n">Vorlagen</th><th class="n">Note</th><th class="n">Stärke</th><th></th></tr></thead><tbody>' + rows.reverse().map(x => '<tr><td class="nw">' + FS.seasonName(x[0]) + (x[6] ? ' <span class="mut small">läuft</span>' : '') + '</td><td>' + (x[1] && S.clubs[x[1]] ? U.team(x[1], 18) : '<span class="mut">–</span>') + '</td><td class="n">' + x[2] + '</td><td class="n b">' + x[3] + '</td><td class="n">' + x[4] + '</td><td class="n">' + (x[5] ? U.note(x[5]) : '–') + '</td><td class="n mut">' + (x[6] ? Math.round(p.r) : ph[x[0]] ? ph[x[0]].r : '') + '</td><td class="small">' + (ph[x[0]] && ph[x[0]].tit.length ? '' + esc(ph[x[0]].tit.join(', ')) : '') + '</td></tr>').join('') + '</tbody></table>' : '<div class="mut">Noch keine Einsätze.</div>'));
  };
  // Trainer: Tabelle rund um den eigenen Platz, letzte Spiele, die Besten im Kader
  const seasonCard = function (car, t, c, lg) {
    const nat = !c, pool = (FS.pool(t) || []).slice(), g = p => nat ? p.t[0] : FS.cs(p)[0], gl = p => nat ? p.t[1] : FS.cs(p)[1], as = p => nat ? 0 : FS.cs(p)[2], nt = p => nat ? (p.t[0] ? Math.round(p.t[2] / p.t[0]) : 0) : (FS.cs(p)[4] ? Math.round(FS.cs(p)[3] / FS.cs(p)[4]) : 0);
    const top = (fn, min) => pool.filter(p => fn(p) > 0 && (!min || g(p) >= min)).sort((a, b) => fn(b) - fn(a))[0];
    const tile = (title, p, val) => '<div class="bestp">' + (p ? U.face(p, 44) + '<div style="min-width:0"><div class="mut small">' + title + '</div><div class="b nm">' + U.pl(p) + '</div><div class="small">' + val + '</div></div>' : '<div><div class="mut small">' + title + '</div><div class="mut">noch niemand</div></div>') + '</div>';
    const bs = pool.slice().sort((a, b) => b.r - a.r)[0], sc = top(gl), av = top(as), bn = top(nt, 3), mg = top(g), tal = pool.filter(p => age(p) <= 21).sort((a, b) => b.pot - a.pot)[0];
    let h = '<div class="bestgrid">' + tile('Stärkster Spieler', bs, bs ? 'Stärke ' + Math.round(bs.r) : '') + tile('Bester Torjäger', sc, sc ? gl(sc) + (gl(sc) === 1 ? ' Tor' : ' Tore') : '') + (nat ? '' : tile('Meiste Vorlagen', av, av ? as(av) + (as(av) === 1 ? ' Vorlage' : ' Vorlagen') : '')) + tile('Beste Note', bn, bn ? 'Note ' + U.note(nt(bn)) : '') + tile('Meiste Einsätze', mg, mg ? g(mg) + ' Spiele' : '') + tile('Größtes Talent', tal, tal ? age(tal) + ' Jahre · kann ' + Math.round(tal.pot) + ' werden' : '') + '</div>';
    // letzte Spiele
    const last = []; for (let d = S.day; d > S.day - 200 && last.length < 5; d--) (S.days[d] || []).forEach(id => { const f = S.fx[id]; if (f && f.done && (f.h === t || f.a === t) && last.length < 5) last.push(f); });
    const lastH = last.length ? '<div class="fxh"><span>Letzte Spiele</span></div><table><tbody>' + last.map(f => { const me = f.h === t ? 0 : 1, gf = me ? f.ag : f.hg, ga = me ? f.hg : f.ag, r = gf > ga ? ['S', 'g'] : gf < ga ? ['N', 'r'] : ['U', '']; return '<tr data-fx="' + f.id + '" style="cursor:pointer"><td><span class="pill ' + r[1] + '">' + r[0] + '</span></td><td class="mut small nw">' + D.short(f.d) + '</td><td class="nw">' + (me ? 'bei ' : 'gegen ') + U.team(me ? f.h : f.a, 16) + '</td><td class="n b nw">' + gf + ' : ' + ga + '</td><td class="mut small">' + esc((S.comps[f.c] || {}).n || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '';
    // Tabelle: eigene Position mit den Nachbarn
    let tabH = '';
    if (lg) { const tb = C.table(lg), i = tb.findIndex(r => r.t === t), a = Math.max(0, Math.min(tb.length - 7, i - 3)), part = tb.slice(a, a + 7);
      tabH = '<div class="fxh" data-go="comp/' + esc(lg.id) + '" style="cursor:pointer"><span>' + esc(lg.n) + ' – du bist auf Platz ' + (i + 1) + ' von ' + tb.length + '</span><span>ganze Tabelle ›</span></div><table><thead><tr><th>#</th><th>Verein</th><th class="n">Sp</th><th class="n">Tore</th><th class="n">Pkt</th></tr></thead><tbody>' + part.map(r => '<tr' + (r.t === t ? ' class="fav"' : '') + '><td class="b">' + r.pos + '</td><td>' + U.team(r.t, 18) + '</td><td class="n mut">' + r.p + '</td><td class="n mut">' + r.gf + ':' + r.ga + '</td><td class="n b">' + r.pts + '</td></tr>').join('') + '</tbody></table>'; }
    const sr = car.sr || [0, 0, 0, 0, 0];
    return U.card('Deine Saison', '<div class="mut small mb">Diese Saison: ' + recTxt(sr) + '</div>' + h + (tabH || lastH ? '<div class="grid g2e mt">' + (tabH ? '<div class="card flat">' + tabH + '</div>' : '') + (lastH ? '<div class="card flat">' + lastH + '</div>' : '') + '</div>' : ''));
  };
  // Trainer: der ganze Kader mit Zahlen dieser Saison
  const squadCard = function (t, nat) {
    const pool = (FS.pool(t) || []).slice().sort((a, b) => a.pos - b.pos || b.r - a.r), xi = {}; ((S.car.xi || {}).ids || []).forEach(id => { xi[id] = 1; });
    return U.card('Dein Kader – ' + pool.length + ' Spieler', '<table><thead><tr><th>Pos</th><th>Spieler</th><th class="n">Alter</th><th class="c">Stärke</th>' + (nat ? '' : '<th class="n">Fitness</th>') + '<th class="n">Spiele</th><th class="n">Tore</th>' + (nat ? '' : '<th class="n">Vorl.</th>') + '<th class="n">Note</th>' + (nat ? '' : '<th class="n">Vertrag</th><th class="n">Wert</th>') + '<th></th></tr></thead><tbody>' + pool.map(p => { const gm = nat ? p.t[0] : FS.cs(p)[0], n = nat ? (p.t[0] ? Math.round(p.t[2] / p.t[0]) : 0) : (FS.cs(p)[4] ? Math.round(FS.cs(p)[3] / FS.cs(p)[4]) : 0); return '<tr><td class="mut">' + FS.POS[p.pos] + '</td><td><span class="plc">' + U.face(p, 24) + U.pl(p) + '</span></td><td class="n">' + age(p) + '</td><td class="c">' + U.rt(p.r) + '</td>' + (nat ? '' : '<td class="n">' + fitH(p) + '</td>') + '<td class="n">' + gm + '</td><td class="n b">' + (nat ? p.t[1] : FS.cs(p)[1]) + '</td>' + (nat ? '' : '<td class="n">' + FS.cs(p)[2] + '</td>') + '<td class="n">' + (n ? U.note(n) : '–') + '</td>' + (nat ? '' : '<td class="n mut">' + p.con + '</td><td class="n mut nw">' + FS.money(FS.val(p)) + '</td>') + '<td class="small nw">' + (xi[p.id] ? '<span class="pill g">Startelf</span> ' : '') + (p.inj > S.day ? '<span class="pill r">verletzt bis ' + D.short(p.inj) + '</span> ' : '') + (p.sus && !nat ? '<span class="pill r">gesperrt</span> ' : '') + (p.want ? '<span class="pill">will weg</span> ' : '') + (p.loan ? '<span class="pill">geliehen</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table>');
  };
  const recTxt = r => (r[0] + r[1] + r[2]) + ' Spiele · ' + r[0] + ' S · ' + r[1] + ' U · ' + r[2] + ' N · ' + r[3] + ':' + r[4] + ' Tore';
  const jobsCard = function (car) {
    const jobs = (car.jobs || []).filter(o => S.clubs[o.c]); if (!jobs.length) return car.club || car.nat ? '' : U.card('Jobangebote', '<div class="mut">Im Moment gibt es kein Angebot. Spule ein paar Wochen vor – es melden sich Vereine.</div>');
    return U.card('Jobangebote', '<table><thead><tr><th>Verein</th><th>Liga</th><th class="c">Stärke</th><th class="n">Budget</th><th class="n">gilt bis</th><th></th></tr></thead><tbody>' + jobs.map(o => { const d = S.clubs[o.c]; return '<tr><td>' + U.team(d.id, 22) + '</td><td class="mut">' + esc((S.comps[d.lg] || {}).n || '') + '</td><td class="c">' + U.rt(d.lvl) + '</td><td class="n">' + FS.money(d.bud) + '</td><td class="n mut">' + D.short(o.exp) + '</td><td class="n nw"><button class="btn sm primary" data-act="carjob" data-id="' + o.id + '">Annehmen</button> <button class="btn sm" data-act="carjobno" data-id="' + o.id + '">Ablehnen</button></td></tr>'; }).join('') + '</tbody></table>' + (car.club ? '<p class="mut small">Nimmst du an, verlässt du deinen jetzigen Verein sofort.</p>' : ''));
  };
  const board = function (car, c, lg) {
    const g = car.goal, conf = Math.round(car.conf == null ? 60 : car.conf), pos = lg ? C.pos(lg, c.id) : 0, txt = conf < 15 ? 'Du stehst kurz vor der Entlassung.' : conf < 30 ? 'Der Vorstand ist unzufrieden.' : conf < 55 ? 'Der Vorstand beobachtet dich genau.' : conf < 80 ? 'Der Vorstand ist zufrieden.' : 'Der Vorstand ist begeistert.';
    return U.card('Vorstand', '<div class="row wrap sp"><div><div class="b" style="font-size:17px">Saisonziel: ' + g.txt + '</div><div class="mut small">mindestens Platz ' + g.min + ' von ' + g.n + ' · jetzt Platz ' + pos + ' ' + (pos <= g.min ? '<span class="chk">✓ im Soll</span>' : '<span class="cx-bad">zu weit hinten</span>') + '</div></div><div style="min-width:240px;flex:1;max-width:420px"><div class="row sp small"><span class="mut">Vertrauen des Vorstands</span><b>' + conf + ' von 100</b></div><div class="confbar"><i class="' + (conf < 25 ? 'bad' : conf < 50 ? 'mid' : '') + '" style="width:' + conf + '%"></i></div><div class="small">' + txt + '</div></div></div><p class="mut small" style="margin-bottom:0">Siege bringen Vertrauen, Niederlagen kosten es – besonders gegen schwächere Gegner. Fällt es zu tief, wirst du entlassen. Läuft es sehr gut, melden sich größere Vereine.</p>');
  };
  const lauf = function (car) {
    const r = car.rec || [0, 0, 0, 0, 0], hs = (car.hist || []).slice().reverse(), ti = car.titles || [];
    return U.card('Deine Laufbahn', '<div class="kpis mb">' + kpi(r[0] + r[1] + r[2], 'Spiele') + kpi(r[0], 'Siege') + kpi(r[1], 'Unentschieden') + kpi(r[2], 'Niederlagen') + kpi(r[3] + ':' + r[4], 'Tore') + kpi(ti.length, 'Titel') + '</div>' + (ti.length ? '<div class="mb">' + ti.slice().reverse().map(x => '<span class="pill g">' + esc(x.n) + ' ' + FS.seasonName(x.y) + ' · ' + esc(x.t) + '</span>').join(' ') + '</div>' : '') +
      (hs.length ? '<table><thead><tr><th>Saison</th><th>Team</th><th class="n">Platz</th><th>Ziel</th><th>Bilanz</th><th>Pokal / Europa</th><th></th></tr></thead><tbody>' + hs.map(x => '<tr><td class="nw">' + FS.seasonName(x.y) + '</td><td>' + (typeof x.t === 'number' && S.clubs[x.t] ? U.team(x.t, 18) : esc(x.tn)) + '</td><td class="n b">' + (x.pos || '–') + '</td><td class="small">' + (x.min ? esc(x.txt) + ' ' + (x.pos && x.pos <= x.min ? '<span class="chk">✓</span>' : '<span class="cx-bad">✗</span>') : '') + '</td><td class="small nw">' + recTxt(x.rec) + '</td><td class="small">' + esc([x.cup, x.eu].filter(Boolean).join(' · ')) + '</td><td class="small">' + (x.tit && x.tit.length ? '' + esc(x.tit.join(', ')) : '') + (x.out ? ' <span class="pill r">' + x.out + '</span>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<div class="mut">Nach deiner ersten Saison steht hier deine Bilanz Jahr für Jahr.</div>'));
  };
  // beim Sportdirektor mitreden: Freigabe, Wunschposition, Wunschspieler
  const dirTalk = function (car, c) {
    const w = car.wish || { pos: -1, pid: 0 }, props = (car.prop || []).filter(x => S.pl[x.pid]), wq = (Car._wq || '').toLowerCase(), wp = w.pid && S.pl[w.pid];
    let h = '<div class="dirbox">';
    if (props.length) h += '<div class="b mb">Vorschläge – du entscheidest</div><table class="mb"><tbody>' + props.map(x => { const q = S.pl[x.pid], o = x.c ? S.clubs[x.c] : null; return '<tr><td>' + (x.k === 'in' ? '<span class="pill g">Zugang</span>' : '<span class="pill r">Abgang</span>') + '</td><td><span class="plc">' + U.face(q, 24) + U.pl(q) + '</span> <span class="mut small">' + FS.POS[q.pos] + ' · ' + Math.round(q.r) + ' · ' + age(q) + ' J.</span></td><td>' + (o ? (x.k === 'in' ? 'von ' : 'an ') + U.team(o.id, 18) : 'ohne Verein') + '</td><td class="n nw b">' + (x.fee ? FS.money(x.fee) : 'ablösefrei') + '</td><td class="small">' + esc(x.why) + '</td><td class="n nw"><button class="btn sm primary" data-act="carpok" data-id="' + x.id + '">Zustimmen</button> <button class="btn sm" data-act="carpno" data-id="' + x.id + '">Ablehnen</button></td></tr>'; }).join('') + '</tbody></table>';
    h += '<div class="row wrap"><button class="btn sm' + (car.ask ? ' on' : '') + '" data-act="carask">' + (car.ask ? '✓ ' : '') + 'Ich will jeden Transfer freigeben</button><span class="mut small">' + (car.ask ? 'Er schlägt nur vor – die Simulation hält an und du sagst Ja oder Nein.' : 'Im Moment entscheidet er allein.') + '</span></div>';
    h += '<div class="row wrap mt"><span class="mut small">Wunschposition</span><span class="seg">' + [['Keine', -1], ['Tor', 0], ['Abwehr', 1], ['Mittelfeld', 2], ['Sturm', 3]].map(x => '<button class="btn sm' + (w.pos === x[1] ? ' on' : '') + '" data-act="carwpos" data-v="' + x[1] + '">' + x[0] + '</button>').join('') + '</span><span class="mut small">' + (w.pos >= 0 ? 'Er holt in der nächsten Transferphase zuerst jemanden ' + FOR[w.pos] + '.' : 'Er sucht sich die schwächste Reihe selbst aus.') + '</span></div>';
    h += '<div class="row wrap mt"><span class="mut small">Wunschspieler</span><input id="carWq" placeholder="Name eintippen" value="' + esc(Car._wq || '') + '" style="width:220px"><button class="btn sm" data-act="carwfind">Suchen</button>' + (wp ? '<span class="pill g">vorgemerkt: ' + esc(wp.n) + '</span><button class="btn sm" data-act="carwclr">streichen</button>' : '') + '</div>';
    if (car.wishMsg) h += '<div class="small cx-bad mt">Letzter Wunsch – ' + esc(car.wishMsg) + '</div>';
    if (wq.length >= 2) { const res = Object.values(S.pl).filter(q => !q.ret && q.cl !== c.id && q.n.toLowerCase().indexOf(wq) >= 0).sort((a, b) => b.r - a.r).slice(0, 8); h += '<table class="mt"><tbody>' + (res.map(q => { const r = Car.wishCheck(q); return '<tr><td><span class="plc">' + U.face(q, 24) + U.pl(q) + '</span> <span class="mut small">' + FS.POS[q.pos] + ' · ' + Math.round(q.r) + ' · ' + age(q) + ' J.</span></td><td>' + (q.cl ? U.team(q.cl, 18) : '<span class="mut">ohne Verein</span>') + '</td><td class="small">' + (r.ok ? '<span class="chk">machbar' + (r.fee ? ' für etwa ' + FS.money(r.fee) : ', ablösefrei') + '</span>' : '<span class="cx-bad">' + esc(r.why) + '</span>') + '</td><td class="n">' + (r.ok ? '<button class="btn sm primary" data-act="carwish" data-id="' + q.id + '">Holen</button>' : '') + '</td></tr>'; }).join('') || '<tr><td class="mut">Niemand gefunden.</td></tr>') + '</tbody></table>'; }
    return h + '</div>';
  };
  U.acts.carjob = el => { const o = (S.car.jobs || []).filter(x => x.id === +el.dataset.id)[0], c = o && S.clubs[o.c]; if (!c || !confirm('Trainer von ' + c.n + ' werden?')) return; if (Car.takeJob(o.id)) done('Du bist jetzt Trainer von ' + c.n + '.'); };
  U.acts.carjobno = el => { S.car.jobs = (S.car.jobs || []).filter(x => x.id !== +el.dataset.id); done('Angebot abgelehnt.'); };
  U.acts.carask = () => { S.car.ask = S.car.ask ? 0 : 1; done(S.car.ask ? 'Ab jetzt fragt dich der Sportdirektor vor jedem Transfer.' : 'Der Sportdirektor entscheidet wieder allein.'); };
  U.acts.carwpos = el => { const w = S.car.wish = S.car.wish || { pos: -1, pid: 0 }; w.pos = +el.dataset.v; done(); };
  U.acts.carwfind = () => { Car._wq = ($('carWq') || {}).value || ''; U.render(true); };
  U.acts.carwclr = () => { if (S.car.wish) S.car.wish.pid = 0; done('Wunsch gestrichen.'); };
  U.acts.carwish = el => { const q = S.pl[+el.dataset.id]; if (!q) return; const r = Car.wishPlayer(q); S.car.wishMsg = ''; Car._wq = ''; if (!r.ok) { done(r.why); return; } FS.Season.refresh(); done(r.done ? q.n + ' ist verpflichtet!' : 'Vorgemerkt – der Sportdirektor holt ' + q.n + ' in der nächsten Transferphase.'); };
  U.acts.carpok = el => { const err = Car.propOk(+el.dataset.id); FS.Season.refresh(); done(err || 'Transfer freigegeben.'); };
  U.acts.carpno = el => { Car.propNo(+el.dataset.id); done('Vorschlag abgelehnt.'); };
  U.pages.career = function (tab, arg) {
    if (!inCar() && !S.car) return entry();
    const car = S.car; if (!car) return worldBar() + startPage(tab, arg);
    const endBtn = '<button class="btn danger sm" data-act="carend">Karriere beenden</button>';
    if (car.mode === 'coach' && !car.club && !car.nat) return '<div class="hero"><div style="flex:1;min-width:220px"><div class="mut small">Trainer ohne Verein</div><h1>' + esc(car.name) + '</h1><div class="meta"><span>' + (car.was && !(car.hist || []).length ? 'Du suchst deinen ersten Verein als Trainer.' : 'Du wurdest entlassen.') + ' Nimm ein Angebot an – oder spule vor, bis sich ein Verein meldet.</span></div></div>' + endBtn + '</div>' + jobsCard(car) + lauf(car);
    if (car.mode === 'coach') {
      const t = car.club || car.nat, nat = !car.club, c = nat ? null : S.clubs[car.club], lg = c && S.comps[c.lg];
      let h = '<div class="hero">' + U.crest(t, 72) + '<div style="flex:1;min-width:220px"><div class="mut small">' + (nat ? 'Nationaltrainer' : 'Trainer') + ' seit ' + FS.seasonName(car.since) + '</div><h1>' + esc(car.name) + '</h1><div class="meta"><span class="lk" data-go="' + U.link(t) + '"><b>' + esc(FS.tn(t)) + '</b></span>' + (lg ? '<span>' + C.pos(lg, c.id) + '. Platz · ' + esc(lg.n) + '</span>' : '') + '</div></div>' + endBtn + '</div>';
      h += '<div class="kpis mb">' + kpi(Math.round(M.level(t)), 'Spielstärke') + (c ? kpi(FS.money(c.bud), 'Transferbudget') + kpi(c.sq.length, 'Spieler im Kader') + kpi(c.coach ? Math.round(c.coach.r) : '–', 'Trainer-Stärke') + kpi(U.form(c.fl || ''), 'Form') : kpi((FS.pool(t) || []).length, 'Spieler im Aufgebot')) + '</div>';
      if (c && !car.goal) Car.setGoal();
      const sec = { o: '', k: '', t: '' }; sec.o += nextCard() + (Car.x1 ? Car.x1(car, t, c, lg) : '') + jobsCard(car) + (c && car.goal ? board(car, c, lg) : '') + seasonCard(car, t, c, lg); sec.k += U.card('Aufstellung', '<p class="mut small" style="margin-top:0">Klick einen Spieler an, um ihn aufzustellen oder herauszunehmen. Diese Elf gilt für das nächste Spiel – vor dem Anpfiff kannst du sie noch ändern.</p>' + Car.xiHtml());
      sec.k += (Car.x2 ? Car.x2(car, t, c) : '') + squadCard(t, nat);
      if (c) {
        const d = car.dir, lg0 = car.log || [];
        sec.t += U.card('Sportdirektor', '<div class="row wrap sp mb"><div><div class="b" style="font-size:17px">' + esc(d.n) + '</div><div class="mut small">Können ' + d.r + ' von 99' + (d.real ? '' : ' · Name erfunden – den echten kannst du eintragen') + '</div></div><div class="row wrap"><input id="carDir" value="' + esc(d.n) + '" maxlength="40" style="width:200px"><input id="carDirR" type="number" min="40" max="99" value="' + d.r + '" style="width:80px"><button class="btn sm" data-act="cardir">Ändern</button></div></div><p class="mut small">Er arbeitet nur in den Transferphasen (Sommer und Januar). Je besser er ist, desto genauer schätzt er Spieler ein und desto besser verhandelt er. Er verstärkt die schwächste Reihe, reagiert auf die Tabelle und verkauft Überzählige.</p>' + dirTalk(car, c) +
          (lg0.length ? '<table><thead><tr><th>Datum</th><th></th><th>Spieler</th><th>Verein</th><th class="n">Ablöse</th><th>Begründung</th></tr></thead><tbody>' + lg0.map(x => '<tr><td class="mut small nw">' + D.short(x.d) + '</td><td>' + (x.k === 'in' ? '<span class="pill g">Zugang</span>' : '<span class="pill r">Abgang</span>') + '</td><td>' + (S.pl[x.pid] ? U.pl(S.pl[x.pid]) : esc(x.n)) + ' <span class="mut small">' + x.r + ' · ' + x.a + ' J.</span></td><td>' + (x.c && S.clubs[x.c] ? U.team(x.c, 18) : '<span class="mut">ohne Verein</span>') + '</td><td class="n nw">' + (x.fee ? FS.money(x.fee) : 'ablösefrei') + '</td><td class="small">' + esc(x.why) + '</td></tr>').join('') + '</tbody></table>' : '<div class="mut">Noch keine Transfers. In der nächsten Transferphase legt er los.</div>'));
      }
      return h + (Car.tabs ? Car.tabs(car, tab, sec, lauf(car), c) : sec.o + sec.k + sec.t + lauf(car));
    }
    const p = S.pl[car.pid]; if (!p) { return '<div class="card empty">Dein Spieler ist nicht mehr in der Datenbank.<br><br>' + endBtn + '</div>'; }
    const c = p.cl ? S.clubs[p.cl] : null, s = p.s;
    let h = '<div class="hero">' + U.face(p, 104) + '<div style="flex:1;min-width:220px"><div class="mut small">Spielerkarriere seit ' + FS.seasonName(car.since) + '</div><h1 class="lk" data-go="player/' + p.id + '">' + U.flag(p.nat, 'lg') + ' ' + esc(p.n) + '</h1><div class="meta"><span><b>' + FS.POSN[p.pos] + '</b></span><span>' + age(p) + ' Jahre</span><span>' + (p.ret ? 'Karriere beendet' : c ? U.team(c.id, 20) + ' · Vertrag bis ' + p.con : 'ohne Verein') + '</span>' + (p.inj > S.day ? '<span class="pill r">✚ verletzt bis ' + D.full(p.inj) + '</span>' : '') + '</div></div>' + endBtn + '</div>';
    h += '<div class="kpis mb">' + kpi(Math.round(p.r), 'Stärke') + kpi(FS.money(FS.val(p)), 'Marktwert') + kpi(s[0], 'Spiele (Saison)') + kpi(s[1], 'Tore') + kpi(s[2], 'Vorlagen') + kpi(s[4] ? U.note(Math.round(s[3] / s[4])) : '–', 'Note') + '</div>';
    if (p.ret) return h + '<div class="card empty">' + esc(p.n) + ' hat seine Karriere beendet. Du kannst eine neue Karriere starten.</div>' + (Car.x4 ? Car.x4(car, p) : '') + plLauf(car, p);
    const h0 = h.length; h += nextCard();
    { const ph = car.ph || [], lastR = ph.length ? ph[ph.length - 1].r : null, dv = lastR == null ? null : Math.round(p.r) - lastR, a = age(p), k = c ? Car.rank(p, c) : 0, tot = c ? c.sq.map(id => S.pl[id]).filter(q => q && q.pos === p.pos).length : 0, lgc = c && S.comps[c.lg], tg = lgc ? (C.table(lgc).filter(r => r.t === c.id)[0] || {}).p || 0 : 0;
      h += U.card('Dein Stand', '<div class="grid g2e"><div><div class="b">' + (c ? Car.role(p, c) + ' – Nummer ' + k + ' von ' + tot + ' ' + ['im Tor', 'in der Abwehr', 'im Mittelfeld', 'im Sturm'][p.pos] : 'Ohne Verein') + '</div><div class="mut small">' + (c ? (k <= START[p.pos] ? 'Du spielst fast immer von Anfang an.' : k <= START[p.pos] + 2 ? 'Du kämpfst um deinen Platz und spielst nicht jedes Mal.' : 'Du kommst selten zum Einsatz – ein Wechsel zu einem kleineren Verein bringt mehr Spielzeit.') + (tg ? ' Bisher ' + FS.cs(p)[0] + ' Einsätze bei ' + tg + ' Ligaspielen deines Vereins.' : '') : 'Angebote kommen jederzeit – nimm eins an, damit du wieder spielst.') + '</div></div><div><div class="b">Training läuft von allein</div><div class="mut small">Stärke ' + Math.round(p.r) + (a <= 27 && p.pot > p.r + 0.5 ? ' · kann noch etwa ' + Math.round(p.pot) + ' werden' : a >= 31 ? ' · mit ' + a + ' Jahren lässt die Stärke langsam nach' : ' · auf dem Höhepunkt') + (dv == null ? '' : ' · seit der letzten Saison ' + (dv > 0 ? '+' + dv : dv === 0 ? 'unverändert' : dv)) + '. Wer viel spielt und gute Noten bekommt, entwickelt sich am besten. Du musst nichts einstellen.</div></div></div>'); if (Car.x3) h += Car.x3(car, p, c); }
    const off = (car.off || []).filter(o => S.clubs[o.c]);
    const h1 = h.length; h += U.card('Angebote', (off.length ? '<table><thead><tr><th>Verein</th><th>Liga</th><th class="n">Ablöse</th><th>Deine Rolle</th><th>Vertrag</th><th class="n">gilt bis</th><th></th></tr></thead><tbody>' + off.map(o => { const d = S.clubs[o.c]; return '<tr><td>' + U.team(d.id, 22) + ' <span class="mut small">Stärke ' + Math.round(d.lvl) + '</span>' + (o.ext ? ' <span class="pill g">Vertragsverlängerung</span>' : '') + '</td><td class="mut">' + esc((S.comps[d.lg] || {}).n || '') + '</td><td class="n nw">' + (o.ext ? '–' : o.fee ? FS.money(o.fee) : 'ablösefrei') + '</td><td>' + o.role + '</td><td>' + (o.ext ? 'bis ' + (S.year + 1 + o.yrs) : o.yrs + ' Jahre') + '</td><td class="n mut">' + D.short(o.exp) + '</td><td class="n nw"><button class="btn sm primary" data-act="caracc" data-id="' + o.id + '">Annehmen</button> <button class="btn sm" data-act="cardec" data-id="' + o.id + '">Ablehnen</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="mut">Im Moment liegt kein Angebot vor. Angebote kommen in den Transferphasen (Sommer und Januar)' + (c ? '' : ' – ohne Verein jederzeit') + '.</div>') +
      (c ? '<div class="row wrap mt"><button class="btn sm" data-act="carwant">' + (p.want ? 'Wechselwunsch zurückziehen' : 'Wechselwunsch äußern') + '</button><span class="mut small">' + (p.want ? 'Du willst weg – es kommen mehr Angebote, auch von kleineren Vereinen.' : 'Mit Wechselwunsch kommen deutlich mehr Angebote.') + '</span></div>' : ''));
    return Car.ptabs ? Car.ptabs(car, tab, h.slice(0, h0), h.slice(h0, h1), h.slice(h1), plLauf(car, p), off.length) : h + plLauf(car, p);
  };
  // Karriere, die noch in der normalen Welt läuft (vor der Trennung gestartet): Hinweis und Knopf zum Verschieben
  const oldBar = () => '<div class="carworld"><span>Diese Karriere läuft noch in deiner <b>normalen Welt</b>. Du kannst sie in eine eigene Karriere-Welt verschieben – dann läuft die normale Welt ohne Karriere von allein weiter, und beide sind getrennt.</span><button class="btn sm" data-act="carmove">In eigene Karriere-Welt verschieben</button></div>';
  U.acts.carmove = () => { if (U.busy || !S || !S.car || inCar()) return; if (!confirm(Car._has ? 'Es gibt schon eine Karriere-Welt. Sie wird durch diese Karriere ersetzt. Fortfahren?' : 'Karriere in eine eigene Welt verschieben? Die normale Welt läuft danach ohne Karriere weiter.')) return;
    busy('Karriere wird verschoben …', () => { const car = S.car; delete S.car; return FS.Store.save().then(() => FS.Store.backup()).then(() => { S.car = car; FS.Store.setSlot(cSlot()); return FS.Store.save(); }).then(() => FS.Store.backup()).then(() => { Car._has = true; U.go('career'); U.render(true); U.toast('Deine Karriere läuft jetzt in einer eigenen Welt.'); }); }); };
  { const pg = U.pages.career; U.pages.career = function (tab, arg) { const h = pg(tab, arg); return S && S.car && inCar() ? worldBar() + h : S && S.car ? oldBar() + h : h; }; }
  U.acts.carlg = el => U.go('career/trainer/' + el.value);
  U.acts.carfind = () => { Car._q = ($('carQ') || {}).value || ''; U.render(true); };
  U.acts.carcoach = el => { const c = S.clubs[+el.dataset.id]; if (!c) return; Car.start({ mode: 'coach', club: c.id }); FS.Store.save(); U.go('career'); U.toast('Du bist jetzt ' + S.car.name + ', Trainer von ' + c.n + '.'); };
  U.acts.carnat = el => { const k = el.dataset.id; if (!W.C[k]) return; Car.start({ mode: 'coach', nat: k }); FS.Store.save(); U.go('career'); U.toast('Du bist jetzt ' + S.car.name + ', Trainer von ' + W.C[k].n + '.'); };
  U.acts.carplayer = el => { const p = S.pl[+el.dataset.id]; if (!p) return; Car.start({ mode: 'player', pid: p.id }); if (p.cl) S.fav = p.cl; FS.Store.save(); U.go('career'); U.toast('Du spielst jetzt als ' + p.n + '.'); };
  U.acts.carend = () => { if (!inCar()) { if (!confirm('Karriere wirklich beenden? Die Welt läuft danach wieder von allein.')) return; Car.end(); FS.Store.save(); U.go('career'); return; } if (!confirm('Karriere wirklich beenden? Die Karriere-Welt wird gelöscht. Deine normale Welt bleibt, wie sie ist.')) return; busy('Karriere wird beendet …', () => { FS.setState(null); return FS.Store.drop(cSlot()).then(() => { FS.Store.setSlot(mSlot()); Car._has = false; return FS.Store.load(); }).then(() => { U.go('career'); U.render(); }); }); };
  U.acts.cargo = () => { if (U.busy) return; if (Car.block()) Car.stopped(); else U.sim('career'); };
  U.acts.cardir = () => { const n = ($('carDir').value || '').trim(); if (n.length < 2) return; S.car.dir = { n: n, r: FS.clamp(Math.round(+$('carDirR').value || 70), 40, 99), real: 1 }; done('Gespeichert.'); };
  U.acts.caracc = el => { const o = (S.car.off || []).filter(x => x.id === +el.dataset.id)[0], c = o && S.clubs[o.c]; if (!c || !confirm(o.ext ? 'Vertrag bei ' + c.n + ' verlängern?' : 'Zu ' + c.n + ' wechseln?')) return; const ext = o.ext; if (Car.accept(o.id)) { S.fav = c.id; done(ext ? 'Vertrag verlängert bis ' + S.pl[S.car.pid].con + '.' : 'Du spielst jetzt für ' + c.n + '.'); } };
  U.acts.cardec = el => { Car.decline(+el.dataset.id); done('Angebot abgelehnt.'); };
  U.acts.carwant = () => { const p = S.pl[S.car.pid]; if (!p) return; p.want = p.want ? 0 : S.year; done(p.want ? 'Du hast einen Wechselwunsch geäußert.' : 'Wechselwunsch zurückgezogen.'); };
})(typeof window !== 'undefined' ? window : globalThis);
