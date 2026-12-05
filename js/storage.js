/* Fußball-Welt-Simulator – Spielstand im Browser speichern (IndexedDB), als Datei sichern und laden */
(function (g) {
  'use strict';
  const FS = g.FS, X = FS.Store = {};
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('fussball-welt', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = (mode, fn) => open().then(db => new Promise((ok, no) => { const t = db.transaction('save', mode), st = t.objectStore('save'); const rq = fn(st); t.oncomplete = () => { db.close(); ok(rq && rq.result); }; t.onerror = () => { db.close(); no(t.error); }; }));
  // zwei getrennte Welten: 'main' (normaler Modus) und 'career' (Karriere, beginnt immer 2026/27)
  const SLOT = /^(main|career)[23]?$/; X.slot = 'main'; X.mslot = 'main'; X.cslot = 'career'; /* zuletzt benutzte normale Welt und zuletzt benutzte Karriere */
  try { const w = localStorage.getItem('fs-welt'), m = localStorage.getItem('fs-main'), c = localStorage.getItem('fs-car'); if (SLOT.test(w)) X.slot = w; if (/^main[23]?$/.test(m)) X.mslot = m; if (/^career[23]?$/.test(c)) X.cslot = c; } catch (e) {}
  const remember = slot => { try { if (/^career/.test(slot)) { X.cslot = slot; localStorage.setItem('fs-car', slot); } else { X.mslot = slot; localStorage.setItem('fs-main', slot); } } catch (e) {} }; remember(X.slot);
  // Sicherung als Datei: höchstens einmal pro Minute schickt der Browser den Spielstand an den kleinen Server (saves/…json). Ist der Speicher des Browsers einmal leer, wird daraus von allein geladen.
  const web = typeof location !== 'undefined' && /^http/.test(location.protocol) && /^(localhost|127.0.0.1)$/.test(location.hostname); /* Sicherung als Datei gibt es nur zu Hause mit server.js, nicht auf der Seite im Internet */ X.file = web; let bkT = 0, bkTimer = null;
  X.backup = function (slot) { const S = FS.S; if (!S || !web) return Promise.resolve(false); bkT = Date.now(); let body; try { body = JSON.stringify(S); } catch (e) { return Promise.resolve(false); } return fetch('/backup/' + (slot || X.slot), { method: 'PUT', body: body }).then(r => { if (r.ok) X.bk = Date.now(); return r.ok; }).catch(() => false); };
  const plan = () => { if (!web || bkTimer) return; bkTimer = setTimeout(() => { bkTimer = null; X.backup(); }, Math.max(2000, 60000 - (Date.now() - bkT))); };
  const fromFile = slot => !web ? Promise.resolve(null) : fetch('/backup/' + slot).then(r => r.ok ? r.json() : null).then(s => s && s.v === FS.VERSION && s.clubs && s.pl ? s : null).catch(() => null);
  const delFile = slot => { if (web) fetch('/backup/' + slot, { method: 'DELETE' }).catch(() => {}); };
  X.save = function () { const S = FS.S; if (!S) return Promise.resolve(); S.rng = FS.R.seed(); return tx('readwrite', st => st.put(S, X.slot)).then(r => { plan(); return r; }).catch(e => { console.error('Speichern fehlgeschlagen', e); X.err = String(e && e.message || e); }); };
  X.load = () => tx('readonly', st => st.get(X.slot)).catch(() => null).then(s => { if (s && s.v === FS.VERSION) { FS.setState(s); if (s.rng) FS.R.seed(s.rng); return true; } if (s) return false; const slot = X.slot; return fromFile(slot).then(b => { if (!b || X.slot !== slot) return false; FS.setState(b); if (b.rng) FS.R.seed(b.rng); X.restored = slot; return tx('readwrite', st => st.put(b, slot)).then(() => true, () => true); }); }).catch(() => false);
  X.clear = () => { delFile(X.slot); return tx('readwrite', st => st.delete(X.slot)); };
  X.setSlot = slot => { X.slot = slot; try { localStorage.setItem('fs-welt', slot); } catch (e) {} remember(slot); };
  X.has = slot => tx('readonly', st => st.getKey(slot)).then(k => k != null).catch(() => false).then(h => h || !web ? h : fetch('/backup/' + slot, { method: 'HEAD' }).then(r => r.ok).catch(() => false));
  X.drop = slot => { delFile(slot); return tx('readwrite', st => st.delete(slot)).catch(() => {}); };
  // Welt wechseln: die jetzige wird vorher gespeichert; gibt es die andere noch nicht, ist danach keine Welt geladen
  X.use = slot => X.save().then(() => X.backup()).then(() => { X.slot = slot; try { localStorage.setItem('fs-welt', slot); } catch (e) {} remember(slot); FS.setState(null); return X.load(); });
  X.export = function () {
    const S = FS.S; S.rng = FS.R.seed();
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'fussball-welt-' + FS.D.full(S.day).replace(/\./g, '-') + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  X.import = file => file.text().then(t => { const s = JSON.parse(t); if (!s || s.v !== FS.VERSION || !s.clubs || !s.pl) throw new Error('Das ist kein passender Spielstand.'); FS.setState(s); if (s.rng) FS.R.seed(s.rng); return X.save(); });
})(window);
