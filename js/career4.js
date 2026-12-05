/* Fußball-Welt-Simulator – Karriere, Teil 4: Derbys, Meilensteine, Ruf als Trainer. Dazu die Erinnerung ans Sichern für Besucher der Seite im Internet.
   Alles läuft von allein – es gibt nichts einzustellen. */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, M = FS.Match, G = FS.Gen, U = FS.UI, Car = FS.Career; let S = null, dmap = null; FS._subs.push(s => { S = s; dmap = null; });
  const clamp = FS.clamp;
  // ---------- Derbys ----------
  const DERBY = [['Borussia Dortmund', 'FC Schalke 04', 'Revierderby'], ['Bayern München', 'Borussia Dortmund', 'Klassiker'], ['Hamburger SV', 'Werder Bremen', 'Nordderby'], ['Hamburger SV', 'FC St. Pauli', 'Hamburger Stadtderby'], ['1. FC Köln', 'Borussia Mönchengladbach', 'Rheinderby'], ['1. FC Köln', 'Bayer Leverkusen', 'Rheinderby'],
    ['Eintracht Frankfurt', '1. FSV Mainz 05', 'Rhein-Main-Derby'], ['VfB Stuttgart', 'Karlsruher', 'Baden-Württemberg-Derby'], ['SC Freiburg', 'VfB Stuttgart', 'Baden-Württemberg-Derby'], ['Hertha BSC', '1. FC Union Berlin', 'Berliner Stadtderby'], ['1. FC Nürnberg', 'SpVgg Greuther Fürth', 'Frankenderby'], ['Hannover 96', 'Eintracht Braunschweig', 'Niedersachsenderby'],
    ['VfL Bochum', 'FC Schalke 04', 'Ruhrderby'], ['VfL Bochum', 'Borussia Dortmund', 'Ruhrderby'], ['1. FC Kaiserslautern', '1. FSV Mainz 05', 'Rheinland-Pfalz-Derby'], ['Dynamo Dresden', '1. FC Magdeburg', 'Elb-Clásico'], ['VfL Wolfsburg', 'Hannover 96', 'Niedersachsenderby'], ['TSG Hoffenheim', 'VfB Stuttgart', 'Derby'],
    ['Manchester United', 'Manchester City', 'Manchester-Derby'], ['Manchester United', 'FC Liverpool', 'Nordwest-Derby'], ['FC Liverpool', 'FC Everton', 'Merseyside-Derby'], ['FC Arsenal', 'Tottenham Hotspur', 'Nordlondon-Derby'], ['FC Chelsea', 'FC Arsenal', 'London-Derby'], ['FC Chelsea', 'Tottenham Hotspur', 'London-Derby'], ['FC Chelsea', 'FC Fulham', 'Westlondon-Derby'],
    ['Newcastle United', 'AFC Sunderland', 'Tyne-Wear-Derby'], ['Aston Villa', 'Birmingham City', 'Birmingham-Derby'], ['West Ham United', 'FC Millwall', 'London-Derby'], ['West Ham United', 'Tottenham Hotspur', 'London-Derby'], ['Leeds United', 'Manchester United', 'Rosenderby'], ['Cardiff City', 'Swansea City', 'Südwales-Derby'], ['Norwich City', 'Ipswich Town', 'East-Anglia-Derby'], ['Crystal Palace', 'Brighton & Hove Albion', 'M23-Derby'], ['Sheffield United', 'Leeds United', 'Yorkshire-Derby'],
    ['Real Madrid', 'FC Barcelona', 'Clásico'], ['Real Madrid', 'Atlético Madrid', 'Madrider Stadtderby'], ['FC Barcelona', 'Espanyol Barcelona', 'Stadtderby von Barcelona'], ['FC Sevilla', 'Real Betis', 'Derby von Sevilla'], ['Athletic Bilbao', 'Real Sociedad', 'Baskisches Derby'], ['FC Valencia', 'UD Levante', 'Derby von Valencia'], ['FC Valencia', 'FC Villarreal', 'Derby'], ['Celta Vigo', 'Deportivo A Coruña', 'Galicisches Derby'],
    ['Inter Mailand', 'AC Mailand', 'Derby della Madonnina'], ['Juventus Turin', 'Inter Mailand', 'Derby d’Italia'], ['Juventus Turin', 'FC Turin', 'Turiner Stadtderby'], ['AS Rom', 'Lazio Rom', 'Derby della Capitale'], ['SSC Neapel', 'Juventus Turin', 'Derby'], ['SSC Neapel', 'AS Rom', 'Derby del Sole'], ['AC Florenz', 'Juventus Turin', 'Derby'], ['Atalanta Bergamo', 'Inter Mailand', 'Lombardei-Derby'],
    ['Paris Saint-Germain', 'Olympique Marseille', 'Classique'], ['Olympique Lyon', 'Olympique Marseille', 'Olympico'], ['OGC Nizza', 'AS Monaco', 'Côte-d’Azur-Derby'], ['RC Lens', 'OSC Lille', 'Derby du Nord'], ['Paris Saint-Germain', 'Paris', 'Pariser Stadtderby'], ['Stade Rennes', 'Stade Brest', 'Bretagne-Derby'], ['Stade Rennes', 'FC Lorient', 'Bretagne-Derby'],
    ['Celtic Glasgow', 'Glasgow Rangers', 'Old Firm'], ['Heart of Midlothian', 'Hibernian', 'Edinburgh-Derby'], ['Dundee', 'Dundee United', 'Dundee-Derby'], ['Ajax Amsterdam', 'Feyenoord Rotterdam', 'Klassieker'], ['Ajax Amsterdam', 'PSV Eindhoven', 'Topper'], ['Feyenoord Rotterdam', 'Sparta Rotterdam', 'Rotterdamer Stadtderby'],
    ['Benfica Lissabon', 'FC Porto', 'Clássico'], ['Benfica Lissabon', 'Sporting Lissabon', 'Derby von Lissabon'], ['FC Porto', 'Sporting Lissabon', 'Clássico'], ['Galatasaray Istanbul', 'Fenerbahçe Istanbul', 'Interkontinentales Derby'], ['Galatasaray Istanbul', 'Beşiktaş Istanbul', 'Istanbuler Derby'], ['Fenerbahçe Istanbul', 'Beşiktaş Istanbul', 'Istanbuler Derby'],
    ['Boca Juniors', 'River Plate', 'Superclásico'], ['Racing Club', 'Independiente', 'Clásico de Avellaneda'], ['Rosario Central', 'Newell\'s Old Boys', 'Clásico Rosarino'], ['San Lorenzo', 'Huracán', 'Clásico'], ['Flamengo', 'Fluminense', 'Fla-Flu'], ['Flamengo', 'Vasco da Gama', 'Clássico dos Milhões'], ['Corinthians', 'Palmeiras', 'Derby Paulista'], ['São Paulo', 'Corinthians', 'Majestoso'], ['Santos', 'Corinthians', 'Clássico Alvinegro'], ['Grêmio', 'Juventude', 'Derby'], ['Atlético Mineiro', 'Cruzeiro', 'Clássico Mineiro'], ['Bahia', 'Vitória', 'Ba-Vi']];
  const derbies = () => { if (dmap) return dmap; dmap = {}; const by = {}; Object.values(S.clubs).forEach(c => { if (by[c.n] == null) by[c.n] = c.id; }); DERBY.forEach(d => { const a = by[d[0]], b = by[d[1]]; if (a != null && b != null) dmap[a + ':' + b] = dmap[b + ':' + a] = d[2]; }); return dmap; };
  Car.derby = (a, b) => S && typeof a === 'number' && typeof b === 'number' ? derbies()[a + ':' + b] || '' : '';

  // ---------- nach jedem Spiel: Derby und Meilensteine ----------
  const MS_A = [50, 100, 150, 200, 250, 300, 400, 500], MS_G = [25, 50, 75, 100, 150, 200, 250, 300], MS_C = [50, 100, 200, 300, 400, 500, 750, 1000];
  const clubTot = (p, i) => { let n = FS.cs(p)[i]; for (let k = 0; k < p.car.length; k++) if (p.car[k][1] === p.cl) n += p.car[k][i + 2]; return n; };
  const cross = (list, before, after) => { for (let k = list.length - 1; k >= 0; k--) if (before < list[k] && list[k] <= after) return list[k]; return 0; };
  M.after.push((f, comp) => {
    const car = S && S.car; if (!car || !comp || comp.friendly || typeof f.h !== 'number' || !S.clubs[f.h]) return;
    const cid = car.mode === 'coach' ? car.club : 0, me = S.pl[car.pid], pcl = car.mode === 'player' && me && !me.ret ? me.cl : 0, t = cid || pcl; if (!t || (f.h !== t && f.a !== t)) return;
    const side = f.h === t ? 0 : 1, gf = side ? f.ag : f.hg, ga = side ? f.hg : f.ag, opp = side ? f.h : f.a, c = S.clubs[t];
    if (cid) { // Derby
      const dn = Car.derby(t, opp), dr = dn ? car.derby || (car.derby = [0, 0, 0]) : null;
      if (dn) { dr[gf > ga ? 0 : gf < ga ? 2 : 1]++; if (gf !== ga) { const win = gf > ga; car.conf = clamp((car.conf == null ? 60 : car.conf) + (win ? 3 : -3), 0, 100); c.sq.forEach(id => { const p = S.pl[id]; if (p && p.mo != null) p.mo = clamp(p.mo + (win ? 5 : -4), 0, 100); });
        FS.news('coach', (win ? 'Derbysieg! ' : 'Derby verloren: ') + FS.tn(f.h) + ' – ' + FS.tn(f.a) + ' ' + f.hg + ':' + f.ag + ' (' + dn + '). ' + (win ? 'Die Fans feiern, der Vorstand ist begeistert.' : 'Die Fans sind sauer, der Vorstand auch.'), 'career', 1); } }
      const r = car.rec, n = r ? r[0] + r[1] + r[2] : 0; if (MS_C.indexOf(n) >= 0 && car.msC !== n) { car.msC = n; FS.news('coach', 'Dein ' + n + '. Spiel als Trainer. Bilanz: ' + r[0] + ' Siege, ' + r[1] + ' Remis, ' + r[2] + ' Niederlagen.', 'career', 1); }
    }
    const ids = []; if (f.l && f.l[side]) for (let k = 0; k < f.l[side].length; k += 2) ids.push(f.l[side][k]);
    const goals = {}; (f.ev || []).forEach(e => { if ((e[1] === 'g' || e[1] === 'p') && e[2] === side && e[3]) goals[e[3]] = (goals[e[3]] || 0) + 1; });
    ids.forEach(id => { const p = S.pl[id]; if (!p || p.cl !== t || (pcl && id !== car.pid)) return; const own = id === car.pid && pcl;
      const a = clubTot(p, 0), gm = goals[id] || 0, gt = clubTot(p, 1), mg = gm ? cross(MS_G, gt - gm, gt) : 0;
      if (MS_A.indexOf(a) >= 0) FS.news('ms', p.n + ' macht sein ' + a + '. Spiel für ' + c.n + '.', 'player/' + p.id, own || a >= 200 ? 1 : 0);
      if (mg) FS.news('ms', p.n + ' schießt sein ' + mg + '. Tor für ' + c.n + '.', 'player/' + p.id, own || mg >= 100 ? 1 : 0);
      if (own) { const ta = G.apps(p), tg = G.goals(p), ca = ta % 100 === 0 ? ta : 0, cg = gm ? cross([50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800], tg - gm, tg) : 0;
        if (ca) FS.news('ms', p.n + ' bestreitet das ' + ca + '. Spiel seiner Karriere.', 'career', 1); if (cg) FS.news('ms', p.n + ' erzielt das ' + cg + '. Tor seiner Karriere.', 'career', 1); }
    });
  });

  // ---------- Ruf als Trainer: wächst mit Erfolgen, sinkt bei Entlassung – ein guter Ruf bringt bessere Jobangebote ----------
  Car.ruf = car => car.ru == null ? 50 : car.ru;
  { const o = Car.seasonEnd; Car.seasonEnd = function (Y, pos, cupR, euR) {
    const car = S.car, n0 = car ? (car.rev || []).length : 0, ru0 = car ? Car.ruf(car) : 0, j0 = car ? (car.jobs || []).length : 0; o(Y, pos, cupR, euR);
    if (!car || car.mode !== 'coach' || (car.rev || []).length === n0) return; const rv = car.rev[car.rev.length - 1]; let d = (rv.tit ? rv.tit.length : 0) * 5;
    if (rv.m === 'c' && rv.ok === 1) d += 3 + Math.min(4, (rv.min - rv.pos) * 0.5); else if (rv.m === 'c' && rv.ok === 0) d -= 2 + Math.min(3, (rv.pos - rv.min) * 0.3);
    car.ru = Math.round(clamp(Car.ruf(car) + d, 5, 99)); rv.ru = [Math.round(ru0), car.ru];
    if (car.club && car.ru >= 65 && (car.jobs || []).length === j0 && FS.R.rnd() < 0.35) Car.jobOffers(1, 1); /* ein guter Ruf spricht sich herum */
  }; }
  { const o = Car.fire; Car.fire = function () { const car = S.car, had = car && car.club; o.apply(this, arguments); if (had && car && !car.club) car.ru = Math.round(clamp(Car.ruf(car) - 6, 5, 99)); }; }

  if (!U || typeof document === 'undefined') return;
  // ---------- Anzeige: Derby in der Gegner-Vorschau ----------
  if (Car.preview) { const o = Car.preview; Car.preview = function (f, pm) { let h = o.apply(this, arguments); const car = S.car, dn = h && car && car.club ? Car.derby(f.h, f.a) : ''; if (!dn) return h;
    const box = '<div class="tipbox" style="margin-bottom:8px">🔥 <b>' + U.esc(dn) + '</b> – ein Sieg bringt Stimmung und Vertrauen, eine Niederlage kostet beides.' + (car.derby ? ' <span class="mut">Deine Derby-Bilanz: ' + car.derby[0] + ' Siege, ' + car.derby[1] + ' Remis, ' + car.derby[2] + ' Niederlagen.</span>' : '') + '</div>';
    const m = h.match(/^<div class="prev[^>]*>/); return m ? m[0] + box + h.slice(m[0].length) : box + h; }; }

  // ---------- Erinnerung ans Sichern (nur auf der Seite im Internet – zu Hause sichert der Server von allein) ----------
  if (!FS.Store.file) {
    const KEY = 'fs-bk', WEEK = 7 * 864e5, mark = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} const el = document.getElementById('bkHint'); if (el) el.remove(); };
    { const o = FS.Store.export; if (o) FS.Store.export = function () { mark(); return o.apply(this, arguments); }; }
    const remind = () => { if (!S || document.getElementById('bkHint')) return; if (S.day - D.mk(FS.DB.year, 7, 20) < 150) return; let last = 0; try { last = +localStorage.getItem(KEY) || 0; } catch (e) { return; } if (Date.now() - last < WEEK) return;
      const el = document.createElement('div'); el.id = 'bkHint'; el.className = 'bkhint'; el.innerHTML = '<span>💾 <b>Tipp:</b> Deine Welt liegt nur in diesem Browser. Sichere sie ab und zu als Datei – dann geht sie nicht verloren.</span><span class="row"><button class="btn sm primary" id="bkGo">Jetzt sichern</button><button class="btn sm" id="bkNo">Später</button></span>';
      document.body.appendChild(el); document.getElementById('bkGo').onclick = () => FS.Store.export(); document.getElementById('bkNo').onclick = mark; };
    const o = U.render; U.render = function () { const r = o.apply(this, arguments); try { remind(); } catch (e) {} return r; };
  }
})(typeof window !== 'undefined' ? window : globalThis);
