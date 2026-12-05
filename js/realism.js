/* Fußball-Welt-Simulator – Realismus: Trainer mit Alter, Spielstil und Rückhalt, Druck-Phase vor der Entlassung, Trainerkarussell,
   Transfer-Linie der Vereine, Gerüchte vor großen Wechseln, Vertragsverlängerungen im Frühjahr, Trainer-Vertrag und Transferplan in der Karriere. */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, W = FS.W, D = FS.D, G = FS.Gen, M = FS.Match, C = FS.Comp, T = FS.Transfer, Se = FS.Season, Sim = FS.Sim; let S = null; FS._subs.push(s => S = s);
  const clamp = FS.clamp, hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const isCar = c => !!(S.car && S.car.mode === 'coach' && S.car.club === c.id), carPl = () => (S.car && S.car.mode === 'player' ? S.car.pid : 0);
  const age = p => D.p(S.day).y - p.by, big = c => c.rep >= 74 || c.id === S.fav;

  // ---------- Trainer-Profil (entsteht von allein aus dem Namen, kostet keinen Zufall) ----------
  const STIL = ['offensiv', 'ausgewogen', 'defensiv'], JUG = ['setzt auf erfahrene Spieler', '', 'setzt auf junge Spieler'];
  const prof = FS.coachP = function (co) {
    if (!co) return co;
    if (co.by == null) { const h = hash(co.n || '?'); co.by = S.year - (39 + h % 24); co.st = [0, 1, 1, 2, 0, 1, 2, 1][(h >>> 5) & 7]; co.yt = [1, 2, 1, 0, 1, 2][(h >>> 9) % 6]; }
    if (co.cr == null) co.cr = 50;
    return co;
  };
  FS.coachAge = co => S.year - prof(co).by;
  FS.coachTxt = function (c) {
    const co = c.coach; if (!co) return ''; prof(co);
    const cr = co.cr, back = co.pr ? 'steht unter Druck' : cr >= 75 ? 'sehr großer Rückhalt' : cr >= 58 ? 'großer Rückhalt' : cr >= 40 ? 'normaler Rückhalt' : 'wenig Rückhalt';
    return { age: FS.coachAge(co), st: STIL[co.st], yt: JUG[co.yt], back: back, since: co.y || S.year };
  };
  // Spielstil wirkt in jedem Spiel ein wenig: offensiv = mehr Angriff, weniger Abwehr (und umgekehrt). In der Summe gleich stark.
  { const o = M.xi; M.xi = function (tid) { const x = o.apply(this, arguments), c = typeof tid === 'number' ? S.clubs[tid] : null; if (c && c.coach && !x.virt && !isCar(c)) { const st = prof(c.coach).st; if (st === 0) { x.att += 0.7; x.def -= 0.7; } else if (st === 2) { x.att -= 0.7; x.def += 0.7; } } return x; }; }

  // ---------- Trainerkarussell: neuer Trainer aus dem freien Markt – oder von einem kleineren Verein abgeworben ----------
  const toPool = (old, less) => { if (old && old.r > 55 && FS.coachAge(old) < 66) S.coaches.push({ n: old.n, r: Math.max(45, old.r - less), y: 0, by: old.by, st: old.st, yt: old.yt, cr: 45 }); };
  Se.hire = function (c, depth, mid) {
    let neu = null, from = null;
    if ((depth || 0) < 2 && R.rnd() < (mid ? 0.14 : 0.4)) {
      let bs = -1e9;
      for (const id in S.clubs) { const d = S.clubs[id], co = d.coach; if (!co || d.id === c.id || isCar(d) || d.rep > c.rep - 4 || d.rep < c.rep - 18 || co.r < c.lvl - 7 || co.mid === S.year || co.y >= S.year) continue; prof(co); if (co.cr < 62 || FS.coachAge(co) > 62) continue; const sc = co.cr + co.r * 0.6 + (d.c === c.c ? 14 : 0) + R.gauss() * 8; if (sc > bs) { bs = sc; from = d; } }
      if (from) { neu = from.coach; from.coach = null; }
    }
    if (!neu) { neu = G.coach(c.lvl, c.c); from = null; }
    prof(neu); neu.y = S.year; neu.cr = 55; delete neu.pr; delete neu.mid; if (mid) neu.mid = S.year; c.coach = neu;
    if (from) { Se.hire(from, (depth || 0) + 1, mid); if (big(from)) FS.news('coach', 'Trainer ' + neu.n + ' verlässt ' + from.n + ' und geht zu ' + c.n + '. Sein Nachfolger: ' + from.coach.n + '.', 'club/' + from.id, from.id === S.fav ? 1 : 0); }
    return from;
  };
  const change = function (c, how, mid, posTxt) {
    const old = c.coach, from = Se.hire(c, 0, mid); if (how !== 'ret') toPool(old, mid ? 2 : 1); /* erst danach auf den Markt – sonst käme er gleich zurück */
    const neu = c.coach.n + (from ? ' (kommt von ' + from.n + ')' : '');
    if (mid) c.fm = Math.max(c.fm || 0, 0) + 2;
    if (!big(c) && !(how === 'end' && c.rep >= 80)) return;
    const txt = how === 'ret' ? 'Trainer ' + old.n + ' (' + FS.coachAge(old) + ') hört bei ' + c.n + ' auf und beendet seine Laufbahn.' : how === 'mid' ? c.n + ' entlässt Trainer ' + old.n + (posTxt || '') + '.' : c.n + ' trennt sich nach der Saison von Trainer ' + old.n + '.';
    FS.news('coach', txt + ' Neuer Trainer: ' + neu + '.', 'club/' + c.id, c.rep >= 84 || c.id === S.fav ? 1 : 0);
  };
  // Saisonende: Wer das Ziel klar verfehlt, muss gehen – aber verdiente Trainer bekommen mehr Geduld.
  Se.coachEnd = function (c, miss, pos) {
    const co = c.coach; if (!co || isCar(c)) return; prof(co);
    const a = FS.coachAge(co), cr = co.cr;
    if (a >= 63 && R.rnd() < (a - 61) * 0.07) { change(c, 'ret'); return; }
    let pr = miss > 0.3 ? 0.85 : miss > 0.15 ? 0.45 : miss > 0.05 ? 0.2 : miss > -0.1 ? 0.09 : 0.05; /* auch ohne Krise gehen Trainer: Vertrag läuft aus, neue Aufgabe */ pr *= clamp(1.5 - cr / 100, 0.45, 1.5); if (co.pr && miss > 0.08) pr += 0.3; if (co.mid === S.year && miss < 0.25) pr *= 0.3; /* erst im Lauf der Saison gekommen: bekommt Zeit */
    if (pos === 1) pr = 0;
    if (R.rnd() < pr) { change(c, 'end'); return; }
    co.cr = clamp(cr - miss * 55 + (pos === 1 ? 12 : 0) + 2, 0, 100); delete co.pr;
    co.r = clamp(co.r + (miss < -0.15 ? 1 : miss > 0.2 ? -1 : 0), 40, 95);
  };
  // Während der Saison: erst gerät der Trainer unter Druck, dann – wenn es nicht besser wird – fliegt er.
  Se.sackings = function () {
    Object.keys(W.L).forEach(lg => {
      const comp = S.comps[lg]; if (!comp || comp.st || W.L[lg].tier > 2) return; const tb = C.table(comp); if (!tb[0] || tb[0].p < 9) return;
      const exp = {}; comp.teams.slice().sort((a, b) => S.clubs[b].rep - S.clubs[a].rep).forEach((id, i) => exp[id] = i + 1);
      tb.forEach(r => {
        const c = S.clubs[r.t]; if (!c || !c.coach || c.coach.mid === S.year || isCar(c)) return; const co = prof(c.coach);
        const miss = (r.pos - exp[r.t]) / tb.length, bad = (c.fl || '').split('N').length - 1 >= 4, rel = r.pos > tb.length - 3 && exp[r.t] < tb.length - 5;
        const trouble = miss > 0.28 || (miss > 0.14 && bad) || rel;
        if (!trouble) { if (co.pr && S.day - co.pr > 20 && miss < 0.2) { delete co.pr; co.cr = clamp(co.cr + 6, 0, 100); if (c.id === S.fav || c.rep >= 84) FS.news('coach', 'Trainer ' + co.n + ' hat bei ' + c.n + ' die Wende geschafft – Platz ' + r.pos + ', die Unruhe ist vorbei.', 'club/' + c.id); } return; }
        const patience = clamp(1.5 - co.cr / 100, 0.5, 1.5);
        if (!co.pr) { if (R.rnd() < 0.55 * patience) { co.pr = S.day; if (big(c)) FS.news('coach', 'Trainer ' + co.n + ' steht bei ' + c.n + ' unter Druck: nur Platz ' + r.pos + (bad ? ' und vier Niederlagen in den letzten Spielen' : '') + '. Die nächsten Wochen entscheiden.', 'club/' + c.id, c.id === S.fav ? 1 : 0); } return; }
        if (S.day - co.pr < 12 || R.rnd() > 0.6 * patience) return;
        change(c, 'mid', 1, ' nach Platz ' + r.pos);
      });
    });
  };
  // freie Trainer werden älter und hören irgendwann auf
  { const o = Se.end; if (o) Se.end = function () { const r = o.apply(this, arguments); try { S.coaches = S.coaches.filter(co => FS.coachAge(co) < 67); for (const id in S.pl) { const p = S.pl[id]; if (!p.cl && p.want) p.want = 0; if (p.nr && p.nr <= S.year) delete p.nr; } } catch (e) {} return r; }; }

  // ---------- Transfer-Linie eines Vereins ----------
  const PH = ['', 'holt vor allem Talente und entwickelt sie', 'kauft fertige Spieler im besten Alter', 'vertraut auf Erfahrung'];
  FS.clubPh = function (c) { const h = hash('ph' + c.id) % 100; return c.rep >= 84 ? (h < 55 ? 2 : h < 75 ? 1 : 0) : c.rep >= 68 ? (h < 38 ? 1 : h < 62 ? 0 : h < 80 ? 3 : 2) : (h < 30 ? 1 : h < 55 ? 3 : 0); };
  FS.clubPhTxt = c => PH[FS.clubPh(c)];
  T.pref = function (c, p, a) {
    const ph = FS.clubPh(c), yt = c.coach ? prof(c.coach).yt : 1; let v = 0;
    if (ph === 1) v += a <= 22 ? 1.3 : a >= 28 ? -1.3 : 0; else if (ph === 2) v += a >= 24 && a <= 29 ? 0.8 : a <= 21 ? -0.8 : 0; else if (ph === 3) v += a >= 28 ? 1 : a <= 21 ? -1 : 0;
    if (yt === 2 && a <= 22) v += 0.5; else if (yt === 0 && a >= 28) v += 0.5;
    return v;
  };

  // ---------- Gerüchte: große Wechsel kündigen sich ein paar Tage vorher an – und manche platzen ----------
  T.rumor = function (p, c, fee) {
    if (!p.cl || !(fee >= 28 || p.r >= 85)) return false; const d = D.p(S.day); if (d.d >= 25 && (d.m === 8 || d.m === 1)) return false;
    const L = S.rum || (S.rum = []); if (L.some(x => x.p === p.id)) return true; if (L.length >= 14) return false;
    const from = S.clubs[p.cl], hot = fee >= 45 || p.r >= 86 || c.id === S.fav || p.cl === S.fav;
    L.push({ p: p.id, f: p.cl, t: c.id, fee: Math.round(fee * 10) / 10, d: S.day + R.int(2, 6), s: S.day, hot: hot ? 1 : 0 });
    if (hot) FS.news('tr', 'Gerücht: ' + c.n + ' will ' + p.n + ' (' + age(p) + ') von ' + from.n + ' holen. Im Gespräch sind ' + FS.money(fee) + ' Ablöse.', 'player/' + p.id);
    return true;
  };
  const rumors = function () {
    const L = S.rum; if (!L || !L.length) return; const w = T.window(D.p(S.day)); S.rum = [];
    L.forEach(x => {
      if (x.d > S.day && w) { S.rum.push(x); return; }
      const p = S.pl[x.p], c = S.clubs[x.t], f = S.clubs[x.f]; if (!p || !c || !f || p.ret) return;
      if (w && p.cl === x.f && !p.loan && c.bud >= x.fee && c.sq.length < 32 && R.rnd() < 0.88) { T.move(p, c, x.fee); if (c.sq.length > 31) T.tidy(c); return; }
      if (x.hot && p.cl === x.f) FS.news('tr', 'Geplatzt: ' + p.n + ' bleibt bei ' + f.n + '. Der Wechsel zu ' + c.n + ' kommt nicht zustande.', 'player/' + p.id);
    });
  };

  // ---------- Verträge: Im Frühjahr wird verlängert – oder der Spieler kündigt seinen Abschied an ----------
  Se.renewals = function () {
    const Ey = S.year + 1, own = carPl(), cc = S.car && S.car.mode === 'coach' ? S.car.club : 0;
    for (const id in S.pl) {
      const p = S.pl[id]; if (p.ret || !p.cl || p.loan || p.con > Ey || p.id === own) continue; const c = S.clubs[p.cl]; if (!c) continue; const a = age(p);
      if (!(p.r >= c.lvl - 9 || (a <= 23 && p.pot >= c.lvl - 3))) continue; /* für ihn gibt es keinen neuen Vertrag – das entscheidet sich am Saisonende */
      const mine = c.id === cc, star = p.r >= c.lvl + 2;
      const leave = mine ? (p.want ? 0.5 : 0.05) : p.want ? 0.7 : star && a <= 31 && c.rep < 86 ? 0.2 : a >= 33 ? 0.14 : 0.04;
      if (R.rnd() < leave) { p.nr = Ey; if (p.r >= 82 || mine || (c.id === S.fav && p.r >= c.lvl - 3)) FS.news('tr', p.n + ' (' + a + ') verlängert seinen Vertrag bei ' + c.n + ' nicht und geht im Sommer ablösefrei.', mine ? 'career' : 'player/' + p.id, p.r >= 86 ? 1 : 0); continue; }
      p.con = Ey + (a >= 31 ? R.int(1, 2) : R.int(2, 4)); delete p.nr;
      if (mine) FS.news('tr', 'Sportdirektor ' + (S.car.dir ? S.car.dir.n : '') + ' verlängert mit ' + p.n + ' bis ' + p.con + '.', 'career');
      else if (p.r >= 85 || (c.id === S.fav && p.r >= c.lvl - 1)) FS.news('tr', p.n + ' verlängert bei ' + c.n + ' bis ' + p.con + '.', 'player/' + p.id);
    }
  };
  if (Sim && Sim.day) { const o = Sim.day; Sim.day = function () { const r = o.apply(this, arguments); const p = D.p(S.day); if (p.m === 3 && p.d === 1) Se.renewals(); if (S.rum && S.rum.length) rumors(); return r; }; }

  // ---------- Karriere: Trainer-Vertrag und Transferplan des Sportdirektors ----------
  const Car = FS.Career; if (!Car) return;
  const LINE = ['im Tor', 'in der Abwehr', 'im Mittelfeld', 'im Sturm'], START = [1, 4, 3, 3], IDEAL = [3, 8, 8, 6];
  Car.conInit = car => { if (car && car.mode === 'coach' && car.club && car.con == null) car.con = S.year + 2; };
  if (Car.takeJob) { const o = Car.takeJob; Car.takeJob = function () { const r = o.apply(this, arguments), car = S.car; if (r && car && car.club) car.con = S.year + 2; return r; }; }
  { const o = Car.fire; Car.fire = function () { const r = o.apply(this, arguments); if (S.car) { S.car.con = null; S.car.plan = null; } return r; }; }
  { const o = Car.seasonEnd; Car.seasonEnd = function (Y) {
    const r = o.apply(this, arguments), car = S.car; if (!car || car.mode !== 'coach' || !car.club) return r; const c = S.clubs[car.club]; if (!c) return r;
    if (car.con == null) { car.con = Y + 3; return r; }
    if (car.con > Y + 1) return r;
    const cf = car.conf == null ? 60 : car.conf;
    if (cf >= 30) { car.con = Y + 1 + (cf >= 70 ? 3 : 2); car.note = 'Der Vorstand hat deinen Vertrag bis ' + car.con + ' verlängert.'; FS.news('coach', c.n + ' verlängert den Vertrag mit Trainer ' + car.name + ' bis ' + car.con + '.', 'career', 1); }
    else { FS.news('coach', 'Der Vertrag von Trainer ' + car.name + ' bei ' + c.n + ' läuft aus und wird nicht verlängert.', 'career', 1); Car.fire(); if (S.car) S.car.note = 'Dein Vertrag wurde nicht verlängert.'; }
    return r; }; }
  // Transferplan: Zu Beginn jedes Fensters sagt der Sportdirektor, was er vorhat.
  Car.planTxt = function (c, w) {
    const by = [[], [], [], []]; c.sq.forEach(id => { const p = S.pl[id]; if (p) by[p.pos].push(p); }); by.forEach(a => a.sort((x, y) => y.r - x.r));
    let k0 = 0, worst = 1e9; const t = [];
    for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < START[k]; i++) s += by[k][i] ? by[k][i].r : c.lvl - 12; const v = s / START[k] - c.lvl + (by[k].length < IDEAL[k] ? -2 : 0); if (v < worst) { worst = v; k0 = k; } }
    t.push(worst < -0.5 ? 'Wir suchen eine Verstärkung ' + LINE[k0] + '.' : 'Der Kader ist ausgeglichen – wir kaufen nur, wenn sich eine gute Gelegenheit ergibt.');
    const n = c.sq.length; if (n > 27) t.push('Mit ' + n + ' Spielern ist der Kader zu groß, einige sollen gehen.'); else if (n < 22) t.push('Mit ' + n + ' Spielern ist der Kader zu klein.');
    const old = c.sq.map(id => S.pl[id]).filter(p => p && age(p) >= 32).length; if (old >= 5) t.push(old + ' Spieler sind 32 oder älter – wir müssen verjüngen.');
    const ex = c.sq.map(id => S.pl[id]).filter(p => p && !p.loan && p.con <= S.year + 1 && p.r >= c.lvl - 2); if (ex.length) t.push((ex.length === 1 ? 'Der Vertrag von ' + ex[0].n + ' läuft' : ex.length + ' wichtige Verträge laufen') + ' im Sommer aus – im Frühjahr wird verhandelt.');
    t.push('Für Ablösen stehen ' + FS.money(c.bud) + ' bereit' + (w === 2 ? ', im Winter geben wir davon wenig aus.' : '.'));
    return t;
  };
  { const o = Car.director; Car.director = function (p) {
    const car = S.car, c = car && S.clubs[car.club], w = T.window(p), key = S.year + (w === 1 ? 's' : 'w');
    if (c && w && car.dir && (!car.plan || car.plan.k !== key)) { car.plan = { k: key, w: w, t: Car.planTxt(c, w) }; FS.news('tr', 'Sportdirektor ' + car.dir.n + ' zum ' + (w === 1 ? 'Sommer' : 'Winter') + '-Transferfenster: ' + car.plan.t[0], 'career'); }
    return o.apply(this, arguments); }; }

  // ---------- Oberfläche ----------
  const U = FS.UI; if (!U || typeof document === 'undefined') return; const esc = U.esc;
  const tabsNav = (T, cur) => '<div class="tabs">' + T.map(x => '<button class="' + (x[0] === cur ? 'on' : '') + '" data-go="career' + (x[0] ? '/' + x[0] : '') + '">' + x[1] + '</button>').join('') + '</div>';
  const line = (a, b) => '<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="mut">' + a + '</span><span class="b" style="text-align:right">' + b + '</span></div>';
  // Postfach: alles, was dich als Trainer oder Spieler direkt betrifft
  const inbox = function (cid) {
    const L = S.news.filter(n => n[0] > S.day - 45 && (n[3] === 'career' || (cid && n[3] === 'club/' + cid))).slice(-6).reverse(); if (!L.length) return '';
    return '<section class="card flat"><div class="fxh"><span>Postfach</span><span>die letzten Wochen</span></div><table><tbody>' + L.map(n => '<tr><td class="mut small nw" style="width:1%">' + D.short(n[0]) + '</td><td>' + esc(n[2]) + '</td></tr>').join('') + '</tbody></table></section>';
  };
  Car.tabs = function (car, tab, sec, laufH, c) {
    Car.conInit(car);
    const T = [['', 'Übersicht'], ['kader', 'Kader und Aufstellung']].concat(c ? [['transfers', 'Transfers']] : [], [['laufbahn', 'Laufbahn']]), cur = T.some(x => x[0] === tab) ? tab : '';
    let b = '';
    if (cur === 'kader') b = sec.k;
    else if (cur === 'transfers') { const pl = car.plan; b = (pl && pl.t ? U.card('Plan des Sportdirektors für ' + (pl.w === 1 ? 'den Sommer' : 'den Winter'), '<ul style="margin:0;padding-left:18px;line-height:1.7">' + pl.t.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>') : '') + sec.t; }
    else if (cur === 'laufbahn') b = (c ? U.card('Dein Vertrag', line('Verein', esc(c.n)) + line('Trainer seit', FS.seasonName(car.since)) + line('Vertrag bis', 'Sommer ' + car.con) + line('Dein Ruf als Trainer', (Car.ruf ? Math.round(Car.ruf(car)) : 50) + ' von 100') + '<p class="mut small" style="margin-bottom:0">Läuft der Vertrag aus, entscheidet der Vorstand: Bei genug Vertrauen wird verlängert, sonst musst du gehen.</p>') : '') + laufH;
    else b = inbox(c && c.id) + sec.o;
    return tabsNav(T, cur) + b;
  };
  Car.ptabs = function (car, tab, head, main, offers, laufH, nOff) {
    const T = [['', 'Übersicht'], ['angebote', 'Angebote' + (nOff ? ' (' + nOff + ')' : '')], ['laufbahn', 'Laufbahn']], cur = T.some(x => x[0] === tab) ? tab : '';
    const hint = nOff && cur === '' ? '<div class="carnote good row wrap sp"><span>Du hast <b>' + nOff + (nOff === 1 ? ' Angebot' : ' Angebote') + '</b> von Vereinen. Solange du nicht antwortest, läuft die Zeit normal weiter.</span><button class="btn sm primary" data-go="career/angebote">Angebote ansehen</button></div>' : '';
    return head + tabsNav(T, cur) + (cur === 'angebote' ? offers : cur === 'laufbahn' ? laufH : hint + inbox(0) + main);
  };
  // Vereinsseite: Trainer mit Alter, Stil und Rückhalt, dazu die Transfer-Linie
  { const o = U.pages.club; U.pages.club = function (id) { let h = o.apply(this, arguments); const c = S.clubs[+id]; if (!c || !c.coach || typeof h !== 'string') return h;
    const x = FS.coachTxt(c), a = '<span>Trainer: <b>' + esc(c.coach.n) + '</b></span>'; if (h.indexOf(a) < 0) return h;
    const mine = isCar(c), ph = FS.clubPhTxt(c);
    return h.replace(a, '<span>Trainer: <b>' + esc(c.coach.n) + '</b>' + (mine ? '' : ' (' + x.age + ') · ' + x.st + (x.yt ? ', ' + x.yt : '') + ' · ' + x.back) + '</span>' + (ph ? '<span>Transfers: ' + ph + '</span>' : '')); }; }
  // Transfers: Gerüchte
  { const o = U.pages.transfers; U.pages.transfers = function (tab) { const h = o.apply(this, arguments), L = (S.rum || []).filter(x => S.pl[x.p] && S.clubs[x.t] && S.clubs[x.f]); if (tab || !L.length || typeof h !== 'string') return h;
    return '<section class="card flat"><div class="fxh"><span>Gerüchte</span><span>noch nicht entschieden</span></div><table><thead><tr><th>Spieler</th><th>von</th><th>nach</th><th class="n">Ablöse</th></tr></thead><tbody>' + L.map(x => '<tr><td>' + U.pl(S.pl[x.p]) + '</td><td>' + U.team(x.f, 18) + '</td><td>' + U.team(x.t, 18) + '</td><td class="n nw">' + FS.money(x.fee) + '</td></tr>').join('') + '</tbody></table></section>' + h; }; }
})(typeof window !== 'undefined' ? window : globalThis);
