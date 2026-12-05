/* Fußball-Welt-Simulator – Oberfläche: Bausteine, Navigation, Vorspulen, Suche, Spielfenster */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, W = FS.W, C = FS.Comp, M = FS.Match; let S = null; FS._subs.push(s => S = s);
  const U = FS.UI = { pages: {}, acts: {}, st: {} };
  const $ = id => document.getElementById(id);
  const esc = U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // ---------- Bausteine ----------
  const lum = h => { const n = parseInt(h, 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  // Wappenmuster: jede Mannschaft bekommt (fest nach ihrer Nummer) eines davon
  const CREST = ['<path d="M16 0h16v36H16z"/>', '<path d="M8.2 0h5.2v36H8.2zM18.6 0h5.2v36h-5.2z"/>', '<path d="M0 8h32v5.5H0zM0 19h32v5.5H0z"/>', '<path d="M-2 22 22-2h9L-2 31z"/>', '<path d="M3 12l13 9 13-9v8l-13 9-13-9z"/>', '<path d="M0 0h32v11.5H0z"/>', '<path d="M16 0h16v17H16zM0 17h16v19H0z"/>', '<path d="M12.5 0h7v36h-7zM0 11h32v7H0z"/>'];
  // Spielerbild: echtes Foto (echte Spieler), gemaltes Gesicht (erfundene Spieler) oder Anfangsbuchstaben
  const MED = 'ESP ITA GRE TUR CRO SRB ALB BIH MKD MNE KVX ISR BUL ROU ARM AZE GEO CYP MLT AND GIB SMR', MIX = 'FRA ENG NED BEL POR GER SUI', NAF = 'MAR ALG TUN EGY LBY MTN SDN', EAS = 'JPN KOR CHN PRK HKG VIE THA MAS SGP PHI IDN', CAR = 'JAM HAI CUW SUR TRI', NAM = 'USA CAN';
  const look = p => { const k = W.C[p.nat] || {}, h = FS.hash(p.n + '/' + p.by) % 100, c = p.nat, mix = a => { let s = 0; for (let i = 0; i < a.length; i += 2) { s += a[i + 1]; if (h < s) return a[i]; } return a[0]; }, has = l => l.indexOf(c) >= 0;
    if (k.cf === 'UEFA') return has(MED) ? mix(['m', 82, 'n', 10, 'a', 8]) : has(MIX) ? mix(['n', 52, 'a', 30, 'r', 10, 'm', 8]) : mix(['n', 82, 'm', 8, 'a', 10]);
    if (k.cf === 'CONMEBOL') return c === 'ARG' || c === 'URU' || c === 'CHI' ? mix(['m', 55, 'l', 40, 'a', 5]) : c === 'BRA' || c === 'COL' || c === 'ECU' ? mix(['l', 45, 'a', 40, 'm', 15]) : mix(['l', 75, 'm', 15, 'a', 10]);
    if (k.cf === 'CONCACAF') return has(NAM) ? mix(['n', 45, 'a', 35, 'l', 20]) : has(CAR) ? mix(['a', 90, 'l', 10]) : mix(['l', 80, 'a', 20]);
    if (k.cf === 'CAF') return has(NAF) ? mix(['r', 85, 'a', 15]) : 'a';
    if (k.cf === 'AFC') return has(EAS) ? 'e' : c === 'AUS' ? mix(['n', 70, 'm', 15, 'a', 15]) : 'r';
    return c === 'NZL' ? mix(['n', 75, 'l', 25]) : 'l'; };
  U.faceSrc = function (p) {
    const k = p.n + '|' + p.by, ph = FS.PHOTOS && FS.PHOTOS[k]; if (ph) return 'img/players/' + ph + '.jpg';
    if (!U._real) { U._real = {}; (FS.DB.players || []).forEach(a => { U._real[a[1] + '|' + a[4]] = 1; }); }
    if (U._real[k] && !p.own) return ''; // echter Spieler ohne freies Foto: kein erfundenes Gesicht
    const g = look(p), n = FS.FACES && FS.FACES[g]; return n ? 'img/faces/' + g + (1 + FS.hash(p.n + '#' + p.by) % n) + '.jpg' : '';
  };
  U.face = function (p, size) {
    size = size || 28; const src = U.faceSrc(p), c = p.cl && S.clubs[p.cl], col = c ? c.col[0] : '2a332e', ini = p.n.split(' ').filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase();
    const fb = '<span class="face ini" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px;background:#' + col + ';color:#' + (lum(col) > 0.6 ? '111' : 'fff') + '">' + esc(ini) + '</span>';
    return src ? '<img loading="lazy" decoding="async" class="face" src="' + src + '" width="' + size + '" height="' + size + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : fb;
  };
  U.crest = function (id, size) {
    size = size || 20;
    if (FS.isNat(id)) return U.flag(id, size >= 60 ? 'xl' : size >= 34 ? 'lg' : '');
    let a = '56635c', b = '8b9b92', t = '';
    if (typeof id === 'number' && S.clubs[id]) {
      const c = S.clubs[id]; a = c.col[0]; b = c.col[1]; t = c.sn;
      // echtes Wappen – aber nur, solange der Verein noch so heißt wie in Wirklichkeit (umgebaute Vereine bekommen das gemalte Schild)
      if (FS.LOGOS && FS.LOGOS[id]) { if (!U._cn) { U._cn = {}; (FS.DB.clubs || []).forEach(x => { U._cn[x[0]] = x[1]; }); } if (U._cn[id] === c.n) return '<img loading="lazy" decoding="async" class="crest logo" src="img/logos/' + id + '.png" width="' + size + '" height="' + Math.round(size * 1.12) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'; }
    }
    const tc = lum(a) > 0.6 ? '111' : 'fff';
    return '<svg class="crest" width="' + size + '" height="' + Math.round(size * 1.12) + '" viewBox="0 0 32 36" aria-hidden="true"><path d="M3 2h26v16c0 9-7 13-13 16C10 31 3 27 3 18z" fill="#' + a + '"/><g clip-path="url(#shc)" fill="#' + b + '" opacity=".94">' + CREST[typeof id === 'number' ? (id * 7 + 3) % CREST.length : 0] + '</g><path d="M3 2h26v16c0 9-7 13-13 16C10 31 3 27 3 18z" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>' + (size >= 40 ? '<rect x="5" y="10" width="22" height="11" rx="2" fill="#' + a + '"/><text x="16" y="18.6" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="9.5" fill="#' + tc + '">' + esc(t) + '</text>' : '') + '</svg>';
  };
  U.flag = (code, cls) => { const k = W.C[code]; return k ? '<img loading="lazy" decoding="async" class="flag ' + (cls || '') + '" src="img/flags/' + k.iso + '.png" alt="' + esc(k.n) + '" title="' + esc(k.n) + '" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="flag ' + (cls || '') + '" style="display:inline-block;background:#2a332e"></span>'; };
  U.link = id => typeof id === 'number' ? 'club/' + id : FS.isNat(id) ? 'nat/' + id : '';
  U.team = (id, size, short) => { const T = FS.T(id), l = U.link(id); return '<span class="tm"' + (l ? ' data-go="' + l + '"' : '') + '>' + U.crest(id, size || 20) + '<span class="nm">' + esc(short ? T.n : T.n) + '</span></span>'; };
  U.rt = (r, cls) => '<span class="rt ' + (r >= 85 ? 'a' : r >= 78 ? 'b' : r >= 70 ? 'c' : r >= 62 ? 'd' : r >= 54 ? 'e' : '') + (cls ? ' ' + cls : '') + '">' + Math.round(r) + '</span>';
  U.pl = (p, noflag) => p ? '<span class="tm" data-go="player/' + p.id + '">' + (noflag ? '' : U.flag(p.nat)) + '<span class="nm">' + esc(p.n) + '</span></span>' : '–';
  U.pname = id => { const p = S.pl[id]; return p ? '<span class="lk" data-go="player/' + p.id + '">' + esc(p.n) + '</span>' : '<span class="mut">Spieler</span>'; };
  U.note = v => v ? (v / 10).toFixed(1).replace('.', ',') : '–';
  U.form = s => '<span class="form">' + (s || '').split('').map(x => '<i class="' + x + '">' + x + '</i>').join('') + '</span>';
  U.card = (title, body, cls, extra) => '<section class="card ' + (cls || '') + '">' + (title ? '<h3>' + title + (extra || '') + '</h3>' : '') + body + '</section>';
  U.tabs = (base, list, cur) => '<div class="tabs">' + list.map(t => '<button class="' + (t[0] === cur ? 'on' : '') + '" data-go="' + base + (t[0] ? '/' + t[0] : '') + '">' + t[1] + '</button>').join('') + '</div>';
  U.age = p => D.p(S.day).y - p.by;
  // Logo eines Wettbewerbs (Liga, Pokal, Turnier) – leer, wenn es keins gibt
  U.clogo = (c, size) => { const L = FS.CLOGOS || {}, k = !c ? '' : L[c.key] ? c.key : L[c.qkey] ? c.qkey : L[c.id] ? c.id : ''; return k ? '<img loading="lazy" decoding="async" class="clogo" src="img/comps/' + k + '.png" width="' + size + '" height="' + size + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : ''; };
  U.cname = id => { const c = S.comps[id]; return c ? c.n : (W.L[id] ? W.L[id].n : W.TITLES[id] || id); };
  U.delta = d => !d ? '' : d > 0 ? ' <span class="up small">▲' + d + '</span>' : ' <span class="down small">▼' + (-d) + '</span>';

  // Spielzeile
  U.fx = function (f, o) {
    o = o || {}; const done = f.done, hw = done && (f.w != null ? f.w === f.h : f.hg > f.ag), aw = done && (f.w != null ? f.w === f.a : f.ag > f.hg);
    return '<div class="fx" data-fx="' + f.id + '"><span class="d">' + (o.date ? D.short(f.d) : o.comp ? esc((S.comps[f.c] || {}).n || '').slice(0, 9) : D.short(f.d)) + '</span><span class="tm h ' + (hw ? 'w' : '') + '">' + U.crest(f.h, 20) + '<span class="nm">' + esc(FS.tn(f.h)) + '</span></span><span class="sc ' + (done ? '' : 'open') + '">' + (done ? f.hg + ':' + f.ag : '–:–') + '</span><span class="tm ' + (aw ? 'w' : '') + '">' + U.crest(f.a, 20) + '<span class="nm">' + esc(FS.tn(f.a)) + '</span></span>' + (done && (f.pk || f.et) ? '<span class="x">' + (f.pk ? 'i. E. ' + f.pk[0] + ':' + f.pk[1] : 'n. V.') + '</span>' : '') + '</div>';
  };
  // Tabelle mit Farbzonen
  U.table = function (comp, grp, o) {
    o = o || {}; const tb = C.table(comp, grp), z = o.zones || [], lim = o.limit ? U.window(tb, o.limit) : tb;
    return '<table class="tbl"><thead><tr><th class="c">#</th><th>' + (o.title || 'Verein') + '</th><th class="n">Sp</th>' + (o.slim ? '' : '<th class="n">S</th><th class="n">U</th><th class="n">N</th><th class="n">Tore</th>') + '<th class="n">Diff</th><th class="n">Pkt</th></tr></thead><tbody>' + lim.map(r => '<tr class="' + (z[r.pos - 1] ? 'z z-' + z[r.pos - 1] : '') + (r.t === S.fav ? ' me' : '') + '"><td>' + r.pos + '</td><td>' + U.team(r.t) + '</td><td class="n">' + r.p + '</td>' + (o.slim ? '' : '<td class="n">' + r.w + '</td><td class="n">' + r.d + '</td><td class="n">' + r.l + '</td><td class="n">' + r.gf + ':' + r.ga + '</td>') + '<td class="n">' + (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga) + '</td><td class="n pts">' + r.pts + '</td></tr>').join('') + '</tbody></table>';
  };
  U.window = (tb, n) => { const i = tb.findIndex(r => r.t === S.fav); if (i < 0 || i < n - 1) return tb.slice(0, n); const a = Math.min(Math.max(0, i - Math.floor(n / 2)), tb.length - n); return tb.slice(a, a + n); };
  const ZN = { cl: 'Champions League', el: 'Europa League', ecl: 'Conference League', up: 'Aufstieg', uppo: 'Aufstiegsspiele', relpo: 'Relegation', rel: 'Abstieg' };
  U.zones = function (comp) {
    const z = [], n = comp.teams.length, set = (a, b, v) => { for (let i = a; i <= b && i <= n; i++) if (i >= 1) z[i - 1] = v; }; let names = Object.assign({}, ZN);
    if (comp.k === 'S') { set(1, comp.direct || 8, 'cl'); set((comp.direct || 8) + 1, (comp.direct || 8) + (comp.po || 16), 'el'); names = { cl: 'direkt im Achtelfinale', el: 'Play-offs' }; }
    else if (comp.k === 'G') { if (comp.q) return { z: z, names: names }; set(1, comp.adv || 2, 'up'); if (comp.thirds) set((comp.adv || 2) + 1, (comp.adv || 2) + 1, 'uppo'); names = { up: 'weiter', uppo: 'weiter als einer der besten Dritten' }; if (comp.nlg) { names = { up: comp.nlg === 'A' ? 'Finalturnier' : 'Aufstieg', rel: 'Abstieg' }; if (comp.nlg !== 'D') set(n, n, 'rel'); } }
    else if (comp.lg) {
      const l = W.L[comp.id];
      if (l.tier === 1) {
        const i = FS.Euro.ranking().indexOf(l.c);
        if (i >= 0) { const a = W.UEFA.cl[i], b = W.UEFA.el[i], e = W.UEFA.ecl[i]; set(1, a, 'cl'); set(a + 1, a + b, 'el'); set(a + b + 1, a + b + e, 'ecl'); }
        else { const q = { BRA: 7, ARG: 6, MEX: 5, USA: 5, KSA: 4, JPN: 4 }[l.c]; if (q) { set(1, q, 'cl'); names.cl = { BRA: 'Copa Libertadores', ARG: 'Copa Libertadores', MEX: 'CONCACAF Champions Cup', USA: 'CONCACAF Champions Cup' }[l.c] || 'AFC Champions League'; } }
      }
      W.PYR.forEach(r => {
        if (r.hi === comp.id) { set(n - r.down + 1, n, 'rel'); if (r.rel) set(r.rel[0], r.rel[0], 'relpo'); }
        if (r.lo.indexOf(comp.id) >= 0) { set(1, r.up, 'up'); if (r.rel) set(r.rel[1], r.rel[1], 'uppo'); if (r.po) r.po.forEach(p => set(p, p, 'uppo')); if (r.poAll) set(2, 3, 'uppo'); }
      });
    }
    return { z: z, names: names };
  };
  U.legend = zi => { const used = {}; zi.z.forEach(v => { if (v) used[v] = 1; }); const k = Object.keys(ZN).filter(x => used[x]); return k.length ? '<div class="legend">' + k.map(x => '<span class="z-' + x + '"><i></i>' + (zi.names[x] || ZN[x]) + '</span>').join('') + '</div>' : ''; };
  // sortierbare Tabellen: U.sortable(id, spalten, zeilen)
  U.prio = function (c) {
    if (!c) return 0; if (c.friendly) return 5; if (c.natc) return c.big ? 100 : c.key && !c.nlg ? 86 : c.nlg === 'A' ? 62 : c.qkey ? 58 : 30;
    if (c.cwc) return 97; if (c.key === 'UCL') return 95; if (c.key === 'UEL') return 80; if (c.key === 'UECL') return 76; if (c.key === 'USC') return 78;
    const top = W.TOP5.indexOf(c.c); if (c.lg) return c.tier === 1 ? (top >= 0 ? 92 - top : c.det ? 50 : 40) : c.tier === 2 ? (c.c === 'GER' ? 66 : 56 - top) : 20;
    if (c.cup) return 70 - (top >= 0 ? top : 9); if (c.pof) return 68; if (c.wc) return 45; return 30;
  };

  // ---------- Navigation ----------
  const NAV = [['', '', 'Übersicht'], ['career', '', 'Karriere'], ['comps', '', 'Wettbewerbe'], ['nats', '', 'Nationalteams'], ['players', '', 'Spieler'], ['transfers', '⇄', 'Transfers'], ['history', '', 'Geschichte'], ['settings', '', 'Einstellungen']];
  U.route = () => { const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); return h.split('/'); };
  U.go = p => { if (location.hash === '#/' + p) U.render(); else location.hash = '#/' + p; };
  U.nav = function () {
    const r = U.route()[0] || '', sec = { comp: 'comps', club: 'comps', nat: 'nats', player: 'players' }[r] || r;
    let h = NAV.map(n => '<button class="' + (n[0] === sec ? 'on' : '') + '" data-go="' + n[0] + '"><i>' + n[1] + '</i>' + n[2] + '</button>').join('');
    if (S) {
      h += '<div class="sep"></div><div class="cap">Schnellzugriff</div>';
      if (S.fav && S.clubs[S.fav]) h += '<div class="fav" data-go="club/' + S.fav + '">' + U.crest(S.fav, 26) + '<div><div class="b">' + esc(S.clubs[S.fav].n) + '</div><div class="mut small">Mein Verein</div></div></div>';
      ['GER1', 'UCL', 'ENG1', 'ESP1', 'ITA1', 'FRA1'].forEach(k => { if (S.comps[k]) h += '<button data-go="comp/' + k + '" style="font-size:13px;padding:6px 11px"><i>›</i>' + esc(S.comps[k].n) + '</button>'; });
      const t = Object.values(S.comps).filter(c => c.natc && c.key && !c.nlg && !c.st)[0]; if (t) h += '<button data-go="comp/' + t.id + '" style="font-size:13px;padding:6px 11px"><i>›</i>' + esc(t.n) + '</button>';
    }
    $('nav').innerHTML = h;
  };
  U.render = function (keepScroll) {
    const r = U.route(), view = $('view');
    if (!S) { view.innerHTML = U.pages.start(); $('ctrl').style.visibility = 'hidden'; U.nav(); $('hdrDate').textContent = 'Simulation der Fußballwelt'; return; }
    $('ctrl').style.visibility = '';
    const page = U.pages[r[0] || 'home'] || U.pages.home; let html;
    try { html = page.apply(null, r.slice(1)); } catch (e) { console.error(e); html = '<div class="card empty">Diese Seite konnte nicht angezeigt werden.<br><span class="small">' + esc(e.message) + '</span></div>'; }
    view.innerHTML = html; U.nav();
    $('hdrDate').textContent = D.fmt(S.day) + ' · Saison ' + FS.seasonName(S.year);
    if (!keepScroll) window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', () => U.render());
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (a) { const f = U.acts[a.dataset.act]; if (f) { f(a, e); return; } }
    const fx = e.target.closest('[data-fx]'); if (fx && !e.target.closest('[data-go]')) { U.match(+fx.dataset.fx); return; }
    const go = e.target.closest('[data-go]'); if (go) { U.closeModal(); U.go(go.dataset.go); return; }
    if (!e.target.closest('.search')) $('gqR').hidden = true;
  });
  document.addEventListener('change', e => { const a = e.target.closest('[data-chg]'); if (a) { const f = U.acts[a.dataset.chg]; if (f) f(a, e); } });

  // ---------- Fenster und Meldungen ----------
  U.modal = html => { $('modalBody').innerHTML = html; $('modal').hidden = false; };
  U.closeModal = () => { $('modal').hidden = true; };
  $('modalX').onclick = () => U.closeModal(); /* immer die aktuelle Funktion: das Live-Spiel haengt hier seinen Stopp an */ $('modal').addEventListener('click', e => { if (e.target.id === 'modal') U.closeModal(); });
  U.toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };

  U.match = function (fid) {
    const f = S.fx[fid]; if (!f) return; const comp = S.comps[f.c] || {};
    const rd = f.kr != null && comp.ko ? comp.ko.rounds[f.kr].n + (f.leg === 2 ? ' · Rückspiel' : comp.ko.rounds[f.kr].legs === 2 ? ' · Hinspiel' : '') : f.g != null ? 'Gruppe ' + C.GL[f.g] + ' · ' + f.r + '. Spieltag' : f.r ? f.r + '. Spieltag' : '';
    let h = '<div class="center mut small" data-go="comp/' + esc(comp.id || '') + '" style="cursor:pointer">' + esc(comp.n || '') + (rd ? ' · ' + esc(rd) : '') + ' · ' + D.fmt(f.d) + (f.n ? ' · neutraler Platz' : '') + '</div>';
    h += '<div class="mscore"><div>' + U.crest(f.h, 64) + '<div class="tn" data-go="' + U.link(f.h) + '">' + esc(FS.tn(f.h)) + '</div></div><div><div class="big">' + (f.done ? f.hg + ' : ' + f.ag : '– : –') + '</div>' + (f.done && f.pk ? '<div class="mut">Elfmeterschießen ' + f.pk[0] + ':' + f.pk[1] + '</div>' : f.done && f.et ? '<div class="mut">nach Verlängerung</div>' : '') + (f.agg && f.done ? '<div class="mut small">Hinspiel ' + f.agg[0] + ':' + f.agg[1] + '</div>' : '') + '</div><div>' + U.crest(f.a, 64) + '<div class="tn" data-go="' + U.link(f.a) + '">' + esc(FS.tn(f.a)) + '</div></div></div>';
    if (!f.done) { U.modal(U.prematch(f)); return; }
    const ic = { g: '<i class="cd g"></i>', p: '<i class="cd g"></i> <span class="mut small">(Elfmeter)</span>', o: '<i class="cd g"></i> <span class="mut small">(Eigentor)</span>', y: '<i class="cd y"></i>', yr: '<i class="cd y"></i><i class="cd r"></i> <span class="mut small">(Gelb-Rot)</span>', r: '<i class="cd r"></i>', i: '✚', s: '⇄' };
    if (f.ev && f.ev.length) {
      h += '<div class="evs">' + f.ev.filter(e => e[1] !== 'y' || f.ev.length < 40).map(e => { const txt = (e[1] === 'o' ? '' : U.pname(e[3])) + ' ' + ic[e[1]] + (e[4] && e[1] === 'g' ? ' <span class="mut small">Vorlage ' + U.pname(e[4]) + '</span>' : '') + (e[1] === 'i' ? ' <span class="mut small">verletzt</span>' : '') + (e[1] === 's' && S.pl[e[4]] ? ' <span class="mut small">für ' + esc(S.pl[e[4]].n) + '</span>' : ''); return '<div class="l">' + (e[2] === 0 ? txt : '') + '</div><div class="m">' + e[0] + '\'</div><div>' + (e[2] === 1 ? txt : '') + '</div>'; }).join('') + '</div>';
    } else h += '<p class="center mut">Zu diesem Spiel gibt es nur das Ergebnis.</p>';
    if (f.st) h += U.matchStats(f, 1);
    if (f.l) {
      const subIn = {}; (f.ev || []).forEach(e => { if (e[1] === 's') subIn[e[3]] = e[0]; });
      const side = l => { let o = ''; for (let i = 0; i < l.length; i += 2) { const p = S.pl[l[i]]; o += '<tr><td class="mut" style="width:30px">' + (p ? FS.POS[p.pos] : '') + '</td><td>' + (p ? U.pl(p) + (subIn[p.id] ? ' <span class="mut small">↑ ' + subIn[p.id] + '\'</span>' : '') : '–') + '</td><td class="n b">' + U.note(l[i + 1]) + '</td></tr>'; } return '<table><tbody>' + o + '</tbody></table>'; };
      h += '<div class="grid g2e mt"><div class="card flat"><div class="fxh">' + esc(FS.tn(f.h)) + '<span>Note</span></div>' + side(f.l[0]) + '</div><div class="card flat"><div class="fxh">' + esc(FS.tn(f.a)) + '<span>Note</span></div>' + side(f.l[1]) + '</div></div>';
    }
    U.modal(h);
  };

  // ---------- Vorspulen ----------
  U.sim = function (mode) {
    if (U.busy || !S) return; U.busy = true; U.stop = false;
    const y0 = S.year, d0 = S.day, big = mode !== 'next', total = mode === 'week' ? 7 : mode === 'month' ? 30 : mode === 'season' ? Math.max(1, S.roll - S.day) : 0;
    let played = 0, n = 0;
    if (big) { $('busy').hidden = false; $('busyT').textContent = mode === 'season' ? 'Saison wird zu Ende gespielt …' : 'Vorspulen …'; $('busyBar').style.width = '0'; }
    const finish = () => { U.busy = false; $('busy').hidden = true; FS.Store.save(); U.render(true); if (U._carStop) { U._carStop = 0; if (S.year === y0) { FS.Career.stopped(); return; } } if (S.year !== y0) U.go('history/rueckblick'); else if (played) U.toast(played + (played === 1 ? ' Spiel' : ' Spiele') + ' gespielt · ' + D.fmt(S.day)); };
    const step = () => {
      const t = Date.now(); let done = false;
      try {
        while (Date.now() - t < 45) {
          if (FS.Career && FS.Career.block()) { done = true; U._carStop = 1; break; }
          const p = FS.Sim.day(); played += p; n++;
          if (mode === 'next' ? (p > 0 || n > 60) : mode === 'season' ? S.year !== y0 : mode === 'career' ? n > 400 : mode === 'fav' ? (n > 60 || (S.days[S.day] || []).some(id => { const f = S.fx[id]; return f && (f.h === S.fav || f.a === S.fav); })) : n >= total) { done = true; break; }
          if (U.stop) { done = true; break; }
        }
      } catch (e) { console.error(e); done = true; U.toast('Fehler in der Simulation: ' + e.message); }
      if (big) { $('busyBar').style.width = Math.min(100, Math.round((S.day - d0) / Math.max(1, total || 30) * 100)) + '%'; $('busyS').textContent = D.fmt(S.day) + ' · ' + played + ' Spiele'; }
      if (done) finish(); else setTimeout(step, 0);
    };
    setTimeout(step, big ? 30 : 0);
  };
  $('btnNext').onclick = () => U.sim('next'); $('btnWeek').onclick = () => U.sim('week'); $('btnMonth').onclick = () => U.sim('month'); $('btnSeason').onclick = () => U.sim('season'); $('busyStop').onclick = () => { U.stop = true; };
  document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') U.closeModal(); if (!$('modal').hidden) return; const k = e.key.toLowerCase(); if (k === 'n') U.sim('next'); else if (k === 'w') U.sim('week'); else if (k === 'm') U.sim('month'); });

  // ---------- Suche ----------
  const nrm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let sIdx = 0, sRes = [];
  const search = () => {
    const q = nrm($('gq').value.trim()), box = $('gqR'); if (!S || q.length < 2) { box.hidden = true; return; }
    const out = [];
    Object.values(S.clubs).forEach(c => { const n = nrm(c.n), i = n.indexOf(q); if (i >= 0) out.push([i === 0 ? 0 : 1, -c.rep, 'club/' + c.id, U.crest(c.id, 18) + esc(c.n), (W.L[c.lg] || {}).n || 'Verein']); });
    W.list.forEach(k => { const n = nrm(W.C[k].n), i = n.indexOf(q); if (i >= 0) out.push([i === 0 ? 0 : 1, -200, 'nat/' + k, U.flag(k) + esc(W.C[k].n), 'Nationalteam']); });
    let cnt = 0; for (const id in S.pl) { const p = S.pl[id], n = nrm(p.n), i = n.indexOf(q); if (i < 0) continue; out.push([i === 0 || n[i - 1] === ' ' ? 2 : 3, -p.r, 'player/' + p.id, U.flag(p.nat) + esc(p.n), p.ret ? 'Karriere beendet' : (p.cl && S.clubs[p.cl] ? S.clubs[p.cl].n : 'ohne Verein')]); if (++cnt > 400) break; }
    out.sort((a, b) => a[0] - b[0] || a[1] - b[1]); sRes = out.slice(0, 12); sIdx = 0;
    box.innerHTML = sRes.length ? sRes.map((r, i) => '<div class="' + (i === 0 ? 'on' : '') + '" data-go="' + r[2] + '">' + r[3] + '<small>' + esc(r[4]) + '</small></div>').join('') : '<div class="mut">Nichts gefunden.</div>'; box.hidden = false;
  };
  $('gq').addEventListener('input', search); $('gq').addEventListener('focus', search);
  $('gq').addEventListener('keydown', e => { if (e.key === 'Enter' && sRes[sIdx]) { $('gqR').hidden = true; $('gq').value = ''; $('gq').blur(); U.go(sRes[sIdx][2]); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sIdx = Math.max(0, Math.min(sRes.length - 1, sIdx + (e.key === 'ArrowDown' ? 1 : -1))); [...$('gqR').children].forEach((c, i) => c.classList.toggle('on', i === sIdx)); } else if (e.key === 'Escape') { $('gqR').hidden = true; } });
  $('gqR').addEventListener('click', () => { $('gqR').hidden = true; $('gq').value = ''; });

  // ---------- Start ----------
  U.pages.start = () => '<div class="start"><div style="font-size:0"></div><h1>Fußball-Welt-Simulator</h1><p>Die ganze Fußballwelt läuft von allein – und du schaust zu, wie sie sich über Jahre verändert.</p><div class="feat">' + [['', '37 Ligen', 'Die fünf großen Länder mit 1., 2. und 3. Liga, dazu 22 weitere Ligen weltweit.'], ['', 'Alle Pokale', 'Champions, Europa und Conference League, nationale Pokale, Klub-WM.'], ['', 'Nationalteams', 'WM, EM, Copa América, Afrika-Cup, Qualifikationen und Nations League.'], ['', 'Eine lebende Welt', 'Echte Kader von heute. Spieler altern, Talente kommen, Vereine steigen auf und ab.']].map(f => '<div class="card"><div style="font-size:24px">' + f[0] + '</div><div class="b">' + f[1] + '</div><div class="mut small">' + f[2] + '</div></div>').join('') + '</div><button class="btn primary" style="font-size:17px;padding:13px 26px" data-act="newgame">Neue Welt starten</button><p class="small mt">Start: Saison ' + FS.seasonName(FS.DB.year) + ' mit ' + FS.DB.clubs.length + ' Vereinen und ' + FS.DB.players.length.toLocaleString('de-DE') + ' echten Spielern.</p></div>';
  U.acts.newgame = () => { $('busy').hidden = false; $('busyT').textContent = 'Die Welt wird aufgebaut …'; $('busyS').textContent = 'Kader, Spielpläne und Nationalteams'; $('busyBar').style.width = '60%'; setTimeout(() => { try { FS.newGame(Date.now() >>> 0); } catch (e) { console.error(e); alert('Fehler beim Start: ' + e.message); } $('busy').hidden = true; FS.Store.save(); U.go('settings/start'); }, 60); };
  U.boot = function () { FS.Store.load().then(() => { U.render(); if (FS.Store.restored) U.toast('Dein Spielstand wurde aus der Sicherungsdatei wiederhergestellt.'); }); };
})(window);
