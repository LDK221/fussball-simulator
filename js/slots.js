/* Fußball-Welt-Simulator – Spielstände: drei normale Welten und drei Karrieren nebeneinander, mit Umschalter oben in der Leiste. */
(function (g) {
  'use strict';
  const FS = g.FS, U = FS.UI, X = FS.Store, Car = FS.Career; if (!U || typeof document === 'undefined') return; let S = null; FS._subs.push(s => S = s);
  const esc = U.esc, $ = id => document.getElementById(id);
  const SL = [['main', '🌍', 'Welt 1'], ['main2', '🌍', 'Welt 2'], ['main3', '🌍', 'Welt 3'], ['career', '🎮', 'Karriere 1'], ['career2', '🎮', 'Karriere 2'], ['career3', '🎮', 'Karriere 3']];
  const isCar = s => /^career/.test(s), def = s => SL.filter(x => x[0] === s)[0] || SL[0];
  const meta = () => { try { return JSON.parse(localStorage.getItem('fs-meta') || '{}') || {}; } catch (e) { return {}; } }, setMeta = m => { try { localStorage.setItem('fs-meta', JSON.stringify(m)); } catch (e) {} };
  const desc = () => { const car = S.car; if (car) return car.mode === 'coach' ? 'Trainer · ' + (car.club && S.clubs[car.club] ? S.clubs[car.club].n : car.nat ? FS.tn(car.nat) : 'ohne Verein') : 'Spieler · ' + ((S.pl[car.pid] || {}).n || ''); return S.fav && S.clubs[S.fav] ? 'Lieblingsverein: ' + S.clubs[S.fav].n : 'ohne Lieblingsverein'; };
  const note = () => { if (!S) return; const m = meta(); m[X.slot] = { y: S.year, t: desc() }; setMeta(m); };
  { const o = X.save; X.save = function () { try { note(); } catch (e) {} return o.apply(this, arguments); }; }
  let have = null; const refresh = () => Promise.all(SL.map(s => X.has(s[0]))).then(r => { have = {}; SL.forEach((s, i) => { have[s[0]] = r[i]; }); return have; });
  const busy = (txt, fn) => { $('busy').hidden = false; $('busyT').textContent = txt; $('busyS').textContent = ''; $('busyBar').style.width = '60%'; setTimeout(() => { Promise.resolve().then(fn).catch(e => { console.error(e); U.toast('Fehler: ' + e.message); }).then(() => { $('busy').hidden = true; }); }, 60); };
  const chk = () => (Car && Car._chk ? Car._chk() : Promise.resolve());

  U.slotsHtml = function () {
    const m = meta(), h = have || {};
    const row = s => { const act = s[0] === X.slot && !!S, ex = act || h[s[0]], i = m[s[0]];
      return '<tr><td class="b nw">' + s[1] + ' ' + s[2] + '</td><td class="' + (ex ? '' : 'mut') + '">' + (ex ? (i ? 'Saison ' + FS.seasonName(i.y) + ' · ' + esc(i.t) : 'Spielstand vorhanden') : 'leer') + '</td><td class="n nw">' +
        (act ? '<span class="pill g">aktiv</span>' : ex ? '<button class="btn sm primary" data-act="slotgo" data-id="' + s[0] + '">Laden</button> <button class="btn sm danger" data-act="slotdel" data-id="' + s[0] + '">Löschen</button>' : '<button class="btn sm" data-act="slotnew" data-id="' + s[0] + '">Neu starten</button>') + '</td></tr>'; };
    return '<table><tbody>' + SL.map(row).join('') + '</tbody></table><div class="mut small" style="margin-top:8px">Jeder Spielstand ist eine eigene Welt. Beim Wechseln wird die jetzige Welt gespeichert. Eine Karriere beginnt immer in der Saison ' + FS.seasonName(FS.DB.year) + '.</div>';
  };
  const redraw = () => { const b = $('slotBox'); if (b) b.innerHTML = U.slotsHtml(); };
  U.acts.slots = () => { U.modal('<h2 style="margin:0 0 12px">Spielstände</h2><div id="slotBox">' + U.slotsHtml() + '</div>'); refresh().then(redraw); };
  U.acts.slotgo = el => { const s = el.dataset.id, prev = X.slot; if (U.busy || s === X.slot) return; busy(def(s)[2] + ' wird geladen …', () => X.use(s).then(ok => { if (!ok) return X.use(prev).then(() => { U.toast('Dieser Spielstand konnte nicht geladen werden.'); U.render(); }); return chk().then(() => { U.closeModal(); U.go(isCar(s) ? 'career' : ''); U.render(); }); })); };
  U.acts.slotnew = el => { const s = el.dataset.id; if (U.busy) return; busy(isCar(s) ? 'Die Karriere-Welt wird aufgebaut …' : 'Die Welt wird aufgebaut …', () => (S ? X.save().then(() => X.backup()) : Promise.resolve()).then(() => { X.setSlot(s); FS.newGame(Date.now() >>> 0); return X.save(); }).then(() => chk()).then(() => refresh()).then(() => { U.closeModal(); U.go(isCar(s) ? 'career' : 'settings/start'); U.render(); })); };
  U.acts.slotdel = el => { const s = el.dataset.id; if (s === X.slot && S) { U.toast('Die aktive Welt kannst du hier nicht löschen. Lade zuerst eine andere.'); return; } if (!confirm(def(s)[2] + ' wirklich löschen? Das lässt sich nicht rückgängig machen.')) return;
    X.drop(s).then(() => { const m = meta(); delete m[s]; setMeta(m); return chk(); }).then(() => refresh()).then(() => { redraw(); if (U.route()[0] === 'settings') U.render(true); U.toast(def(s)[2] + ' ist gelöscht.'); }); };

  // Knopf oben in der Leiste: zeigt, in welcher Welt du bist
  const ctrl = $('ctrl'); if (ctrl && !$('btnWorld')) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'btnWorld'; b.title = 'Zeigt, in welcher Welt du bist. Hier wechselst du zwischen deinen Spielständen.'; b.onclick = () => U.acts.slots(); ctrl.insertBefore(b, ctrl.firstChild); }
  { const o = U.render; U.render = function () { const r = o.apply(this, arguments); try { const b = $('btnWorld'), d = def(X.slot); if (b) b.innerHTML = d[1] + ' <span class="wl">' + d[2].replace(/ (\d)$/, '</span> $1') + ' ▾'; if (S) { const m = meta()[X.slot]; if (!m || m.y !== S.year) note(); } } catch (e) {} return r; }; }
  // Karte in den Einstellungen
  { const o = U.pages.settings; U.pages.settings = function (tab) { let h = o.apply(this, arguments); if (tab) return h; if (!have) refresh().then(() => { if (U.route()[0] === 'settings') U.render(true); });
    return h.replace('<div class="grid g2e">', '<div class="grid g2e">' + U.card('Spielstände', '<div id="slotBox">' + U.slotsHtml() + '</div>')); }; }
})(typeof window !== 'undefined' ? window : globalThis);
