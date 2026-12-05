/* Fußball-Welt-Simulator – Ausbau 2: Lieblingssystem der Trainer, Spielervergleich, Tabellenverlauf, Berater, Interview,
   Gespräch mit dem Nationaltrainer, Rückennummern, Gehälter, Angebot als Nationaltrainer, Scouting, Ruhmeshalle,
   Stadion und Zuschauer, Schiedsrichter und Wetter, Auslosung zum Ansehen, Erfolge. */
(function (g) {
  'use strict';
  const FS = g.FS, R = FS.R, D = FS.D, G = FS.Gen, M = FS.Match, C = FS.Comp, Car = FS.Career, Se = FS.Season, T = FS.Transfer, W = FS.W, Sim = FS.Sim; let S = null, vcache = {}; FS._subs.push(s => { S = s; vcache = {}; });
  const START = [1, 4, 3, 3], clamp = FS.clamp, r1 = v => Math.round(v * 10) / 10, age = p => D.p(S.day).y - p.by, hash = n => (Math.imul(n | 0, 2654435761) >>> 0) / 4294967296;
  const myP = () => { const c = S && S.car; return c && c.mode === 'player' ? S.pl[c.pid] : null; };
  const myClub = () => { const c = S && S.car; return c && c.mode === 'coach' && c.club ? S.clubs[c.club] : null; };
  const news = (t, x, l, b) => FS.news(t, x, l, b);

  // ---------- Lieblingssystem: jeder Trainer hat ein System, das er bevorzugt ----------
  const strHash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  FS.favForm = function (tid) { const c = typeof tid === 'number' ? S.clubs[tid] : null, key = c ? (c.coach ? c.coach.n : 'c' + tid) : 'n' + tid, w = [30, 24, 12, 16, 8, 10]; let x = strHash(key) % 100, i = 0; for (; i < w.length - 1; i++) { x -= w[i]; if (x < 0) break; } return i; };
  M.favF = (tid, f) => (FS.favForm(tid) === f ? 4.5 : 0);

  // ---------- Wetter und Schiedsrichter (aus dem Spiel abgeleitet, wird nicht gespeichert) ----------
  FS.wx = function (f) { const m = D.p(f.d).m, h = hash(f.id * 7 + f.d); if (m === 12 || m <= 2) return h < 0.12 ? 2 : h < 0.42 ? 1 : 0; if (m >= 6 && m <= 8) return h < 0.15 ? 3 : h < 0.27 ? 1 : 0; return h < 0.25 ? 1 : 0; };
  FS.ref = f => { const h = hash(f.id * 13 + 5); return h < 0.2 ? 2 : h < 0.4 ? 1 : 0; }; /* 2 streng, 1 lässt viel laufen */
  M.wxF = f => [1, 0.95, 0.9, 0.95][FS.wx(f)];
  M.refF = f => [1, 0.7, 1.35][FS.ref(f)];
  const WX = ['', 'Regen', 'Schnee', 'große Hitze'], RF = ['', 'Der Schiedsrichter lässt viel laufen', 'Strenger Schiedsrichter'];

  // ---------- Stadion und Zuschauer ----------
  const CAP = {"Bayern München":75000,"Borussia Dortmund":81400,"RB Leipzig":47800,"Bayer Leverkusen":30200,"Eintracht Frankfurt":58000,"VfB Stuttgart":60000,"SC Freiburg":34700,"TSG Hoffenheim":30200,"1. FSV Mainz 05":33300,"Werder Bremen":42100,"Borussia Mönchengladbach":54000,"FC Schalke 04":62300,"Hamburger SV":57000,"1. FC Köln":50000,"Hertha BSC":74500,"1. FC Union Berlin":22000,"VfL Wolfsburg":30000,"FC Augsburg":30700,"FC St. Pauli":29500,"1. FC Kaiserslautern":49300,"Hannover 96":49000,"1. FC Nürnberg":50000,"Fortuna Düsseldorf":54600,"VfL Bochum":26000,"FC Barcelona":99300,"Real Madrid":83200,"Atlético Madrid":70500,"Athletic Bilbao":53300,"FC Sevilla":43900,"FC Valencia":49400,"Real Betis":60700,"Real Sociedad":39500,"FC Villarreal":23000,"FC Arsenal":60700,"FC Liverpool":61300,"Manchester City":53400,"Manchester United":74300,"FC Chelsea":40300,"Tottenham Hotspur":62900,"Newcastle United":52300,"Aston Villa":42600,"West Ham United":62500,"FC Everton":52900,"Leeds United":37600,"AFC Sunderland":49000,"Inter Mailand":75800,"AC Mailand":75800,"Juventus Turin":41500,"SSC Neapel":54700,"AS Rom":70600,"Lazio Rom":70600,"AC Florenz":43100,"Atalanta Bergamo":24900,"Paris Saint-Germain":47900,"Olympique Marseille":67400,"Olympique Lyon":59200,"OSC Lille":50200,"AS Monaco":18500,"RC Lens":38200,"Benfica Lissabon":64600,"Sporting Lissabon":50100,"FC Porto":50000,"Ajax Amsterdam":55900,"Feyenoord Rotterdam":47500,"PSV Eindhoven":35000,"Celtic Glasgow":60400,"Galatasaray Istanbul":52200,"Fenerbahçe Istanbul":47800,"Beşiktaş Istanbul":42600,"Flamengo":78800,"River Plate":84500};
  FS.stadium = c => { if (!c) return 0; if (CAP[c.n]) return CAP[c.n]; return Math.round(clamp(9000 * Math.exp((c.rep - 50) * 0.047) * (0.75 + hash(c.id * 31 + 3) * 0.6), 2500, 88000) / 100) * 100; };
  FS.att = function (f) { if (typeof f.h !== 'number' || !S.clubs[f.h] || f.n) return 0; const c = S.clubs[f.h], cap = FS.stadium(c), op = typeof f.a === 'number' ? S.clubs[f.a] : null, comp = S.comps[f.c] || {};
    let fill = 0.72 + hash(f.id * 3 + 1) * 0.16 + (op ? clamp((op.rep - c.rep) * 0.006, -0.08, 0.14) : 0) + (comp.eu || f.ko ? 0.08 : 0) + (c.fm ? c.fm * 0.01 : 0) - (FS.wx(f) ? 0.03 : 0); if (Car && Car.derby && op && Car.derby(f.h, f.a)) fill = 1; if (f.fin) fill = 1;
    return Math.round(cap * clamp(fill, 0.35, 1) / 10) * 10; };
  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // ---------- Rückennummern (je Verein eindeutig, die Besten bekommen die klassischen Nummern) ----------
  const PREF = [[1, 12, 22, 30, 31, 33], [4, 5, 2, 3, 6, 15, 13, 23, 24, 25, 26, 27, 28], [8, 10, 6, 7, 14, 16, 17, 18, 20, 21, 29, 32], [9, 11, 7, 19, 10, 34, 35, 36]];
  FS.numbers = function (c) { const used = {}, need = []; c.sq.map(id => S.pl[id]).filter(Boolean).sort((a, b) => b.r - a.r).forEach(p => { if (p.no && p.nc === c.id && !used[p.no]) used[p.no] = p.id; else need.push(p); });
    need.forEach(p => { let n = 0; for (let i = 0; i < PREF[p.pos].length; i++) if (!used[PREF[p.pos][i]]) { n = PREF[p.pos][i]; break; } if (!n) for (n = 37; used[n]; n++); p.no = n; p.nc = c.id; used[n] = p.id; }); return used; };

  // ---------- Gehälter ----------
  FS.wage = function (p, c) { const a = age(p); return r1(Math.max(0.05, 0.12 * Math.exp((p.r - 60) * 0.17) * (a <= 21 ? 0.65 : a >= 32 ? 1.1 : 1) * (c ? 1 + (c.rep - 75) * 0.012 : 1) * (p.wf || 1))); };
  FS.wages = c => r1(c.sq.reduce((s, id) => s + (S.pl[id] ? FS.wage(S.pl[id]) : 0), 0));
  FS.wageCap = function (c) { const car = S.car; if (car && car.club === c.id) { if (!car.wc || car.wc.y !== S.year || car.wc.c !== c.id) car.wc = { y: S.year, c: c.id, v: r1(Math.max(FS.wages(c) * 1.1, 19 * 0.12 * Math.exp((c.lvl - 60) * 0.17))) }; return car.wc.v; } return r1(Math.max(FS.wages(c) * 1.1, 19 * 0.12 * Math.exp((c.lvl - 60) * 0.17))); };

  // ---------- Tabellenverlauf und Heim-/Auswärtsbilanz ----------
  FS.course = function (lg) { const comp = S.comps[lg]; if (!comp || !comp.teams) return null; const k = lg + ':' + S.day; if (vcache[k]) return vcache[k];
    const st = {}, byR = {}, home = {}, away = {}; comp.teams.forEach(t => { st[t] = [0, 0, 0]; home[t] = [0, 0, 0, 0, 0, 0]; away[t] = [0, 0, 0, 0, 0, 0]; }); let maxR = 0;
    for (const id in S.fx) { const f = S.fx[id]; if (f.c !== lg || !f.done || !f.r || !st[f.h] || !st[f.a]) continue; (byR[f.r] || (byR[f.r] = [])).push(f); if (f.r > maxR) maxR = f.r; }
    const pos = {}; comp.teams.forEach(t => { pos[t] = []; });
    for (let r = 1; r <= maxR; r++) { (byR[r] || []).forEach(f => { const a = st[f.h], b = st[f.a], H = home[f.h], A = away[f.a]; a[1] += f.hg - f.ag; b[1] += f.ag - f.hg; a[2] += f.hg; b[2] += f.ag; H[3] += f.hg; H[4] += f.ag; A[3] += f.ag; A[4] += f.hg; if (f.hg > f.ag) { a[0] += 3; H[0]++; A[2]++; H[5] += 3; } else if (f.hg < f.ag) { b[0] += 3; H[2]++; A[0]++; A[5] += 3; } else { a[0]++; b[0]++; H[1]++; A[1]++; H[5]++; A[5]++; } });
      comp.teams.slice().sort((x, y) => st[y][0] - st[x][0] || st[y][1] - st[x][1] || st[y][2] - st[x][2]).forEach((t, i) => pos[t].push(i + 1)); }
    const rk = m => { const o = {}; comp.teams.slice().sort((x, y) => m[y][5] - m[x][5] || (m[y][3] - m[y][4]) - (m[x][3] - m[x][4])).forEach((t, i) => { o[t] = i + 1; }); return o; };
    return (vcache[k] = { pos: pos, n: comp.teams.length, home: home, away: away, hr: rk(home), ar: rk(away), rounds: maxR }); };

  if (Car) {
    // ---------- Spielerkarriere: Vertrauen des Trainers und Beliebtheit bei den Fans ----------
    const trust = car => (car.trust == null ? 50 : car.trust), fans = car => (car.fans == null ? 40 : car.fans);
    Car.trustOf = trust; Car.fansOf = fans;
    if (M.adjust) { const o = M.adjust; M.adjust = function (by, tid) { const r = o.apply(this, arguments); try { const car = S.car; if (car && car.mode === 'player' && typeof tid === 'number') { const p = S.pl[car.pid]; if (p && p.cl === tid) by[p.pos].forEach(e => { if (e[1] === p) e[0] += (trust(car) - 50) * 0.025; }); } } catch (e) {} return r; }; }
    // Interview nach einem großen Auftritt
    const IQ = ['Was sagst du zu deinem Auftritt heute?', 'Du warst heute der Mann des Spiels. Wie fühlt sich das an?', 'Ein Tor in so einem Spiel – was geht dir durch den Kopf?'];
    const IA = [['Bescheiden bleiben', '„Ich habe nur meine Arbeit gemacht.“ Der Trainer mag das.'], ['Selbstbewusst auftreten', '„Ich weiß, was ich kann.“ Die Fans lieben es, der Trainer weniger.'], ['Die Mannschaft loben', '„Ohne die Jungs geht nichts.“ Kommt überall gut an.']];
    Car.interview = function (a) { const car = S.car, iv = car && car.iv; if (!iv || iv.a >= 0 || !IA[a]) return false; iv.a = a; if (a === 0) car.trust = clamp(trust(car) + 5, 0, 100); else if (a === 1) { car.fans = clamp(fans(car) + 7, 0, 100); car.trust = clamp(trust(car) - 3, 0, 100); } else { car.trust = clamp(trust(car) + 2, 0, 100); car.fans = clamp(fans(car) + 3, 0, 100); } return true; };
    { const o = M.play; M.play = function (f) { const r = o.apply(this, arguments); try { const car = S.car, p = myP(), e = p && car.mgl && car.mgl[0]; if (!e || e.id !== f.id || e.iv) return r; e.iv = 1;
      if (e.m) { car.fans = clamp(fans(car) + e.g * 0.45 + e.a * 0.2 + (e.n >= 75 ? 0.3 : e.n && e.n < 55 ? -0.5 : 0), 0, 100); car.trust = clamp(trust(car) + (e.n >= 72 ? 0.7 : e.n && e.n < 56 ? -1 : 0), 0, 100); }
      const derby = typeof e.o === 'number' && p.cl && Car.derby ? Car.derby(p.cl, e.o) : ''; if (e.m && (e.g >= 2 || (e.g >= 1 && (derby || f.fin)) || e.n >= 85)) car.iv = { fid: f.id, q: e.g >= 1 && (derby || f.fin) ? 2 : e.n >= 85 ? 1 : 0, a: -1, d: S.day };
    } catch (x) {} return r; }; }
    // Gespräch mit dem Nationaltrainer: Wo stehe ich?
    Car.natTalk = function () { const car = S.car, p = myP(); if (!p) return ''; const QU = [3, 8, 8, 6], l = []; for (const id in S.pl) { const q = S.pl[id]; if (q.nat === p.nat && q.pos === p.pos && !q.ret) l.push(q); } l.sort((a, b) => b.r - a.r);
      const i = l.indexOf(p), n = QU[p.pos], inSq = S.nats[p.nat] && (S.nats[p.nat].sq || []).indexOf(p.id) >= 0, ctry = (FS.country(p.nat) || {}).n || p.nat, last = l[n - 1]; let m;
      if (inSq) m = i < START[p.pos] ? '„Du bist bei mir gesetzt. Bleib gesund.“' : '„Du gehörst zum Kader. Für die erste Elf musst du an ' + l[Math.max(0, START[p.pos] - 1)].n + ' vorbei.“';
      else if (i < n) m = '„Du stehst auf meinem Zettel. Bei der nächsten Nominierung bist du dabei, wenn du im Verein spielst.“';
      else m = '„Im Moment reicht es noch nicht. Vor dir stehen ' + (i - n + 1) + ' Spieler auf deiner Position, zum Beispiel ' + last.n + ' (Stärke ' + Math.round(last.r) + '). Dir fehlen etwa ' + Math.max(1, Math.ceil(last.r - p.r)) + ' Punkte Stärke.“';
      car.tkn = { d: S.day, m: 'Nationaltrainer von ' + ctry + ': ' + m }; return car.tkn.m; };
    // Rückennummer wählen
    Car.setNo = function (n) { const car = S.car, p = myP(), c = p && p.cl ? S.clubs[p.cl] : null; if (!c) return 'Ohne Verein gibt es keine Nummer.'; const used = FS.numbers(c); n = +n; if (!(n >= 1 && n <= 99)) return 'Bitte eine Nummer von 1 bis 99.'; if (used[n] === p.id) return 'Das ist schon deine Nummer.'; if (used[n]) return 'Die ' + n + ' trägt schon ' + S.pl[used[n]].n + '.';
      if (n <= 11 && Car.rank(p, c) > START[p.pos]) return 'Die Nummern 1 bis 11 bekommen nur Stammspieler.'; if ((n === 1) !== (p.pos === 0) && n === 1) return 'Die 1 trägt der Torwart.'; p.no = n; p.nc = c.id; return ''; };
    // Berater: ordnet jedes Angebot ein
    Car.advise = function (o) { const p = myP(), d = S.clubs[o.c], cur = p && p.cl ? S.clubs[p.cl] : null; if (!p || !d) return ''; const k = Car.rank(p, d), st = k <= START[p.pos], near = k <= START[p.pos] + 2, a = age(p), kc = cur ? Car.rank(p, cur) : 99, stC = kc <= START[p.pos], up = cur ? d.rep - cur.rep : 0, w = FS.wage(p, d);
      let t; if (o.loan) t = st ? 'Gute Leihe: Dort spielst du und sammelst Erfahrung.' : 'Auch dort wärst du nicht gesetzt – diese Leihe bringt wenig.';
      else if (o.ext) t = stC ? 'Verlängern passt: Du spielst hier.' : a <= 23 ? 'Verlängern ja, aber frag nach einer Leihe – du brauchst Spielzeit.' : 'Hier spielst du kaum. Ich würde mir die anderen Angebote ansehen.';
      else if (st && up > 2) t = 'Sehr guter Schritt: größerer Verein und du spielst von Anfang an.';
      else if (st && up >= -6) t = stC ? 'Ähnliches Niveau wie jetzt – sportlich kein großer Unterschied.' : 'Guter Schritt: Dort bist du Stammspieler.';
      else if (st) t = stC ? 'Ein Rückschritt. Ich sehe keinen Grund dafür.' : a <= 24 ? 'Kleinerer Verein, aber du spielst jede Woche. In deinem Alter ist das am wichtigsten.' : 'Kleinerer Verein, dafür ein Stammplatz.';
      else if (near) t = up > 4 ? 'Größerer Verein, aber du musst um deinen Platz kämpfen.' : 'Kein Stammplatz und kein Aufstieg – das lohnt sich nicht.';
      else t = up > 4 ? 'Großer Name, aber dort sitzt du erst einmal auf der Bank.' : 'Dort wärst du nur Ergänzung. Davon rate ich ab.';
      return t + ' Gehalt: etwa ' + FS.money(w) + ' im Jahr' + (cur && !o.ext ? ' (jetzt ' + FS.money(FS.wage(p, cur)) + ')' : '') + '.'; };

    // ---------- Trainerkarriere: Gehaltsgrenze, Scouting, Angebot als Nationaltrainer ----------
    const overCap = c => FS.wages(c) > FS.wageCap(c);
    if (Car.director) { const o = Car.director; Car.director = function () { const c = myClub(); if (!c || !overCap(c)) return o.apply(this, arguments); const b0 = c.bud; c.bud = Math.min(b0, 0); let r; try { r = o.apply(this, arguments); } finally { c.bud = b0 + (c.bud - Math.min(b0, 0)); } return r; }; }
    if (Car.wishCheck) { const o = Car.wishCheck; Car.wishCheck = function (q) { const r = o.apply(this, arguments), c = myClub(); if (r && r.ok && c && q && FS.wages(c) + FS.wage(q, c) > FS.wageCap(c)) return { ok: false, why: 'Der Vorstand lehnt ab: Mit ' + q.n + ' wären die Gehälter zu hoch (Grenze ' + FS.money(FS.wageCap(c)) + ' im Jahr). Verkaufe zuerst Spieler.' }; return r; }; }
    Car.scout = function (pos, maxAge, maxFee) { const c = myClub(); if (!c) return []; const out = []; for (const id in S.pl) { const q = S.pl[id]; if (q.ret || q.pos !== pos || !q.cl || q.cl === c.id || q.loan || q.inj > S.day + 60) continue; const a = age(q); if (a > maxAge || q.r < c.lvl - 7 || q.r > c.lvl + 7) continue; const d = S.clubs[q.cl]; if (!d || d.rep > c.rep + 6) continue; const fee = r1(FS.val(q) * 1.25); if (fee > maxFee) continue; out.push([q.r + (a <= 23 ? (q.pot - q.r) * 0.4 : 0) - fee / (maxFee + 1) * 2 + hash(q.id + S.day) * 1.5, q, fee]); }
      return out.sort((x, y) => y[0] - x[0]).slice(0, 5).map(x => ({ p: x[1], fee: x[2] })); };
    const natOffer = function () { const car = S.car, c = myClub(); if (!c || car.natOff || car.mode !== 'coach') return; const ruf = Car.ruf ? Car.ruf(car) : 50; if (ruf < 58 || R.rnd() > 0.4) return; const want = 62 + (ruf - 50) * 0.55, l = Object.keys(S.nats).filter(k => W.C[k] && Math.abs(S.nats[k].lvl - want) <= 5).sort((a, b) => S.nats[b].lvl - S.nats[a].lvl); if (!l.length) return; const nat = l[Math.floor(R.rnd() * Math.min(l.length, 6))];
      car.natOff = { nat: nat, exp: S.day + 21 }; car.newOffer = 1; car.note = 'Ein Verband möchte dich als Nationaltrainer.'; news('coach', 'Der Verband von ' + ((FS.country(nat) || {}).n || nat) + ' möchte ' + car.name + ' als Nationaltrainer. Du entscheidest.', 'career', 1); };
    Car.takeNat = function () { const car = S.car, o = car && car.natOff; if (!o || !S.nats[o.nat]) return false; const oc = myClub();
      if (oc) { oc.sq.forEach(id => { const p = S.pl[id]; if (p) { delete p.mo; delete p.fo; delete p.moW; delete p.tg; delete p.prom; } }); if (oc.coach) car.cr = oc.coach.r; oc.coach = G.coach(oc.lvl, oc.c); oc.coach.mid = S.year; news('coach', car.name + ' verlässt ' + oc.n + ' und wird Nationaltrainer von ' + ((FS.country(o.nat) || {}).n || o.nat) + '. Neuer Trainer bei ' + oc.n + ': ' + oc.coach.n + '.', 'career', 1); car.last = { c: oc.id, rep: oc.rep }; }
      car.club = null; car.nat = o.nat; car.natOff = null; car.dir = null; car.goal = null; car.xi = null; car.conf = 60; car.cg = 0; car.jobs = []; car.prop = []; car.wish = null; car.sr = [0, 0, 0, 0, 0]; car.free = 0; car.newOffer = 0; car.wc = null; car.youth = null; car.press = null; car.std = null; car.ng = null; try { if (Car.auto) Car.auto(); } catch (e) {} return true; };

    // ---------- Erfolge ----------
    const sumMg = (car, fn) => (car.mgl || []).reduce((s, x) => s + fn(x), 0);
    const tit = (car, re) => (car.titles || []).some(x => re.test(x.n));
    const ACH = [
      ['p1', 'Erster Einsatz', 'Dein erstes Spiel in der Karriere', 'player', (car, p) => (car.mgl || []).some(x => x.m > 0)],
      ['p2', 'Erstes Tor', 'Dein erstes Tor in der Karriere', 'player', (car, p) => (car.mgl || []).some(x => x.g > 0)],
      ['p3', 'Doppelpack', 'Zwei Tore in einem Spiel', 'player', car => (car.mgl || []).some(x => x.g >= 2)],
      ['p4', 'Hattrick', 'Drei Tore in einem Spiel', 'player', car => (car.mgl || []).some(x => x.g >= 3)],
      ['p5', 'Traumnote', 'Note 9,0 oder besser in einem Spiel', 'player', car => (car.mgl || []).some(x => x.n >= 90)],
      ['p6', 'Zweistellig', '10 Tore in einer Saison', 'player', (car, p) => p.s[1] >= 10],
      ['p7', 'Torjäger', '20 Tore in einer Saison', 'player', (car, p) => p.s[1] >= 20],
      ['p8', 'Stammspieler', 'Du gehörst zur ersten Elf deines Vereins', 'player', (car, p) => !!p.cl && S.clubs[p.cl] && Car.rank(p, S.clubs[p.cl]) <= START[p.pos] && p.s[0] >= 5],
      ['p9', 'Nationalspieler', 'Dein erstes Länderspiel', 'player', (car, p) => p.i[0] > 0],
      ['p10', '100 Spiele', '100 Spiele in der ganzen Laufbahn', 'player', (car, p) => G.apps(p) >= 100],
      ['p11', '300 Spiele', '300 Spiele in der ganzen Laufbahn', 'player', (car, p) => G.apps(p) >= 300],
      ['p12', '100 Tore', '100 Tore in der ganzen Laufbahn', 'player', (car, p) => G.goals(p) >= 100],
      ['p13', 'Spieler des Monats', 'Zum besten Spieler eines Monats gewählt', 'player', car => car.potm > 0],
      ['p14', 'Erster Titel', 'Einen Titel gewonnen', 'player', car => (car.titles || []).length > 0],
      ['p15', 'Bei den Großen', 'Du spielst für einen der größten Vereine der Welt', 'player', (car, p) => !!p.cl && S.clubs[p.cl] && S.clubs[p.cl].rep >= 88],
      ['p16', 'Weltklasse', 'Stärke 88 oder mehr', 'player', (car, p) => p.r >= 88],
      ['p17', 'Liebling der Fans', 'Beliebtheit bei den Fans über 80', 'player', car => fans(car) >= 80],
      ['p18', 'Ballon d’Or', 'Zum besten Spieler der Welt gewählt', 'player', (car, p) => (p.aw || []).some(x => x[1] === 'Ballon d’Or')],
      ['c1', 'Erster Sieg', 'Dein erster Sieg als Trainer', 'coach', car => (car.rec || [0])[0] >= 1],
      ['c2', '25 Siege', '25 Siege als Trainer', 'coach', car => (car.rec || [0])[0] >= 25],
      ['c3', '100 Siege', '100 Siege als Trainer', 'coach', car => (car.rec || [0])[0] >= 100],
      ['c4', 'Erster Titel', 'Einen Titel gewonnen', 'coach', car => (car.titles || []).length > 0],
      ['c5', 'Titelsammler', 'Fünf Titel gewonnen', 'coach', car => (car.titles || []).length >= 5],
      ['c6', 'Europas Thron', 'Die Champions League gewonnen', 'coach', car => tit(car, /Champions League/)],
      ['c7', 'Volles Vertrauen', 'Vertrauen des Vorstands über 90', 'coach', car => car.conf >= 90],
      ['c8', 'Treue Seele', 'Drei Saisons beim selben Verein', 'coach', car => !!car.club && (car.cd ? S.day - car.cd >= 1000 : S.year - car.since >= 3)],
      ['c9', 'Guter Ruf', 'Dein Ruf als Trainer liegt über 75', 'coach', car => (Car.ruf ? Car.ruf(car) : 50) >= 75],
      ['c10', 'Nationaltrainer', 'Ein Nationalteam übernommen', 'coach', car => !!car.nat],
      ['c11', 'Wort gehalten', 'Ein Versprechen an einen Spieler eingehalten', 'coach', car => car.promOk > 0],
      ['c12', 'Lange dabei', '200 Spiele als Trainer', 'coach', car => { const r = car.rec || [0, 0, 0]; return r[0] + r[1] + r[2] >= 200; }]
    ];
    Car.ACH = ACH;
    Car.achCheck = function () { const car = S.car; if (!car) return 0; const p = myP(); if (car.mode === 'player' && (!p || p.ret)) return 0; const got = car.ach || (car.ach = {}); let n = 0;
      ACH.forEach(a => { if (a[3] !== car.mode || got[a[0]]) return; let ok = false; try { ok = !!a[4](car, p); } catch (e) {} if (ok) { got[a[0]] = S.day; n++; news('ms', 'Erfolg freigeschaltet: ' + a[1] + ' – ' + a[2] + '.', 'career/laufbahn', 0); } }); return n; };

    // Tageslauf: Erfolge, Angebot als Nationaltrainer, Auslosung melden
    const drawNews = function () { const car = S.car; if (!car) return; const p = myP(), t = car.mode === 'coach' ? car.club : p && p.cl; if (!t) return; const seen = car.drw || (car.drw = {});
      (FS.compsOf ? FS.compsOf(t) : []).forEach(c => { if (!c.ko || c.ko.cur < 0 || c.st) return; const rd = c.ko.rounds[c.ko.cur], key = c.id + ':' + c.ko.cur; if (!rd || seen[key]) return; const tie = (rd.ties || []).filter(x => x.a === t || x.b === t)[0]; if (!tie) return; seen[key] = 1; const f = S.fx[tie.f1]; if (!f || f.done) return; const opp = tie.a === t ? tie.b : tie.a;
        news('info', 'Auslosung ' + c.n + ', ' + rd.n + ': ' + (car.mode === 'coach' ? 'Ihr spielt' : FS.tn(t) + ' spielt') + ' ' + (rd.legs === 2 ? 'in Hin- und Rückspiel' : f.n ? 'auf neutralem Platz' : f.h === t ? 'zu Hause' : 'auswärts') + ' gegen ' + FS.tn(opp) + '.', 'comp/' + c.id, 1); }); };
    if (Sim && Sim.day) { const o = Sim.day; Sim.day = function () { const r = o.apply(this, arguments); try { const car = S.car; if (car) { if (S.day % 3 === 0) Car.achCheck(); drawNews(); const p = D.p(S.day); if (car.natOff && car.natOff.exp < S.day) car.natOff = null; if (car.mode === 'coach' && car.club && ((p.m === 7 && p.d === 6) || (p.m === 12 && p.d === 20))) natOffer(); if (car.iv && S.day - car.iv.d > 10) car.iv = null; } } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; }; }
  }

  // ---------- Ruhmeshalle: die Größten, die ihre Karriere beendet haben ----------
  FS.fame = function (n) { const l = []; for (const id in S.pl) { const p = S.pl[id]; if (!p.ret) continue; const aw = p.aw || []; let a = 0; aw.forEach(x => { a += x[1] === 'Ballon d’Or' ? 14 : /Weltauswahl|Golden|Goldener/.test(x[1]) ? 4 : 1.5; }); const sp = G.apps(p), gl = G.goals(p), pk = p.pk || p.r; if (pk < 80 && !a) continue; l.push([(pk - 70) * 3 + a + sp * 0.02 + gl * 0.06 + (p.i ? p.i[0] * 0.08 : 0), p, sp, gl, aw.length]); } return l.sort((x, y) => y[0] - x[0]).slice(0, n || 30); };

  // =====================================================================================================
  const U = FS.UI; if (!U || typeof document === 'undefined') return;
  const esc = U.esc, $ = id => document.getElementById(id), done = msg => { FS.Store.save(); U.render(true); if (msg) U.toast(msg); }, kpi = (v, t) => '<div class="kpi"><b>' + v + '</b><span>' + t + '</span></div>';
  const HT = [['rueckblick', 'Saisonrückblick'], ['vorschau', 'Saisonvorschau'], ['sieger', 'Titelträger'], ['ehrungen', 'Ballon d’Or & Ehrungen'], ['ruhm', 'Ruhmeshalle'], ['rekorde', 'Rekorde'], ['europa', 'Fünfjahreswertung'], ['news', 'Alle Meldungen']];

  // Kopf des Spielberichts: Zuschauer, Wetter, Schiedsrichter
  U.fxInfo = function (f) { try { const a = FS.att(f), c = typeof f.h === 'number' ? S.clubs[f.h] : null, w = FS.wx(f), rf = FS.ref(f), l = []; if (a) l.push(num(a) + ' Zuschauer' + (c && a >= FS.stadium(c) * 0.995 ? ' (ausverkauft)' : '')); if (w) l.push(WX[w]); if (rf && f.done) l.push(RF[rf]); return l.length ? '<div class="center mut small" style="margin-top:4px">' + l.join(' · ') + '</div>' : ''; } catch (e) { return ''; } };

  // Spielervergleich
  U.acts.cmpset = el => { FS._cmp = +el.dataset.id; U.render(true); U.toast('Gemerkt. Öffne jetzt einen zweiten Spieler und klicke dort auf „Vergleichen“.'); };
  U.pages.compare = function (a, b) { const p = S.pl[+a], q = S.pl[+b]; if (!p || !q) return '<div class="card empty">Für den Vergleich fehlen zwei Spieler. Öffne einen Spieler und klicke auf „Vergleichen“.</div>';
    const av = x => (x.s[4] ? x.s[3] / x.s[4] / 10 : 0), row = (t, f, fmt, low) => { const x = f(p), y = f(q), bx = low ? x < y : x > y, by = low ? y < x : y > x, s = v => (fmt ? fmt(v) : v); return '<tr><td class="n ' + (bx ? 'b hl' : '') + '">' + s(x) + '</td><td class="c mut small">' + t + '</td><td class="' + (by ? 'b hl' : '') + '">' + s(y) + '</td></tr>'; };
    const head = x => '<div class="center">' + U.face(x, 72) + '<div class="b lk" style="margin-top:6px" data-go="player/' + x.id + '">' + esc(x.n) + '</div><div class="mut small">' + FS.POSN[x.pos] + ' · ' + (x.cl && S.clubs[x.cl] ? esc(S.clubs[x.cl].n) : x.ret ? 'Karriere beendet' : 'ohne Verein') + '</div></div>';
    return '<h1>Spielervergleich</h1><section class="card"><div class="grid g2e">' + head(p) + head(q) + '</div><table class="cmp mt"><tbody>' + row('Stärke', x => Math.round(x.r)) + row('Alter', x => age(x), null, 1) + row('Talent (kann werden)', x => Math.round(Math.max(x.pot || 0, x.r))) + row('Bestwert', x => Math.round(x.pk || x.r)) + row('Marktwert', x => (x.ret ? 0 : FS.val(x)), v => FS.money(v)) + row('Gehalt im Jahr', x => (x.ret ? 0 : FS.wage(x, x.cl ? S.clubs[x.cl] : null)), v => FS.money(v)) +
      '<tr class="sbh"><td colspan="3" class="c">Diese Saison</td></tr>' + row('Spiele', x => x.s[0]) + row('Tore', x => x.s[1]) + row('Vorlagen', x => x.s[2]) + row('Note im Schnitt', av, v => (v ? v.toFixed(1).replace('.', ',') : '–')) +
      '<tr class="sbh"><td colspan="3" class="c">Ganze Laufbahn</td></tr>' + row('Spiele', x => G.apps(x)) + row('Tore', x => G.goals(x)) + row('Länderspiele', x => x.i[0]) + row('Länderspieltore', x => x.i[1]) + row('Ehrungen', x => (x.aw || []).length) + '</tbody></table></section>'; };
  { const o = U.pages.player; U.pages.player = function (id) { let h = o.apply(this, arguments); try { const p = S.pl[+id]; if (!p || typeof h !== 'string') return h; const a = FS._cmp && FS._cmp !== p.id ? S.pl[FS._cmp] : null, c = p.cl ? S.clubs[p.cl] : null; if (c) FS.numbers(c);
    const bar = '<div class="row wrap mb" style="gap:8px 14px">' + (a ? '<button class="btn sm primary" data-go="compare/' + a.id + '/' + p.id + '">Mit ' + esc(a.n) + ' vergleichen</button>' : '') + '<button class="btn sm" data-act="cmpset" data-id="' + p.id + '">' + (a ? 'Stattdessen diesen merken' : 'Vergleichen') + '</button>' + (p.ret ? '' : '<span class="mut small">' + (c && p.no && p.nc === c.id ? 'Rückennummer <b>' + p.no + '</b> · ' : '') + 'Gehalt etwa <b>' + FS.money(FS.wage(p, c)) + '</b> im Jahr</span>') + '</div>';
    const i = h.indexOf('<div class="kpis'); return i >= 0 ? h.slice(0, i) + bar + h.slice(i) : h + bar; } catch (e) { return h; } }; }

  // Vereinsseite: Stadion, System, Tabellenverlauf, Heim und Auswärts, Gehälter
  { const o = U.pages.club; U.pages.club = function (id) { let h = o.apply(this, arguments); try { const c = S.clubs[+id]; if (!c || typeof h !== 'string') return h; const cs = FS.course(c.lg), F = M.FORM[FS.favForm(c.id)]; let card = '';
    let fx = 0, sum = 0; for (const k in S.fx) { const f = S.fx[k]; if (f.done && f.h === c.id && !f.n && f.d >= D.mk(S.year, 7, 1)) { fx++; sum += FS.att(f); } }
    let body = '<div class="kpis mb">' + kpi(num(FS.stadium(c)), 'Plätze im Stadion') + kpi(fx ? num(Math.round(sum / fx / 10) * 10) : '–', 'Zuschauer im Schnitt') + kpi(F.join('-'), 'Lieblingssystem des Trainers') + kpi(FS.money(FS.wages(c)), 'Gehälter im Jahr') + '</div>';
    if (cs && cs.pos[c.id] && cs.pos[c.id].length >= 2) { const ps = cs.pos[c.id], Wd = 640, Hd = 150, X = i => 28 + i * (Wd - 44) / (ps.length - 1), Y = v => 14 + (v - 1) / Math.max(1, cs.n - 1) * (Hd - 34);
      body += '<div class="b">Tabellenplatz nach jedem Spieltag</div><svg viewBox="0 0 ' + Wd + ' ' + Hd + '" style="width:100%;max-width:700px;height:auto;display:block;margin-top:6px"><text x="2" y="' + (Y(1) + 4) + '" fill="var(--mut)" font-size="11">1.</text><text x="2" y="' + (Y(cs.n) + 4) + '" fill="var(--mut)" font-size="11">' + cs.n + '.</text><line x1="28" x2="' + (Wd - 16) + '" y1="' + Y(1) + '" y2="' + Y(1) + '" stroke="var(--line)"/><line x1="28" x2="' + (Wd - 16) + '" y1="' + Y(cs.n) + '" y2="' + Y(cs.n) + '" stroke="var(--line)"/><polyline fill="none" stroke="var(--hl)" stroke-width="2.5" stroke-linejoin="round" points="' + ps.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ') + '"/><circle cx="' + X(ps.length - 1).toFixed(1) + '" cy="' + Y(ps[ps.length - 1]).toFixed(1) + '" r="4" fill="var(--hl)"/><text x="' + (X(ps.length - 1) - 4).toFixed(1) + '" y="' + (Y(ps[ps.length - 1]) - 8).toFixed(1) + '" text-anchor="end" fill="var(--txt)" font-size="12" font-weight="700">Platz ' + ps[ps.length - 1] + '</text></svg><div class="mut small">' + ps.length + ' Spieltage · bester Platz ' + Math.min.apply(null, ps) + ' · schlechtester Platz ' + Math.max.apply(null, ps) + '</div>'; }
    if (cs && cs.home[c.id]) { const H = cs.home[c.id], A = cs.away[c.id], ln = (t, m, rk) => '<tr><td class="b">' + t + '</td><td class="n">' + (m[0] + m[1] + m[2]) + '</td><td class="n">' + m[0] + '</td><td class="n">' + m[1] + '</td><td class="n">' + m[2] + '</td><td class="n">' + m[3] + ':' + m[4] + '</td><td class="n b">' + m[5] + '</td><td class="n mut">Platz ' + rk + '</td></tr>';
      if (H[0] + H[1] + H[2] + A[0] + A[1] + A[2] > 0) body += '<table class="mt"><thead><tr><th></th><th class="n">Sp</th><th class="n">S</th><th class="n">U</th><th class="n">N</th><th class="n">Tore</th><th class="n">Pkt</th><th class="n">in der Liga</th></tr></thead><tbody>' + ln('Heim', H, cs.hr[c.id]) + ln('Auswärts', A, cs.ar[c.id]) + '</tbody></table>'; }
    card = U.card('Stadion, System und Saisonverlauf', body);
    const i = h.indexOf('<section class="card "><h3>Geld'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; } catch (e) { console.error(e); return h; } }; }

  // Ruhmeshalle unter „Geschichte“
  { const o = U.pages.history; if (o) U.pages.history = function (tab) { if (tab !== 'ruhm') return o.apply(this, arguments); const l = FS.fame(40);
    return '<h1>Geschichte</h1>' + U.tabs('history', HT, 'ruhm') + '<p class="mut">Die größten Spieler, die ihre Karriere beendet haben – nach Bestwert, Ehrungen, Spielen und Toren.</p>' + (l.length ? '<section class="card flat"><table><thead><tr><th class="c">#</th><th>Spieler</th><th>Position</th><th class="c">Bestwert</th><th class="n">Spiele</th><th class="n">Tore</th><th class="n">Länderspiele</th><th class="n">Ehrungen</th><th class="n">Ende</th></tr></thead><tbody>' + l.map((x, i) => { const p = x[1]; return '<tr' + (S.car && S.car.pid === p.id ? ' class="me"' : '') + '><td class="c mut">' + (i + 1) + '</td><td><span class="plc">' + U.face(p, 26) + U.pl(p) + '</span></td><td class="mut">' + FS.POSN[p.pos] + '</td><td class="c">' + U.rt(p.pk || p.r) + '</td><td class="n">' + x[2] + '</td><td class="n b">' + x[3] + '</td><td class="n">' + p.i[0] + '</td><td class="n">' + x[4] + '</td><td class="n mut">' + p.ret + '</td></tr>'; }).join('') + '</tbody></table></section>' : '<div class="card empty">Noch hat kein großer Spieler seine Karriere beendet. Die Ruhmeshalle füllt sich mit den Jahren.</div>'); }; }

  // Auslosung zum Ansehen (Pokal und K.-o.-Runden)
  U.acts.drawshow = el => { const c = S.comps[el.dataset.id]; if (!c || !c.ko || c.ko.cur < 0) return; const rd = c.ko.rounds[c.ko.cur], mine = FS.compsOf && S.car ? (S.car.mode === 'coach' ? [S.car.club || S.car.nat] : [(myP() || {}).cl, (myP() || {}).nat]) : [S.fav];
    const ties = rd.ties.slice().sort((a, b) => hash(strHash(a.a + '|' + a.b)) - hash(strHash(b.a + '|' + b.b))); U.modal('<div class="fxhd c">' + (U.clogo ? U.clogo(c, 22) : '') + '<b>' + esc(c.n) + '</b><span>Auslosung ' + esc(rd.n) + '</span></div><div id="drawBox" class="drawbox"></div><div class="row mt" style="justify-content:center"><button class="btn sm" id="drawAll">Alle Lose zeigen</button></div>');
    let i = 0; const one = () => { const b = $('drawBox'); if (!b || i >= ties.length) { clearInterval(tm); const x = $('drawAll'); if (x) x.style.display = 'none'; return; } const t = ties[i++], f = S.fx[t.f1], h = f ? f.h : t.a, a = f ? f.a : t.b, me = mine.indexOf(h) >= 0 || mine.indexOf(a) >= 0, d = document.createElement('div'); d.className = 'drawrow' + (me ? ' me' : ''); d.innerHTML = '<span class="l">' + U.team(h, 20) + '</span><span class="mut">–</span><span>' + U.team(a, 20) + '</span>'; b.appendChild(d); d.scrollIntoView({ block: 'nearest' }); };
    const tm = setInterval(one, 650); one(); const all = $('drawAll'); if (all) all.onclick = () => { while (i < ties.length) one(); one(); }; };
  { const o = U.pages.comp; U.pages.comp = function (id) { let h = o.apply(this, arguments); try { const c = S.comps[id]; if (c && c.ko && c.ko.cur >= 0 && !c.st && typeof h === 'string') { const rd = c.ko.rounds[c.ko.cur]; if (rd && rd.ties && rd.ties.length > 1 && c.ko.mode === 'draw' && rd.ties.every(t => S.fx[t.f1] && !S.fx[t.f1].done)) { const btn = '<div class="carnote row wrap sp"><span><b>' + esc(rd.n) + ' ist ausgelost.</b> ' + rd.ties.length + ' Paarungen stehen fest.</span><button class="btn sm primary" data-act="drawshow" data-id="' + esc(id) + '">Auslosung ansehen</button></div>'; const i = h.indexOf('<div class="tabs">'); h = i >= 0 ? h.slice(0, i) + btn + h.slice(i) : btn + h; } } } catch (e) {} return h; }; }

  if (!Car) return;
  // ---------- Karriere-Seiten ----------
  U.acts.cariv = el => { if (Car.interview(+el.dataset.v)) done('Das Interview ist im Kasten.'); };
  U.acts.carnatt = () => { Car.natTalk(); done(); };
  U.acts.carno = () => { const el = $('carNo'); if (!el) return; const e = Car.setNo(el.value); done(e || 'Du trägst jetzt die ' + (+el.value) + '.'); };
  U.acts.carscout = () => { const car = S.car; car.sc = { pos: +$('scPos').value, age: +$('scAge').value, fee: +$('scFee').value }; done(); };
  U.acts.carnat = el => { const car = S.car, o = car.natOff; if (!o) return; if (el.dataset.v === '0') { car.natOff = null; done('Angebot abgelehnt.'); return; } const n = (FS.country(o.nat) || {}).n || o.nat; if (!confirm('Nationaltrainer von ' + n + ' werden? Du verlässt dafür deinen Verein.')) return; if (Car.takeNat()) { FS.Season.refresh(); done('Du bist jetzt Nationaltrainer von ' + n + '.'); } };
  const achCard = function (car) { const got = car.ach || {}, l = Car.ACH.filter(a => a[3] === car.mode), n = l.filter(a => got[a[0]]).length;
    return U.card('Erfolge', '<div class="mut small mb">' + n + ' von ' + l.length + ' geschafft</div><div class="achs">' + l.map(a => '<div class="ach' + (got[a[0]] ? ' on' : '') + '"><b>' + esc(a[1]) + '</b><span>' + esc(a[2]) + '</span>' + (got[a[0]] ? '<i>' + D.short(got[a[0]]) + ' ' + D.p(got[a[0]]).y + '</i>' : '') + '</div>').join('') + '</div>'); };
  // Spieler: Interview, Vertrauen, Fans, Nummer, Nationaltrainer, Berater
  if (Car.ptabs) { const o = Car.ptabs; Car.ptabs = function (car, tab, head, main, offers, laufH, nOff) { try { const p = myP(), c = p && p.cl ? S.clubs[p.cl] : null; Car.achCheck(); let top = '';
    const iv = car.iv; if (iv && iv.a < 0) top += '<div class="carnote good"><b>Interview nach dem Spiel.</b> Reporter: „' + IQ[iv.q] + '“<div class="row wrap" style="margin-top:8px">' + IA.map((a, i) => '<button class="btn sm" data-act="cariv" data-v="' + i + '" title="' + esc(a[1]) + '">' + a[0] + '</button>').join('') + '</div><div class="mut small" style="margin-top:6px">' + IA.map(a => a[1]).join(' ') + '</div></div>';
    let b = '<div class="grid g2e"><div><div class="kpis" style="margin:0">' + kpi(Math.round(Car.trustOf(car)), 'Vertrauen des Trainers') + kpi(Math.round(Car.fansOf(car)), 'Beliebtheit bei den Fans') + (c ? kpi((FS.numbers(c), p.no), 'Rückennummer') : '') + kpi(FS.money(FS.wage(p, c)), 'Gehalt im Jahr') + '</div><div class="mut small mt">Gute Noten bringen Vertrauen – damit spielst du öfter. Tore machen dich bei den Fans beliebt.</div>' + (c ? '<div class="row wrap mt"><input id="carNo" type="number" min="1" max="99" value="' + p.no + '" style="width:80px"><button class="btn sm" data-act="carno">Nummer wechseln</button><span class="mut small">1 bis 11 nur für Stammspieler</span></div>' : '') + '</div><div><div class="b">Nationalteam</div>' + (car.tkn ? '<div class="small" style="margin:4px 0">' + esc(car.tkn.m) + '</div>' : '<div class="mut small">Frag den Nationaltrainer, wie deine Chancen stehen.</div>') + '<button class="btn sm mt" data-act="carnatt">Den Nationaltrainer fragen</button></div></div>';
    main = top + main + U.card('Ansehen, Nummer und Nationalteam', b);
    const off = (car.off || []).filter(x => S.clubs[x.c]); if (off.length) offers = U.card('Dein Berater sagt', '<table><tbody>' + off.map(x => '<tr><td class="nw">' + U.team(x.c, 20) + (x.loan ? ' <span class="pill">Leihe</span>' : x.ext ? ' <span class="pill g">Verlängerung</span>' : '') + '</td><td class="small">' + esc(Car.advise(x)) + '</td></tr>').join('') + '</tbody></table>') + offers;
    laufH = achCard(car) + laufH; } catch (e) { console.error(e); } return o.call(this, car, tab, head, main, offers, laufH, nOff); }; }
  const IQ = ['Was sagst du zu deinem Auftritt heute?', 'Du warst heute der Mann des Spiels. Wie fühlt sich das an?', 'Ein Tor in so einem Spiel – was geht dir durch den Kopf?'], IA = [['Bescheiden bleiben', '„Ich habe nur meine Arbeit gemacht.“ Der Trainer mag das.'], ['Selbstbewusst auftreten', '„Ich weiß, was ich kann.“ Die Fans lieben es, der Trainer weniger.'], ['Die Mannschaft loben', '„Ohne die Jungs geht nichts.“ Kommt überall gut an.']];
  // Trainer: Angebot als Nationaltrainer, Gehälter, Scouting, Erfolge
  if (Car.tabs) { const o = Car.tabs; Car.tabs = function (car, tab, sec, laufH, c) { try { Car.achCheck(); sec = Object.assign({}, sec);
    if (car.natOff && S.nats[car.natOff.nat]) { const n = (FS.country(car.natOff.nat) || {}).n || car.natOff.nat; sec.o = '<div class="carnote good row wrap sp"><span><b>Angebot als Nationaltrainer:</b> ' + U.flag(car.natOff.nat) + ' ' + esc(n) + ' möchte dich holen (Stärke ' + Math.round(S.nats[car.natOff.nat].lvl) + '). Du müsstest deinen Verein verlassen. Das Angebot gilt bis ' + D.short(car.natOff.exp) + '</span><span class="row"><button class="btn sm primary" data-act="carnat" data-v="1">Annehmen</button><button class="btn sm" data-act="carnat" data-v="0">Ablehnen</button></span></div>' + (sec.o || ''); }
    if (c) { const w = FS.wages(c), cap = FS.wageCap(c), pc = Math.min(100, Math.round(w / cap * 100)), sc = car.sc || { pos: 3, age: 26, fee: Math.max(5, Math.round(c.bud)) }, POS = ['Tor', 'Abwehr', 'Mittelfeld', 'Sturm'];
      let t = U.card('Gehälter', '<div class="row sp"><span>Gehälter im Jahr: <b>' + FS.money(w) + '</b> von höchstens <b>' + FS.money(cap) + '</b></span><b class="' + (w > cap ? 'cx-bad' : 'chk') + '">' + (w > cap ? 'über der Grenze' : pc + ' %') + '</b></div><div class="confbar"><i style="width:' + pc + '%"></i></div><div class="mut small mt">' + (w > cap ? 'Der Vorstand erlaubt keine Käufe mehr, bis Spieler verkauft sind.' : 'Der Vorstand gibt diese Grenze vor. Teure Stars lassen weniger Platz für weitere Käufe.') + ' Die teuersten: ' + c.sq.map(id => S.pl[id]).filter(Boolean).sort((a, b) => FS.wage(b) - FS.wage(a)).slice(0, 3).map(p => esc(p.n) + ' (' + FS.money(FS.wage(p)) + ')').join(', ') + '.</div>');
      let res = ''; if (car.sc) { const l = Car.scout(sc.pos, sc.age, sc.fee); res = l.length ? '<table class="mt"><thead><tr><th>Spieler</th><th>Verein</th><th class="n">Alter</th><th class="c">Stärke</th><th class="c">Talent</th><th class="n">Ablöse etwa</th><th class="n">Gehalt</th><th></th></tr></thead><tbody>' + l.map(x => '<tr><td>' + U.pl(x.p) + '</td><td>' + U.team(x.p.cl, 18) + '</td><td class="n">' + age(x.p) + '</td><td class="c">' + U.rt(x.p.r) + '</td><td class="c mut">' + Math.round(Math.max(x.p.pot, x.p.r)) + '</td><td class="n nw">' + FS.money(x.fee) + '</td><td class="n nw">' + FS.money(FS.wage(x.p, c)) + '</td><td class="n"><button class="btn sm primary" data-act="carwish" data-id="' + x.p.id + '">Holen</button></td></tr>').join('') + '</tbody></table><div class="mut small mt">„Holen“ macht ihn zum Wunschspieler: Der Sportdirektor verpflichtet ihn, sobald das Transferfenster offen ist und das Geld reicht.</div>' : '<div class="mut mt">Der Scout findet niemanden, der passt. Ändere Alter oder Ablöse.</div>'; }
      t += U.card('Scout: Spieler suchen', '<div class="row wrap" style="gap:8px 14px;align-items:flex-end"><label class="field">Position<select id="scPos" class="sel">' + POS.map((x, i) => '<option value="' + i + '"' + (i === sc.pos ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="field">höchstens Jahre alt<input id="scAge" type="number" min="17" max="38" value="' + sc.age + '" style="width:90px"></label><label class="field">Ablöse bis (Mio. €)<input id="scFee" type="number" min="0" value="' + sc.fee + '" style="width:110px"></label><button class="btn primary" data-act="carscout">Suchen</button></div>' + res);
      sec.t = t + (sec.t || ''); }
    laufH = achCard(car) + laufH; } catch (e) { console.error(e); } return o.call(this, car, tab, sec, laufH, c); }; }
})(typeof window !== 'undefined' ? window : globalThis);
