/* Fußball-Welt-Simulator – Transfermarkt und Kaderpflege */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, W = FS.W, G = FS.Gen; let S = null; FS._subs.push(s => { S = s; T._by = null; T._clubs = null; T._free = null; }); /* nach einem neuen Zustand (Laden, Eingreifen im Spiel, Weltwechsel) alle Listen neu aufbauen */
  const T = FS.Transfer = {}; T._by = null;
  const MIN = [2, 6, 6, 4], IDEAL = [3, 8, 8, 6], START = [1, 4, 3, 3];
  const age = p => FS.D.p(S.day).y - p.by;

  T.pools = function () {
    const by = [[], [], [], []], free = [[], [], [], []];
    for (const id in S.pl) { const p = S.pl[id]; if (p.ret) continue; by[p.pos].push(p); if (!p.cl) free[p.pos].push(p); }
    T._by = by; T._free = free; T._day = S.day;
    T._clubs = Object.values(S.clubs); T._w = T._clubs.map(c => { const l = W.L[c.lg]; return !l ? 0.7 : l.tier === 1 ? (W.TOP5.indexOf(l.c) >= 0 ? 3.2 : 1.8) : l.tier === 2 ? 1.5 : 0.8; });
  };
  const squad = c => { const by = [[], [], [], []]; c.sq.forEach(id => { const p = S.pl[id]; if (p) by[p.pos].push(p); }); by.forEach(a => a.sort((x, y) => y.r - x.r)); return by; };

  T.move = function (p, c, fee, quiet) {
    if (p.cl && p.cl !== c.id) FS.clubCut(p);
    const from = p.cl ? S.clubs[p.cl] : null;
    if (from) { const x = from.sq.indexOf(p.id); if (x >= 0) from.sq.splice(x, 1); from.bud += fee; }
    c.bud -= fee; p.cl = c.id; c.sq.push(p.id); p.j = S.year; p.tw = S.day; p.con = S.year + R.int(2, 5); p.free = 0; p.want = 0; p.loan = null;
    if (quiet) return;
    const a = age(p); S.tm.push([S.day, p.id, p.n, from ? from.id : 0, c.id, Math.round(fee * 10) / 10, p.r, a]);
    if (fee > 0) { const F = S.rec.fees; if (F.length < 20 || fee > F[F.length - 1][0]) { F.push([Math.round(fee * 10) / 10, p.n, from ? from.n : '', c.n, FS.D.p(S.day).y, p.id]); F.sort((x, y) => y[0] - x[0]); if (F.length > 20) F.pop(); } }
    const fav = S.fav && (c.id === S.fav || (from && from.id === S.fav));
    if (fee >= 25 || p.r >= 86 || fav) FS.news('tr', p.n + ' (' + a + ') wechselt ' + (from ? 'von ' + from.n : 'ablösefrei') + ' zu ' + c.n + (fee > 0 ? ' – Ablöse ' + FS.money(fee) : '') + '.', 'player/' + p.id, fee >= 70 || (fav && fee >= 10) ? 1 : 0);
  };

  // Kader auffüllen oder verkleinern
  T.tidy = function (c, initial) {
    const by = squad(c), lvl = initial ? c.rep : c.lvl;
    for (let k = 0; k < 4; k++) {
      const need = (c.sq.length < 14 ? IDEAL[k] : MIN[k]) - by[k].length;
      for (let i = 0; i < need; i++) {
        let p = null; const pool = (T._free && T._free[k]) || [];
        if (!initial && pool.length) { const cand = []; for (let j = 0; j < 40; j++) { const q = R.pick(pool); if (q && !q.cl && q.id !== carPl() && S.pl[q.id] && q.r <= lvl + 1 && q.r >= lvl - 12 && age(q) <= 33) cand.push(q); } cand.sort((a, b) => b.r - a.r); p = cand[0]; }
        if (p) T.move(p, c, 0, 1);
        else { const a = R.int(19, 28), r = Math.round(lvl - (initial ? 1 - R.gauss() * 3.2 + (i > START[k] ? 3 : 0) : R.int(5, 11))); p = G.player({ nat: R.rnd() < 0.75 ? c.c || 'ENG' : R.pick(W.list.slice(0, 60)), pos: k, age: a, r: FS.clamp(r, 36, 90), pot: r + (a < 24 ? R.int(1, 6) : 0), cl: c.id }); }
        by[k].push(p);
      }
    }
    // zu großer Kader: die Schwächsten gehen
    if (c.sq.length > 31) {
      const all = c.sq.map(id => S.pl[id]).filter(Boolean).map(p => [p.r + (age(p) <= 21 ? (p.pot - p.r) * 0.6 : 0) - (age(p) >= 32 ? 2 : 0), p]).sort((a, b) => a[0] - b[0]);
      const cnt = by.map(a => a.length);
      for (let i = 0; i < all.length && c.sq.length > 29; i++) { const p = all[i][1]; if (cnt[p.pos] <= MIN[p.pos] + 1 || p.id === carPl()) continue; cnt[p.pos]--; FS.clubCut(p); c.sq.splice(c.sq.indexOf(p.id), 1); p.cl = 0; p.free = S.year; }
    }
  };

  const lure = (c, p, a) => c.lg === 'KSA1' ? (a >= 29 ? 12 : 3) : c.lg === 'USA1' ? (a >= 31 ? 7 : 0) : 0;
  const carClub = () => S.car && S.car.mode === 'coach' ? S.car.club || 0 : 0, carPl = () => S.car && S.car.mode === 'player' ? S.car.pid : 0;
  T.attempt = function (c) {
    if (c.id === carClub()) return false; // Karriere: hier entscheidet der Sportdirektor
    const by = squad(c), lvl = c.lvl;
    // schwächste Position suchen
    let pos = 0, worst = 1e9;
    for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < START[k]; i++) s += by[k][i] ? by[k][i].r : lvl - 12; let v = s / START[k] - lvl + (by[k].length < IDEAL[k] ? -2.5 : 0) + (by[k].length >= IDEAL[k] + 2 ? 4 : 0) + R.gauss() * 1.6; if (v < worst) { worst = v; pos = k; } }
    const depth = by[pos].length < IDEAL[pos] && R.rnd() < 0.4;
    const st = by[pos][START[pos] - 1], minR = depth ? lvl - 7 : (st ? st.r + 1.5 : lvl - 6), maxR = depth ? lvl + 1 : lvl + 9;
    const pool = T._by[pos]; let best = null, bs = -1e9, bfee = 0;
    for (let i = 0; i < 90; i++) {
      const p = pool[Math.floor(R.rnd() * pool.length)]; if (!p || p.cl === c.id || p.ret || p.loan || !S.pl[p.id] || p.id === carPl() || (p.cl && p.cl === carClub())) continue;
      if (p.r < minR || p.r > maxR) continue; const a = age(p); if (a > 32 || (p.tw && S.day - p.tw < 150)) continue;
      let fee = 0;
      if (p.cl) {
        const sel = S.clubs[p.cl]; if (!sel) continue;
        const surplus = p.r < sel.lvl - 4, bigger = c.rep + lure(c, p, a) >= sel.rep + 2;
        if (!surplus && c.rep + lure(c, p, a) < sel.rep - 1) continue;
        const sb = squad(sel)[p.pos]; if (sb.length <= MIN[p.pos]) continue;
        const key = p.r >= sel.lvl + 1.5; if (key && !bigger && !sel.crisis && !(p.want && c.rep >= sel.rep - 1)) continue;
        fee = FS.val(p) * (1.1 + (key ? 0.45 : 0) + R.rnd() * 0.3) * (sel.crisis ? 0.7 : 1) * (p.con <= S.year + 1 ? 0.75 : 1) * (p.want ? 0.85 : 1);
        if (fee > c.bud) continue;
      } else if (p.r > lvl + 5) continue;
      const sc = p.r + (a <= 23 ? (p.pot - p.r) * 0.35 : 0) - (a >= 30 ? (a - 29) * 1.2 : 0) - fee / (c.bud + 1) * 2.5 + R.gauss() * 1.5 + (p.nat === c.c ? 0.5 : 0) + (T.pref ? T.pref(c, p, a) : 0);
      if (sc > bs) { bs = sc; best = p; bfee = fee; }
    }
    if (!best) return false;
    if (T.rumor && T.rumor(best, c, bfee)) return true;
    T.move(best, c, bfee);
    if (c.sq.length > 31) T.tidy(c);
    return true;
  };

  T.window = p => (p.m === 7 && p.d >= 20) || p.m === 8 ? 1 : (p.m === 1 && p.d >= 2) ? 2 : 0;
  T.day = function (p) {
    const w = T.window(p); if (!w) return;
    if ((p.m === 7 && p.d === 20) || (p.m === 1 && p.d === 2)) T.wishes();
    if ((p.m === 8 && p.d === 24) || (p.m === 1 && p.d === 24)) T.loans();
    if (!T._by || T._day !== S.day) T.pools();
    const n = w === 1 ? 30 : 9;
    const ws = T._w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) { let r = R.rnd() * ws, k = 0; for (; k < T._w.length - 1; k++) { r -= T._w[k]; if (r <= 0) break; } T.attempt(T._clubs[k]); }
    // Vereine in Not und zu kleine Kader
    if (p.d % 7 === 0) T._clubs.forEach(c => { if (c.sq.length < 20) T.tidy(c); });
    if ((p.m === 8 && p.d === 31) || (p.m === 1 && p.d === 31)) { T._clubs.forEach(c => T.tidy(c)); FS.Season.refresh(); FS.news('info', 'Das Transferfenster ist geschlossen.', 'transfers'); }
  };
  // Wechselwünsche: Stars bei zu kleinen Vereinen und unzufriedene Reservisten wollen weg
  T.wishes = function () {
    for (const id in S.pl) {
      const p = S.pl[id]; if (p.ret || !p.cl || p.loan) continue; const c = S.clubs[p.cl]; if (!c) continue; const a = age(p);
      if (p.want && p.want < S.year) p.want = 0; // nach einem Jahr hat er sich beruhigt
      if (p.want || a < 20 || a > 31 || (p.tw && S.day - p.tw < 300)) continue;
      const tooGood = p.r >= 78 && p.r - c.lvl >= 5 && p.r - c.rep >= 4, bench = p.r >= 74 && p.r >= c.lvl - 3 && p.s[0] + p.s[4] > 0 && p.s[4] < 6 && W.L[c.lg] && FS.D.p(S.day).m === 1;
      if ((tooGood && R.rnd() < 0.3) || (bench && R.rnd() < 0.25)) {
        p.want = S.year;
        if (p.r >= 83 || c.id === S.fav) FS.news('tr', p.n + ' will ' + c.n + ' verlassen' + (tooGood ? ' und zu einem größeren Verein wechseln.' : ', weil er zu wenig spielt.'), 'player/' + p.id, p.r >= 87 ? 1 : 0);
      }
    }
  };
  // Leihen: junge Talente ohne Chance auf Einsätze gehen für eine Saison zu einem kleineren Verein
  T.loans = function () {
    if (!T._clubs) T.pools(); const small = T._clubs.filter(c => W.L[c.lg]); let n = 0;
    T._clubs.forEach(c => {
      if (c.lvl < 72 || c.id === carClub()) return; /* Karriere: über Leihen des eigenen Vereins entscheiden du und dein Co-Trainer */ let out = 0;
      c.sq.map(id => S.pl[id]).filter(Boolean).forEach(p => {
        const a = age(p); if (p.id === carPl() || out >= 3 || a > 22 || a < 17 || p.loan || p.pot < p.r + 4 || p.r > c.lvl - 7 || p.r < 58 || c.sq.length <= 22 || (p.tw && S.day - p.tw < 20)) return;
        if (squad(c)[p.pos].length <= MIN[p.pos]) return;
        let best = null, bs = -1e9;
        for (let i = 0; i < 25; i++) { const d = R.pick(small); if (d.id === c.id || d.sq.length >= 29 || d.lvl > p.r + 5 || d.lvl < p.r - 4 || d.lg === c.lg) continue; const sc = d.lvl + (d.c === c.c ? 4 : 0) + R.gauss() * 2; if (sc > bs) { bs = sc; best = d; } }
        if (!best) return;
        FS.clubCut(p); c.sq.splice(c.sq.indexOf(p.id), 1); best.sq.push(p.id); p.cl = best.id; p.loan = [c.id, S.year + 1]; p.tw = S.day; out++; n++;
        S.tm.push([S.day, p.id, p.n, c.id, best.id, 0, p.r, a, 'L']);
        if (c.id === S.fav || best.id === S.fav || p.pot >= 88) FS.news('tr', p.n + ' (' + a + ') wird von ' + c.n + ' an ' + best.n + ' ausgeliehen.', 'player/' + p.id);
      });
    });
    return n;
  };
  // Leihspieler kehren am Saisonende zurück
  T.loanReturn = function (p) {
    if (!p.loan) return; const owner = S.clubs[p.loan[0]], cur = S.clubs[p.cl]; p.loan = null;
    if (!owner || !cur || owner.id === cur.id) return;
    const x = cur.sq.indexOf(p.id); if (x >= 0) cur.sq.splice(x, 1); owner.sq.push(p.id); p.cl = owner.id; if (p.con <= S.year + 1) p.con = S.year + 2;
  };
  // Eingriff des Spielers: Wechsel erzwingen
  T.force = function (pid, cid, fee) { const p = S.pl[pid], c = S.clubs[cid]; if (!p || !c || p.cl === cid) return; T.move(p, c, fee || 0); FS.Season.refresh(); };
})(typeof window !== 'undefined' ? window : globalThis);
