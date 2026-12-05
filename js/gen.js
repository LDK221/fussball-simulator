/* Fußball-Welt-Simulator – Spieler erzeugen, Entwicklung, Karriereende, Nachwuchs */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R; let S = null; FS._subs.push(s => S = s);
  const G = FS.Gen = {};
  G.YB = 57.6; // Grundwert für Talent im Nachwuchs (in Tests eingestellt)

  G.name = function (nat) {
    const N = FS.DB.names; let p = N[nat]; if (!p || p.f.length < 6 || p.l.length < 6) p = N['*' + FS.country(nat).cf] || N['*UEFA'];
    for (let i = 0; i < 6; i++) { const n = R.pick(p.f) + ' ' + R.pick(p.l); if (!G._used || !G._used[n]) return n; }
    return R.pick(p.f) + ' ' + R.pick(p.l);
  };
  G.player = function (o) {
    const y = FS.D.p(S.day).y, id = ++S.pid;
    const p = { id: id, n: o.n || G.name(o.nat), nat: o.nat, pos: o.pos, by: o.by || (y - o.age), r: Math.round(o.r), pot: Math.round(Math.max(o.pot || o.r, o.r)), cl: o.cl || 0, inj: 0, sus: 0, s: [0, 0, 0, 0, 0, 0, 0], i: [0, 0], t: [0, 0, 0], car: [], aw: [], con: o.con || (S.year + R.int(1, 4)), j: S.year };
    p.pk = p.r; S.pl[id] = p; if (p.cl && S.clubs[p.cl]) S.clubs[p.cl].sq.push(id);
    return p;
  };
  const POSW = [1, 3.1, 3.1, 2.2];
  G.rpos = () => { let r = R.rnd() * 9.4; for (let i = 0; i < 4; i++) { r -= POSW[i]; if (r <= 0) return i; } return 2; };

  // ---------- Nachwuchs der Vereine ----------
  G.youth = function (c) {
    const n = 2 + (R.rnd() < 0.5 ? 1 : 0) + (c.yth > 75 && R.rnd() < 0.4 ? 1 : 0), out = [];
    for (let i = 0; i < n; i++) {
      let nat = c.c;
      if (R.rnd() < 0.18 && c.sq.length) { const q = S.pl[R.pick(c.sq)]; if (q && FS.W.C[q.nat]) nat = q.nat; }
      const ny = (S.nats[nat] || { yth: 62 }).yth;
      let pot = G.YB + (c.yth - 50) * 0.36 + (ny - 70) * 0.28 + R.gauss() * 7;
      if (R.rnd() < 0.035) pot += 5 + Math.abs(R.gauss()) * 5; // Ausnahmetalent
      pot = FS.clamp(Math.round(pot), 45, 97);
      const age = R.int(16, 18), r = Math.max(36, pot - R.int(11, 22) + (age - 16));
      out.push(G.player({ nat: nat, pos: G.rpos(), age: age, r: r, pot: pot, cl: c.id, con: S.year + 3 }));
    }
    return out;
  };
  // Talente aus Ländern ohne eigene simulierte Liga (spielen in der Heimat, können entdeckt werden)
  G.homeYouth = function (code, n) {
    const ny = S.nats[code].yth;
    for (let i = 0; i < n; i++) { const pot = FS.clamp(Math.round(ny - 5 + R.gauss() * 5 + (R.rnd() < 0.05 ? 6 : 0)), 42, 95), age = R.int(17, 20); G.player({ nat: code, pos: G.rpos(), age: age, r: Math.max(36, pot - R.int(9, 18)), pot: pot, cl: 0 }); }
  };
  // füllt eine Nationalelf mit Spielern aus der Heimatliga auf, bis sie ihrer Spielstärke entspricht
  G.fillNation = function (code, list) {
    const B = S.nats[code].yth, Q = [3, 8, 7, 5], by = [[], [], [], []];
    list.forEach(p => by[p.pos].push(p)); let made = 0;
    for (let k = 0; k < 4; k++) {
      by[k].sort((a, b) => b.r - a.r);
      for (let i = 0; i < Q[k] + 1; i++) {
        const target = B + 2.5 - i * (k === 0 ? 2.2 : 1.15) - (k === 0 ? 0 : 0.3);
        if (by[k][i] && (list.length >= 60 || by[k][i].r >= target - (list.length >= 25 ? 7 : 3))) continue; // Länder mit vielen echten Spielern bekommen keine erfundenen Stars
        const age = R.int(22, 31), r = FS.clamp(Math.round(target + R.gauss() * 1.4), 38, 90);
        G.player({ nat: code, pos: k, age: age, r: r, pot: r + (age < 25 ? R.int(0, 4) : 0), cl: 0 }); made++;
      }
    }
    return made;
  };

  // ---------- jährliche Entwicklung ----------
  const RATE = { 15: .2, 16: .21, 17: .22, 18: .24, 19: .25, 20: .24, 21: .22, 22: .2, 23: .18, 24: .15, 25: .12, 26: .1, 27: .06, 28: .05, 29: .04 };
  G.develop = function (p, age) {
    const peak = p.pos === 0 ? 32 : 29; let d;
    if (age <= peak) {
      const gap = p.pot - p.r, st = p.s[4] + p.t[0];
      const pf = p.cl ? (st >= 20 ? 1.25 : st >= 10 ? 1.05 : st >= 3 ? 0.85 : 0.68) : 0.9;
      d = gap > 0 ? gap * (RATE[Math.min(age, 29)] || 0.04) * pf + R.gauss() * 0.9 : R.gauss() * 0.6;
      d = FS.clamp(Math.round(d), -1, 7);
      if (d > 0 && p.r + d > 86) { let nd = 0; for (let i = 0; i < d; i++) if (p.r + nd < 86 || R.rnd() < (p.r + nd >= 90 ? 0.3 : 0.5)) nd++; if (nd < d && age >= 22) p.pot = Math.max(p.r + nd, p.pot - 1); d = nd; } // ganz oben wird die Luft dünn
      if (age <= 23) { const x = R.rnd(); if (x < 0.05) p.pot = Math.min(97, p.pot + R.int(2, 5)); else if (x < 0.13) p.pot = Math.max(p.r, p.pot - R.int(2, 5)); }
    } else {
      const m = (age - peak) * (p.pos === 0 ? 0.6 : 0.55) + R.gauss() * 0.8;
      d = -Math.max(0, Math.round(m));
    }
    p.r = FS.clamp(p.r + d, 30, 97); p.d = d;
    if (age >= peak) p.pot = p.r; else if (p.pot < p.r) p.pot = p.r;
    if (p.r > p.pk) p.pk = p.r;
    return d;
  };
  G.retires = function (p, age) {
    const st = p.pos === 0 ? 36 : 34;
    if (age >= 41) return true;
    if (age >= st) return R.rnd() < (age - st + 1) * 0.17 + (p.r < 62 ? 0.2 : 0) + (p.cl ? 0 : 0.3);
    if (age >= 31 && !p.cl && p.r < 56) return R.rnd() < 0.45;
    return false;
  };
  // darf der Spieler nach dem Karriereende in den Archiven bleiben?
  G.notable = p => p.aw.length > 0 || p.i[0] >= 60 || p.pk >= 85 || G.goals(p) - FS.pre(p)[1] >= 120;
  G.goals = p => { let g = FS.cs(p)[1] + FS.pre(p)[1]; for (let i = 0; i < p.car.length; i++) g += p.car[i][3]; return g; };
  G.apps = p => { let g = FS.cs(p)[0] + FS.pre(p)[0]; for (let i = 0; i < p.car.length; i++) g += p.car[i][2]; return g; };

  // ---------- Trainer ----------
  G.coach = function (level, nat) {
    const pool = S.coaches;
    if (pool.length && R.rnd() < 0.75) { const fit = pool.filter(c => Math.abs(c.r - level) < 9); if (fit.length) { const c = R.pick(fit); pool.splice(pool.indexOf(c), 1); c.y = S.year; return c; } }
    return { n: G.name(nat), r: FS.clamp(Math.round(level - 4 + R.gauss() * 5), 45, 90), y: S.year };
  };
})(typeof window !== 'undefined' ? window : globalThis);
