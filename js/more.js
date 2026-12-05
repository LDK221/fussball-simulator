/* Fußball-Welt-Simulator – Ausbau: Gespräch mit dem Trainer, Konkurrent, Zahlen zum eigenen Spiel, Spieler des Monats,
   Versprechen an unzufriedene Spieler, Gegner-Analyse, Fazit des Co-Trainers, Schlusstag, Vereinsgeld, Saisonvorschau, Einführung. */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, D = FS.D, M = FS.Match, C = FS.Comp, Car = FS.Career, Se = FS.Season, T = FS.Transfer, W = FS.W, Sim = FS.Sim; let S = null, snap = null; FS._subs.push(s => { S = s; snap = null; });
  const START = [1, 4, 3, 3], clamp = FS.clamp, r1 = v => Math.round(v * 10) / 10, age = p => D.p(S.day).y - p.by;
  const MN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const myP = () => { const c = S && S.car; return c && c.mode === 'player' ? S.pl[c.pid] : null; };
  const myClub = () => { const c = S && S.car; return c && c.mode === 'coach' && c.club ? S.clubs[c.club] : null; };
  const TOP = ['GER1', 'ENG1', 'ESP1', 'ITA1', 'FRA1'];
  const lgOf = t => typeof t === 'number' && S.clubs[t] ? S.clubs[t].lg : null;
  const myLg = () => { const p = myP(), c = myClub(); return p && p.cl ? lgOf(p.cl) : c ? c.lg : S.fav ? lgOf(S.fav) : null; };

  // ---------- Aufstellung: Zusage des Trainers (Spielerkarriere) und Versprechen an Spieler (Trainerkarriere) ----------
  if (M.adjust) { const o = M.adjust; M.adjust = function (by, tid) { const r = o.apply(this, arguments); try {
    const car = S.car; if (!car || typeof tid !== 'number') return r;
    if (car.mode === 'player') { const p = S.pl[car.pid]; if (p && p.cl === tid && car.fav > S.day) by[p.pos].forEach(e => { if (e[1] === p) e[0] += 2.4; }); }
    else if (car.club === tid) for (let k = 1; k < 4; k++) by[k].forEach(e => { if (e[1].prom) e[0] += 2; });
  } catch (e) {} return r; }; }

  if (Car) {
    // Gespräch mit dem Trainer (höchstens alle vier Wochen)
    Car.talkOk = () => { const car = S.car; return !car.tk || S.day - car.tk.d >= 28; };
    Car.talk = function (kind) {
      const car = S.car, p = myP(), c = p && p.cl ? S.clubs[p.cl] : null; if (!p || !c || !Car.talkOk()) return null;
      const k = Car.rank(p, c), line = c.sq.map(id => S.pl[id]).filter(q => q && q.pos === p.pos && q.id !== p.id).sort((a, b) => b.r - a.r), edge = line[START[p.pos] - 1], gap = edge ? edge.r - p.r : 0, a = age(p), co = c.coach ? (c.coach.n || 'Der Trainer') : 'Der Trainer'; let ok = 0, msg;
      if (kind === 'min') {
        if (k <= START[p.pos]) msg = co + ': „Du spielst doch schon fast immer. Mach einfach so weiter.“';
        else if (R.rnd() < clamp(0.8 - gap * 0.13 + (a <= 21 && p.pot >= c.lvl ? 0.15 : 0), 0.05, 0.9)) { ok = 1; car.fav = S.day + 45; msg = co + ': „Einverstanden. In den nächsten Wochen bekommst du mehr Einsätze – nutze sie.“'; }
        else msg = co + ': „Im Moment sind andere besser. Zeig dich im Training, dann reden wir wieder.“';
      } else if (kind === 'loan') {
        if (p.loan) msg = 'Du bist schon ausgeliehen.';
        else if (k <= START[p.pos] + 1) msg = co + ': „Dich gebe ich nicht ab – ich brauche dich hier.“';
        else { const cand = Object.values(S.clubs).filter(d => d.id !== c.id && W.L[d.lg] && d.lvl >= p.r - 6 && d.lvl <= p.r + 1.5 && d.sq.length < 30 && Car.rank(p, d) <= START[p.pos] + 1).sort((x, y) => y.rep - x.rep).slice(0, 12), d = cand.length ? cand[Math.floor(R.rnd() * Math.min(cand.length, 6))] : null;
          if (d) { ok = 1; car.off = car.off || []; car.off.push({ id: ++car.oid, c: d.id, loan: 1, fee: 0, exp: S.day + 14, role: 'Leihe · ' + Car.role(p, d), yrs: 1 }); msg = co + ': „Gute Idee. ' + d.n + ' würde dich für eine Saison ausleihen – das Angebot liegt bei deinen Angeboten.“'; }
          else msg = co + ': „Ich habe mich umgehört, aber im Moment will dich kein passender Verein ausleihen.“'; }
      } else return null;
      car.tk = { d: S.day, m: msg, ok: ok }; return car.tk;
    };
    // Versprechen an einen unzufriedenen Spieler: mehr Einsätze in den nächsten Wochen
    Car.promise = function (pid) { const c = myClub(), p = S.pl[pid]; if (!c || !p || p.cl !== c.id || p.prom) return false; p.prom = { d: S.day, n: p.s[0] }; p.mo = Math.min(100, (p.mo == null ? 70 : p.mo) + 18); if (p.moW) { p.want = 0; delete p.moW; } return true; };
    const promCheck = function () { const c = myClub(), car = S.car; if (!c) return; c.sq.forEach(id => { const p = S.pl[id]; if (!p || !p.prom || S.day - p.prom.d < 50) return; const got = p.s[0] - (p.s[0] < p.prom.n ? 0 : p.prom.n); delete p.prom;
      if (got >= 4 || p.inj > S.day) { p.mo = Math.min(100, (p.mo == null ? 70 : p.mo) + 6); car.promOk = (car.promOk || 0) + 1; FS.news('info', p.n + ' ist zufrieden: Du hast dein Versprechen gehalten (' + got + ' Einsätze).', 'career/kader'); }
      else { p.mo = Math.max(0, (p.mo == null ? 70 : p.mo) - 28); car.conf = clamp((car.conf == null ? 60 : car.conf) - 2, 0, 100); FS.news('info', p.n + ' fühlt sich getäuscht: Du hast mehr Einsätze versprochen, er hat aber nur ' + got + ' bekommen.', 'career/kader', 1); } }); };
    { const o = Car.day2; Car.day2 = function () { if (o) o.apply(this, arguments); try { if (S.day % 5 === 0) promCheck(); } catch (e) {} }; }

    // Zahlen zum eigenen Spiel (Schüsse, Pässe, Zweikämpfe) – werden mit dem Spiel gemerkt
    { const o = M.play; M.play = function (f) { const r = o.apply(this, arguments); try {
      const car = S.car, p = myP(), e = p && car.mgl && car.mgl[0]; if (!e || e.id !== f.id || !e.m) return r; const k = e.m / 90, nt = (e.n || 62) / 10, rn = (a, b) => a + Math.random() * (b - a);
      if (p.pos === 0) { const sd = e.h ? 1 : 0, on = f.st ? f.st[4 - sd] : e.ga + Math.round(rn(1, 5)); e.q = [Math.max(0, on - e.ga), Math.round(rn(18, 30) * k), Math.round(clamp(62 + (nt - 6) * 8 + rn(-5, 5), 45, 92)), 0, 0]; }
      else { const sh = Math.max(e.g, Math.round(([0, 0.4, 1.3, 2.8][p.pos] + (nt - 6.3) * 0.6) * k + rn(-0.6, 0.9)) + e.g), pa = Math.round([0, 50, 46, 22][p.pos] * k * rn(0.75, 1.25)), du = Math.max(1, Math.round([0, 9, 10, 9][p.pos] * k * rn(0.7, 1.3)));
        e.q = [sh, Math.max(e.g, Math.min(sh, Math.round(sh * rn(0.3, 0.6)) + e.g)), pa, Math.round(clamp(80 + (nt - 6.3) * 5 + rn(-6, 6) - (p.pos === 3 ? 8 : 0), 55, 96)), Math.min(du, Math.round(du * clamp(0.5 + (nt - 6.3) * 0.1 + rn(-0.12, 0.12), 0.2, 0.85))), du]; }
    } catch (e) {} return r; }; }
    Car.myStats = function (f) { const car = S.car, p = myP(), e = p && (car.mgl || []).filter(x => x.id === f.id)[0]; if (!e || !e.q) return ''; const q = e.q;
      return p.pos === 0 ? '<div class="mystat"><span><b>' + q[0] + '</b> Paraden</span><span><b>' + q[1] + '</b> Pässe · ' + q[2] + ' % angekommen</span></div>' : '<div class="mystat"><span><b>' + q[0] + '</b> ' + (q[0] === 1 ? 'Schuss' : 'Schüsse') + ' · ' + q[1] + ' aufs Tor</span><span><b>' + q[2] + '</b> Pässe · ' + q[3] + ' % angekommen</span><span><b>' + q[4] + ' von ' + q[5] + '</b> Zweikämpfen gewonnen</span></div>'; };

    // Gegner-Analyse: stärkster und schwächster Mannschaftsteil
    Car.oppTxt = function (opp) { try { const pool = (FS.pool(opp) || []).filter(p => !(p.inj > S.day)); if (pool.length < 11) return ''; const N = ['Tor', 'Abwehr', 'Mittelfeld', 'Sturm'], v = [];
      for (let k = 0; k < 4; k++) { const l = pool.filter(p => p.pos === k).sort((a, b) => b.r - a.r).slice(0, START[k]); if (!l.length) return ''; v.push(l.reduce((s, p) => s + p.r, 0) / l.length); }
      let hi = 1, lo = 1; for (let k = 0; k < 4; k++) { if (v[k] > v[hi]) hi = k; if (v[k] < v[lo]) lo = k; } if (v[hi] - v[lo] < 1.5) return ' · Der Gegner ist in allen Teilen etwa gleich stark.';
      const tip = lo === 1 || lo === 0 ? 'Vorne mutig spielen lohnt sich.' : lo === 3 ? 'Vor dem Tor sind sie harmlos – wir können mehr riskieren.' : 'Im Mittelfeld können wir das Spiel bestimmen.';
      return '<br><b>Stark:</b> ' + N[hi] + ' (' + Math.round(v[hi]) + ') · <b>Schwach:</b> ' + N[lo] + ' (' + Math.round(v[lo]) + '). ' + tip; } catch (e) { return ''; } };

    // Fazit des Co-Trainers nach einem eigenen Spiel
    Car.verdict = function (f) { try {
      const car = S.car; if (!car || car.mode !== 'coach' || !f.done) return ''; const t = car.club || car.nat; if (t == null || (f.h !== t && f.a !== t)) return '';
      const sd = f.h === t ? 0 : 1, gf = sd ? f.ag : f.hg, ga = sd ? f.hg : f.ag, opp = sd ? f.h : f.a, dr = FS.T(t).r - FS.T(opp).r, win = f.w != null ? f.w === t : gf > ga, lost = f.w != null ? f.w !== t : gf < ga, out = [];
      out.push(win ? (dr < -3 ? 'Ein starker Sieg gegen einen besseren Gegner.' : gf - ga >= 3 ? 'Ein klarer Sieg – so stellen wir uns das vor.' : dr > 4 ? 'Pflicht erfüllt, wir waren der Favorit.' : 'Ein verdienter Sieg.') : lost ? (dr > 4 ? 'Das darf uns gegen diesen Gegner nicht passieren.' : ga - gf >= 3 ? 'Heute waren wir klar unterlegen.' : dr < -4 ? 'Gegen so einen Gegner kann man verlieren.' : 'Eine knappe Niederlage – da war mehr drin.') : (dr > 4 ? 'Ein Punkt ist gegen diesen Gegner zu wenig.' : dr < -4 ? 'Ein Punkt gegen einen starken Gegner – damit können wir leben.' : 'Ein gerechtes Unentschieden.'));
      if (f.st) { const s0 = f.st[1 + sd], s1 = f.st[2 - sd]; if (s0 >= s1 + 5) out.push(win ? 'Wir hatten deutlich mehr Torschüsse (' + s0 + ':' + s1 + ').' : 'Wir hatten mehr Torschüsse (' + s0 + ':' + s1 + '), haben sie aber nicht genutzt.'); else if (s1 >= s0 + 5) out.push(lost ? 'Der Gegner hatte deutlich mehr Torschüsse (' + s1 + ':' + s0 + ').' : 'Der Gegner hatte mehr Torschüsse (' + s1 + ':' + s0 + ') – wir waren effektiver.'); }
      if (f.l && f.l[sd]) { let b = null, bn = 0, w = null, wn = 999; for (let i = 0; i < f.l[sd].length; i += 2) { const n = f.l[sd][i + 1], p = S.pl[f.l[sd][i]]; if (!p) continue; if (n > bn) { bn = n; b = p; } if (n < wn) { wn = n; w = p; } }
        if (b) out.push('Bester Mann: ' + b.n + ' (Note ' + (bn / 10).toFixed(1).replace('.', ',') + ').'); if (w && wn < 55) out.push(w.n + ' hatte einen schwachen Tag (' + (wn / 10).toFixed(1).replace('.', ',') + ').'); }
      const jok = (f.ev || []).filter(e => e[1] === 's' && e[2] === sd).map(e => e[3]), jg = (f.ev || []).filter(e => e[1] === 'g' && e[2] === sd && jok.indexOf(e[3]) >= 0)[0]; if (jg && S.pl[jg[3]]) out.push('Die Einwechslung von ' + S.pl[jg[3]].n + ' hat sich ausgezahlt.');
      return '<div class="mybox"><div><div class="cap">Fazit des Co-Trainers</div><div class="small" style="margin-top:4px;line-height:1.6">' + out.map(FS.esc || (x => x)).join(' ') + '</div></div></div>';
    } catch (e) { return ''; } };
  }

  // ---------- Spieler des Monats (fünf große Ligen und die eigene Liga) ----------
  const potm = function () {
    const p0 = D.p(S.day); if (p0.d !== 1) return; const lgs = TOP.slice(), ml = myLg(); if (ml && lgs.indexOf(ml) < 0) lgs.push(ml); const key = p0.y * 12 + p0.m, cur = {}, me = myP();
    lgs.forEach(lg => { const c = S.comps[lg]; if (!c || !c.teams) return; c.teams.forEach(t => { const cl = S.clubs[t]; if (cl) cl.sq.forEach(id => { const p = S.pl[id]; if (p) cur[id] = [p.s[0], p.s[1], p.s[2], p.s[3], p.s[4], lg]; }); }); });
    if (snap && snap.k === key - 1) { const best = {};
      for (const id in cur) { const a = cur[id], b = snap.s[id]; if (!b) continue; const n = a[4] - b[4]; if (n < 3) continue; const p = S.pl[id], gl = a[1] - b[1], as = a[2] - b[2], av = (a[3] - b[3]) / n / 10, sc = (av - 6.3) * 9 + gl * [0, 1.5, 1.1, 0.9][p.pos] + as * 0.7 + n * 0.15; if (!best[a[5]] || sc > best[a[5]][0]) best[a[5]] = [sc, p, gl, as, av, n]; }
      const mon = MN[(p0.m + 10) % 12]; lgs.forEach(lg => { const b = best[lg]; if (!b) return; const p = b[1], mine = me && p.id === me.id, show = lg === 'GER1' || lg === ml || mine;
        (S.potm || (S.potm = [])).push([p0.y, (p0.m + 10) % 12, lg, p.id, p.n, b[2], b[3], Math.round(b[4] * 10)]); if (S.potm.length > 400) S.potm.splice(0, 100);
        if (show) FS.news('aw', (mine ? 'Du bist' : p.n + ' (' + FS.tn(p.cl) + ') ist') + ' Spieler des Monats ' + mon + ' in der ' + (S.comps[lg].n || lg) + ': ' + b[5] + ' Spiele, ' + b[2] + (b[2] === 1 ? ' Tor' : ' Tore') + ', ' + b[3] + (b[3] === 1 ? ' Vorlage' : ' Vorlagen') + ', Note ' + b[4].toFixed(1).replace('.', ',') + '.', mine ? 'career' : 'player/' + p.id, mine ? 1 : 0);
        if (mine) S.car.potm = (S.car.potm || 0) + 1; }); }
    snap = { k: key, s: cur };
  };

  // ---------- Saisonvorschau: Favoriten und Abstiegskandidaten, am Ende der Vergleich ----------
  const pvLgs = () => { const l = TOP.slice(), ml = myLg(); if (ml && l.indexOf(ml) < 0 && S.comps[ml]) l.push(ml); return l.filter(k => S.comps[k] && S.comps[k].teams); };
  FS.preview = function () {
    const pv = { y: S.year, l: {} }; pvLgs().forEach(lg => { const ts = S.comps[lg].teams.map(t => [t, M.level(t)]).sort((a, b) => b[1] - a[1]); pv.l[lg] = { f: ts.slice(0, 3).map(x => x[0]), r: ts.slice(-3).reverse().map(x => x[0]) }; }); S.pv = pv; return pv;
  };
  const pvDay = function () { const p = D.p(S.day); if ((!S.pv || S.pv.y !== S.year) && (p.m === 8 && p.d <= 12 || p.m === 7 && p.d >= 25)) { const any = pvLgs().some(lg => C.table(S.comps[lg]).some(r => r.p > 0)); if (!any && (p.m === 8 && p.d >= 5 || !S.pv)) FS.preview(); } };
  if (Sim && Sim.day) { const o = Sim.day; Sim.day = function () { const r = o.apply(this, arguments); try { potm(); pvDay(); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; }; }

  // ---------- Saisonende: Vorschau auswerten, Geld der Vereine merken, Ehrungen des eigenen Spielers melden ----------
  if (Se && Se.end) { const o = Se.end; Se.end = function () {
    const Y = S.year, pr = {}, t0 = D.mk(Y, 7, 1); let res = null;
    try { Object.values(S.clubs).forEach(c => { pr[c.id] = [c.prize || 0, 0, 0, c.bud || 0]; }); (S.tm || []).forEach(t => { if (t[0] < t0 || !t[5]) return; if (pr[t[4]]) pr[t[4]][1] += t[5]; if (pr[t[3]]) pr[t[3]][2] += t[5]; });
      if (S.pv && S.pv.y === Y) { res = { y: Y, l: {} }; Object.keys(S.pv.l).forEach(lg => { const c = S.comps[lg]; if (!c) return; const tb = C.table(c).map(x => x.t); res.l[lg] = { f: S.pv.l[lg].f, r: S.pv.l[lg].r, w: tb[0], d: tb.slice(-3) }; }); } } catch (e) {}
    const r = o.apply(this, arguments);
    try { Object.values(S.clubs).forEach(c => { const x = pr[c.id]; if (x) c.fin = { y: Y, pr: r1(x[0]), out: r1(x[1]), inn: r1(x[2]), inc: Math.max(0, r1(c.bud - x[3] * 0.9)) }; });
      if (res) { (S.pvh || (S.pvh = [])).push(res); if (S.pvh.length > 12) S.pvh.shift(); }
      const me = myP(); if (me) { const b = (S.hist.BDO || []).slice(-1)[0], x = (S.hist.XI || []).slice(-1)[0], i = b ? b.p.findIndex(q => q[2] === me.id) : -1;
        if (i === 0) FS.news('aw', 'Du hast den Ballon d’Or gewonnen!', 'career', 1); else if (i > 0) FS.news('aw', 'Du bist bei der Wahl zum Ballon d’Or auf Platz ' + (i + 1) + ' gelandet.', 'career', 1);
        if (x && x.p.some(q => q[2] === me.id)) FS.news('aw', 'Du stehst in der Weltauswahl des Jahres.', 'career', 1); }
    } catch (e) { if (typeof console !== 'undefined') console.error(e); }
    return r; }; }

  // ---------- Schlusstag des Transferfensters: Wechsel in letzter Minute ----------
  if (T && T.day) { const o = T.day; T.day = function (p) {
    const last = (p.m === 8 && p.d === 31) || (p.m === 1 && p.d === 31); if (!last) return o.apply(this, arguments);
    const n0 = (S.tm || []).length; try { FS.news('tr', 'Schlusstag: Heute Abend schließt das Transferfenster. Die Vereine werden noch einmal aktiv.', 'transfers', 1); T.pools(); for (let i = 0, n = p.m === 8 ? 70 : 25; i < n; i++) { const c = T._clubs[Math.floor(R.rnd() * T._clubs.length)]; if (c && !(S.car && S.car.club === c.id)) T.attempt(c); } } catch (e) {}
    const r = o.apply(this, arguments);
    try { const nw = (S.tm || []).slice(n0).filter(t => t[0] === S.day), top = nw.slice().sort((a, b) => (b[5] || 0) - (a[5] || 0))[0]; if (nw.length) FS.news('tr', 'Schlusstag: ' + nw.length + ' Wechsel in letzter Minute.' + (top && top[5] > 0 && S.clubs[top[4]] ? ' Der teuerste: ' + top[2] + ' geht für ' + FS.money(top[5]) + ' zu ' + S.clubs[top[4]].n + '.' : ''), 'transfers', 1); } catch (e) {}
    return r; }; }

  // =====================================================================================================
  const U = FS.UI; if (!U || typeof document === 'undefined') return;
  const esc = U.esc || FS.esc, $ = id => document.getElementById(id), done = msg => { FS.Store.save(); U.render(true); if (msg) U.toast(msg); };
  const teams = l => l.map(t => U.team(t, 18)).join('<span class="mut"> · </span>');

  if (Car) {
    U.acts.cartalk = el => { const r = Car.talk(el.dataset.v); done(r ? (r.ok ? 'Der Trainer hat zugestimmt.' : 'Das Gespräch ist vorbei.') : ''); };
    U.acts.carprom = el => { if (Car.promise(+el.dataset.id)) done('Versprochen. Er rechnet in den nächsten Wochen mit Einsätzen.'); };
    // Spielerkarriere: Konkurrent und Gespräch mit dem Trainer
    if (Car.x3) { const o = Car.x3; Car.x3 = function (car, p, c) { let h = ''; try { if (c) {
      const line = c.sq.map(id => S.pl[id]).filter(q => q && q.pos === p.pos).sort((a, b) => b.r - a.r), i = line.indexOf(p), n0 = START[p.pos], edge = line[n0 - 1], up = i > 0 ? line[i - 1] : null, dn = line[i + 1];
      const pl = q => '<b class="lk" data-go="player/' + q.id + '">' + esc(q.n) + '</b> <span class="mut small">Stärke ' + Math.round(q.r) + ' · ' + age(q) + ' Jahre</span>';
      let a = i < n0 ? '<div class="b">Du gehörst zur ersten Elf.</div><div class="mut small">' + (dn ? 'Hinter dir lauert ' + pl(dn) + (dn.r > p.r - 1.5 ? ' – er ist dicht dran.' : '.') : 'Hinter dir ist niemand in Sicht.') + '</div>' : '<div class="b">Für die Startelf fehlen dir etwa ' + Math.max(1, Math.ceil(edge.r - p.r)) + ' Punkte Stärke.</div><div class="mut small">Den letzten Stammplatz hat ' + pl(edge) + '.' + (up && up !== edge ? ' Direkt vor dir: ' + pl(up) + '.' : '') + '</div>';
      const tk = car.tk, ok = Car.talkOk(), wait = tk ? 28 - (S.day - tk.d) : 0;
      let b = '<div class="b">Gespräch mit dem Trainer</div>' + (tk ? '<div class="small" style="margin:4px 0">' + esc(tk.m) + '</div>' : '') + (car.fav > S.day ? '<div class="small chk">Zusage: mehr Einsätze bis ' + D.short(car.fav) + '</div>' : '') +
        (ok ? '<div class="row wrap" style="margin-top:6px"><button class="btn sm" data-act="cartalk" data-v="min">Mehr Einsätze fordern</button><button class="btn sm" data-act="cartalk" data-v="loan">Um eine Leihe bitten</button></div><div class="mut small" style="margin-top:4px">Ein Gespräch geht alle vier Wochen. Je näher du an der ersten Elf bist, desto eher stimmt er zu.</div>' : '<div class="mut small">Das nächste Gespräch ist in ' + wait + (wait === 1 ? ' Tag' : ' Tagen') + ' möglich.</div>');
      h = U.card('Trainer und Konkurrenz', '<div class="grid g2e"><div>' + a + '</div><div>' + b + '</div></div>'); } } catch (e) { console.error(e); }
      return h + o.apply(this, arguments); }; }
  }

  // Vereinsseite: woher das Geld kommt
  { const o = U.pages.club; U.pages.club = function (id) { let h = o.apply(this, arguments); try { const c = S.clubs[+id]; if (!c || typeof h !== 'string') return h;
    const t0 = D.mk(S.year, 7, 1); let out = 0, inn = 0; (S.tm || []).forEach(t => { if (t[0] < t0 || !t[5]) return; if (t[4] === c.id) out += t[5]; if (t[3] === c.id) inn += t[5]; });
    const ln = (a, b) => '<tr><td class="mut">' + a + '</td><td class="n b">' + b + '</td></tr>', f = c.fin;
    const card = U.card('Geld', '<div class="grid g2e"><div><table><tbody>' + ln('Transferbudget jetzt', FS.money(Math.max(0, c.bud))) + ln('Diese Saison für Spieler ausgegeben', FS.money(r1(out))) + ln('Diese Saison durch Verkäufe eingenommen', FS.money(r1(inn))) + '</tbody></table></div><div>' + (f ? '<table><tbody>' + ln('Neues Geld im Sommer ' + (f.y + 1), FS.money(f.inc || 0)) + (f.pr > 0 ? ln('davon Prämie für Titel ' + FS.seasonName(f.y), FS.money(f.pr)) : '') + ln('Ausgegeben ' + FS.seasonName(f.y), FS.money(f.out)) + ln('Eingenommen ' + FS.seasonName(f.y), FS.money(f.inn)) + '</tbody></table>' : '<div class="mut small">Die Zahlen der letzten Saison stehen hier nach dem ersten Saisonende.</div>') + '</div></div>' +
      (c.inv ? '<div class="small mt"><span class="pill g">Investor</span> Seit ' + c.inv + ' steckt ein Investor Geld in den Verein.</div>' : '') + (c.crisis ? '<div class="small mt"><span class="pill r">Geldnot</span> Der Verein muss Spieler verkaufen.</div>' : '') +
      '<div class="mut small mt">Jeden Sommer gibt es neues Geld: je höher die Liga und das Ansehen, desto mehr. Dazu kommen Prämien für Erfolge und das Geld aus Verkäufen. Ein Abstieg kostet Ansehen und damit Geld.</div>');
    const i = h.indexOf('<section class="card "><h3>Eingreifen'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; } catch (e) { return h; } }; }

  // Saisonvorschau: eigener Reiter unter „Geschichte“ und Karte auf der Übersicht
  const HT = [['rueckblick', 'Saisonrückblick'], ['vorschau', 'Saisonvorschau'], ['sieger', 'Titelträger'], ['ehrungen', 'Ballon d’Or & Ehrungen'], ['ruhm', 'Ruhmeshalle'], ['rekorde', 'Rekorde'], ['europa', 'Fünfjahreswertung'], ['news', 'Alle Meldungen']];
  const pvBox = (lg, x, past) => { const c = S.comps[lg], hit = past && x.f.indexOf(x.w) >= 0, dn = past ? x.r.filter(t => x.d.indexOf(t) >= 0).length : 0;
    return '<section class="card flat"><div class="fxh" data-go="comp/' + lg + '"><span>' + esc(c ? c.n : lg) + '</span><span>›</span></div><div style="padding:10px 12px" class="small"><div><span class="mut">Favoriten:</span> ' + teams(x.f) + '</div><div style="margin-top:6px"><span class="mut">Abstiegskandidaten:</span> ' + teams(x.r) + '</div>' +
      (past ? '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><span class="mut">Meister wurde:</span> ' + U.team(x.w, 18) + ' ' + (hit ? '<span class="chk">✓ Tipp richtig</span>' : '<span class="cx-bad">✗ Überraschung</span>') + '<div class="mut" style="margin-top:4px">' + dn + ' von 3 Abstiegskandidaten landeten wirklich ganz unten.</div></div>' : '') + '</div></section>'; };
  const newIn = n => { const t0 = D.mk(S.year, 7, 1); return (S.tm || []).filter(t => t[0] >= t0 && t[5] > 0 && S.clubs[t[4]]).sort((a, b) => b[5] - a[5]).slice(0, n); };
  { const o = U.pages.history; if (o) U.pages.history = function (tab) { if (tab !== 'vorschau') return o.apply(this, arguments);
    let h = '<h1>Geschichte</h1>' + U.tabs('history', HT, 'vorschau'); const pv = S.pv && S.pv.y === S.year ? S.pv : null;
    if (pv) { const ni = newIn(8); h += '<h2>Vorschau auf ' + FS.seasonName(pv.y) + '</h2><p class="mut">So wird die Saison vor dem ersten Spieltag eingeschätzt – nach der Stärke der Kader. Am Saisonende steht hier, was wirklich passiert ist.</p><div class="grid g2">' + Object.keys(pv.l).map(lg => pvBox(lg, pv.l[lg])).join('') + '</div>' +
      (ni.length ? U.card('Die teuersten Neuzugänge des Sommers', '<table><tbody>' + ni.map(t => '<tr><td>' + (S.pl[t[1]] ? U.pl(S.pl[t[1]]) : esc(t[2])) + '</td><td>' + U.team(t[4], 18) + '</td><td class="n b nw">' + FS.money(t[5]) + '</td></tr>').join('') + '</tbody></table>') : ''); }
    else h += '<div class="card empty">Die Vorschau auf die neue Saison erscheint kurz vor dem ersten Spieltag im August.</div>';
    (S.pvh || []).slice().reverse().forEach(x => { h += '<h2>' + FS.seasonName(x.y) + ' – Tipp und Wirklichkeit</h2><div class="grid g2">' + Object.keys(x.l).map(lg => pvBox(lg, x.l[lg], 1)).join('') + '</div>'; });
    return h; }; }
  { const o = U.pages.home; U.pages.home = function () { let h = o.apply(this, arguments); try { const pv = S.pv, p = D.p(S.day); if (pv && pv.y === S.year && (p.m === 8 || p.m === 9) && typeof h === 'string') { const lg = pv.l[myLg()] ? myLg() : pv.l.GER1 ? 'GER1' : Object.keys(pv.l)[0], x = pv.l[lg]; if (x) h = '<section class="card"><h3>Saisonvorschau ' + FS.seasonName(pv.y) + ' – ' + esc(S.comps[lg].n) + '<button class="btn sm" style="float:right" data-go="history/vorschau">Alle Ligen</button></h3><div class="small"><span class="mut">Favoriten:</span> ' + teams(x.f) + '<span class="mut"> &nbsp;|&nbsp; Abstiegskandidaten:</span> ' + teams(x.r) + '</div></section>' + h; } } catch (e) {} return h; }; }

  // Einführung beim ersten Öffnen einer Karriere
  { const o = U.pages.career; if (o) U.pages.career = function () { const h = o.apply(this, arguments); try { const car = S && S.car; if (car && !car.intro) { car.intro = 1; setTimeout(() => { const m = $('modal'); if (!m || !m.hidden || !S.car) return; const pl = car.mode === 'player';
    U.modal('<h2 style="margin-top:0">So läuft deine Karriere</h2><div style="line-height:1.7"><p><b>Eigene Welt.</b> Die Karriere spielt in einer eigenen Fußballwelt. Deine normale Welt bleibt, wie sie ist. Oben rechts wechselst du zwischen den Welten.</p><p><b>Vorspulen.</b> Mit „Bis zum nächsten Spiel vorspulen“ läuft die Zeit, bis ' + (pl ? 'dein Spieler' : 'dein Team') + ' wieder dran ist. Kommt ein Angebot, hält die Zeit an.</p><p><b>' + (pl ? 'Dein Spieler.</b> Der Trainer entscheidet, ob du spielst. Unter „Trainer und Konkurrenz“ siehst du, wer vor dir steht, und kannst mit dem Trainer reden. Nach jedem Spiel zeigt der Spielbericht deine Minuten, Tore und Note.' : 'Dein Team.</b> Der Co-Trainer stellt auf und der Sportdirektor kümmert sich um Transfers – du kannst aber alles selbst bestimmen. Der Vorstand gibt ein Saisonziel vor. Fällt sein Vertrauen zu tief, wirst du entlassen.') + '</p><p><b>Links im Menü</b> findest du unter „Meine Wettbewerbe“ alle Wettbewerbe, in denen du spielst.</p></div><div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="introok">Alles klar</button></div>'); FS.Store.save(); }, 60); } } catch (e) {} return h; }; }
  U.acts.introok = () => U.closeModal();
})(typeof window !== 'undefined' ? window : globalThis);
