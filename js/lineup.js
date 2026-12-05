/* Fußball-Welt-Simulator – Aufstellung und Wechsel wie im echten Fußball:
   wichtige Spiele = beste Elf, unwichtige Spiele = Rotation und Chancen für Reservisten und Talente, Pokaltorwart,
   bis zu fünf Wechsel passend zum Spielstand (klare Führung: junge Spieler rein, Rückstand: Stürmer rein). */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, D = FS.D, M = FS.Match, C = FS.Comp; let S = null; FS._subs.push(s => { S = s; tcache = {}; });
  const START = [1, 4, 3, 3], hash = n => (Math.imul(n | 0, 2654435761) >>> 0);
  const age = p => D.p(S.day).y - p.by; let tcache = {};
  const yt = c => (c && c.coach && FS.coachP ? FS.coachP(c.coach).yt : 1);

  // ---------- Wie wichtig ist das Spiel für diese Mannschaft? 0 = unwichtig, 1 = normal, 2 = Finale ----------
  M.imp = function (f, comp, tid, opp) {
    if (!comp || comp.friendly) return 0;
    if (f.fin) return 2;
    const me = FS.T(tid).r, op = FS.T(opp).r, nat = typeof tid !== 'number';
    if (nat) return f.ko ? 1.8 : 1.2;
    if (comp.cup) return f.ko && me - op > 6 ? 0.25 : me - op > 3 ? 0.7 : 1.3;
    if (!comp.lg) return f.ko ? 1.7 : me - op > 7 ? 0.9 : 1.25; /* Europapokal und andere internationale Wettbewerbe */
    let imp = 1;
    if (FS.Career && FS.Career.derby && FS.Career.derby(tid, opp)) imp = 1.5;
    const tb = C.table(comp), n = tb.length, a = tb.filter(r => r.t === tid)[0], b = tb.filter(r => r.t === opp)[0];
    if (a && b && a.p >= 8) {
      const left = (n - 1) * 2 - a.p, lead = tb[0].pts;
      if (a.pos <= 4 && b.pos <= 4) imp = Math.max(imp, 1.4); /* Spitzenspiel */
      if (left <= 6) {
        const title = lead - a.pts <= left * 1.5 && a.pos <= 3, euro = a.pos >= 3 && a.pos <= 8, down = a.pos >= n - 4;
        if (title || down) imp = Math.max(imp, 1.6); else if (euro) imp = Math.max(imp, 1.2); else if (left <= 3) imp = Math.min(imp, 0.45); /* es geht um nichts mehr */
      }
    }
    // englische Woche: vor einem großen Pokal- oder Europapokalspiel wird gegen schwächere Gegner geschont
    if (imp <= 1 && me - op > 3) { const d0 = M.now || S.day; for (let d = d0 + 1; d <= d0 + 4 && imp === 1; d++) (S.days[d] || []).forEach(id => { const x = S.fx[id]; if (!x || x.done || (x.h !== tid && x.a !== tid)) return; const c2 = S.comps[x.c]; if (c2 && !c2.lg && !c2.friendly && (x.ko || x.fin)) imp = 0.7; }); }
    return imp;
  };
  M.rot = function (r, f, comp, tid, opp) {
    if (!comp || comp.friendly) return r;
    const imp = M.imp(f, comp, tid, opp);
    if (typeof tid !== 'number') return imp >= 1.5 ? 0 : r;
    return 0.04 * (imp >= 1.5 ? 0.15 : imp < 0.8 ? 1.5 : 1);
  };

  // ---------- Aufstellung: verschiebt die Bewertung der Spieler je nach Lage ----------
  M.adjust = function (by, tid, T, ctx) {
    ctx = ctx || M.ctx; if (!ctx || typeof tid !== 'number') return; const c = S.clubs[tid]; if (!c) return;
    const f = ctx.f, comp = ctx.comp, opp = f.h === tid ? f.a : f.h, imp = M.imp(f, comp, tid, opp), day = M.now || S.day, y = yt(c), low = Math.max(0, 1 - imp), high = Math.max(0, imp - 1), noFit = !(M.fitOf && S.car);
    for (let k = 0; k < 4; k++) {
      const line = by[k].slice().sort((a, b) => b[1].r - a[1].r), n0 = START[k], edge = line[n0 - 1] ? line[n0 - 1][1].r : 0;
      line.forEach((x, rank) => {
        const p = x[1], a = age(p); let d = 0;
        if (noFit && imp < 1.5 && p.ls && day - p.ls <= 4) d -= (a >= 30 ? 2.6 : 1.7) * (imp <= 1 ? 1 : 0.5); /* englische Woche: wer gerade erst gespielt hat, wird eher geschont */
        if (rank < n0) { d += high * 2.4; if (low && k > 0) d -= low * (a >= 30 ? 3.6 : 2.2); }
        else if (rank < n0 + 3 && k > 0) {
          d += low * 4;
          const idle = p.ls ? day - p.ls : 21; if (imp <= 1.25 && edge - p.r <= 4 && idle > 12) d += Math.min(2.6, (idle - 12) / 9); /* wer lange nicht gespielt hat und nah dran ist, bekommt seine Chance */
        }
        if (k > 0 && a <= 21 && p.pot >= c.lvl - 3) d += low * 2.6 + (y === 2 ? 0.9 : 0) - high * 0.8;
        if (y === 0 && a >= 28) d += 0.4;
        x[0] += d;
      });
      // Pokaltorwart: viele Vereine lassen im Pokal die Nummer zwei spielen (bis es ernst wird)
      if (k === 0 && comp.cup && imp < 1.5 && line[1] && line[1][1].r >= line[0][1].r - 10 && hash(c.id) % 5 < 3) line[1][0] += 14;
    }
  };

  // ---------- Ergebnisse wie im echten Fußball: wer klar führt, schaltet zurück; knappe Spiele enden öfter unentschieden ----------
  M.shape = function (h, a) {
    let d = Math.abs(h - a);
    while (d >= 4 && R.rnd() < 0.45) { if (h > a) h--; else a--; d--; }
    if (d === 1 && R.rnd() < 0.1) { if (h > a) a++; else h++; }
    if (h >= 3 && a >= 3 && R.rnd() < 0.4) { h--; a--; }
    return [h, a];
  };

  // ---------- Wechsel ----------
  M.subN = () => { const r = R.rnd(); return r < 0.12 ? 3 : r < 0.45 ? 4 : 5; };
  M.subPick = function (X, side, nb, ev, f, RS, tid) {
    const all = X.bench.filter(p => p.pos > 0 && !(RS && RS.gone[p.id])); if (!all.length) return [];
    const c = typeof tid === 'number' ? S.clubs[tid] : null, lvl = c ? c.lvl : X.avg;
    // Bank: je Reihe die Besten, dazu ein Talent
    const cnt = [0, 0, 0, 0], cap = [0, 3, 3, 3], bench = [], rest = [];
    all.slice().sort((a, b) => b.r - a.r).forEach(p => { if (cnt[p.pos] < cap[p.pos]) { cnt[p.pos]++; bench.push(p); } else rest.push(p); });
    const tal = rest.filter(p => age(p) <= 20 && p.pot >= lvl - 3).sort((a, b) => b.pot - a.pot)[0]; if (tal) bench.push(tal);
    let own = 0, opp = 0; ev.forEach(e => { if ((e[1] === 'g' || e[1] === 'p' || e[1] === 'o') && e[0] <= 62) { if (e[2] === side) own++; else opp++; } });
    const lead = own - opp; X._lead = lead;
    const w = p => { const a = age(p); let v = 1 + Math.max(0, p.r - lvl + 10) / 5;
      if (Math.abs(lead) >= 3) v *= a <= 21 ? 4.5 : a <= 23 ? 1.8 : 1; else if (lead < 0) v *= p.pos === 3 ? 3 : p.pos === 2 ? 1.5 : 0.4; else if (lead > 0) v *= p.pos === 1 ? 1.8 : p.pos === 2 ? 1.5 : 0.8; else v *= p.pos === 3 ? 1.6 : 1;
      return v; };
    const out = []; for (let i = 0; i < nb && bench.length; i++) { const p = R.weighted(bench, w); if (!p) break; out.push(p); bench.splice(bench.indexOf(p), 1); }
    return out;
  };
  M.subOut = function (cands, inP, X, ev, side) {
    if (!cands.length) return null; const lead = X._lead || 0, yc = {}; ev.forEach(e => { if (e[1] === 'y' && e[2] === side) yc[e[3]] = 1; });
    return R.weighted(cands, q => (q.pos === inP.pos ? 4 : 1) * (age(q) >= 31 ? 1.5 : 1) * (yc[q.id] ? 1.8 : 1) * (Math.abs(lead) >= 3 && q.r >= X.avg + 2 ? 2.2 : 1) * (lead < 0 && q.pos === 1 ? 1.6 : 1) * (lead > 0 && lead < 3 && q.pos === 3 ? 1.6 : 1));
  };
  M.subMin = function (X, t0, et) { const lead = X._lead || 0, lo = Math.max(46, t0), hi = Math.max(t0, et ? 105 : 88); return Math.abs(lead) >= 3 ? R.int(Math.min(hi, Math.max(lo, 58)), Math.min(hi, 75)) : R.int(Math.min(hi, Math.max(lo, 55)), hi); };
  // Einwechselspieler können treffen und vorbereiten („Joker“) und bekommen eine Note
  M.subDone = function (p, m, side, ev, comp, nat, f, keep, RS) {
    let gl = 0, as = 0;
    if (!RS) { const pr = p.pos === 3 ? 0.13 : p.pos === 2 ? 0.06 : 0.015;
      ev.forEach(e => { if (e[2] !== side || e[0] <= m || e[1] !== 'g') return;
        if (e[3] !== p.id && e[4] !== p.id && R.rnd() < pr) { const o = S.pl[e[3]]; if (!o) return; if (nat) { if (o.i[1] > 0) o.i[1]--; if (o.t[1] > 0) o.t[1]--; p.i[1]++; p.t[1]++; } else { if (o.s[1] > 0) o.s[1]--; p.s[1]++; } if (comp.sc) { if (comp.sc[o.id] > 1) comp.sc[o.id]--; else delete comp.sc[o.id]; comp.sc[p.id] = (comp.sc[p.id] || 0) + 1; } e[3] = p.id; }
        else if (e[4] && e[3] !== p.id && e[4] !== p.id && R.rnd() < pr * 0.9) { const o = S.pl[e[4]]; if (!o) return; if (!nat) { if (o.s[2] > 0) o.s[2]--; p.s[2]++; } if (comp.as) { if (comp.as[o.id] > 1) comp.as[o.id]--; else delete comp.as[o.id]; comp.as[p.id] = (comp.as[p.id] || 0) + 1; } e[4] = p.id; } }); }
    ev.forEach(e => { if (e[2] === side && e[1] === 'g') { if (e[3] === p.id) gl++; else if (e[4] === p.id) as++; } });
    if (keep) { const n = Math.round(FS.clamp(6.2 + R.gauss() * 0.4 + gl * 0.9 + as * 0.5, 4, 10) * 10); (f.sb || (f.sb = [[], []]))[side].push(p.id, n); }
  };
  // Debüt eines Talents
  M.debut = function (p, tid) {
    if (typeof tid !== 'number' || p.s[0] !== 1 || (p.car && p.car.length) || age(p) > 19) return; const c = S.clubs[tid]; if (!c || (FS.pre && FS.pre(p)[0] > 0)) return;
    if (c.id === S.fav || (S.car && S.car.club === c.id) || (p.pot >= 86 && c.rep >= 78)) FS.news('info', p.n + ' (' + age(p) + ') gibt sein Debüt für ' + c.n + '.', 'player/' + p.id);
  };

  // ---------- laufende Welten einmalig an die echten Einsatzzeiten anpassen ----------
  { const o = FS.newGame; if (o) FS.newGame = function () { const r = o.apply(this, arguments); if (FS.S) FS.S.fx2 = 99; return r; }; }
  FS.applyFix = function () {
    const L = [FS.DBFIX, FS.DBFIX2].filter(Boolean); if (!S || (S.fx2 || 0) >= L.length) return 0; const F = {}; L.slice(S.fx2 || 0).forEach(m => { for (const k in m) { const a = F[k] || (F[k] = [0, 0]); a[0] += m[k][0]; a[1] += m[k][1]; } }); S.fx2 = L.length; const own = S.car && S.car.mode === 'player' ? S.car.pid : 0; let n = 0;
    for (const id in S.pl) { const p = S.pl[id], d = F[p.n + '|' + p.by]; if (!d || p.ret || p.id === own) continue; const dr = FS.clamp(d[0], -6, 6); p.r = FS.clamp(p.r + dr, 36, 96); p.pot = Math.round(Math.max(p.r, FS.clamp(p.pot + FS.clamp(d[1], -8, 8), 36, 97))); n++; }
    if (n) { try { FS.Season.refresh(); } catch (e) {} FS.news('info', 'Die Spielerstärken wurden an die echten Einsatzzeiten angepasst: Stammspieler sind stärker, Reservisten schwächer, echte Talente werden erkannt.', '', 1); }
    return n;
  };
  FS._subs.push(s => { if (s && (s.fx2 || 0) < 2 && s.pl && s.clubs) { try { FS.applyFix(); } catch (e) {} } });

  // ---------- Karriere: der Co-Trainer stellt nach denselben Regeln auf ----------
  const Car = FS.Career; if (!Car || !Car.auto) return;
  { const o = Car.effMod; Car.effMod = function (p) { return (o ? o.apply(this, arguments) : 0) + (Car._adj && Car._adj[p.id] || 0); }; }
  { const o = Car.auto; Car.auto = function () {
    try { const t = Car.team(), f = Car.next && Car.next(); Car._adj = null;
      if (typeof t === 'number' && f && (f.h === t || f.a === t)) { const by = [[], [], [], []]; (FS.pool(t) || []).forEach(p => { if (!Car.avail || Car.avail(p, t)) by[p.pos].push([0, p]); }); M.adjust(by, t, null, { f: f, comp: S.comps[f.c] || {} }); const adj = {}; by.forEach(l => l.forEach(x => { if (x[0]) adj[x[1].id] = x[0]; })); Car._adj = adj; }
    } catch (e) { Car._adj = null; }
    try { return o.apply(this, arguments); } finally { Car._adj = null; } }; }

  // Spielerkarriere: der Trainer sagt dir, wo du stehst, wenn sich deine Rolle ändert
  if (FS.Sim && FS.Sim.day && Car.rank) { const o = FS.Sim.day; FS.Sim.day = function () { const r = o.apply(this, arguments);
    try { const car = S.car; if (car && car.mode === 'player' && D.p(S.day).d % 14 === 1) { const p = S.pl[car.pid], c = p && p.cl ? S.clubs[p.cl] : null;
      if (c && !p.ret) { const k = Car.rank(p, c), n0 = START[p.pos], role = k <= n0 ? 2 : k <= n0 + 2 ? 1 : 0, key = c.id + ':' + role, LN = ['im Tor', 'in der Abwehr', 'im Mittelfeld', 'im Sturm'][p.pos], co = c.coach ? c.coach.n : 'Dein Trainer';
        if (car.rk && car.rk !== key && car.rk.split(':')[0] === String(c.id)) { const was = +car.rk.split(':')[1];
          const txt = role > was ? (role === 2 ? '„Du hast dich durchgesetzt. Du bist jetzt Stammspieler ' + LN + '.“' : '„Du bist näher dran. Im Moment bist du die Nummer ' + k + ' ' + LN + ' – bleib dran.“') : (role === 1 ? '„Im Moment sind andere vorn, du bist die Nummer ' + k + ' ' + LN + '. Im Pokal und in englischen Wochen bekommst du deine Chancen.“' : '„Für die erste Elf reicht es gerade nicht, du bist die Nummer ' + k + ' ' + LN + '. Einsätze gibt es, wenn rotiert wird oder das Spiel entschieden ist.“');
          FS.news('coach', 'Trainer ' + co + ' zu dir: ' + txt, 'career', 1); }
        car.rk = key; } } } catch (e) {}
    return r; }; }

  // Hinweis im Reiter „Kader und Aufstellung“: wie der Co-Trainer das nächste Spiel einschätzt
  const U = FS.UI; if (!U || typeof document === 'undefined' || !Car.tabs) return;
  { const o = Car.tabs; Car.tabs = function (car, tab) { let h = o.apply(this, arguments); if (tab !== 'kader') return h;
    try { const t = Car.team(), f = Car.next && Car.next(); if (typeof t !== 'number' || !f) return h; const imp = M.imp(f, S.comps[f.c] || {}, t, f.h === t ? f.a : f.h);
      const txt = imp >= 1.5 ? '<b>Wichtiges Spiel.</b> Der Co-Trainer setzt auf die beste Elf.' : imp < 0.8 ? '<b>Weniger wichtiges Spiel.</b> Der Co-Trainer schont Stammspieler und gibt Reservisten und Talenten eine Chance.' : '<b>Normales Spiel.</b> Wer lange nicht gespielt hat und nah an der ersten Elf ist, bekommt ab und zu seine Chance.';
      const i = h.indexOf('<section class="card'); if (i >= 0) h = h.slice(0, i) + '<div class="carnote">' + txt + ' Bei klarer Führung wechselt er junge Spieler ein, bei Rückstand Stürmer.</div>' + h.slice(i); } catch (e) {}
    return h; }; }
})(typeof window !== 'undefined' ? window : globalThis);
