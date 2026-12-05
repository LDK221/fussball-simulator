/* Fußball-Welt-Simulator – Seiten: Übersicht, Wettbewerbe, Wettbewerb, Verein */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, W = FS.W, C = FS.Comp, M = FS.Match, U = FS.UI, esc = U.esc; let S = null; FS._subs.push(s => S = s);
  const ICON = { title: 'Titel', tr: 'Transfer', coach: 'Trainer', inj: 'Verletzt', aw: 'Ehrung', info: 'Info', ms: 'Rekord' };
  const fxOf = (comp, pred) => comp.fx.map(id => S.fx[id]).filter(f => f && (!pred || pred(f)));
  const scorers = (comp, n, key) => Object.keys(comp[key || 'sc']).map(id => [S.pl[id], comp[key || 'sc'][id]]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, n);
  U.newsList = (list) => list.length ? list.map(n => '<div class="news ' + (n[4] ? 'big' : '') + '"' + (n[3] ? ' data-go="' + esc(n[3]) + '"' : '') + '><span class="ic">' + (ICON[n[1]] || '•') + '</span><span class="tx">' + esc(n[2]) + '</span><span class="dt">' + D.short(n[0]) + '</span></div>').join('') : '<div class="empty">Noch keine Meldungen.</div>';
  const clubComps = id => Object.values(S.comps).filter(c => c.teams.indexOf(id) >= 0);
  U.teamFx = id => { let out = []; clubComps(id).forEach(c => { out = out.concat(fxOf(c, f => f.h === id || f.a === id)); }); return out.sort((a, b) => a.d - b.d); };

  // ---------- Übersicht ----------
  U.pages.home = function () {
    let ld = S.day; for (let i = 0; i < 45; i++, ld--) { const l = S.days[ld]; if (l && l.some(id => S.fx[id] && S.fx[id].done)) break; }
    const byComp = d => { const m = {}; (S.days[d] || []).forEach(id => { const f = S.fx[id]; if (f) (m[f.c] || (m[f.c] = [])).push(f); }); return Object.keys(m).map(k => [S.comps[k], m[k]]).filter(x => x[0]).sort((a, b) => (U.prio(b[0]) + (b[1].some(f => f.h === S.fav || f.a === S.fav) ? 100 : 0)) - (U.prio(a[0]) + (a[1].some(f => f.h === S.fav || f.a === S.fav) ? 100 : 0))); };
    const block = (groups, date, max) => {
      if (!groups.length) return '<div class="empty">Keine Spiele.</div>'; let h = '', shown = 0; const rest = [];
      groups.forEach(x => { const c = x[0], fav = x[1].some(f => f.h === S.fav || f.a === S.fav); if (shown < max && (U.prio(c) >= 50 || fav || groups.length <= 4)) { shown++; h += '<div class="fxh" data-go="comp/' + c.id + '"><span>' + esc(c.n) + '</span><span>›</span></div>' + x[1].slice(0, 12).map(f => U.fx(f)).join('') + (x[1].length > 12 ? '<div class="fx" data-go="comp/' + c.id + '/spiele"><span class="x">+ ' + (x[1].length - 12) + ' weitere Spiele</span></div>' : ''); } else rest.push(c); });
      if (rest.length) h += '<div style="padding:10px 12px" class="chips">' + rest.slice(0, 40).map(c => '<button class="btn sm" data-go="comp/' + c.id + '/spiele">' + esc(c.n) + '</button>').join('') + '</div>';
      return h;
    };
    const nd = FS.Sim.nextMatchDay(), last = byComp(ld), next = byComp(nd);
    const fav = S.fav && S.clubs[S.fav]; let side = '';
    if (fav) {
      const lc = S.comps[fav.lg], fx = U.teamFx(fav.id), nx = fx.filter(f => !f.done)[0], lt = fx.filter(f => f.done).slice(-1)[0];
      side += U.card('Mein Verein', '<div class="row" data-go="club/' + fav.id + '">' + U.crest(fav.id, 46) + '<div><div class="b" style="font-size:17px">' + esc(fav.n) + '</div><div class="mut small">' + (lc ? C.pos(lc, fav.id) + '. Platz · ' + esc(lc.n) : '') + ' ' + U.form(fav.fl) + '</div></div></div>' + (lt ? '<div class="mut small mt">Letztes Spiel</div><div class="card flat" style="margin-top:4px">' + U.fx(lt) + '</div>' : '') + (nx ? '<div class="mut small mt">Nächstes Spiel · ' + esc(S.comps[nx.c].n) + '</div><div class="card flat" style="margin-top:4px">' + U.fx(nx) + '</div><button class="btn sm mt" data-act="simfav">Bis zu diesem Spiel vorspulen</button>' : ''), 'hl');
    } else side += U.card('Mein Verein', '<p class="mut" style="margin:0 0 10px">Wähle einen Lieblingsverein. Er wird überall hervorgehoben und du bekommst seine Meldungen.</p><button class="btn sm" data-go="settings/start">Verein wählen</button>');
    const tl = S.comps[fav ? fav.lg : 'GER1'] || S.comps.GER1;
    if (tl) { const zi = U.zones(tl); side += '<section class="card flat"><div class="fxh" data-go="comp/' + tl.id + '"><span>' + esc(tl.n) + '</span><span>ganze Tabelle ›</span></div>' + U.table(tl, null, { slim: 1, limit: 8, zones: zi.z }) + '</section>'; const sc = scorers(tl, 5); if (sc.length) side += '<section class="card flat"><div class="fxh" data-go="comp/' + tl.id + '/torjaeger"><span>Torjäger</span><span>›</span></div><table><tbody>' + sc.map(x => '<tr><td>' + U.pl(x[0]) + '</td><td class="mut small">' + esc(FS.tn(x[0].cl)) + '</td><td class="n b">' + x[1] + '</td></tr>').join('') + '</tbody></table></section>'; }
    const big = S.news.filter(n => n[4]).slice(-6).reverse();
    return U.todo() + '<div class="grid g2"><div class="col">' +
      (big.length ? '<section class="card flat"><div class="fxh"><span>Schlagzeilen</span></div>' + U.newsList(big) + '</section>' : '') +
      '<section class="card flat"><div class="fxh"><span>Ergebnisse · ' + D.fmt(ld) + '</span></div>' + (last.length ? block(last, ld, 7) : '<div class="empty">Die Saison hat noch nicht begonnen. Mit „Nächster Spieltag“ geht es los.</div>') + '</section>' +
      '<section class="card flat"><div class="fxh"><span>Als Nächstes · ' + D.fmt(nd) + '</span></div>' + block(next, nd, 5) + '</section>' +
      '</div><div class="col">' + side + '<section class="card flat"><div class="fxh" data-go="history/news"><span>Meldungen</span><span>alle ›</span></div>' + U.newsList(S.news.slice(-14).reverse()) + '</section></div></div>';
  };
  U.acts.simfav = () => U.sim('fav');
  // Was steht an? Fortschritt der Saison nach Bereichen
  U.todo = function () {
    const all = Object.values(S.comps).filter(c => !c.friendly), fin = c => c.st ? 1 : 0, grp = (name, list, go) => { if (!list.length) return ''; const d = list.filter(fin).length, nx = list.filter(c => !c.st && FS.Sim.open(c).length)[0]; return '<div class="td-g' + (d === list.length ? ' done' : '') + '" data-go="' + (nx && go ? 'comp/' + nx.id : 'comps') + '"><div class="row sp"><b>' + name + '</b>' + (d === list.length ? '<span class="chk">✓</span>' : '<span class="mut small">' + d + ' / ' + list.length + '</span>') + '</div><div class="td-bar"><i style="width:' + (d / list.length * 100).toFixed(0) + '%"></i></div><div class="mut small">' + (d === list.length ? 'alles gespielt' : nx ? 'als Nächstes: ' + esc(nx.n) : 'wartet auf andere Wettbewerbe') + '</div></div>'; };
    const club = c => !c.natc && c.c !== 'UEFA' && !c.wc && !c.cwc, done = all.filter(fin).length;
    let h = '<section class="card todo"><div class="row sp wrap"><div><div class="b" style="font-size:17px">Saison ' + FS.seasonName(S.year) + ' – was steht an?</div><div class="mut small">' + done + ' von ' + all.length + ' Wettbewerben sind fertig gespielt.</div></div>' + (done === all.length ? '<span class="chk">✓ Alles gespielt – oben mit „Saisonende“ geht es in die nächste Saison.</span>' : '<button class="btn sm primary" data-go="comps">Zu den Wettbewerben ›</button>') + '</div><div class="td-grid">';
    W.TOP5.forEach(k => { h += grp(U.flag(k) + ' ' + esc(W.C[k].n), all.filter(c => club(c) && c.c === k), 1); });
    h += grp('Europapokal', all.filter(c => c.c === 'UEFA' && !c.natc), 1) + grp('Nationalteams', all.filter(c => c.natc), 1) + grp('Übrige Welt', all.filter(c => (club(c) && W.TOP5.indexOf(c.c) < 0) || ((c.wc || c.cwc) && !c.natc)), 0);
    return h + '</div></section>';
  };

  // ---------- alle Wettbewerbe ----------
  const sub = c => {
    if (c.st && c.w != null) return 'Sieger: ' + FS.tn(c.w);
    if (c.k === 'L') { const tb = C.table(c); return tb[0] && tb[0].p ? '1. ' + FS.tn(tb[0].t) : c.teams.length + ' Vereine'; }
    if (c.stage === 'ko' && c.ko) return c.ko.rounds[c.ko.cur].n;
    if (c.k === 'S') return 'Ligaphase'; if (c.k === 'G') return c.qkey ? c.groups.length + ' Gruppen' : 'Gruppenphase'; if (c.k === 'F') return c.fx.length + ' Spiele'; return '';
  };
  const lgc = (c, icon) => '<div class="lgc' + (c.st ? ' done' : '') + '" data-go="comp/' + c.id + '">' + (U.clogo(c, 30) || icon) + '<div style="flex:1;min-width:0"><div class="t">' + esc(c.n) + '</div><div class="s">' + esc(sub(c)) + '</div></div>' + (c.st ? '<span class="chk" title="fertig gespielt">✓</span>' : '') + '</div>';
  U.pages.comps = function () {
    const all = Object.values(S.comps); let h = '<h1>Wettbewerbe</h1><p class="mut">Saison ' + FS.seasonName(S.year) + ' · ' + all.filter(c => c.st).length + ' von ' + all.length + ' Wettbewerben fertig. Du kannst ein ganzes Land auf einmal simulieren – oder einen Wettbewerb anklicken und ihn dort ganz oder Spiel für Spiel durchspielen.</p>';
    const sect = (t, list, icon, k) => list.length ? '<div class="sect"><h2>' + t + '</h2>' + (!k ? '' : list.every(c => c.st || (c.friendly && !FS.Sim.open(c).length)) ? '<span class="chk">✓ alles fertig</span>' : '<button class="btn sm" data-act="simcountry" data-id="' + k + '">' + (k[0] === '@' ? 'Alle diese Wettbewerbe simulieren' : 'Alle Wettbewerbe dieses Landes simulieren') + '</button>') + '</div><div class="grid gsm">' + list.map(c => lgc(c, typeof icon === 'function' ? icon(c) : icon)).join('') + '</div>' : '';
    const nat = all.filter(c => c.natc), order = c => -U.prio(c);
    h += sect('Europapokal', all.filter(c => c.c === 'UEFA' && !c.natc).sort((a, b) => order(a) - order(b)), '<span style="font-size:22px"></span>', '@uefa');
    h += sect('Nationalteams', nat.filter(c => !c.friendly).sort((a, b) => order(a) - order(b) || (a.id < b.id ? -1 : 1)).concat(nat.filter(c => c.friendly)), '<span style="font-size:22px"></span>', '@nat');
    h += sect('Welt', all.filter(c => (c.wc || c.cwc) && !c.natc), '<span style="font-size:22px"></span>', '@welt');
    W.NAV.forEach(k => { const l = all.filter(c => c.c === k && !c.natc).sort((a, b) => (a.lg ? a.tier : a.pof ? 5 : 4) - (b.lg ? b.tier : b.pof ? 5 : 4)); h += sect(U.flag(k) + ' ' + esc(W.C[k].n), l, c => c.lg ? '<span class="pill">' + c.tier + '. Liga</span>' : '<span style="font-size:20px">' + (c.pof ? '' : '') + '</span>', k); });
    return h;
  };

  // ---------- K.-o.-Baum ----------
  const gl = (f, t) => f && f.done ? (f.h === t ? f.hg : f.ag) : '';
  U.ko = function (comp) {
    if (!comp.ko) return '<div class="empty">Die K.-o.-Runde steht noch nicht fest.</div>';
    return '<div class="ko">' + comp.ko.rounds.map((rd, i) => i > comp.ko.cur ? '<div class="rd"><h4>' + esc(rd.n || 'Nächste Runde') + '</h4><div class="mut small">' + D.short(rd.d[0]) + '</div></div>' : '<div class="rd"><h4>' + esc(rd.n) + ' <span class="dim">· ' + D.short(rd.d[0]) + '</span></h4>' + rd.ties.map(t => {
      const f1 = S.fx[t.f1], f2 = t.f2 ? S.fx[t.f2] : null, last = f2 && f2.done ? f2 : f1;
      const line = x => '<div class="' + (t.w === x ? 'win' : t.w != null ? 'out' : '') + '">' + U.team(x, 18) + '<span class="s">' + gl(f1, x) + (f2 ? ' · ' + gl(f2, x) : '') + (last && last.pk ? ' <span class="small">(' + (last.h === x ? last.pk[0] : last.pk[1]) + ')</span>' : '') + '</span></div>';
      return '<div class="tie" data-fx="' + (last ? last.id : '') + '">' + line(t.a) + line(t.b) + '</div>';
    }).join('') + '</div>').join('') + '</div>';
  };

  // ---------- ein Wettbewerb ----------
  U.histTable = function (key) {
    const h = (S.hist[key] || []).slice().reverse(); if (!h.length) return '<div class="empty">Noch kein Sieger – die Geschichte beginnt mit dieser Saison.</div>';
    const cnt = {}; h.forEach(x => cnt[x.w] = (cnt[x.w] || 0) + 1); const rk = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8);
    const T = id => typeof id === 'string' && !isNaN(+id) ? +id : id;
    return '<div class="grid g2"><section class="card flat"><table><thead><tr><th>Jahr</th><th>Sieger</th><th>Zweiter</th><th>Bester Torschütze</th></tr></thead><tbody>' + h.map(x => '<tr><td class="b">' + x.y + '</td><td>' + U.team(x.w) + '</td><td>' + (x.ru != null ? U.team(x.ru) : '–') + '</td><td>' + (x.ts ? (S.pl[x.ts[2]] ? U.pname(x.ts[2]) : esc(x.ts[0])) + ' <span class="mut">(' + x.ts[1] + ')</span>' : '–') + '</td></tr>').join('') + '</tbody></table></section><section class="card flat"><div class="fxh"><span>Die meisten Titel</span></div><table><tbody>' + rk.map(id => '<tr><td>' + U.team(T(id)) + '</td><td class="n b">' + cnt[id] + '</td></tr>').join('') + '</tbody></table></section></div>';
  };
  U.pages.comp = function (id, tab, arg) {
    const comp = S.comps[id];
    if (!comp) return '<h1>' + esc(U.cname(id)) + '</h1><p class="mut">Dieser Wettbewerb läuft gerade nicht.</p>' + U.histTable(id);
    const hasKo = !!comp.koDef || comp.k === 'K', tabs = [];
    if (comp.k === 'L' || comp.k === 'S') tabs.push(['tabelle', 'Tabelle']); if (comp.k === 'G') tabs.push(['gruppen', 'Gruppen']);
    if (hasKo) tabs.push(['ko', comp.k === 'K' ? 'Runden' : 'K.-o.-Runde']); if (comp.k !== 'K') tabs.push(['spiele', 'Spiele']);
    if (!comp.friendly) tabs.push(['torjaeger', 'Torjäger']); if (comp.key && !comp.qkey) tabs.push(['historie', 'Sieger']);
    if (!tab) tab = comp.k === 'F' ? 'spiele' : comp.stage === 'ko' ? 'ko' : tabs[0][0];
    const zi = U.zones(comp), cf = comp.c && W.C[comp.c];
    let h = '<div class="hero">' + (U.clogo(comp, 72) ? '<div class="clogo-bg">' + U.clogo(comp, 72) + '</div>' : cf ? U.flag(comp.c, 'xl') : '<div style="font-size:52px">' + (comp.natc ? '' : '') + '</div>') + '<div><h1>' + esc(comp.n) + '</h1><div class="meta"><span>' + (comp.st ? (comp.w != null ? 'Sieger: <b>' + esc(FS.tn(comp.w)) + '</b>' : 'beendet') : 'Saison <b>' + FS.seasonName(S.year) + '</b>') + '</span><span><b>' + comp.teams.length + '</b> Teams</span>' + (comp.hosts ? '<span>Gastgeber: <b>' + comp.hosts.map(x => esc(W.C[x].n)).join(', ') + '</b></span>' : '') + '<span><b>' + comp.fx.filter(i => S.fx[i] && S.fx[i].done).length + '</b> von ' + comp.fx.length + ' Spielen gespielt</span></div></div></div>';
    const open = FS.Sim.open(comp);
    if (!comp.st && open.length) {
      const e = open[0], rn = e.kr != null && comp.ko ? comp.ko.rounds[e.kr].n + (comp.ko.rounds[e.kr].legs === 2 ? (e.leg === 2 ? ' (Rückspiele)' : ' (Hinspiele)') : '') : e.r ? e.r + '. Spieltag' : 'Spiele am ' + D.short(e.d);
      h += '<section class="card simbar"><div><div class="b">Diesen Wettbewerb selbst durchspielen</div><div class="mut small">Noch ' + open.length + (open.length === 1 ? ' Spiel' : ' Spiele') + ' offen. Der Rest der Fußballwelt bleibt dabei am heutigen Tag stehen.</div></div><div class="row wrap"><button class="btn primary" data-act="simone" data-id="' + id + '">Nächstes Spiel<span class="sub">' + esc(FS.tn(e.h)) + ' – ' + esc(FS.tn(e.a)) + '</span></button><button class="btn" data-act="simroundlive" data-id="' + id + '">' + esc(rn) + ' live<span class="sub">Konferenz mit Live-Tabelle</span></button><button class="btn" data-act="simround" data-id="' + id + '">' + esc(rn) + '</button><button class="btn" data-act="simcomp" data-id="' + id + '">Ganzen Wettbewerb</button></div></section>';
    }
    h += U.drawCard(comp);
    h += U.tabs('comp/' + id, tabs.map(t => [t[0], t[1]]), tab);
    if (tab === 'tabelle') {
      const und = fxOf(comp, f => !f.done && f.kr == null), rd = und.length ? und.reduce((m, f) => Math.min(m, f.r), 1e9) : 0, dn = fxOf(comp, f => f.done && f.kr == null), lr = dn.length ? dn.reduce((m, f) => Math.max(m, f.r), 0) : 0;
      h += '<div class="grid g2"><section class="card flat">' + U.table(comp, null, { zones: zi.z }) + U.legend(zi) + '</section><div class="col">' + (lr ? '<section class="card flat"><div class="fxh" data-go="comp/' + id + '/spiele/' + lr + '"><span>' + lr + '. Spieltag</span><span>›</span></div>' + fxOf(comp, f => f.r === lr && f.kr == null).map(f => U.fx(f)).join('') + '</section>' : '') + (rd && rd !== lr ? '<section class="card flat"><div class="fxh" data-go="comp/' + id + '/spiele/' + rd + '"><span>' + rd + '. Spieltag</span><span>›</span></div>' + fxOf(comp, f => f.r === rd && f.kr == null).map(f => U.fx(f)).join('') + '</section>' : '') + '</div></div>';
    } else if (tab === 'gruppen') {
      h += '<div class="grid g2e">' + comp.groups.map((gr, gi) => '<section class="card flat"><div class="fxh"><span>Gruppe ' + C.GL[gi] + '</span></div>' + U.table(comp, gi, { zones: zi.z, title: comp.natc ? 'Land' : 'Verein', slim: comp.groups.length > 8 }) + '</section>').join('') + '</div><div class="card" style="margin-top:14px;padding:0">' + U.legend(zi) + (comp.q ? '<div class="legend">Es qualifizieren sich ' + comp.q + ' Teams: zuerst die Gruppensieger, dann die besten Zweiten.</div>' : '') + '</div>';
    } else if (tab === 'ko') h += U.ko(comp);
    else if (tab === 'spiele') {
      const all = fxOf(comp, f => f.kr == null), max = all.reduce((m, f) => Math.max(m, f.r || 0), 0);
      if (!max) { const days = {}; all.forEach(f => (days[f.d] || (days[f.d] = [])).push(f)); h += Object.keys(days).sort((a, b) => a - b).map(d => '<section class="card flat mb"><div class="fxh"><span>' + D.fmt(+d) + '</span></div>' + days[d].map(f => U.fx(f)).join('') + '</section>').join('') || '<div class="empty">Keine Spiele.</div>'; }
      else {
        const und = all.filter(f => !f.done); let rd = +arg || (und.length ? und.reduce((m, f) => Math.min(m, f.r), 1e9) : max); rd = Math.max(1, Math.min(max, rd)); const list = all.filter(f => f.r === rd).sort((a, b) => (a.g || 0) - (b.g || 0));
        h += '<section class="card flat"><div class="rdnav"><button class="btn sm" data-go="comp/' + id + '/spiele/' + Math.max(1, rd - 1) + '"' + (rd <= 1 ? ' disabled' : '') + '>‹ zurück</button><b>' + rd + '. Spieltag <span class="mut small">· ' + (list[0] ? D.fmt(list[0].d) : '') + '</span></b><button class="btn sm" data-go="comp/' + id + '/spiele/' + Math.min(max, rd + 1) + '"' + (rd >= max ? ' disabled' : '') + '>weiter ›</button></div>' + list.map(f => U.fx(f)).join('') + '</section>';
      }
    } else if (tab === 'torjaeger') {
      const sc = scorers(comp, 25), as = scorers(comp, 12, 'as'), tm = p => comp.natc ? U.flag(p.nat) + ' ' + esc(FS.country(p.nat).n) : (p.cl ? U.team(p.cl, 18) : '–');
      h += sc.length ? '<div class="grid g2"><section class="card flat"><table><thead><tr><th class="c">#</th><th>Spieler</th><th>' + (comp.natc ? 'Land' : 'Verein') + '</th><th class="n">Tore</th></tr></thead><tbody>' + sc.map((x, i) => '<tr><td class="c mut">' + (i + 1) + '</td><td>' + U.pl(x[0], comp.natc) + '</td><td>' + tm(x[0]) + '</td><td class="n pts b">' + x[1] + '</td></tr>').join('') + '</tbody></table></section><section class="card flat"><div class="fxh"><span>Vorlagen</span></div><table><tbody>' + as.map(x => '<tr><td>' + U.pl(x[0]) + '</td><td class="n b">' + x[1] + '</td></tr>').join('') + '</tbody></table></section></div>' : '<div class="empty">Noch keine Tore.</div>';
    } else if (tab === 'historie') h += U.histTable(comp.key);
    return h;
  };

  // ---------- Verein ----------
  const hexrgb = h => { const n = parseInt(h, 16); return (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255); };
  U.squadTable = function (list, o) {
    o = o || {};
    return '<table><thead><tr><th>Pos</th><th>Spieler</th>' + (o.club ? '<th>Verein</th>' : '') + '<th class="n">Alter</th><th class="c">Stärke</th><th class="c">Talent</th><th class="n">Sp</th><th class="n">Tore</th><th class="n">Vorl</th><th class="n">Note</th><th class="n">Marktwert</th>' + (o.nat ? '<th class="n">Länderspiele</th>' : '<th class="n">Vertrag</th>') + '</tr></thead><tbody>' + list.map(p => { const a = U.age(p), inj = p.inj > S.day, st = o.club ? p.s : FS.cs(p); return '<tr><td class="mut">' + FS.POS[p.pos] + '</td><td>' + '<span class="plc">' + U.face(p, 26) + U.pl(p, o.nat) + '</span>' + (inj ? ' <span class="pill r" title="verletzt bis ' + D.full(p.inj) + '">✚ ' + Math.ceil((p.inj - S.day) / 7) + ' Wo.</span>' : '') + (p.loan && !o.nat ? ' <span class="pill" title="ausgeliehen">Leihe</span>' : '') + (p.want && !o.nat ? ' <span class="pill r" title="will den Verein verlassen">will weg</span>' : '') + '</td>' + (o.club ? '<td>' + (p.cl && S.clubs[p.cl] ? U.team(p.cl, 18) : '<span class="mut">ohne Verein</span>') + '</td>' : '') + '<td class="n">' + a + '</td><td class="c">' + U.rt(p.r) + U.delta(p.d) + '</td><td class="c">' + (a <= 25 && p.pot > p.r ? '<span class="pill g">bis ' + p.pot + '</span>' : '<span class="dim">–</span>') + '</td><td class="n">' + st[0] + '</td><td class="n">' + st[1] + '</td><td class="n">' + st[2] + '</td><td class="n">' + (st[4] ? U.note(st[3] / st[4]) : '–') + '</td><td class="n nw">' + FS.money(FS.val(p)) + '</td>' + (o.nat ? '<td class="n">' + p.i[0] + ' <span class="mut">(' + p.i[1] + ')</span></td>' : '<td class="n mut">' + (p.cl ? p.con : '–') + '</td>') + '</tr>'; }).join('') + '</tbody></table>';
  };
  const trophies = tr => { const m = {}; (tr || []).forEach(t => (m[t[0]] || (m[t[0]] = [])).push(t[1])); return Object.keys(m).sort((a, b) => m[b].length - m[a].length).map(k => '<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><b>' + m[k].length + '×</b> ' + esc(U.cname(k)) + '</span><span class="mut small">' + m[k].slice(-8).join(', ') + '</span></div>').join('') || '<div class="mut">Noch keine Titel in dieser Welt.</div>'; };
  U.trophies = trophies;
  U.pages.club = function (id, tab) {
    id = +id; const c = S.clubs[id]; if (!c) return '<div class="empty">Verein nicht gefunden.</div>'; tab = tab || 'kader';
    const lc = S.comps[c.lg], sq = c.sq.map(i => S.pl[i]).filter(Boolean).sort((a, b) => a.pos - b.pos || b.r - a.r), val = sq.reduce((a, p) => a + FS.val(p), 0), avgAge = sq.length ? sq.reduce((a, p) => a + U.age(p), 0) / sq.length : 0;
    let h = '<div class="hero" style="--hc:' + hexrgb(c.col[0] === '111111' || c.col[0] === '000000' ? c.col[1] : c.col[0]) + '">' + U.crest(id, 84) + '<div style="flex:1;min-width:220px"><h1>' + esc(c.n) + '</h1><div class="meta"><span>' + U.flag(c.c) + ' ' + (lc ? '<b class="lk" data-go="comp/' + lc.id + '">' + esc(lc.n) + '</b> · ' + C.pos(lc, id) + '. Platz' : esc(FS.country(c.c).n)) + '</span>' + (c.sta ? '<span>Stadion: <b>' + esc(c.sta) + '</b>' + (c.cap ? ' (' + c.cap.toLocaleString('de-DE') + ')' : '') + '</span>' : '') + '<span>Trainer: <b>' + esc(c.coach ? c.coach.n : '–') + '</b></span>' + (c.fnd ? '<span>gegründet <b>' + c.fnd + '</b></span>' : '') + '<span>Form: ' + (c.fl ? U.form(c.fl) : '–') + '</span></div></div><button class="btn ' + (S.fav === id ? 'gold' : '') + '" data-act="fav" data-id="' + id + '">' + (S.fav === id ? '★ Mein Verein' : '☆ Zu meinem Verein machen') + '</button></div>';
    h += '<div class="kpis mb"><div class="kpi"><b>' + Math.round(c.lvl) + '</b><span>Spielstärke</span></div><div class="kpi"><b>' + Math.round(c.rep) + '</b><span>Ansehen</span></div><div class="kpi"><b>' + FS.money(Math.max(0, c.bud)) + '</b><span>Transferbudget</span></div><div class="kpi"><b>' + FS.money(val) + '</b><span>Kaderwert</span></div><div class="kpi"><b>' + avgAge.toFixed(1).replace('.', ',') + '</b><span>Ø Alter · ' + sq.length + ' Spieler</span></div><div class="kpi"><b>' + Math.round(c.yth) + '</b><span>Nachwuchsarbeit</span></div><div class="kpi"><b>' + (c.tr || []).length + '</b><span>Titel</span></div></div>';
    h += U.tabs('club/' + id, [['', 'Kader'], ['spiele', 'Spiele'], ['transfers', 'Transfers'], ['geschichte', 'Geschichte'], ['eingreifen', 'Eingreifen']], tab === 'kader' ? '' : tab);
    if (tab === 'kader') h += '<section class="card flat" style="overflow-x:auto">' + U.squadTable(sq) + '</section>';
    else if (tab === 'spiele') { const fx = U.teamFx(id); h += '<section class="card flat">' + (fx.length ? fx.map(f => '<div class="fxh" style="background:none;border:0;padding:6px 12px 0;font-size:11px;cursor:default"><span>' + esc((S.comps[f.c] || {}).n || '') + '</span></div>' + U.fx(f)).join('') : '<div class="empty">Keine Spiele in dieser Saison.</div>') + '</section>'; }
    else if (tab === 'transfers') {
      const inn = S.tm.filter(t => t[4] === id).reverse(), out = S.tm.filter(t => t[3] === id).reverse(), row = (t, other) => '<tr><td class="mut small">' + D.full(t[0]) + '</td><td>' + (S.pl[t[1]] ? U.pl(S.pl[t[1]]) : esc(t[2])) + '</td><td>' + (other ? U.team(other, 18) : '<span class="mut">ohne Verein</span>') + '</td><td class="n nw">' + (t[8] === 'L' ? 'Leihe' : t[5] ? FS.money(t[5]) : 'ablösefrei') + '</td></tr>';
      h += '<div class="grid g2e"><section class="card flat"><div class="fxh"><span>Zugänge</span></div><table><tbody>' + (inn.map(t => row(t, t[3])).join('') || '<tr><td class="empty">Keine Zugänge.</td></tr>') + '</tbody></table></section><section class="card flat"><div class="fxh"><span>Abgänge</span></div><table><tbody>' + (out.map(t => row(t, t[4])).join('') || '<tr><td class="empty">Keine Abgänge.</td></tr>') + '</tbody></table></section></div>';
    } else if (tab === 'geschichte') {
      h += '<div class="grid g2"><section class="card flat"><table><thead><tr><th>Saison</th><th>Liga</th><th class="n">Platz</th><th>Pokal</th><th>Europa</th></tr></thead><tbody>' + (c.hist.slice().reverse().map(x => '<tr><td class="b">' + FS.seasonName(x[0]) + '</td><td>' + esc((W.L[x[1]] || {}).n || '') + '</td><td class="n b">' + x[2] + '.</td><td class="mut">' + esc(x[3] || '–') + '</td><td class="mut">' + esc((x[4] || '–').replace('UCL', 'Champions League').replace('UEL', 'Europa League').replace('UECL', 'Conference League')) + '</td></tr>').join('') || '<tr><td class="empty" colspan="5">Die erste Saison läuft noch.</td></tr>') + '</tbody></table></section>' + U.card('Titel', trophies(c.tr)) + '</div>';
    } else if (tab === 'eingreifen') {
      h += U.card('Eingreifen', '<p class="mut" style="margin-top:0">Hier bestimmst du selbst: Geld und Ansehen des Vereins ändern. Spieler holst du über die Spielerseite („Eingreifen“).</p><div class="row wrap"><label class="field">Transferbudget (Mio. €)<input id="edBud" type="number" value="' + Math.round(c.bud) + '" style="width:150px"></label><label class="field">Ansehen (40–97)<input id="edRep" type="number" min="40" max="97" value="' + Math.round(c.rep) + '" style="width:120px"></label><label class="field">Nachwuchsarbeit (30–95)<input id="edYth" type="number" min="30" max="95" value="' + Math.round(c.yth) + '" style="width:120px"></label><button class="btn" data-act="clubedit" data-id="' + id + '" style="align-self:flex-end">Übernehmen</button></div>');
      h += U.card('Verein umbauen', '<p class="mut" style="margin-top:0">So machst du aus diesem Verein deinen eigenen: neuer Name, neue Farben, neues Stadion.</p><div class="row wrap"><label class="field">Name<input id="edName" value="' + esc(c.n) + '" maxlength="40" style="width:240px"></label><label class="field">Kürzel (3 Buchstaben)<input id="edSn" value="' + esc(c.sn) + '" maxlength="3" style="width:90px"></label><label class="field">Farbe 1<input id="edC1" type="color" value="#' + c.col[0] + '"></label><label class="field">Farbe 2<input id="edC2" type="color" value="#' + c.col[1] + '"></label><label class="field">Stadion<input id="edSta" value="' + esc(c.sta || '') + '" maxlength="50" style="width:240px"></label><button class="btn" data-act="clubname" data-id="' + id + '" style="align-self:flex-end">Übernehmen</button></div><div class="row wrap mt"><label class="field">Trainer<input id="edCoach" value="' + esc(c.coach ? c.coach.n : '') + '" maxlength="40" style="width:240px"></label><label class="field">Trainer-Stärke (45–95)<input id="edCoachR" type="number" min="45" max="95" value="' + (c.coach ? Math.round(c.coach.r) : 70) + '" style="width:120px"></label><button class="btn" data-act="coachset" data-id="' + id + '" style="align-self:flex-end">Trainer einsetzen</button><button class="btn" data-act="coachfire" data-id="' + id + '" style="align-self:flex-end">Trainer entlassen</button></div>');
      h += U.card('Eigenen Spieler erschaffen', '<p class="mut" style="margin-top:0">Der neue Spieler kommt sofort in den Kader dieses Vereins.</p><div class="row wrap"><label class="field">Name<input id="npN" maxlength="40" placeholder="z. B. Max Mustermann" style="width:220px"></label><label class="field">Land<select id="npNat" class="sel">' + W.list.slice().sort((x, y) => W.C[x].n.localeCompare(W.C[y].n, 'de')).map(k => '<option value="' + k + '"' + (k === c.c ? ' selected' : '') + '>' + esc(W.C[k].n) + '</option>').join('') + '</select></label><label class="field">Position<select id="npPos" class="sel">' + FS.POSN.map((n, i) => '<option value="' + i + '"' + (i === 3 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><label class="field">Alter<input id="npAge" type="number" min="15" max="40" value="18" style="width:90px"></label><label class="field">Stärke<input id="npR" type="number" min="40" max="99" value="75" style="width:90px"></label><label class="field">Talent<input id="npPot" type="number" min="40" max="99" value="92" style="width:90px"></label><button class="btn primary" data-act="newplayer" data-id="' + id + '" style="align-self:flex-end">Spieler erschaffen</button></div>');
    }
    return h;
  };
  // Wettbewerb selbst durchspielen
  const after = (n, msg) => { FS.Store.save(); U.render(true); if (msg) U.toast(msg); };
  U.acts.simfx = el => { if (U.busy) return; const id = +el.dataset.id; try { FS.Sim.playFx(id); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(); U.live(id); };
  U.acts.setres = el => {
    if (U.busy) return; const id = +el.dataset.id, num = k => FS.clamp(Math.round(+document.getElementById(k).value || 0), 0, 20), w = document.getElementById('frW');
    try { FS.Sim.playFx(id, { h: num('frH'), a: num('frA'), w: w ? w.value : 'h' }); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(); U.match(id);
  };
  U.acts.simcountry = el => {
    if (U.busy) return; const k = el.dataset.id, left = FS.Sim.countryComps(k).reduce((n, c) => n + FS.Sim.open(c).length, 0);
    const GN = { '@uefa': 'Europapokal', '@nat': 'Nationalteams', '@welt': 'Welt' }, nm = GN[k] || W.C[k].n;
    if (!confirm('Alle Wettbewerbe (' + nm + ') für diese Saison jetzt komplett durchspielen (' + left + ' Spiele)? Das lässt sich nicht zurücknehmen.')) return;
    let n = 0; try { n = FS.Sim.country(k); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(n, nm + ': ' + n + ' Spiele gespielt.');
  };
  U.acts.siminst = el => { if (U.busy) return; const id = +el.dataset.id; try { FS.Sim.playFx(id); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(); U.match(id); };
  U.acts.simroundlive = el => {
    if (U.busy) return; const comp = S.comps[el.dataset.id]; if (!comp) return; const ids = FS.Sim.roundSet(comp).map(f => f.id); if (!ids.length) return;
    const pre = comp.k === 'L' || comp.k === 'S' ? C.table(comp).map(r => Object.assign({}, r)) : null;
    try { FS.Sim.round(comp); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(); U.conf(comp.id, ids, pre);
  };
  // Auslosung selbst ändern: zwei Teams tauschen
  U.drawCard = function (comp) {
    const sw = FS.Sim.swappable(comp); if (!sw) return '';
    const lab = t => { if (sw.kind === 'grp') { const gi = comp.groups.findIndex(g => g.indexOf(t) >= 0); return 'Gruppe ' + C.GL[gi] + ': ' + FS.tn(t); } const tie = comp.ko.rounds[comp.ko.cur].ties.filter(x => x.a === t || x.b === t)[0]; return FS.tn(t) + ' (gegen ' + FS.tn(tie.a === t ? tie.b : tie.a) + ')'; };
    const list = sw.kind === 'grp' ? sw.teams : sw.teams.slice().sort((a, b) => FS.tn(a).localeCompare(FS.tn(b), 'de')), opts = sel => list.map((t, i) => '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + esc(lab(t)) + '</option>').join('');
    return '<details class="card drawc"><summary><b>Auslosung selbst ändern</b> <span class="mut small">' + (sw.kind === 'grp' ? 'Gruppen – möglich bis zum ersten Spiel' : esc(sw.n) + ' – möglich für Paarungen ohne gespieltes Spiel') + '</span></summary><p class="mut small">Wähle zwei Mannschaften. Sie tauschen ihre Plätze ' + (sw.kind === 'grp' ? 'in den Gruppen' : 'in den Paarungen') + '. Das kannst du beliebig oft machen.</p><div class="row wrap"><select id="swA" class="sel">' + opts(0) + '</select><span class="mut">⇄</span><select id="swB" class="sel">' + opts(Math.min(list.length - 1, sw.kind === 'grp' ? comp.groups[0].length : 2)) + '</select><button class="btn" data-act="swapdraw" data-id="' + esc(comp.id) + '">Tauschen</button></div></details>';
  };
  U.acts.swapdraw = el => {
    const comp = S.comps[el.dataset.id], sw = comp && FS.Sim.swappable(comp); if (!sw) return; const list = sw.kind === 'grp' ? sw.teams : sw.teams.slice().sort((a, b) => FS.tn(a).localeCompare(FS.tn(b), 'de'));
    const a = list[+document.getElementById('swA').value], b = list[+document.getElementById('swB').value];
    if (!FS.Sim.swap(comp, a, b)) { U.toast(sw.kind === 'grp' ? 'Die beiden sind schon in derselben Gruppe.' : 'Die beiden spielen schon gegeneinander.'); return; }
    FS.Store.save(); U.render(true); const d = document.querySelector('details.drawc'); if (d) d.open = true; U.toast(FS.tn(a) + ' und ' + FS.tn(b) + ' haben getauscht.');
  };
  U.acts.simone = el => { if (U.busy) return; const comp = S.comps[el.dataset.id], f = comp && FS.Sim.open(comp)[0]; if (!f) return; try { FS.Sim.playFx(f.id); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(); U.live(f.id); };
  U.acts.simround = el => { if (U.busy) return; const comp = S.comps[el.dataset.id]; if (!comp) return; let n = 0; try { n = FS.Sim.round(comp); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; } after(n, n + (n === 1 ? ' Spiel' : ' Spiele') + ' gespielt.'); };
  U.acts.simcomp = el => {
    if (U.busy) return; const comp = S.comps[el.dataset.id]; if (!comp) return; const left = FS.Sim.open(comp).length;
    if (!confirm('„' + comp.n + '“ jetzt komplett bis zum Sieger durchspielen? Das lässt sich nicht zurücknehmen.')) return;
    let n = 0; try { n = FS.Sim.comp(comp); } catch (e) { console.error(e); U.toast('Fehler: ' + e.message); return; }
    FS.Store.save(); U.go('comp/' + comp.id + (comp.ko ? '/ko' : '')); U.render(true); U.toast(n + ' Spiele gespielt' + (comp.st && comp.w != null ? ' · Sieger: ' + FS.tn(comp.w) : '') + '.');
  };
  U.acts.fav = el => { const id = +el.dataset.id; S.fav = S.fav === id ? null : id; FS.Store.save(); U.render(true); };
  const val = k => { const e = document.getElementById(k); return e ? String(e.value).trim() : ''; };
  U.acts.clubname = el => { const c = S.clubs[+el.dataset.id], n = val('edName'), sn = val('edSn').toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g, ''); if (n.length < 2) { U.toast('Bitte einen Namen eintragen.'); return; } c.n = n; if (sn.length >= 2) c.sn = sn.slice(0, 3); const hex = k => { const v = val(k).replace('#', ''); return /^[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : null; }; c.col = [hex('edC1') || c.col[0], hex('edC2') || c.col[1]]; if (val('edSta')) c.sta = val('edSta'); FS.Store.save(); U.toast('Gespeichert.'); U.render(true); };
  U.acts.coachset = el => { const c = S.clubs[+el.dataset.id], n = val('edCoach'); if (n.length < 2) { U.toast('Bitte einen Namen eintragen.'); return; } const neu = !c.coach || c.coach.n !== n; c.coach = { n: n, r: FS.clamp(Math.round(+val('edCoachR') || 70), 45, 95), y: neu ? S.year : c.coach.y, mid: S.year }; if (neu) FS.news('coach', c.n + ' hat einen neuen Trainer: ' + n + '.', 'club/' + c.id); FS.Store.save(); U.toast('Gespeichert.'); U.render(true); };
  U.acts.coachfire = el => { const c = S.clubs[+el.dataset.id], old = c.coach; if (!confirm('Trainer ' + (old ? old.n : '') + ' wirklich entlassen?')) return; c.coach = FS.Gen.coach(c.lvl, c.c); c.coach.mid = S.year; FS.news('coach', c.n + ' entlässt Trainer ' + (old ? old.n : '') + '. Neuer Trainer: ' + c.coach.n + '.', 'club/' + c.id, c.id === S.fav ? 1 : 0); FS.Store.save(); U.toast('Neuer Trainer: ' + c.coach.n); U.render(true); };
  U.acts.newplayer = el => { const c = S.clubs[+el.dataset.id], n = val('npN'); if (n.length < 2) { U.toast('Bitte einen Namen eintragen.'); return; } const r = FS.clamp(Math.round(+val('npR') || 70), 40, 99), p = FS.Gen.player({ n: n, nat: val('npNat'), pos: +val('npPos') || 0, age: FS.clamp(Math.round(+val('npAge') || 18), 15, 40), r: r, pot: FS.clamp(Math.round(+val('npPot') || r), r, 99), cl: c.id, con: S.year + 4 }); p.own = 1; FS.news('tr', c.n + ' stellt einen neuen Spieler vor: ' + p.n + '.', 'player/' + p.id, c.id === S.fav ? 1 : 0); FS.Season.refresh(); FS.Store.save(); U.go('player/' + p.id); };
  U.acts.clubedit = el => { const c = S.clubs[+el.dataset.id], v = id => +document.getElementById(id).value; c.bud = Math.max(0, v('edBud') || 0); c.rep = FS.clamp(v('edRep') || c.rep, 40, 97); c.yth = FS.clamp(v('edYth') || c.yth, 30, 95); FS.Store.save(); U.toast('Gespeichert.'); U.render(true); };
})(window);
