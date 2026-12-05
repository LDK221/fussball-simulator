/* Fußball-Welt-Simulator – Ton: Pfiff, Torjubel, Stadion. Alles wird im Browser erzeugt, es werden keine Dateien geladen. */
(function (g) {
  'use strict';
  const FS = g.FS, U = FS.UI; if (!U || typeof window === 'undefined') return;
  let ctx = null, crowd = null;
  const KEY = 'fs-ton';
  U.sndOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  const ac = () => { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ctx = new A(); } catch (e) { return null; } } if (document.hidden) return null; /* Seite im Hintergrund: kein Ton */ if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const noise = (c, dur) => { const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; };
  // Schiedsrichterpfiff: n kurze Pfiffe, der letzte länger
  const whistle = (c, n) => {
    for (let k = 0; k < n; k++) {
      const t = c.currentTime + k * 0.42, len = k === n - 1 ? 0.55 : 0.28, gn = c.createGain(); gn.connect(c.destination);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(0.07, t + 0.02); gn.gain.setValueAtTime(0.07, t + len - 0.05); gn.gain.linearRampToValueAtTime(0, t + len);
      [2150, 2420].forEach(fq => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fq; const tr = c.createOscillator(), tg = c.createGain(); tr.frequency.value = 38; tg.gain.value = 60; tr.connect(tg); tg.connect(o.frequency); o.connect(gn); o.start(t); tr.start(t); o.stop(t + len); tr.stop(t + len); });
    }
  };
  // Jubel: Rauschen durch einen Filter, schwillt an und klingt aus
  const cheer = (c, vol, dur) => {
    const s = noise(c, dur), f = c.createBiquadFilter(), gn = c.createGain(), t = c.currentTime; f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500, t + 0.5); f.frequency.linearRampToValueAtTime(900, t + dur); f.Q.value = 0.7;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.35); gn.gain.setValueAtTime(vol, t + dur * 0.45); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(c.destination); s.start(t); s.stop(t + dur);
  };
  const groan = c => { const s = noise(c, 0.9), f = c.createBiquadFilter(), gn = c.createGain(), t = c.currentTime; f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(250, t + 0.8); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.09, t + 0.15); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); s.connect(f); f.connect(gn); gn.connect(c.destination); s.start(t); s.stop(t + 0.9); };
  const fanfare = c => { [523, 659, 784, 1047, 784, 1047].forEach((fq, k) => { const t = c.currentTime + k * 0.17, o = c.createOscillator(), gn = c.createGain(); o.type = 'triangle'; o.frequency.value = fq; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(0.09, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + (k === 5 ? 0.9 : 0.3)); o.connect(gn); gn.connect(c.destination); o.start(t); o.stop(t + 1); }); };
  U.crowd = function (on) {
    if (crowd) { try { const c = crowd; c.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4); setTimeout(() => { try { c.s.stop(); } catch (e) {} }, 500); } catch (e) {} crowd = null; }
    if (!on || !U.sndOn()) return; const c = ac(); if (!c) return;
    const s = noise(c, 3), f = c.createBiquadFilter(), gn = c.createGain(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.5; gn.gain.value = 0.0001; gn.gain.linearRampToValueAtTime(0.03, c.currentTime + 1);
    s.connect(f); f.connect(gn); gn.connect(c.destination); s.start(); crowd = { s: s, g: gn };
  };
  // k: kick (Anpfiff), half (Halbzeit), end (Abpfiff), goal, goalsm (Tor auf einem anderen Platz), card, cup (Siegerehrung)
  U.snd = function (k) {
    if (!U.sndOn()) return; const c = ac(); if (!c) return;
    try { if (k === 'kick') whistle(c, 1); else if (k === 'half') whistle(c, 2); else if (k === 'end') whistle(c, 3); else if (k === 'goal') cheer(c, 0.28, 3.2); else if (k === 'goalsm') cheer(c, 0.12, 1.4); else if (k === 'card') groan(c); else if (k === 'cup') { fanfare(c); cheer(c, 0.3, 5); } } catch (e) {}
  };
  U.acts.sndset = () => { const on = !U.sndOn(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (!on) U.crowd(false); U.render(true); U.toast(on ? 'Ton ist an.' : 'Ton ist aus.'); };
  U.sndBtn = () => '<button class="btn sm" id="lvSnd" title="Ton an oder aus">' + (U.sndOn() ? 'Ton an' : 'Ton aus') + '</button>';
  U.sndWire = function (withCrowd) { const b = document.getElementById('lvSnd'); if (!b) return; b.onclick = () => { const on = !U.sndOn(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} b.textContent = on ? 'Ton an' : 'Ton aus'; if (!on) U.crowd(false); else if (withCrowd && U._lv) U.crowd(true); }; };
  /* Sicherheit: kein Stadionton, wenn kein Live-Spiel laeuft oder die Seite im Hintergrund ist */
  setInterval(() => { const m = document.getElementById('modal'); if (crowd && (!U._lv || !m || m.hidden || !document.getElementById('liveRoot'))) U.crowd(false); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; try { if (document.hidden) { U.crowd(false); ctx.suspend(); } else { ctx.resume(); if (U._lv && !crowd) U.crowd(true); } } catch (e) {} });
})(typeof window !== 'undefined' ? window : globalThis);
