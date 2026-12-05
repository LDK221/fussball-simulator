/* Fußball-Welt-Simulator – Extras: Vereinsgeschichte (Trainer, höchste Siege, Rekordspieler), Spieltag-Zusammenfassung,
   Nationaltrainer (Ziel vom Verband, Vertrauen, Kader-Wunsch), Zufalls-Ereignisse im eigenen Verein, Bild speichern zum Teilen.
   Alles läuft von allein. */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, W = FS.W, C = FS.Comp, M = FS.Match, N = FS.Nat, R = FS.R, U = FS.UI, Car = FS.Career; let S = null; FS._subs.push(s => S = s);
  const clamp = FS.clamp, age = p => D.p(S.day).y - p.by;

  // ---------- Vereinsgeschichte: Trainer mit Bilanz, höchster Sieg, höchste Niederlage (wird ab jetzt mitgeschrieben) ----------
  M.after.push((f, comp) => {
    if (!S || !comp || comp.friendly || typeof f.h !== 'number' || typeof f.a !== 'number') return;
    [[f.h, f.hg, f.ag, f.a], [f.a, f.ag, f.hg, f.h]].forEach((x, i) => { const c = S.clubs[x[0]]; if (!c || !S.clubs[x[3]]) return;
      const co = c.coach; if (co && co.n) { let l = c.chs && c.chs[c.chs.length - 1]; if (!l || l[0] !== co.n) { (c.chs || (c.chs = [])).push(l = [co.n, S.year, 0, 0, 0]); if (c.chs.length > 30) c.chs.shift(); } l[x[1] > x[2] ? 2 : x[1] === x[2] ? 3 : 4]++; }
      const d = x[1] - x[2], rec = [x[1], x[2], x[3], S.year, i, comp.n || ''];
      if (d > 0 && (!c.bw || d > c.bw[0] - c.bw[1] || (d === c.bw[0] - c.bw[1] && x[1] > c.bw[0]))) c.bw = rec;
      if (d < 0 && (!c.bl || -d > c.bl[1] - c.bl[0] || (-d === c.bl[1] - c.bl[0] && x[2] > c.bl[1]))) c.bl = rec; });
  });
  FS.clubRec = function (id) { const a = [], gl = []; Object.values(S.pl).forEach(p => { let sp = 0, go = 0; for (let k = 0; k < p.car.length; k++) if (p.car[k][1] === id) { sp += p.car[k][2]; go += p.car[k][3]; } if (p.cl === id && !p.ret) { const cs = FS.cs(p); sp += cs[0]; go += cs[1]; } if (sp > 0) a.push([p, sp]); if (go > 0) gl.push([p, go]); });
    const top = l => l.sort((x, y) => y[1] - x[1]).slice(0, 5); return { apps: top(a), goals: top(gl) }; };

  // ---------- Nationaltrainer: Ziel vom Verband, Vertrauen, Entlassung ----------
  const natCar = () => { const car = S && S.car; return car && car.mode === 'coach' && !car.club && car.nat ? car : null; };
  const natDepth = (comp, t) => { if (comp.w === t) return -1; const ko = comp.ko; if (ko && ko.rounds) for (let i = ko.rounds.length - 1; i >= 0; i--) if (ko.rounds[i].ties.some(x => x.a === t || x.b === t)) return ko.rounds.length - 1 - i; return 9; };
  const NG_TXT = { 1: 'das Halbfinale erreichen', 2: 'das Viertelfinale erreichen', grp: 'die Gruppenphase überstehen', none: 'sich gut verkaufen' }, DEPTH = ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale', 'Sechzehntelfinale'];
  const ruf = car => car.ru == null ? 50 : car.ru;
  Car.natDay = function () {
    const car = natCar(); if (!car) return; const t = car.nat;
    if (car.ng && !car.ng.done) { const c = S.comps[car.ng.c]; if (!c) { car.ng = null; return; } if (!c.st) return;
      const dep = natDepth(c, t), need = car.ng.k === 'grp' ? (c.ko && c.ko.rounds ? c.ko.rounds.length - 1 : 8) : car.ng.k === 'none' ? 99 : car.ng.k, title = dep === -1, ok = dep <= need && (dep !== 9 || car.ng.k === 'none');
      const how = title ? 'Titel gewonnen' : dep === 9 ? 'in der Gruppenphase ausgeschieden' : (DEPTH[dep] || 'K.-o.-Runde') + ' erreicht';
      let dc = title ? 25 : ok ? (car.ng.k === 'none' ? (dep < 9 ? 8 : 0) : 12) : dep - need === 1 ? -12 : -24; car.conf = clamp((car.conf == null ? 60 : car.conf) + dc, 0, 100);
      car.ru = Math.round(clamp(ruf(car) + (title ? 8 : ok && car.ng.k !== 'none' ? 3 : ok ? 0 : -3), 5, 99)); car.ng.done = 1; car.ng.ok = ok ? 1 : 0; car.ng.res = how;
      FS.news('coach', (S.nats[t] ? FS.tn(t) : t) + ' bei ' + c.n + ': ' + how + '. Der Verband ist ' + (title ? 'begeistert.' : ok ? 'zufrieden – das Ziel ist erreicht.' : 'enttäuscht – das Ziel war: ' + NG_TXT[car.ng.k] + '.'), 'career', 1);
      if (car.conf < 20) { FS.news('coach', 'Der Verband trennt sich von Nationaltrainer ' + car.name + '.', 'career', 1); car.last = { c: null, rep: clamp(58 + (ruf(car) - 50) * 0.4, 45, 80) }; car.nat = null; car.xi = null; car.free = S.day; car.conf = null; car.ng = null; car.nw = null; car.fired = (car.fired || 0) + 1; car.ru = Math.round(clamp(ruf(car) - 6, 5, 99)); car.jobs = []; car.note = 'Der Verband hat dich entlassen.'; car.newOffer = 1; Car.jobOffers(3, 0); }
      return; }
    const c = S.corder.map(id => S.comps[id]).filter(c => c && c.natc && c.koDef && c.neutral && !c.qkey && !c.friendly && !c.st && c.teams.indexOf(t) >= 0 && !(car.ng && car.ng.c === c.id))[0]; if (!c) return;
    const rank = c.teams.slice().sort((a, b) => ((S.nats[b] || {}).elo || 0) - ((S.nats[a] || {}).elo || 0)).indexOf(t), nT = c.teams.length, k = rank < 2 ? 1 : rank < nT / 4 ? 2 : rank < nT * 0.66 ? 'grp' : 'none';
    car.ng = { c: c.id, n: c.n, k: k, done: 0 }; if (car.conf == null) car.conf = 60;
    FS.news('coach', 'Der Verband gibt das Ziel für ' + c.n + ' aus: ' + NG_TXT[k] + '.', 'career', 1);
  };
  M.after.push((f, comp) => { const car = natCar(); if (!car || !comp || comp.friendly || (f.h !== car.nat && f.a !== car.nat)) return; const me = f.h === car.nat ? 0 : 1, gf = me ? f.ag : f.hg, ga = me ? f.hg : f.ag; car.conf = clamp((car.conf == null ? 60 : car.conf) + (gf > ga ? 1 : gf === ga ? -0.5 : -2.5), 0, 100); });
  // Kader-Wunsch: bis zu drei Spieler, die der Nationaltrainer unbedingt dabeihaben will
  Car.natWish = function (pid) { const car = natCar(), p = S.pl[pid]; if (!car || !p || p.ret || p.nat !== car.nat) return false; const l = car.nw || (car.nw = []), i = l.indexOf(pid); if (i >= 0) l.splice(i, 1); else { if (l.length >= 3) return false; l.push(pid); } const n = S.nats[car.nat]; if (n) n.sqD = -999; return true; };
  if (N && N.select) { const o = N.select; N.select = function (code) { const r = o.apply(this, arguments); try { const car = natCar(), n = S.nats[code]; if (car && car.nat === code && car.nw && n && n.sq) { car.nw = car.nw.filter(id => S.pl[id] && !S.pl[id].ret && S.pl[id].nat === code);
      car.nw.forEach(id => { const p = S.pl[id]; if (n.sq.indexOf(id) >= 0 || p.inj > S.day) return; let wi = -1, wr = 999; n.sq.forEach((q, i) => { const x = S.pl[q]; if (x && x.pos === p.pos && car.nw.indexOf(q) < 0 && x.r < wr) { wr = x.r; wi = i; } }); if (wi >= 0) n.sq[wi] = id; }); } } catch (e) {} return r; }; }

  // ---------- Zufalls-Ereignisse im eigenen Verein (nur Trainer-Karriere im Verein) ----------
  Car.randomEvent = function () {
    const car = S.car; if (!car || car.mode !== 'coach' || !car.club) return null; const c = S.clubs[car.club]; if (!c) return null;
    const sq = c.sq.map(id => S.pl[id]).filter(p => p && !(p.inj > S.day)), x = R.rnd(), mood = (p, d) => { p.mo = clamp((p.mo == null ? 60 : p.mo) + d, 0, 100); }; if (sq.length < 14) return null; let txt = '';
    if (x < 0.2) { const p = R.pick(sq), days = R.int(4, 14); p.inj = S.day + days; txt = p.n + ' verletzt sich im Training und fehlt etwa ' + (days < 9 ? 'eine Woche' : days < 15 ? 'zwei Wochen' : 'drei Wochen') + '.'; }
    else if (x < 0.34) { const a = R.pick(sq), b = R.pick(sq.filter(p => p !== a)); mood(a, -6); mood(b, -6); txt = 'Streit in der Kabine: ' + a.n + ' und ' + b.n + ' geraten im Training aneinander. Die Stimmung der beiden leidet.'; }
    else if (x < 0.44) { const l = sq.filter(p => age(p) <= 22 && p.nat !== c.c); if (!l.length) return null; const p = R.pick(l); mood(p, -8); txt = p.n + ' (' + age(p) + ') hat Heimweh. Er ist im Moment nicht bei der Sache.'; }
    else if (x < 0.76) { sq.forEach(p => mood(p, 4)); const p = R.pick(sq); p.fo = clamp((p.fo || 0) + 0.5, -3, 3); txt = 'Starke Trainingswoche: Die Mannschaft zieht mit, die Stimmung steigt. Besonders ' + p.n + ' fällt auf.'; }
    else if (x < 0.88) { const d = Math.max(0.5, Math.round(c.bud * 0.03 * 10) / 10); c.bud = Math.round((c.bud + d) * 10) / 10; txt = 'Ein neuer Sponsor steigt ein und bringt ' + String(d).replace('.', ',') + ' Mio. € für Transfers.'; }
    else { const l = sq.filter(p => age(p) <= 20 && p.pot > p.r + 3); if (!l.length) return null; const p = R.pick(l); p.r = Math.min(p.pot, p.r + 1); mood(p, 6); txt = 'Talent ' + p.n + ' (' + age(p) + ') macht im Training einen Sprung nach vorn.'; }
    FS.news('info', c.n + ': ' + txt, 'career', 0); return txt;
  };
  { const o = Car.day2; Car.day2 = function () { if (o) o.apply(this, arguments); try { Car.natDay(); const car = S.car; if (car && car.mode === 'coach' && car.club && R.rnd() < 0.025) Car.randomEvent(); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }; }

  // ---------- Spieltag-Zusammenfassung ----------
  FS.lastRound = function (comp) { const by = {}; (comp.fx || []).forEach(id => { const f = S.fx[id]; if (!f || !f.r) return; const o = by[f.r] || (by[f.r] = [0, 0, []]); o[0]++; if (f.done) o[1]++; o[2].push(f); }); let best = 0; Object.keys(by).forEach(r => { if (by[r][0] === by[r][1] && +r > best) best = +r; }); return best ? { r: best, fx: by[best][2], of: Object.keys(by).length } : null; };
  FS.roundFacts = function (comp) { const lr = FS.lastRound(comp); if (!lr) return null; let sur = null, sd = 3, top = null, goals = 0;
    lr.fx.forEach(f => { goals += f.hg + f.ag; if (!top || f.hg + f.ag > top.hg + top.ag) top = f; if (f.hg === f.ag) return; const w = f.hg > f.ag ? f.h : f.a, l = f.hg > f.ag ? f.a : f.h, d = (S.clubs[l] ? S.clubs[l].lvl : 0) - (S.clubs[w] ? S.clubs[w].lvl : 0); if (d > sd) { sd = d; sur = f; } });
    const tb = C.table(comp), det = (W.L[comp.id] || {}).det || 2; return { r: lr.r, of: lr.of, fx: lr.fx, goals: goals, sur: sur, top: top, lead: tb[0], second: tb[1], down: tb.slice(-det) }; };

  if (!U || typeof document === 'undefined') return;
  const esc = U.esc, $ = id => document.getElementById(id);
  const line = (k, v) => '<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="mut">' + k + '</span><span class="b" style="text-align:right">' + v + '</span></div>';
  const shBtn = (kind, id) => '<button class="btn sm" data-act="shimg" data-k="' + kind + '" data-id="' + esc(id) + '" title="Speichert diese Ansicht als Bild zum Teilen">📷 Bild speichern</button>';

  // Spieltag-Karte und Bild-Knopf auf der Liga-Seite
  U.roundCard = function (comp) { const x = FS.roundFacts(comp); if (!x) return ''; const sc = f => esc(FS.tn(f.h)) + ' – ' + esc(FS.tn(f.a)) + ' ' + f.hg + ':' + f.ag;
    return '<section class="card"><h3>' + x.r + '. Spieltag – Zusammenfassung</h3>' + (x.sur ? line('Überraschung des Spieltags', sc(x.sur)) : '') + (x.top && x.top.hg + x.top.ag >= 4 ? line('Torreichstes Spiel', sc(x.top)) : '') + line('Tore an diesem Spieltag', x.goals + ' in ' + x.fx.length + ' Spielen') +
      (x.lead ? line('Tabellenführer', U.team(x.lead.t, 18) + ' · ' + x.lead.pts + ' Punkte' + (x.second ? ' · ' + (x.lead.pts - x.second.pts) + ' vor ' + esc(FS.tn(x.second.t)) : '')) : '') + (x.r < x.of ? line('Auf den Abstiegsplätzen', x.down.map(r => esc(FS.tn(r.t))).join(', ')) : line('Abgestiegen', x.down.map(r => esc(FS.tn(r.t))).join(', '))) +
      '<div style="margin-top:10px">' + x.fx.map(f => U.fx(f)).join('') + '</div></section>'; };
  { const o = U.pages.comp; U.pages.comp = function (id, tab, arg) { let h = o.apply(this, arguments); const comp = S.comps[id]; if (comp && comp.k === 'L' && (!tab || tab === 'tabelle')) { try { h += '<div class="row" style="margin:10px 0">' + shBtn('table', id) + '</div>' + U.roundCard(comp); } catch (e) { console.error(e); } } return h; }; }

  // Vereinsgeschichte auf der Vereinsseite
  { const o = U.pages.club; U.pages.club = function (id, tab) { let h = o.apply(this, arguments); const c = S.clubs[+id]; if (!c || tab !== 'geschichte') return h;
    try { const rec = FS.clubRec(c.id), box = (t, l, u) => '<section class="card flat"><div class="fxh"><span>' + t + '</span></div><table><tbody>' + (l.map((x, i) => '<tr><td class="c mut">' + (i + 1) + '</td><td>' + U.pl(x[0]) + (x[0].ret ? ' <span class="mut small">(beendet)</span>' : x[0].cl !== c.id ? ' <span class="mut small">(nicht mehr im Verein)</span>' : '') + '</td><td class="n b">' + x[1] + ' ' + u + '</td></tr>').join('') || '<tr><td class="empty">Noch keine Daten.</td></tr>') + '</tbody></table></section>';
      const game = (x, t) => x ? line(t, (x[4] ? esc(FS.tn(x[2])) + ' – ' + esc(c.n) + ' ' + x[1] + ':' + x[0] : esc(c.n) + ' – ' + esc(FS.tn(x[2])) + ' ' + x[0] + ':' + x[1]) + ' <span class="mut small">' + esc(x[5] || '') + ' ' + FS.seasonName(x[3]) + '</span>') : '';
      const chs = (c.chs || []).slice().reverse();
      h += '<div class="grid g2 mt">' + box('Rekordspieler (seit Start der Welt)', rec.apps, 'Spiele') + box('Rekordtorschützen (seit Start der Welt)', rec.goals, 'Tore') + '</div>' +
        '<div class="grid g2 mt">' + U.card('Rekorde', (game(c.bw, 'Höchster Sieg') + game(c.bl, 'Höchste Niederlage')) || '<div class="mut">Wird ab jetzt mitgeschrieben.</div>') +
        '<section class="card flat"><div class="fxh"><span>Trainer</span></div><table><thead><tr><th>Trainer</th><th>seit</th><th class="n">Spiele</th><th class="n">S · U · N</th></tr></thead><tbody>' + (chs.map((x, i) => '<tr><td class="b">' + esc(x[0]) + (i === 0 ? ' <span class="pill g">aktuell</span>' : '') + '</td><td class="mut">' + FS.seasonName(x[1]) + '</td><td class="n">' + (x[2] + x[3] + x[4]) + '</td><td class="n">' + x[2] + ' · ' + x[3] + ' · ' + x[4] + '</td></tr>').join('') || '<tr><td class="empty" colspan="4">Wird ab jetzt mitgeschrieben.</td></tr>') + '</tbody></table></section></div>';
    } catch (e) { console.error(e); } return h; }; }

  // Nationaltrainer: Karte „Verband“ auf der Karriere-Seite, Kader-Wunsch auf der Spielerseite
  { const o = Car.x1; Car.x1 = function (car) { let h = o ? o.apply(this, arguments) : ''; if (!natCar()) return h; const cf = Math.round(car.conf == null ? 60 : car.conf), ng = car.ng, wl = (car.nw || []).map(id => S.pl[id]).filter(Boolean);
    return h + U.card('Verband', (ng ? line('Ziel für ' + esc(ng.n), esc(NG_TXT[ng.k]) + (ng.done ? (ng.ok ? ' · ✅ ' : ' · ❌ ') + esc(ng.res || '') : '')) : '<div class="mut mb">Das nächste Ziel gibt der Verband aus, sobald ein großes Turnier ansteht.</div>') + line('Vertrauen des Verbands', cf + ' von 100') + line('Dein Ruf als Trainer', Math.round(ruf(car)) + ' von 100') +
      line('Deine Kader-Wünsche', wl.length ? wl.map(p => U.pl(p)).join(', ') : '<span class="mut">keine</span>') + '<div class="mut small" style="margin-top:8px">Den Kader beruft der Verband. Bis zu drei Spieler kannst du dir wünschen: Öffne die Seite eines Spielers deines Landes und klicke „In den Kader berufen“. Sinkt das Vertrauen unter 20, trennt sich der Verband von dir.</div>'); }; }
  { const o = U.pages.player; if (o) U.pages.player = function (id) { let h = o.apply(this, arguments); try { const car = natCar(), p = S.pl[+id]; if (p) { let bar = '<div class="row wrap" style="margin:0 0 10px">' + shBtn('player', p.id);
      if (car && !p.ret && p.nat === car.nat) { const on = (car.nw || []).indexOf(p.id) >= 0, inSq = ((S.nats[car.nat] || {}).sq || []).indexOf(p.id) >= 0; bar += '<button class="btn sm' + (on ? ' on' : '') + '" data-act="natwish" data-id="' + p.id + '">' + (on ? '✓ Kader-Wunsch – zurücknehmen' : '🌍 In den Kader berufen') + '</button><span class="mut small">' + (inSq ? 'Er steht im Kader.' : on ? 'Er wird bei der nächsten Berufung dabei sein, wenn er fit ist.' : 'Er steht im Moment nicht im Kader.') + '</span>'; }
      h = bar + '</div>' + h; } } catch (e) { console.error(e); } return h; }; }
  U.acts.natwish = el => { const ok = Car.natWish(+el.dataset.id); FS.Store.save(); U.render(true); U.toast(ok ? 'Kader-Wunsch geändert.' : 'Mehr als drei Wünsche gehen nicht.'); };
  if (Car.revHtml) { const o = Car.revHtml; Car.revHtml = function (i) { const h = o.apply(this, arguments); return h ? h.replace('<button class="btn primary" data-act="carrevok">', shBtn('rev', i) + ' <button class="btn primary" data-act="carrevok">') : h; }; }

  // ---------- Bild speichern: malt eine Karte auf eine Zeichenfläche und speichert sie als PNG ----------
  const loadImg = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const logoSrc = id => typeof id === 'number' ? (FS.LOGOS && FS.LOGOS[id] ? 'img/logos/' + id + '.png' : '') : (W.C[id] && W.C[id].iso ? 'img/flags/' + W.C[id].iso + '.png' : '');
  U.shareImg = function (spec) {
    const Wd = 1080, pad = 48, rh = 58, head = 190 + (spec.cols ? 44 : 0), rows = spec.rows || [], H = head + rows.length * rh + 96, cv = document.createElement('canvas'); cv.width = Wd; cv.height = H; const x = cv.getContext('2d');
    return Promise.all([loadImg(spec.logo)].concat(rows.map(r => loadImg(r.img)))).then(imgs => {
      const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#12241a'); gr.addColorStop(1, '#0a0f0c'); x.fillStyle = gr; x.fillRect(0, 0, Wd, H); x.fillStyle = '#3ddc84'; x.fillRect(0, 0, Wd, 8);
      const F = (s, wgt) => { x.font = (wgt || 600) + ' ' + s + 'px system-ui, "Segoe UI", sans-serif'; }, fit = (t, max) => { t = String(t); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
      let tx = pad; if (imgs[0]) { const s = 96, im = imgs[0], k = Math.min(s / im.width, s / im.height); x.drawImage(im, pad + (s - im.width * k) / 2, 44 + (s - im.height * k) / 2, im.width * k, im.height * k); tx = pad + s + 24; }
      x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff'; F(50, 800); x.fillText(fit(spec.title || '', Wd - tx - pad), tx, 96); x.fillStyle = '#9fb8aa'; F(28, 500); x.fillText(fit(spec.sub || '', Wd - tx - pad), tx, 138);
      const cols = spec.cols || [], cw = cols.map(c => c.w || 0), fixed = cw.reduce((a, b) => a + b, 0), flex = Wd - 2 * pad - fixed, cx = []; let px = pad; cols.forEach((c, i) => { const w = c.w || flex; cx.push([px, w]); px += w; });
      const cell = (t, i, y, bold) => { const c = cols[i] || {}, p = cx[i] || [pad, Wd - 2 * pad]; F(27, bold ? 700 : 500); const s = fit(t == null ? '' : t, p[1] - 12); if (c.a === 'r') { x.textAlign = 'right'; x.fillText(s, p[0] + p[1] - 6, y); } else if (c.a === 'c') { x.textAlign = 'center'; x.fillText(s, p[0] + p[1] / 2, y); } else { x.textAlign = 'left'; x.fillText(s, p[0] + 6, y); } x.textAlign = 'left'; };
      if (cols.length) { x.fillStyle = '#7f998a'; cols.forEach((c, i) => { const p = cx[i]; F(22, 600); if (c.a === 'r') { x.textAlign = 'right'; x.fillText(c.t || '', p[0] + p[1] - 6, head - 14); } else if (c.a === 'c') { x.textAlign = 'center'; x.fillText(c.t || '', p[0] + p[1] / 2, head - 14); } else { x.textAlign = 'left'; x.fillText(c.t || '', p[0] + 6, head - 14); } }); x.textAlign = 'left'; }
      rows.forEach((r, k) => { const y = head + k * rh; if (r.hl) { x.fillStyle = 'rgba(61,220,132,.16)'; x.fillRect(pad - 12, y + 2, Wd - 2 * pad + 24, rh - 4); } else if (k % 2 === 0) { x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(pad - 12, y + 2, Wd - 2 * pad + 24, rh - 4); }
        const im = imgs[k + 1], ic = spec.imgCol == null ? -1 : spec.imgCol; x.fillStyle = r.mut ? '#9fb8aa' : '#eaf4ee';
        if (cols.length) r.c.forEach((t, i) => { if (i === ic && im) { const p = cx[i], s = 38, q = Math.min(s / im.width, s / im.height); x.drawImage(im, p[0] + 6 + (s - im.width * q) / 2, y + (rh - s) / 2 + (s - im.height * q) / 2, im.width * q, im.height * q); const old = cx[i]; cx[i] = [old[0] + s + 12, old[1] - s - 12]; cell(t, i, y + 38, r.b || i === ic); cx[i] = old; } else cell(t, i, y + 38, r.b || (cols[i] && cols[i].b)); });
        else { F(27, 500); x.fillStyle = '#9fb8aa'; x.fillText(fit(r.c[0], 460), pad + 6, y + 38); x.fillStyle = '#ffffff'; F(27, 700); x.textAlign = 'right'; x.fillText(fit(r.c[1], 520), Wd - pad - 6, y + 38); x.textAlign = 'left'; } });
      x.fillStyle = '#6f8a7b'; F(22, 500); x.fillText('Fußball-Welt-Simulator', pad, H - 36); x.textAlign = 'right'; x.fillText(spec.foot || '', Wd - pad, H - 36); x.textAlign = 'left';
      return new Promise(res => cv.toBlob(res, 'image/png')); }).then(blob => { if (!blob) throw new Error('Das Bild konnte nicht erstellt werden.'); const name = (spec.file || 'fussball-welt') + '.png';
      try { const file = new File([blob], name, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) return navigator.share({ files: [file], title: spec.title || '' }).catch(() => {}); } catch (e) {}
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); return blob; });
  };
  const slug = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  U.shareSpec = function (kind, id) {
    const foot = D.full ? D.full(S.day) : '';
    if (kind === 'table') { const comp = S.comps[id]; if (!comp) return null; const tb = C.table(comp), mine = S.car && S.car.club ? S.car.club : S.fav, lr = FS.lastRound(comp);
      return { title: comp.n, sub: 'Saison ' + FS.seasonName(S.year) + (lr ? ' · nach dem ' + lr.r + '. Spieltag' : ''), logo: (() => { const L = FS.CLOGOS || {}, k = L[comp.key] ? comp.key : L[comp.id] ? comp.id : ''; return k ? 'img/comps/' + k + '.png' : ''; })(), file: slug(comp.n + '-' + FS.seasonName(S.year)), foot: foot, imgCol: 1,
        cols: [{ t: '#', w: 70, a: 'c' }, { t: 'Verein' }, { t: 'Sp', w: 80, a: 'c' }, { t: 'Tore', w: 150, a: 'c' }, { t: 'Diff', w: 100, a: 'c' }, { t: 'Pkt', w: 100, a: 'c', b: 1 }],
        rows: tb.map((r, i) => ({ img: logoSrc(r.t), hl: r.t === mine, c: [i + 1, FS.tn(r.t), r.p, r.gf + ':' + r.ga, (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga), r.pts] })) }; }
    if (kind === 'player') { const p = S.pl[+id]; if (!p) return null; const cs = FS.cs(p), pre = FS.pre(p), rows = [], c = p.cl && S.clubs[p.cl];
      if (cs[0]) rows.push({ img: logoSrc(p.cl), hl: 1, c: [FS.seasonName(S.year), c ? c.n : '', cs[0], cs[1], cs[2], U.note(cs[4] ? Math.round(cs[3] / cs[4]) : 0)] });
      p.car.slice().reverse().slice(0, 12).forEach(s => rows.push({ img: logoSrc(s[1]), c: [FS.seasonName(s[0]), S.clubs[s[1]] ? S.clubs[s[1]].n : 'ohne Verein', s[2], s[3], s[4], U.note(s[5])] }));
      if (pre[0]) rows.push({ mut: 1, c: ['früher', pre[3] ? 'nach Wikipedia' : 'geschätzt', pre[0], pre[1], pre[2], ''] });
      rows.push({ b: 1, c: ['Karriere', '', FS.Gen.apps(p), FS.Gen.goals(p), pre[2] + cs[2] + p.car.reduce((a, s) => a + s[4], 0), ''] });
      return { title: p.n, sub: (c ? c.n + ' · ' : '') + FS.POSN[p.pos] + ' · ' + age(p) + ' Jahre · Stärke ' + Math.round(p.r), logo: logoSrc(p.cl) || logoSrc(p.nat), file: slug(p.n), foot: foot, imgCol: 1,
        cols: [{ t: 'Saison', w: 150 }, { t: 'Verein' }, { t: 'Spiele', w: 110, a: 'c' }, { t: 'Tore', w: 100, a: 'c', b: 1 }, { t: 'Vorl.', w: 100, a: 'c' }, { t: 'Note', w: 100, a: 'c' }], rows: rows }; }
    if (kind === 'rev') { const rv = ((S.car && S.car.rev) || [])[+id]; if (!rv) return null; const rows = [], add = (k, v) => { if (v != null && v !== '') rows.push({ c: [k, String(v)] }); }, nm = x => x ? x[1] : '';
      if (rv.m === 'c') { add('Platz', rv.pos ? rv.pos + '. von ' + rv.n : ''); if (rv.rec) { add('Punkte', rv.rec[5]); add('Siege · Remis · Niederlagen', rv.rec[0] + ' · ' + rv.rec[1] + ' · ' + rv.rec[2]); add('Tore', rv.rec[3] + ' : ' + rv.rec[4]); }
        if (rv.ok != null) add('Ziel des Vorstands', (rv.ok ? 'erreicht' : 'verfehlt') + (rv.gt ? ' (' + rv.gt + ')' : '')); add('Titel', (rv.tit || []).join(', ')); add('Pokal', rv.cup); add('Europa', (rv.eu || '').replace(/^UCL/, 'Champions League').replace(/^UEL/, 'Europa League').replace(/^UECL/, 'Conference League'));
        if (rv.top) add('Bester Torjäger', nm(rv.top) + ' · ' + rv.top[2] + ' Tore'); if (rv.best) add('Bester Spieler', nm(rv.best) + ' · Note ' + U.note(rv.best[2])); if (rv.neu) add('Bester Neuzugang', nm(rv.neu)); if (rv.ru) add('Ruf als Trainer', rv.ru[1] + ' von 100'); }
      else if (rv.m === 'p') { add('Spiele', rv.sp); add('Tore', rv.g); add('Vorlagen', rv.a); add('Note', U.note(rv.nt)); add('Verein', rv.tn + (rv.pos ? ' · Platz ' + rv.pos : '')); add('Titel', (rv.tit || []).join(', ')); if (rv.ok != null && rv.gt) add('Saisonziel', (rv.ok ? 'erreicht' : 'verfehlt') + ' (' + rv.gt + ')'); add('Stärke', rv.r); add('Marktwert', String(rv.v).replace('.', ',') + ' Mio. €'); }
      else add('Titel', (rv.tit || []).join(', ') || 'keiner');
      return { title: (rv.m === 'p' ? rv.pn : rv.tn) || 'Saison-Rückblick', sub: 'Saison ' + FS.seasonName(rv.y) + (rv.m === 'c' && S.car ? ' · Trainer ' + S.car.name : rv.m === 'p' ? ' · ' + (rv.tn || '') : ''), logo: logoSrc(rv.tid), file: slug('saison-' + FS.seasonName(rv.y) + '-' + ((rv.m === 'p' ? rv.pn : rv.tn) || '')), foot: foot, rows: rows }; }
    return null;
  };
  U.acts.shimg = el => { const k = el.dataset.k, raw = el.dataset.id, spec = U.shareSpec(k, k === 'table' ? raw : +raw); if (!spec) return; U.shareImg(spec).then(() => U.toast('Bild gespeichert.')).catch(e => U.toast(e.message || 'Das hat nicht geklappt.')); };
})(typeof window !== 'undefined' ? window : globalThis);
