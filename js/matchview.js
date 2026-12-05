/* Fußball-Welt-Simulator – klarer Spielbericht (eigener Spieler mit Minuten, Toren, Vorlagen), Liste der eigenen Spiele,
   nächste Spiele mit Wettbewerb, eigene Wettbewerbe im Schnellzugriff und deutlicher Hinweis, in welcher Welt man ist. */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, M = FS.Match, C = FS.Comp, Car = FS.Career; let S = null, ccache = null; FS._subs.push(s => { S = s; ccache = null; });
  const myP = () => { const c = S && S.car; return c && c.mode === 'player' ? S.pl[c.pid] : null; };

  // Einsatz eines Spielers in einem Spiel: Minuten, Tore, Vorlagen, Note
  FS.mins = function (f, pid) {
    if (!f || !f.done) return null; const ev = f.ev || [], end = f.et ? 120 : 90; let side = -1, tin = -1, tout = -1, n = 0, gl = 0, as = 0, y = 0, r = 0;
    if (f.l) for (let s = 0; s < 2; s++) for (let i = 0; i < f.l[s].length; i += 2) if (f.l[s][i] === pid) { side = s; tin = 0; n = f.l[s][i + 1]; }
    if (f.sb) for (let s = 0; s < 2; s++) for (let i = 0; i < (f.sb[s] || []).length; i += 2) if (f.sb[s][i] === pid) { side = s; n = f.sb[s][i + 1]; }
    ev.forEach(e => {
      if (e[1] === 's') { if (e[3] === pid) { tin = e[0]; side = e[2]; } else if (e[4] === pid) tout = e[0]; return; }
      if (e[3] === pid) { if (e[1] === 'g' || e[1] === 'p') gl++; else if (e[1] === 'y') y++; else if (e[1] === 'r' || e[1] === 'yr') { r = 1; tout = e[0]; } }
      else if (e[4] === pid && e[1] === 'g') as++;
    });
    if (tin < 0 && !f.l) return null;
    return { side: side, st: tin === 0, tin: tin, tout: tout, min: tin < 0 ? 0 : Math.max(1, Math.min(end, (tout >= 0 ? tout : end) - tin)), g: gl, a: as, y: y, r: r, n: n };
  };

  // jedes Spiel des eigenen Spielers wird mit allen Einzelheiten gespielt und in car.mgl gemerkt
  { const o = M.play; M.play = function (f) {
    const p = myP(), mine = !!(p && !p.ret && f && ((p.cl && (f.h === p.cl || f.a === p.cl)) || ((f.h === p.nat || f.a === p.nat) && S.nats[p.nat] && (S.nats[p.nat].sq || []).indexOf(p.id) >= 0)));
    const k = M.keep; if (mine) M.keep = 1; let r; try { r = o.apply(this, arguments); } finally { M.keep = k; }
    if (mine && f.done) try {
      const car = S.car, m = FS.mins(f, p.id), t = p.cl && (f.h === p.cl || f.a === p.cl) ? p.cl : p.nat, home = f.h === t, comp = S.comps[f.c] || {};
      car.mgl = (car.mgl || []).filter(x => x.id !== f.id);
      car.mgl.unshift({ id: f.id, d: f.d, y: S.year, o: home ? f.a : f.h, h: home ? 1 : 0, c: comp.n || '', gf: home ? f.hg : f.ag, ga: home ? f.ag : f.hg, m: m ? m.min : 0, g: m ? m.g : 0, a: m ? m.a : 0, n: m && m.min ? m.n : 0, st: m && m.st ? 1 : m && m.min ? 2 : 0, x: p.inj > f.d ? 1 : 0 });
      if (car.mgl.length > 80) car.mgl.length = 80;
    } catch (e) {}
    return r; }; }

  // alle Wettbewerbe, in denen ein Team in dieser Saison Spiele hat (nächstes Spiel zuerst)
  FS.compsOf = function (t) {
    if (t == null) return []; if (!ccache || ccache.d !== S.day) ccache = { d: S.day };
    if (ccache[t]) return ccache[t]; const first = {};
    for (const id in S.fx) { const f = S.fx[id]; if (f && (f.h === t || f.a === t) && S.comps[f.c]) { const v = f.done ? 1e6 + f.d : f.d; if (first[f.c] == null || v < first[f.c]) first[f.c] = v; } }
    return (ccache[t] = Object.keys(first).sort((a, b) => first[a] - first[b]).map(k => S.comps[k]));
  };
  if (!Car) return;
  const myTeams = () => { const c = S && S.car; if (!c) return []; if (c.mode === 'coach') return c.club ? [c.club] : c.nat ? [c.nat] : []; const p = S.pl[c.pid]; if (!p || p.ret) return []; const o = []; if (p.cl) o.push(p.cl); if (S.nats[p.nat] && (S.nats[p.nat].sq || []).indexOf(p.id) >= 0) o.push(p.nat); return o; };
  Car.upcoming = function (n) { const o = []; for (let d = S.day - 1, e = S.day + 330; d <= e && o.length < n; d++) { const l = S.days[d]; if (!l) continue; for (let i = 0; i < l.length && o.length < n; i++) { const f = S.fx[l[i]]; if (f && !f.done && Car.mine(f)) o.push(f); } } return o; };
  // Einschätzung vor dem Spiel: spielt mein Spieler?
  Car.predict = function (p, f) {
    try {
      const t = p.cl && (f.h === p.cl || f.a === p.cl) ? p.cl : p.nat, opp = f.h === t ? f.a : f.h, comp = S.comps[f.c] || {}, X = M.xi(t, 0, 1), imp = M.imp ? M.imp(f, comp, t, opp) : 1;
      const st = X.p.some(q => q.id === p.id), bk = X.bench.some(q => q.id === p.id), w = imp >= 1.5 ? '<b>Wichtiges Spiel.</b> ' : imp < 0.8 ? '<b>Weniger wichtiges Spiel.</b> ' : '';
      if (st) return w + (imp < 0.8 ? 'Du gehörst zur ersten Elf – gut möglich, dass der Trainer dich heute schont.' : 'Du stehst voraussichtlich in der Startelf.');
      if (bk) return w + (imp < 0.8 ? 'Der Trainer gibt Reservisten eine Chance – gut möglich, dass du von Anfang an spielst.' : imp >= 1.5 ? 'Der Trainer setzt auf seine beste Elf. Du sitzt wohl zuerst auf der Bank.' : 'Du sitzt voraussichtlich zuerst auf der Bank. Eine Einwechslung ist möglich.');
      return w + 'Du bist im Moment nur Ergänzung – ein Einsatz ist heute unwahrscheinlich.';
    } catch (e) { return 'Der Trainer entscheidet, ob du spielst.'; }
  };

  const U = FS.UI; if (!U || typeof document === 'undefined') return;
  const esc = FS.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const kpi = (v, t) => '<div class="kpi"><b>' + v + '</b><span>' + t + '</span></div>';
  const lab = (c, t) => '<span class="evt ' + c + '">' + t + '</span>';
  const rdTxt = (f, comp) => f.kr != null && comp.ko && comp.ko.rounds[f.kr] ? comp.ko.rounds[f.kr].n + (f.leg === 2 ? ' · Rückspiel' : comp.ko.rounds[f.kr].legs === 2 ? ' · Hinspiel' : '') : f.g != null ? 'Gruppe ' + C.GL[f.g] + ' · ' + f.r + '. Spieltag' : f.r ? f.r + '. Spieltag' : '';
  // Kopfzeile für ein Spiel: Wettbewerb groß und deutlich
  U.fxHead = function (f) { const comp = S.comps[f.c] || {}, rd = rdTxt(f, comp); return '<div class="fxhd" data-go="comp/' + esc(comp.id || '') + '">' + (U.clogo ? U.clogo(comp, 22) : '') + '<b>' + esc(comp.n || 'Spiel') + '</b>' + (rd ? '<span>' + esc(rd) + '</span>' : '') + '<span>' + D.fmt(f.d) + '</span></div>'; };

  // ---------- Spielbericht ----------
  U.match = function (fid) {
    const f = S.fx[fid]; if (!f) return; const comp = S.comps[f.c] || {}, rd = rdTxt(f, comp), me = myP(), mid = me ? me.id : -1;
    let h = '<div class="fxhd c" data-go="comp/' + esc(comp.id || '') + '">' + (U.clogo ? U.clogo(comp, 22) : '') + '<b>' + esc(comp.n || '') + '</b>' + (rd ? '<span>' + esc(rd) + '</span>' : '') + '<span>' + D.fmt(f.d) + '</span>' + (f.n ? '<span>neutraler Platz</span>' : '') + '</div>';
    h += '<div class="mscore"><div>' + U.crest(f.h, 64) + '<div class="tn" data-go="' + U.link(f.h) + '">' + esc(FS.tn(f.h)) + '</div></div><div><div class="big">' + (f.done ? f.hg + ' : ' + f.ag : '– : –') + '</div>' + (f.done && f.pk ? '<div class="mut">Elfmeterschießen ' + f.pk[0] + ':' + f.pk[1] + '</div>' : f.done && f.et ? '<div class="mut">nach Verlängerung</div>' : '') + (f.agg && f.done ? '<div class="mut small">Hinspiel ' + f.agg[0] + ':' + f.agg[1] + '</div>' : '') + '</div><div>' + U.crest(f.a, 64) + '<div class="tn" data-go="' + U.link(f.a) + '">' + esc(FS.tn(f.a)) + '</div></div></div>';
    if (U.fxInfo) h += U.fxInfo(f);
    if (!f.done) { U.modal(U.prematch(f)); return; }
    const ev = f.ev || [], isG = k => k === 'g' || k === 'p' || k === 'o';
    // eigener Spieler: alles Wichtige auf einen Blick
    if (me && (f.h === me.cl || f.a === me.cl || f.h === me.nat || f.a === me.nat)) {
      const m = FS.mins(f, mid);
      if (m) { const txt = m.r ? 'In der ' + m.tout + '. Minute vom Platz gestellt' : m.min === 0 ? (me.inj > f.d ? 'Verletzt – nicht dabei' : 'Nicht eingesetzt – der Trainer hat andere gebracht') : m.st ? (m.tout >= 0 ? 'Startelf · in der ' + m.tout + '. Minute ausgewechselt' : 'Startelf · durchgespielt') : 'In der ' + m.tin + '. Minute eingewechselt' + (m.tout >= 0 ? ' · in der ' + m.tout + '. wieder raus' : '');
        h += '<div class="mybox"><div class="row">' + U.face(me, 44) + '<div><div class="cap">Dein Spiel</div><div class="b">' + esc(me.n) + '</div><div class="mut small">' + txt + '</div></div></div>' + (m.min ? '<div class="kpis">' + kpi(m.min, 'Minuten') + kpi(m.g, m.g === 1 ? 'Tor' : 'Tore') + kpi(m.a, m.a === 1 ? 'Vorlage' : 'Vorlagen') + kpi(m.n ? U.note(m.n) : '–', 'Note') + '</div>' : '') + (Car.myStats ? Car.myStats(f) : '') + '</div>'; }
    }
    if (Car.verdict) h += Car.verdict(f);
    if (ev.length) {
      const tot = [0, 0]; ev.forEach(e => { if (isG(e[1])) tot[e[2]]++; }); const okSc = tot[0] === f.hg && tot[1] === f.ag, sc = [0, 0], many = ev.length >= 40;
      h += '<div class="evs">' + ev.filter(e => e[1] !== 'y' || !many || e[3] === mid).map(e => {
        const k = e[1], sd = e[2], mine = e[3] === mid || (e[4] === mid && (k === 'g' || k === 's')); let tag, who;
        if (isG(k)) { sc[sd]++; tag = lab('g', 'Tor' + (okSc ? ' ' + sc[0] + ':' + sc[1] : '')); who = (k === 'o' ? '<span class="mut">Eigentor</span>' : '<b>' + U.pname(e[3]) + '</b>') + (k === 'p' ? ' <span class="mut small">Elfmeter</span>' : '') + (e[4] && k === 'g' ? ' <span class="mut small">Vorlage: ' + U.pname(e[4]) + '</span>' : ''); }
        else if (k === 'y') { tag = '<i class="cd y"></i>'; who = U.pname(e[3]) + ' <span class="mut small">Gelb</span>'; }
        else if (k === 'yr') { tag = '<i class="cd y"></i><i class="cd r"></i>'; who = U.pname(e[3]) + ' <span class="mut small">Gelb-Rot</span>'; }
        else if (k === 'r') { tag = '<i class="cd r"></i>'; who = U.pname(e[3]) + ' <span class="mut small">Rot</span>'; }
        else if (k === 'i') { tag = lab('i', 'Verletzt'); who = U.pname(e[3]) + (FS.injName && e[4] ? ' <span class="mut small">' + FS.injName(e[4], e[3]) + ' · ' + FS.injLen(e[4]) + ' Pause</span>' : ''); }
        else { tag = lab('s', 'Wechsel'); who = '<span class="in">↑</span> ' + U.pname(e[3]) + (S.pl[e[4]] ? ' <span class="mut small"><span class="out">↓</span> ' + esc(S.pl[e[4]].n) + '</span>' : ''); }
        const c = mine ? ' me' : '';
        return '<div class="l' + c + '">' + (sd === 0 ? who + ' ' + tag : '') + '</div><div class="m' + c + '">' + e[0] + '\'</div><div class="' + c + '">' + (sd === 1 ? tag + ' ' + who : '') + '</div>';
      }).join('') + '</div>';
    } else h += '<p class="center mut">Zu diesem Spiel gibt es nur das Ergebnis.</p>';
    if (f.st) h += U.matchStats(f, 1);
    if (f.l) {
      const row = (id, note, sub) => { const p = S.pl[id], m = FS.mins(f, id) || {}; if (!p) return '';
        const mk = (m.g ? ' ' + lab('g sm', m.g > 1 ? m.g + ' Tore' : 'Tor') : '') + (m.a ? ' ' + lab('a sm', m.a > 1 ? m.a + ' Vorlagen' : 'Vorlage') : '') + (m.r ? ' <i class="cd r"></i>' : m.y ? ' <i class="cd y"></i>' : '') + (sub ? ' <span class="mut small"><span class="in">↑</span> ' + m.tin + '\'</span>' : '') + (m.tout >= 0 && !m.r ? ' <span class="mut small"><span class="out">↓</span> ' + m.tout + '\'</span>' : '');
        return '<tr' + (id === mid ? ' class="me"' : '') + '><td class="mut" style="width:30px">' + FS.POS[p.pos] + '</td><td>' + (p.no && typeof f.h === 'number' && (p.nc === f.h || p.nc === f.a) ? '<span class="no">' + p.no + '</span>' : '') + U.pl(p) + mk + '</td><td class="n mut">' + (m.min ? m.min + '\'' : '') + '</td><td class="n b">' + U.note(note) + '</td></tr>'; };
      const side = sd => { const tid = sd ? f.a : f.h; if (FS.numbers && typeof tid === 'number' && S.clubs[tid]) FS.numbers(S.clubs[tid]); const l = f.l[sd], subIn = {}, nb = {}; ev.forEach(e => { if (e[1] === 's' && e[2] === sd) subIn[e[3]] = e[0]; }); const sb = (f.sb && f.sb[sd]) || []; for (let i = 0; i < sb.length; i += 2) nb[sb[i]] = sb[i + 1];
        let o = '', b = ''; for (let i = 0; i < l.length; i += 2) { if (subIn[l[i]] != null) nb[l[i]] = l[i + 1]; else o += row(l[i], l[i + 1], 0); }
        Object.keys(subIn).sort((x, y) => subIn[x] - subIn[y]).forEach(id => { b += row(+id, nb[id] || 0, 1); });
        return '<table><tbody>' + o + (b ? '<tr class="sbh"><td colspan="4">Eingewechselt</td></tr>' + b : '') + '</tbody></table>'; };
      h += '<div class="grid g2e mt"><div class="card flat"><div class="fxh">' + esc(FS.tn(f.h)) + (f.fm && f.fm[0] ? ' <span class="mut" style="font-weight:400">' + f.fm[0] + '</span>' : '') + '<span>Min. · Note</span></div>' + side(0) + '</div><div class="card flat"><div class="fxh">' + esc(FS.tn(f.a)) + (f.fm && f.fm[1] ? ' <span class="mut" style="font-weight:400">' + f.fm[1] + '</span>' : '') + '<span>Min. · Note</span></div>' + side(1) + '</div></div>';
    }
    U.modal(h);
  };

  // ---------- Karriere-Seiten: eigene Spiele und nächste Spiele ----------
  const impTxt = v => v >= 1.5 ? '<span class="pill y">wichtig</span>' : v < 0.8 ? '<span class="mut small">weniger wichtig</span>' : '<span class="mut small">normal</span>';
  const upCard = function (coach) {
    const l = Car.upcoming(6); if (!l.length) return ''; const tm = myTeams();
    return U.card('Deine nächsten Spiele', '<table class="fxlist"><tbody>' + l.map(f => { const t = tm.filter(x => f.h === x || f.a === x)[0], home = f.h === t, opp = home ? f.a : f.h, comp = S.comps[f.c] || {}, rd = rdTxt(f, comp); let imp = ''; if (coach && M.imp) try { imp = '<td class="n">' + impTxt(M.imp(f, comp, t, opp)) + '</td>'; } catch (e) { imp = '<td></td>'; }
      return '<tr data-fx="' + f.id + '" style="cursor:pointer"><td class="nw mut">' + D.fmt(f.d) + '</td><td><span class="cmp">' + (U.clogo ? U.clogo(comp, 16) : '') + esc(comp.n || '') + '</span>' + (rd ? ' <span class="mut small">' + esc(rd) + '</span>' : '') + '</td><td class="mut c">' + (f.n ? 'neutral' : home ? 'Heim' : 'Auswärts') + '</td><td>' + U.team(opp, 18) + '</td>' + imp + '</tr>'; }).join('') + '</tbody></table>');
  };
  const pgCard = function (car) {
    const all = (car.mgl || []).filter(x => x.y === S.year && !x.x); if (!all.length) return '';
    let sp = 0, st = 0, mi = 0, gl = 0, as = 0, ns = 0, nn = 0; all.forEach(x => { if (x.m) { sp++; if (x.st === 1) st++; mi += x.m; gl += x.g; as += x.a; if (x.n) { ns += x.n; nn++; } } });
    const more = Car._pgAll ? all : all.slice(0, 8);
    return U.card('Deine Spiele in dieser Saison', '<div class="kpis mb">' + kpi(sp + ' von ' + all.length, 'Einsätze') + kpi(st, 'von Anfang an') + kpi(mi, 'Minuten') + kpi(gl, 'Tore') + kpi(as, 'Vorlagen') + kpi(nn ? U.note(Math.round(ns / nn)) : '–', 'Note im Schnitt') + '</div><table class="fxlist"><thead><tr><th>Datum</th><th>Wettbewerb</th><th></th><th>Gegner</th><th class="c">Ergebnis</th><th class="n">Minuten</th><th class="n">Tore</th><th class="n">Vorlagen</th><th class="n">Note</th></tr></thead><tbody>' + more.map(x => '<tr data-fx="' + x.id + '" style="cursor:pointer"' + (x.m ? '' : ' class="dim"') + '><td class="nw mut">' + D.fmt(x.d) + '</td><td class="mut small">' + esc(x.c) + '</td><td class="mut small">' + (x.h ? 'Heim' : 'Ausw.') + '</td><td>' + U.team(x.o, 18) + '</td><td class="c b"><span class="res ' + (x.gf > x.ga ? 'w' : x.gf < x.ga ? 'l' : 'd') + '">' + x.gf + ':' + x.ga + '</span></td><td class="n nw">' + (x.m ? x.m + '\'' + (x.st === 2 ? ' <span class="mut small">Joker</span>' : '') : '<span class="mut small">nicht eingesetzt</span>') + '</td><td class="n b">' + (x.g || '') + '</td><td class="n">' + (x.a || '') + '</td><td class="n">' + (x.n ? U.note(x.n) : '') + '</td></tr>').join('') + '</tbody></table>' + (all.length > 8 ? '<button class="btn sm mt" data-act="pgall">' + (Car._pgAll ? 'Nur die letzten 8 zeigen' : 'Alle ' + all.length + ' Spiele zeigen') + '</button>' : ''));
  };
  U.acts.pgall = () => { Car._pgAll = !Car._pgAll; U.render(1); };
  if (Car.ptabs) { const o = Car.ptabs; Car.ptabs = function (car, tab, head, main, offers, laufH, nOff) { let add = ''; try { add = pgCard(car) + upCard(0); } catch (e) { console.error(e); } return o.call(this, car, tab, head, main + add, offers, laufH, nOff); }; }
  if (Car.tabs) { const o = Car.tabs; Car.tabs = function (car, tab, sec, laufH, c) { try { sec = Object.assign({}, sec, { o: (sec.o || '') + upCard(1) }); } catch (e) { console.error(e); } return o.call(this, car, tab, sec, laufH, c); }; }

  // ---------- Schnellzugriff: eigene Karriere und alle eigenen Wettbewerbe ----------
  const inCar = () => /^career/.test(FS.Store && FS.Store.slot || '');
  { const o = U.nav; U.nav = function () { const r = o.apply(this, arguments); try {
    const nav = document.getElementById('nav'), car = S && S.car; if (!nav || !car) return r; const tm = myTeams(), i = nav.innerHTML.indexOf('<div class="sep">'); if (i < 0) return r;
    let h = '<div class="sep"></div><div class="cap">Meine Karriere</div>'; const seen = {};
    tm.forEach(t => { h += '<div class="fav" data-go="career">' + U.crest(t, 26) + '<div><div class="b">' + esc(FS.tn(t)) + '</div><div class="mut small">' + (car.mode === 'player' ? esc((S.pl[car.pid] || {}).n || '') : 'Du bist Trainer') + '</div></div></div>'; });
    const cs = []; tm.forEach(t => FS.compsOf(t).forEach(c => { if (!seen[c.id]) { seen[c.id] = 1; cs.push(c); } }));
    if (cs.length) { h += '<div class="cap">Meine Wettbewerbe</div>'; cs.forEach(c => { h += '<button data-go="comp/' + esc(c.id) + '" style="font-size:13px;padding:6px 11px"><i>›</i>' + esc(c.n) + '</button>'; }); }
    let rest = ''; ['GER1', 'UCL', 'ENG1', 'ESP1', 'ITA1', 'FRA1'].forEach(k => { if (S.comps[k] && !seen[k]) rest += '<button data-go="comp/' + k + '" style="font-size:13px;padding:6px 11px"><i>›</i>' + esc(S.comps[k].n) + '</button>'; });
    if (rest) h += '<div class="cap">Weitere Wettbewerbe</div>' + rest;
    nav.innerHTML = nav.innerHTML.slice(0, i).replace('</i>Übersicht<', '</i>' + (inCar() ? 'Welt der Karriere' : 'Übersicht') + '<') + h;
  } catch (e) { console.error(e); } return r; }; }

  // ---------- auf jeder Seite sichtbar: Das ist die Welt der Karriere ----------
  { const o = U.render; U.render = function () { const r = o.apply(this, arguments); try {
    const v = document.getElementById('view'), rt = U.route()[0] || ''; if (v && S && S.car && inCar() && rt !== 'career' && !v.querySelector('.worldtag')) { const tm = myTeams(), who = S.car.mode === 'player' ? (S.pl[S.car.pid] || {}).n : S.car.name;
      v.insertAdjacentHTML('afterbegin', '<div class="worldtag"><span><b>Welt deiner Karriere' + (who ? ' (' + esc(who) + (tm[0] != null ? ', ' + esc(FS.tn(tm[0])) : '') + ')' : '') + '.</b> Alles auf dieser Seite gehört zur Karriere. Deine normale Welt ist ein eigener Spielstand und bleibt, wie sie ist.</span><span class="row"><button class="btn sm primary" data-go="career">Zu meiner Karriere</button><button class="btn sm" data-act="carmain">Zur normalen Welt</button></span></div>'); }
  } catch (e) { console.error(e); } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
