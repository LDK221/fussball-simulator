/* Fußball-Welt-Simulator – Spiel live ansehen: Menü vor dem Anpfiff und laufendes Spiel mit tickender Uhr */
(function (g) {
  'use strict';
  const FS = g.FS, D = FS.D, C = FS.Comp, U = FS.UI, esc = U.esc; let S = null; FS._subs.push(s => S = s);
  const $ = id => document.getElementById(id);
  const roundName = (f, comp) => f.kr != null && comp.ko ? comp.ko.rounds[f.kr].n + (f.leg === 2 ? ' · Rückspiel' : comp.ko.rounds[f.kr].legs === 2 ? ' · Hinspiel' : '') : f.g != null ? 'Gruppe ' + C.GL[f.g] + ' · ' + f.r + '. Spieltag' : f.r ? f.r + '. Spieltag' : '';
  const head = (f, comp) => '<div class="center mut small" data-go="comp/' + esc(comp.id || '') + '" style="cursor:pointer">' + (U.clogo ? U.clogo(comp, 18) + ' ' : '') + esc(comp.n || '') + (roundName(f, comp) ? ' · ' + esc(roundName(f, comp)) : '') + ' · ' + D.fmt(f.d) + (f.n ? ' · neutraler Platz' : '') + '</div>';
  const side = (id, cls) => '<div class="lv-team ' + cls + '">' + U.crest(id, 72) + '<div class="tn">' + esc(FS.tn(id)) + '</div></div>';
  const squad = id => { try { return (FS.isNat(id) ? FS.Nat.squad(id) : typeof id === 'number' && S.clubs[id] ? S.clubs[id].sq.map(x => S.pl[x]).filter(Boolean) : []).filter(p => !(p.inj > S.day)).sort((a, b) => b.r - a.r).slice(0, 3); } catch (e) { return []; } };

  // ---------- Statistik eines Spiels (frac: Anteil der gespielten Zeit, hg/ag: Tore bis jetzt) ----------
  U.matchStats = function (f, frac, hg, ag) {
    const s = f.st; if (!s) return '<div class="empty">Zu diesem Spiel gibt es keine Statistik.</div>'; if (hg == null) { hg = f.hg; ag = f.ag; }
    const part = (v, min) => Math.max(min || 0, Math.round(v * frac)), row = (a, n, b, pct) => { const tot = a + b || 1; return '<div class="st-row"><b>' + a + (pct ? ' %' : '') + '</b><div><div class="mut small">' + n + '</div><div class="st-bar"><i style="width:' + (a / tot * 100).toFixed(0) + '%"></i></div></div><b>' + b + (pct ? ' %' : '') + '</b></div>'; };
    const sh0 = part(s[1], hg), sh1 = part(s[2], ag);
    return '<div class="st">' + row(s[0], 'Ballbesitz', 100 - s[0], 1) + row(sh0, 'Torschüsse', sh1) + row(Math.min(sh0, part(s[3], hg)), 'Schüsse aufs Tor', Math.min(sh1, part(s[4], ag))) + row(part(s[5]), 'Ecken', part(s[6])) + row(part(s[7]), 'Fouls', part(s[8])) + '</div>';
  };

  // ---------- Menü vor dem Anpfiff ----------
  U.prematch = function (f) {
    const comp = S.comps[f.c] || {}, a = FS.T(f.h), b = FS.T(f.a), tot = Math.max(1, a.r + b.r);
    let pos = null; if (comp.lg) { try { const tb = C.table(comp); pos = [f.h, f.a].map(t => { const r = tb.filter(x => x.t === t)[0]; return r && r.p ? r.pos + '. Platz' : '–'; }); } catch (e) { pos = null; } }
    const cmp = (l, m, r) => '<div class="pm-row"><div class="l">' + l + '</div><div class="m">' + m + '</div><div class="r">' + r + '</div></div>';
    const stars = id => squad(id).map(p => '<div class="pm-pl">' + U.face(p, 34) + '<div><div class="b">' + esc(p.n) + '</div><div class="mut small">' + FS.POSN[p.pos] + ' · Stärke ' + Math.round(p.r) + '</div></div></div>').join('') || '<div class="mut small">–</div>';
    let h = '<div class="live pre' + (f.fin && !comp.friendly ? ' final' : '') + '">' + head(f, comp) + (f.fin && !comp.friendly ? '<div class="lv-fin">FINALE – heute geht es um den Titel</div>' : '') + '<div class="lv-board">' + side(f.h, 'h') + '<div class="lv-mid"><div class="vs">VS</div><div class="mut small">' + D.fmt(f.d) + '</div>' + (f.agg ? '<div class="mut small">Hinspiel ' + f.agg[0] + ':' + f.agg[1] + '</div>' : '') + '</div>' + side(f.a, 'a') + '</div>';
    h += '<div class="pm-bar"><i style="width:' + (a.r / tot * 100).toFixed(1) + '%"></i></div>';
    h += cmp('<b>' + Math.round(a.r) + '</b>', 'Stärke', '<b>' + Math.round(b.r) + '</b>');
    if (pos) h += cmp(pos[0], 'Tabelle', pos[1]);
    if (a.club || b.club) h += cmp(a.club && a.club.fl ? U.form(a.club.fl) : '–', 'Form', b.club && b.club.fl ? U.form(b.club.fl) : '–');
    if (a.club && b.club && a.club.coach && b.club.coach) h += cmp(esc(a.club.coach.n), 'Trainer', esc(b.club.coach.n));
    h += '<div class="pm-stars"><div>' + stars(f.h) + '</div><div class="mut small center">Beste<br>Spieler</div><div>' + stars(f.a) + '</div></div>';
    h += '<div class="pm-go"><button class="btn primary big" data-act="simfx" data-id="' + f.id + '">Anpfiff – Spiel live ansehen</button><button class="btn" data-act="siminst" data-id="' + f.id + '">Nur das Ergebnis</button></div>';
    h += '<details class="setres"><summary>Ergebnis selbst bestimmen</summary><div class="row wrap" style="justify-content:center"><input id="frH" type="number" min="0" max="20" value="1" aria-label="Tore ' + esc(a.n) + '"><b>:</b><input id="frA" type="number" min="0" max="20" value="0" aria-label="Tore ' + esc(b.n) + '">' + (f.ko ? '<label class="mut small">bei Gleichstand gewinnt im Elfmeterschießen <select id="frW" class="sel"><option value="h">' + esc(a.n) + '</option><option value="a">' + esc(b.n) + '</option></select></label>' : '') + '<button class="btn" data-act="setres" data-id="' + f.id + '">Ergebnis festlegen</button></div></details></div>';
    return h;
  };

  // ---------- laufendes Spiel ----------
  const stop = () => { if (U._lv) { clearInterval(U._lv); U._lv = null; } if (U.crowd) U.crowd(false); };
  const snd = k => { const m = document.getElementById('modal'); if (U.snd && m && !m.hidden && document.getElementById('liveRoot')) U.snd(k); }; /* Ton nur, solange das Live-Fenster offen ist */
  const close0 = U.closeModal; U.closeModal = function () { stop(); if (FS.Career) FS.Career._snap = null; document.getElementById('modal').classList.remove('wide'); close0(); };
  U.live = function (fid, o) {
    o = o || {}; stop(); document.getElementById('modal').classList.remove('wide'); const f = S.fx[fid]; if (!f || !f.done) return; if (!f.ev) { U.match(fid); return; }
    const canCoach = o.own != null && !!(FS.Career && FS.Career._snap && FS.Career._snap.fid === fid);
    const comp = S.comps[f.c] || {}, evs = f.ev.slice(), isGoal = e => e[1] === 'g' || e[1] === 'p' || e[1] === 'o';
    // Stimmung: ein paar Szenen ohne Folgen (Chancen, Paraden, Ecken) – fest je Spiel, damit es beim Wiederansehen gleich bleibt
    const ra = FS.T(f.h).r, rb = FS.T(f.a).r, SC = ['Große Chance für {t} – knapp vorbei!', 'Starke Parade! Der Torwart rettet gegen {t}.', 'Ecke für {t}.', '{t} macht jetzt Druck.', 'Schuss von {t} – drüber.', 'Freistoß für {t} in guter Position – in die Mauer.', 'Pfosten! Glück für den Gegner von {t}.', 'Konter von {t}, aber der letzte Pass kommt nicht an.', 'Abseits – {t} wird zurückgepfiffen.', 'Kopfball von {t} – der Torwart hat ihn sicher.'];
    for (let k = 0; k < 11; k++) { const hsh = FS.hash(f.id + 'szene' + k), m = 2 + hsh % 87, sd = ((hsh >>> 8) % 1000) / 1000 < 0.5 + (ra - rb) * 0.02 ? 0 : 1; evs.push([m, 'c', sd, 0, (hsh >>> 18) % SC.length]); }
    evs.sort((x, y) => x[0] - y[0] || (x[1] === 'c' ? -1 : 1));
    const last = f.ev.reduce((m, e) => Math.max(m, e[0]), 0), end = f.et ? 120 : Math.max(90, last);
    const mm = m => f.et || m <= 90 ? m + '\'' : '90+' + (m - 90) + '\'';
    const fin = !!f.fin && !comp.friendly;
    let h = '<div class="live' + (fin ? ' final' : '') + '" id="liveRoot">' + head(f, comp) + (fin ? '<div class="lv-fin">FINALE</div>' : '') + '<div class="lv-board">' + side(f.h, 'h') + '<div class="lv-mid"><div class="lv-clock"><i class="dot"></i><span id="lvMin">0\'</span></div><div class="big" id="lvScore">0 : 0</div><div class="mut small" id="lvPhase">Anpfiff</div></div>' + side(f.a, 'a') + '<div class="lv-goal" id="lvGoal" hidden></div></div>';
    h += '<div class="lv-bar" id="lvBar"><i id="lvFill"></i><span class="ht" style="left:' + (45 / end * 100) + '%"></span>' + (f.et ? '<span class="ht" style="left:' + (90 / end * 100) + '%"></span>' : '') + '</div>';
    h += '<div class="lv-ctrl" id="lvCtrl"><button class="btn sm" id="lvPause">Pause</button><span class="seg"><button class="btn sm on" data-v="1">1×</button><button class="btn sm" data-v="3">3×</button><button class="btn sm" data-v="8">8×</button></span><button class="btn sm primary" id="lvSkip">Zum Abpfiff</button>' + (U.sndBtn ? U.sndBtn() : '') + (canCoach ? '<button class="btn sm gold" id="lvCoachBtn">Eingreifen</button>' : '') + '</div><div class="lv-coach" id="lvCoach" hidden></div>';
    h += '<div class="lv-tabs" id="lvTabs"><button class="on" data-t="feed">Ticker</button><button data-t="xi">Aufstellung</button><button data-t="st">Statistik</button></div><div class="lv-panel" id="lvPanel" hidden></div>';
    h += '<div class="lv-feed" id="lvFeed"><div class="lv-ev info"><span class="m">1\'</span><span>Anpfiff! Der Ball rollt.</span><span></span></div>' + (fin ? '<div class="lv-ev goal"><span class="m">★</span><span><b>Finale – ' + esc(comp.n || '') + '.</b> ' + esc(FS.tn(f.h)) + ' gegen ' + esc(FS.tn(f.a)) + '. Heute geht es um den Titel' + (f.n ? ', gespielt wird auf neutralem Platz' : '') + '. Die Mannschaften kommen aufs Feld.</span><span></span></div>' : '') + '</div></div>';
    U.modal(h);
    let t = 0, i = 0, sp = 1, paused = false, hg = 0, ag = 0, half = 0, pens = null, done = false, tab = 'feed', hold = 0, quiet = false; const subs = {}, ins = [[], []], inAll = {}; f.ev.forEach(e => { if (e[1] === 's') inAll[e[3]] = 1; });
    const xi = () => { if (!f.l) return '<div class="empty">Zu diesem Spiel gibt es keine Aufstellung.</div>'; const col = (l, sd) => { let o = ''; const nt = {}; for (let k = 0; k < l.length; k += 2) nt[l[k]] = l[k + 1]; for (let k = 0; k < l.length; k += 2) { const p = S.pl[l[k]]; if (!p || inAll[p.id]) continue; o += '<div class="xi-pl' + (subs[p.id] ? ' out' : '') + '"><span class="mut">' + FS.POS[p.pos] + '</span>' + U.face(p, 24) + '<span class="nm">' + esc(p.n) + '</span>' + (subs[p.id] ? '<span class="mut small">↓ ' + subs[p.id] + '\'</span>' : '') + (done ? '<b>' + U.note(l[k + 1]) + '</b>' : '') + '</div>'; } ins[sd].forEach(x => { const p = S.pl[x[0]]; if (p) o += '<div class="xi-pl in"><span class="mut">' + FS.POS[p.pos] + '</span>' + U.face(p, 24) + '<span class="nm">' + esc(p.n) + '</span><span class="small" style="color:var(--acc)">↑ ' + x[1] + '\'</span>' + (done && nt[p.id] ? '<b>' + U.note(nt[p.id]) + '</b>' : '') + '</div>'; }); return o; }; return '<div class="xi"><div><div class="fxh">' + esc(FS.tn(f.h)) + '</div>' + col(f.l[0], 0) + '</div><div><div class="fxh">' + esc(FS.tn(f.a)) + '</div>' + col(f.l[1], 1) + '</div></div>'; };
    const panel = () => { const p = $('lvPanel'), fd = $('lvFeed'); if (!p || !fd) return; fd.hidden = tab !== 'feed'; p.hidden = tab === 'feed'; if (tab === 'xi') p.innerHTML = xi(); else if (tab === 'st') p.innerHTML = U.matchStats(f, done ? 1 : t / end, done ? f.hg : hg, done ? f.ag : ag); };
    const cheer = (e, p) => { const el = $('lvGoal'); if (!el || sp > 3 || quiet) return; el.innerHTML = (p ? U.face(p, 92) : U.crest(e[2] ? f.a : f.h, 80)) + '<div><div class="tor">TOR!</div><div class="who">' + (p ? esc(p.n) : e[1] === 'o' ? 'Eigentor' : esc(FS.tn(e[2] ? f.a : f.h))) + '</div><div class="mut">' + esc(FS.tn(e[2] ? f.a : f.h)) + ' · ' + mm(e[0]) + '</div></div>'; el.hidden = false; el.className = 'lv-goal show' + (e[2] ? ' a' : ' h'); hold = Math.round(16 / sp); };
    const feed = (cls, m, txt, sc) => { const el = $('lvFeed'); if (!el) return; const d = document.createElement('div'); d.className = 'lv-ev ' + cls; d.innerHTML = '<span class="m">' + m + '</span><span>' + txt + '</span><span class="sc">' + (sc || '') + '</span>'; el.insertBefore(d, el.firstChild); };
    const mark = (e, cls) => { const b = $('lvBar'); if (!b) return; const s = document.createElement('span'); s.className = 'mk ' + cls + (e[2] ? ' a' : ' h'); s.style.left = Math.min(100, e[0] / end * 100) + '%'; b.appendChild(s); };
    const show = e => {
      const p = S.pl[e[3]], tm = esc(FS.tn(e[2] ? f.a : f.h)), nm = p ? '<b>' + esc(p.n) + '</b>' : '', sd = e[2] ? ' a' : ' h';
      if (isGoal(e)) {
        if (e[2]) ag++; else hg++; const as = S.pl[e[4]]; if (!quiet && sp < 99) snd('goal');
        feed('goal' + sd, mm(e[0]), '<b class="tor">TOR für ' + tm + '!</b> ' + (e[1] === 'o' ? 'Eigentor' : (nm || 'Treffer') + (e[1] === 'p' ? ' verwandelt den Elfmeter' : '') + (as ? ' <span class="mut">· Vorlage ' + esc(as.n) + '</span>' : '')), hg + ':' + ag);
        const sc = $('lvScore'); if (sc) { sc.textContent = hg + ' : ' + ag; sc.classList.remove('flash'); void sc.offsetWidth; sc.classList.add('flash'); } mark(e, 'g'); cheer(e, e[1] === 'o' ? null : p);
      } else if (e[1] === 'y') feed('card' + sd, mm(e[0]), '<i class="cd y"></i> Gelb für ' + (nm || tm) + ' <span class="mut">(' + tm + ')</span>');
      else if (e[1] === 'yr') { if (!quiet && sp < 99) snd('card'); feed('red' + sd, mm(e[0]), '<i class="cd y"></i><i class="cd r"></i> <b>Gelb-Rot!</b> ' + (nm || tm) + ' muss vom Platz <span class="mut">(' + tm + ')</span>'); mark(e, 'r'); }
      else if (e[1] === 'r') { if (!quiet && sp < 99) snd('card'); feed('red' + sd, mm(e[0]), '<i class="cd r"></i> <b>Rote Karte!</b> ' + (nm || tm) + ' fliegt vom Platz <span class="mut">(' + tm + ')</span>'); mark(e, 'r'); }
      else if (e[1] === 's') { const o = S.pl[e[4]]; subs[e[4]] = e[0]; ins[e[2]].push([e[3], e[0]]); feed('info' + sd, mm(e[0]), 'Wechsel bei ' + tm + ': ' + (nm || '') + ' kommt' + (o ? ' für ' + esc(o.n) : '') + '.'); }
      else if (e[1] === 'c') feed('info' + sd, mm(e[0]), SC[e[4]].replace('{t}', tm));
      else if (e[1] === 'i') feed('info' + sd, mm(e[0]), '✚ ' + (nm || tm) + ' verletzt sich und muss raus <span class="mut">(' + tm + ')</span>');
    };
    const setPause = () => { const b = $('lvPause'); if (b) b.textContent = paused ? 'Weiter' : 'Pause'; const r = $('liveRoot'); if (r) r.classList.toggle('paused', paused); };
    const coach = () => { if (!canCoach || done || pens || t > 90) return; const c = $('lvCoach'); if (!c) return; paused = true; setPause(); if (FS.Career.intervene(fid, Math.max(1, Math.floor(t)), hg + ':' + ag, () => { c.hidden = true; paused = false; setPause(); })) c.hidden = false; else { paused = false; setPause(); } };
    const phase = () => { if (!phase.p && !f.et && t >= 76 && t < 88 && Math.abs(hg - ag) <= 1) { phase.p = 1; const bh = hg < ag || (hg === ag && FS.T(f.h).r >= FS.T(f.a).r); feed('info', mm(Math.floor(t)), '<b>Schlussphase.</b> ' + esc(FS.tn(bh ? f.h : f.a)) + (hg === ag ? ' drückt auf den Siegtreffer.' : ' wirft alles nach vorne und drängt auf den Ausgleich.')); } if (!phase.n && !f.et && t >= 90) { phase.n = 1; const mx = Math.max.apply(null, [90].concat((f.ev || []).map(e => e[0]))); feed('info', "90'", 'Die reguläre Spielzeit ist um. Es gibt ' + Math.max(2, Math.min(8, mx - 90 + 2)) + ' Minuten Nachspielzeit.', hg + ':' + ag); } if (!half && t >= 45) { half = 1; feed('info', '45\'', 'Halbzeit. ' + (hg === ag ? (hg ? 'Es steht unentschieden – alles offen.' : 'Noch keine Tore.') : esc(FS.tn(hg > ag ? f.h : f.a)) + ' führt' + (Math.abs(hg - ag) >= 2 ? ' klar.' : ' knapp.')), hg + ':' + ag); if (!quiet && sp < 99) snd('half'); if (canCoach && !quiet && sp < 99) coach(); } if (half === 1 && f.et && t >= 90) { half = 2; feed('info', '90\'', 'Es steht unentschieden – es gibt Verlängerung!', hg + ':' + ag); } const el = $('lvPhase'); if (el) el.textContent = t < 45 ? '1. Halbzeit' : t < 90 ? '2. Halbzeit' : f.et ? 'Verlängerung' : 'Nachspielzeit'; };
    const finish = () => {
      if (done) return; done = true; stop(); if (FS.Career) FS.Career._snap = null; if (!$('liveRoot')) return; { const c = $('lvCoach'); if (c) c.hidden = true; }
      $('lvScore').textContent = f.hg + ' : ' + f.ag; $('lvMin').textContent = 'Ende'; $('lvFill').style.width = '100%'; $('liveRoot').classList.add('over');
      $('lvPhase').textContent = f.pk ? 'Elfmeterschießen ' + f.pk[0] + ':' + f.pk[1] : f.et ? 'nach Verlängerung' : 'Abpfiff';
      const w = f.w != null ? f.w : f.hg > f.ag ? f.h : f.ag > f.hg ? f.a : null;
      feed('info end', 'Ende', '<b>Abpfiff!</b> ' + (w != null ? esc(FS.tn(w)) + ' gewinnt' + (f.pk ? ' im Elfmeterschießen (' + f.pk[0] + ':' + f.pk[1] + ')' : f.et ? ' nach Verlängerung' : '') + '.' : 'Die Teams trennen sich unentschieden.'), f.hg + ':' + f.ag);
      // Spieler des Spiels
      let mvp = null, mn = 0; if (f.l) for (let s2 = 0; s2 < 2; s2++) for (let k = 0; k < f.l[s2].length; k += 2) if (f.l[s2][k + 1] > mn && S.pl[f.l[s2][k]]) { mn = f.l[s2][k + 1]; mvp = S.pl[f.l[s2][k]]; }
      if (mvp) feed('info', '★', '<b>Spieler des Spiels:</b> ' + esc(mvp.n) + ' <span class="mut">· Note ' + U.note(mn) + '</span>', '');
      snd(fin && w != null ? 'cup' : 'end');
      if (fin && w != null) { feed('goal', '★', '<b>Siegerehrung:</b> ' + esc(FS.tn(w)) + ' gewinnt ' + esc(comp.n || 'den Titel') + '! Die Mannschaft stemmt den Pokal in die Höhe, die Fans feiern.', ''); const ge = $('lvGoal'); if (ge) { ge.innerHTML = '<div class="confetti">' + Array.from({ length: 26 }, (x, k) => '<i style="left:' + (k * 4 + (k % 3)) + '%;animation-delay:' + (k % 7) * 0.22 + 's;background:' + ['#ffd24a', '#3ddc84', '#ffffff', '#ff6b6b', '#5ab0ff'][k % 5] + '"></i>').join('') + '</div>' + U.crest(w, 96) + '<div><div class="tor">SIEGER</div><div class="who">' + esc(FS.tn(w)) + '</div><div class="mut">' + esc(comp.n || '') + (mvp ? ' · Spieler des Spiels: ' + esc(mvp.n) : '') + '</div></div>'; ge.className = 'lv-goal show cup'; ge.hidden = false; ge.onclick = () => { ge.hidden = true; }; } }
      if (FS.Career && FS.Career.afterLive) FS.Career.afterLive(f, feed);
      const more = comp.id && !comp.st && FS.Sim.open(comp).length;
      $('lvCtrl').innerHTML = '<button class="btn sm" data-fx="' + f.id + '">Spielbericht mit Noten</button>' + (more ? '<button class="btn sm primary" data-act="simone" data-id="' + esc(comp.id) + '">Nächstes Spiel live</button>' : '') + '<button class="btn sm" id="lvClose">Schließen</button>';
      $('lvClose').onclick = U.closeModal; { const ge = $('lvGoal'); if (ge && !(fin && w != null)) ge.hidden = true; } panel();
    };
    const tick = () => {
      if (!$('liveRoot') || $('modal').hidden) { stop(); return; } if (paused || done) return;
      if (hold > 0) { if (--hold === 0) { const el = $('lvGoal'); if (el) el.hidden = true; } return; }
      if (pens) { // Elfmeterschießen Schuss für Schuss
        if (++pens.w % Math.max(1, Math.round(6 / sp)) !== 0) return; const k = pens.h === f.pk[0] && pens.a === f.pk[1] ? null : pens.q.shift(); if (!k) { finish(); return; }
        if (k[1]) pens[k[0]]++; $('lvPhase').textContent = 'Elfmeterschießen ' + pens.h + ':' + pens.a; feed(k[1] ? 'goal ' + k[0] : 'info ' + k[0], 'Elfm.', (k[1] ? '<span class="evt g">Tor</span> Drin! ' : '✗ Verschossen! ') + esc(FS.tn(k[0] === 'h' ? f.h : f.a)), pens.h + ':' + pens.a); return;
      }
      t = Math.min(end, t + 0.2 * sp);
      while (i < evs.length && evs[i][0] <= t) show(evs[i++]);
      phase(); if (t > 90) { const cb = $('lvCoachBtn'); if (cb) cb.hidden = true; } if (tab !== 'feed') panel(); $('lvMin').textContent = mm(Math.max(1, Math.floor(t))); $('lvFill').style.width = (t / end * 100) + '%';
      if (t >= end) {
        if (!f.pk) { finish(); return; }
        // Reihenfolge der Schützen nachstellen: abwechselnd, Fehlschüsse gleichmäßig verteilt
        const n = Math.max(f.pk[0], f.pk[1], 5), q = [], miss = (tot, hit) => { const m = {}; let left = tot - hit; for (let x = tot - 1; x >= 0 && left > 0; x -= 2) { m[x] = 1; left--; } for (let x = 0; x < tot && left > 0; x++) if (!m[x]) { m[x] = 1; left--; } return m; };
        const mh = miss(n, f.pk[0]), ma = miss(n, f.pk[1]); for (let x = 0; x < n; x++) { q.push(['h', !mh[x]]); q.push(['a', !ma[x]]); }
        pens = { h: 0, a: 0, q: q, w: 0 }; feed('info', '120\'', 'Keine Entscheidung – <b>Elfmeterschießen!</b>', hg + ':' + ag); $('lvMin').textContent = 'Elfm.';
      }
    };
    $('lvPause').onclick = () => { paused = !paused; setPause(); if (!paused) { const c = $('lvCoach'); if (c) c.hidden = true; } };
    { const cb = $('lvCoachBtn'); if (cb) cb.onclick = coach; }
    if (o.from) { quiet = true; t = Math.min(end, o.from); while (i < evs.length && evs[i][0] <= t) show(evs[i++]); phase(); quiet = false; $('lvMin').textContent = mm(Math.max(1, Math.floor(t))); $('lvFill').style.width = (t / end * 100) + '%'; feed('info', mm(Math.floor(t)), '<b>Deine Änderungen sind umgesetzt</b> – weiter geht\'s.', hg + ':' + ag); }
    $('lvCtrl').querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { sp = +b.dataset.v; $('lvCtrl').querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); }; });
    $('lvTabs').querySelectorAll('button').forEach(b => { b.onclick = () => { tab = b.dataset.t; $('lvTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); panel(); }; });
    $('lvSkip').onclick = () => { sp = 99; hold = 0; while (i < evs.length) show(evs[i++]); finish(); };
    if (U.sndWire) U.sndWire(true); if (!o.from) snd('kick'); if (U.crowd) U.crowd(true);
    U._lv = setInterval(tick, 100);
  };
  // ---------- Konferenz: ein ganzer Spieltag läuft gleichzeitig, die Tabelle rechnet live mit ----------
  U.conf = function (compId, ids, pre) {
    stop(); const comp = S.comps[compId] || {}, fx = ids.map(id => S.fx[id]).filter(f => f && f.done); if (!fx.length) return; if (fx.length === 1) { U.live(fx[0].id); return; }
    const isGoal = e => e[1] === 'g' || e[1] === 'p' || e[1] === 'o', st = {}, all = [];
    fx.forEach(f => { st[f.id] = { h: 0, a: 0 }; (f.ev || []).forEach(e => { if (isGoal(e) || e[1] === 'r' || e[1] === 'yr') all.push([e, f]); }); });
    all.sort((x, y) => x[0][0] - y[0][0]); const end = Math.max(90, all.reduce((m, x) => Math.max(m, x[0][0]), 0)), anyEt = fx.some(f => f.et);
    const e0 = fx[0], title = e0.kr != null && comp.ko ? comp.ko.rounds[e0.kr].n : e0.r ? e0.r + '. Spieltag' : D.fmt(e0.d);
    const row = f => '<div class="cf-row' + (f.h === S.fav || f.a === S.fav ? ' fav' : '') + '" id="cf' + f.id + '" data-fx="' + f.id + '"><span class="tm h">' + esc(FS.tn(f.h)) + ' ' + U.crest(f.h, 20) + '</span><b class="sc" id="cfs' + f.id + '">0 : 0</b><span class="tm">' + U.crest(f.a, 20) + ' ' + esc(FS.tn(f.a)) + '</span></div>';
    let h = '<div class="live conf" id="liveRoot"><div class="center mut small">' + esc(comp.n || '') + ' · ' + esc(title) + ' · Konferenz</div><div class="lv-board slim"><div class="lv-mid"><div class="lv-clock"><i class="dot"></i><span id="lvMin">0\'</span></div><div class="mut small" id="lvPhase">Anpfiff auf allen Plätzen</div></div></div>';
    h += '<div class="lv-bar" id="lvBar"><i id="lvFill"></i><span class="ht" style="left:' + (45 / end * 100) + '%"></span></div>';
    h += '<div class="lv-ctrl" id="lvCtrl"><button class="btn sm" id="lvPause">Pause</button><span class="seg"><button class="btn sm on" data-v="1">1×</button><button class="btn sm" data-v="3">3×</button><button class="btn sm" data-v="8">8×</button></span><button class="btn sm primary" id="lvSkip">Zum Abpfiff</button>' + (U.sndBtn ? U.sndBtn() : '') + '</div>';
    h += '<div class="cf-grid' + (pre ? '' : ' one') + '"><div><div class="cf-list">' + fx.map(row).join('') + '</div><div class="lv-feed sm" id="lvFeed"></div></div>' + (pre ? '<div class="cf-tab" id="cfTab"></div>' : '') + '</div></div>';
    U.modal(h); document.getElementById('modal').classList.add('wide');
    const table = fin => {
      const el = $('cfTab'); if (!el || !pre) return; const rows = {}; pre.forEach(r => rows[r.t] = Object.assign({}, r, { pos0: r.pos, live: 0 }));
      fx.forEach(f => { const a = rows[f.h], b = rows[f.a]; if (!a || !b || f.kr != null) return; const x = fin ? f.hg : st[f.id].h, y = fin ? f.ag : st[f.id].a; a.p++; b.p++; a.gf += x; a.ga += y; b.gf += y; b.ga += x; a.live = b.live = 1; if (x > y) a.pts += 3; else if (y > x) b.pts += 3; else { a.pts++; b.pts++; } });
      const out = Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || (FS.T(y.t).r - FS.T(x.t).r));
      el.innerHTML = '<div class="fxh"><span>Live-Tabelle</span></div><table><thead><tr><th>#</th><th></th><th>Verein</th><th class="n">Sp</th><th class="n">Tore</th><th class="n">Pkt</th></tr></thead><tbody>' + out.map((r, k) => { const d = r.pos0 - (k + 1); return '<tr' + (r.t === S.fav ? ' class="fav"' : '') + '><td class="b">' + (k + 1) + '</td><td class="small" style="color:' + (d > 0 ? 'var(--up)' : d < 0 ? 'var(--red)' : 'var(--dim)') + '">' + (d > 0 ? '▲' + d : d < 0 ? '▼' + -d : '·') + '</td><td>' + U.crest(r.t, 16) + ' ' + esc(FS.tn(r.t)) + '</td><td class="n mut">' + r.p + '</td><td class="n mut">' + r.gf + ':' + r.ga + '</td><td class="n b">' + r.pts + '</td></tr>'; }).join('') + '</tbody></table>';
    };
    const feed = (cls, m, txt) => { const el = $('lvFeed'); if (!el) return; const d = document.createElement('div'); d.className = 'lv-ev ' + cls; d.innerHTML = '<span class="m">' + m + '</span><span>' + txt + '</span><span></span>'; el.insertBefore(d, el.firstChild); };
    let t = 0, i = 0, sp = 1, paused = false, done = false, half = 0;
    const show = x => {
      const e = x[0], f = x[1], s = st[f.id], p = S.pl[e[3]], game = esc(FS.tn(f.h)) + ' – ' + esc(FS.tn(f.a)), m = e[0] > 90 && !f.et ? '90+' + (e[0] - 90) + '\'' : e[0] + '\'';
      if (isGoal(e)) { if (!done) snd('goalsm'); if (e[2]) s.a++; else s.h++; const el = $('cfs' + f.id), r = $('cf' + f.id); if (el) el.textContent = s.h + ' : ' + s.a; if (r) { r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
        feed('goal', m, '<b class="tor">TOR für ' + esc(FS.tn(e[2] ? f.a : f.h)) + '!</b> ' + (e[1] === 'o' ? 'Eigentor' : p ? esc(p.n) : '') + ' <span class="mut">· ' + game + ' ' + s.h + ':' + s.a + '</span>'); table();
      } else feed('red', m, (e[1] === 'r' ? '<i class="cd r"></i> Rot' : '<i class="cd y"></i><i class="cd r"></i> Gelb-Rot') + ' für ' + (p ? esc(p.n) : '') + ' <span class="mut">· ' + game + '</span>');
    };
    const finish = () => {
      if (done) return; done = true; stop(); if (!$('liveRoot')) return; snd('end');
      fx.forEach(f => { const el = $('cfs' + f.id); if (el) el.textContent = f.hg + ' : ' + f.ag + (f.pk ? ' i. E.' : f.et ? ' n. V.' : ''); });
      $('lvMin').textContent = 'Ende'; $('lvFill').style.width = '100%'; $('lvPhase').textContent = 'Abpfiff auf allen Plätzen – klick ein Spiel für den Bericht'; $('liveRoot').classList.add('over'); table(true); feed('info end', 'Ende', '<b>Abpfiff</b> auf allen Plätzen.');
      const more = comp.id && !comp.st && FS.Sim.open(comp).length;
      $('lvCtrl').innerHTML = (more ? '<button class="btn sm primary" data-act="simroundlive" data-id="' + esc(comp.id) + '">Nächster Spieltag live</button>' : '') + '<button class="btn sm" id="lvClose">Schließen</button>'; $('lvClose').onclick = U.closeModal;
    };
    const tick = () => {
      if (!$('liveRoot') || $('modal').hidden) { stop(); return; } if (paused || done) return;
      t = Math.min(end, t + 0.2 * sp); while (i < all.length && all[i][0][0] <= t) show(all[i++]);
      if (!half && t >= 45) { half = 1; feed('info', '45\'', 'Halbzeit auf allen Plätzen.'); }
      $('lvPhase').textContent = t < 45 ? '1. Halbzeit' : t < 90 ? '2. Halbzeit' : anyEt ? 'Verlängerung' : 'Nachspielzeit'; $('lvMin').textContent = Math.max(1, Math.floor(Math.min(t, anyEt ? 120 : 90))) + '\''; $('lvFill').style.width = (t / end * 100) + '%';
      if (t >= end) finish();
    };
    table();
    $('lvPause').onclick = () => { paused = !paused; $('lvPause').textContent = paused ? 'Weiter' : 'Pause'; $('liveRoot').classList.toggle('paused', paused); };
    $('lvCtrl').querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { sp = +b.dataset.v; $('lvCtrl').querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); }; });
    $('lvSkip').onclick = () => { const d0 = done; done = true; while (i < all.length) show(all[i++]); done = d0; finish(); };
    if (U.sndWire) U.sndWire(true); snd('kick'); if (U.crowd) U.crowd(true);
    U._lv = setInterval(tick, 100);
  };
})(typeof window !== 'undefined' ? window : globalThis);
