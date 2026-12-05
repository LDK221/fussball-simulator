/* Fußball-Welt-Simulator – Karriere, Teil 3: Saison-Rückblick. Am Ende jeder Saison wird festgehalten, was passiert ist,
   und ein Fenster zeigt es an – mit einem einzigen Knopf geht es in die neue Saison. */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, C = FS.Comp, U = FS.UI, Car = FS.Career; let S = null; FS._subs.push(s => S = s);
  const avg = s => s[4] ? Math.round(s[3] / s[4]) : 0, age = p => D.p(S.day).y - p.by;
  const best = (list, fn, min) => { let b = null, v = min; list.forEach(p => { const x = fn(p); if (x > v) { v = x; b = p; } }); return b ? [b.id, b.n, v] : null; };

  // ---------- festhalten ----------
  { const o = Car.seasonEnd; Car.seasonEnd = function (Y, pos, cupR, euR) {
    const car = S.car; if (!car) return o(Y, pos, cupR, euR);
    const mode = car.mode, cid = mode === 'coach' ? car.club : 0, nat = mode === 'coach' && !car.club ? car.nat : 0, nT = (car.titles || []).length, nP = (car.ph || []).length, conf0 = car.conf, gl = car.goal ? { min: car.goal.min, txt: car.goal.txt } : null;
    o(Y, pos, cupR, euR);
    try {
      const tit = (car.titles || []).slice(nT).map(x => x.n); let rv = null;
      if (mode === 'coach' && cid && S.clubs[cid]) {
        const c = S.clubs[cid], lg = S.comps[c.lg], row = lg ? C.table(lg).filter(r => r.t === cid)[0] : null, sq = c.sq.map(id => S.pl[id]).filter(Boolean), t0 = D.mk(Y, 6, 15);
        rv = { y: Y, m: 'c', tid: cid, tn: c.n, lg: lg ? lg.n : '', pos: pos[cid] || 0, n: lg ? lg.teams.length : 0, min: gl ? gl.min : 0, gt: gl ? gl.txt || '' : '', ok: gl && pos[cid] ? (pos[cid] <= gl.min ? 1 : 0) : null,
          rec: row ? [row.w, row.d, row.l, row.gf, row.ga, row.pts] : null, cup: cupR[cid] || '', eu: euR[cid] ? euR[cid][0] + ': ' + euR[cid][1] : '', tit: tit,
          top: best(sq, p => FS.cs(p)[1], 0), ast: best(sq, p => FS.cs(p)[2], 0), best: best(sq, p => { const s = FS.cs(p); return s[4] >= 10 ? avg(s) : 0; }, 0),
          neu: best(sq.filter(p => p.tw >= t0 && !p.loan), p => { const s = FS.cs(p); return s[4] >= 8 ? avg(s) : 0; }, 0), yg: best(sq.filter(p => age(p) <= 21), p => { const s = FS.cs(p); return s[0] >= 5 ? s[0] : 0; }, 0),
          conf: [Math.round(conf0 == null ? 60 : conf0), Math.round(car.conf == null ? 60 : car.conf)], bud: car.budMsg && car.budMsg.y === S.year ? car.budMsg.d : null, fired: car.club !== cid ? 1 : 0 };
      } else if (mode === 'coach' && nat != null && nat !== 0) rv = { y: Y, m: 'n', tn: FS.tn(nat), tit: tit };
      else if (mode === 'player') { const p = S.pl[car.pid]; if (p && !p.ret) { const c = p.cl && S.clubs[p.cl], lg = c && S.comps[c.lg], ph = (car.ph || []).length > nP ? car.ph[car.ph.length - 1] : {};
        rv = { y: Y, m: 'p', pid: p.id, pn: p.n, tid: c ? c.id : 0, tn: c ? c.n : '', lg: lg ? lg.n : '', pos: c ? pos[c.id] || 0 : 0, n: lg ? lg.teams.length : 0, sp: p.s[0], g: p.s[1], a: p.s[2], nt: avg(p.s), tit: tit, gt: ph.gt || '', ok: ph.ok == null ? null : ph.ok, r: Math.round(p.r), v: Math.round(FS.val(p) * 10) / 10 }; } }
      if (rv) { (car.rev || (car.rev = [])).push(rv); if (car.rev.length > 30) car.rev.shift(); car.revNew = 1; }
    } catch (e) { if (typeof console !== 'undefined') console.error(e); }
  }; }

  if (!U || typeof document === 'undefined') return;
  // ---------- anzeigen ----------
  const esc = U.esc, kpi = (v, t) => '<div class="kpi"><b>' + v + '</b><span>' + t + '</span></div>';
  const line = (k, v) => '<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="mut">' + k + '</span><span class="b" style="text-align:right">' + v + '</span></div>';
  const who = x => { const p = S.pl[x[0]]; return p ? U.pl(p) : esc(x[1]); };
  Car.revHtml = function (i, fresh) {
    const all = (S.car && S.car.rev) || [], rv = all[i]; if (!rv) return '';
    let h = '<div class="rev"><div class="mut small">' + (fresh ? 'Die Saison ist vorbei' : 'Saison-Rückblick') + '</div><h2 style="margin:2px 0 12px">Saison ' + FS.seasonName(rv.y) + (rv.tn ? ' · ' + esc(rv.tn) : '') + '</h2>';
    const tit = rv.tit && rv.tit.length ? '<div class="tipbox" style="margin-bottom:10px">🏆 <b>' + rv.tit.map(esc).join(' · ') + '</b></div>' : '';
    if (rv.m === 'c') {
      h += '<div class="kpis mb">' + kpi(rv.pos ? rv.pos + '.' : '–', rv.n ? 'Platz von ' + rv.n : 'Platz') + (rv.rec ? kpi(rv.rec[5], 'Punkte') + kpi(rv.rec[0] + ' · ' + rv.rec[1] + ' · ' + rv.rec[2], 'Siege · Remis · Niederlagen') + kpi(rv.rec[3] + ' : ' + rv.rec[4], 'Tore') : '') + '</div>' + tit;
      if (rv.ok != null) h += '<div class="carnote" style="margin-bottom:10px">' + (rv.ok ? '✅ <b>Ziel erreicht.</b> ' : '❌ <b>Ziel verfehlt.</b> ') + 'Der Vorstand wollte: ' + esc(rv.gt || ('mindestens Platz ' + rv.min)) + '.</div>';
      h += (rv.lg ? line('Liga', esc(rv.lg)) : '') + (rv.cup ? line('Pokal', esc(rv.cup)) : '') + (rv.eu ? line('Europa', esc(rv.eu.replace(/^UCL/, 'Champions League').replace(/^UEL/, 'Europa League').replace(/^UECL/, 'Conference League'))) : '') +
        (rv.top ? line('Bester Torjäger', who(rv.top) + ' · ' + rv.top[2] + ' Tore') : '') + (rv.ast ? line('Die meisten Vorlagen', who(rv.ast) + ' · ' + rv.ast[2]) : '') + (rv.best ? line('Bester Spieler', who(rv.best) + ' · Note ' + U.note(rv.best[2])) : '') +
        (rv.neu ? line('Bester Neuzugang', who(rv.neu) + ' · Note ' + U.note(rv.neu[2])) : '') + (rv.yg ? line('Talent der Saison', who(rv.yg) + ' · ' + rv.yg[2] + ' Spiele') : '') +
        line('Vertrauen des Vorstands', rv.conf[0] + ' → ' + rv.conf[1] + ' von 100') + (rv.ru ? line('Dein Ruf als Trainer', rv.ru[0] + ' → ' + rv.ru[1] + ' von 100') : '') + (rv.bud != null ? line('Geld für Transfers', (rv.bud >= 0 ? '+' : '−') + String(Math.abs(rv.bud)).replace('.', ',') + ' Mio. €') : '');
      if (rv.fired) h += '<div class="carnote" style="margin-top:10px">Der Verein hat sich von dir getrennt. Auf der Karriere-Seite siehst du neue Jobangebote.</div>';
    } else if (rv.m === 'n') h += (tit || '<div class="mut mb">In dieser Saison gab es keinen Titel.</div>') + (rv.ru ? line('Dein Ruf als Trainer', rv.ru[0] + ' → ' + rv.ru[1] + ' von 100') : '');
    else {
      h += '<div class="kpis mb">' + kpi(rv.sp, 'Spiele') + kpi(rv.g, 'Tore') + kpi(rv.a, 'Vorlagen') + kpi(U.note(rv.nt), 'Note') + '</div>' + tit;
      if (rv.ok != null && rv.gt) h += '<div class="carnote" style="margin-bottom:10px">' + (rv.ok ? '✅ <b>Saisonziel erreicht:</b> ' : '❌ <b>Saisonziel verfehlt:</b> ') + esc(rv.gt) + '.</div>';
      h += (rv.tn ? line('Verein', esc(rv.tn) + (rv.pos ? ' · Platz ' + rv.pos + (rv.n ? ' von ' + rv.n : '') : '')) : line('Verein', 'ohne Verein')) + (rv.lg ? line('Liga', esc(rv.lg)) : '') + line('Stärke', rv.r) + line('Marktwert', String(rv.v).replace('.', ',') + ' Mio. €');
    }
    h += '<div class="row wrap sp" style="margin-top:14px"><div class="row">' + (all.length > 1 ? '<button class="btn sm" data-act="carrev" data-i="' + (i - 1) + '"' + (i > 0 ? '' : ' disabled') + '>‹ Saison davor</button><button class="btn sm" data-act="carrev" data-i="' + (i + 1) + '"' + (i < all.length - 1 ? '' : ' disabled') + '>Saison danach ›</button>' : '') + '</div>' +
      '<button class="btn primary" data-act="carrevok">' + (fresh ? '▶ Weiter zur Saison ' + FS.seasonName(rv.y + 1) : 'Schließen') + '</button></div>';
    if (fresh) h += '<div class="mut small" style="margin-top:8px">Die neue Saison läuft schon. Den Rückblick findest du später jederzeit auf der Karriere-Seite.</div>';
    return h + '</div>';
  };
  U.acts.carrev = el => { const i = +el.dataset.i, n = ((S.car && S.car.rev) || []).length; if (!n) return; U.modal(Car.revHtml(i < 0 || !(i < n) ? n - 1 : i)); };
  U.acts.carrevok = () => { U.closeModal(); if (U.route && U.route()[0] !== 'career') U.go('career'); };
  // das Fenster kommt von allein, sobald eine Saison zu Ende ist (nicht mitten in einem Live-Spiel)
  { const o = U.render; U.render = function (k) { const r = o.apply(this, arguments);
    try { const car = S && S.car, m = document.getElementById('modal'); if (car && car.revNew && car.rev && car.rev.length && !(m && !m.hidden && document.getElementById('liveRoot'))) { car.revNew = 0; FS.Store.save(); U.modal(Car.revHtml(car.rev.length - 1, 1)); } } catch (e) { console.error(e); }
    return r; }; }
  // Karte auf der Karriere-Seite
  const card = car => { const all = car.rev || []; if (!all.length) return ''; const rv = all[all.length - 1];
    return U.card('Saison-Rückblick', '<div class="row wrap sp"><span>Letzte Saison: <b>' + FS.seasonName(rv.y) + '</b>' + (rv.m === 'c' && rv.pos ? ' · Platz ' + rv.pos : rv.m === 'p' ? ' · ' + rv.sp + ' Spiele, ' + rv.g + ' Tore' : '') + (rv.tit && rv.tit.length ? ' · 🏆 ' + rv.tit.length : '') + (car.mode === 'coach' && car.ru != null ? ' · Ruf als Trainer: <b>' + car.ru + '</b> von 100' : '') + (car.derby ? ' · Derbys: ' + car.derby[0] + ' S, ' + car.derby[1] + ' U, ' + car.derby[2] + ' N' : '') + '</span><button class="btn sm" data-act="carrev" data-i="-1">📋 Ansehen</button></div>'); };
  ['x1', 'x3', 'x4'].forEach(k => { const o = Car[k]; Car[k] = function (car) { return (o ? o.apply(this, arguments) : '') + card(car); }; });
})(typeof window !== 'undefined' ? window : globalThis);
