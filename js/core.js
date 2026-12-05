/* Fußball-Welt-Simulator – Kern: Zufall, Datum, Spielstand, Zugriffe */
(function (g) {
  'use strict';
  const FS = g.FS = g.FS || {};
  FS.VERSION = 1;
  let S = null; FS._subs = [];
  Object.defineProperty(FS, 'S', { get: () => S });
  FS.setState = s => { S = s; FS._subs.forEach(f => f(s)); };

  // ---------- Zufall (gespeichert, damit ein Spielstand nachvollziehbar bleibt) ----------
  const R = FS.R = {};
  let seed = (Date.now() ^ 0x9e3779b9) >>> 0;
  R.seed = v => { if (v != null) seed = v >>> 0 || 1; return seed; };
  R.rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  R.int = (a, b) => a + Math.floor(R.rnd() * (b - a + 1));
  R.chance = p => R.rnd() < p;
  R.pick = a => a[Math.floor(R.rnd() * a.length)];
  R.gauss = () => { let u = 0, v = 0; while (!u) u = R.rnd(); while (!v) v = R.rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  R.poisson = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R.rnd(); } while (p > L); return k - 1; };
  R.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R.rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  R.weighted = (arr, wf) => { let sum = 0; const w = arr.map(x => { const v = Math.max(0, wf(x)); sum += v; return v; }); if (sum <= 0) return arr.length ? R.pick(arr) : null; let r = R.rnd() * sum; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };
  FS.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  FS.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ---------- Datum: Tage seit 1.1.1970 ----------
  const D = FS.D = {};
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], MN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  D.mk = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
  D.p = n => { const d = new Date(n * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; };
  D.dow = n => ((n + 4) % 7 + 7) % 7;
  D.fmt = n => { const p = D.p(n); return WD[p.w] + ', ' + p.d + '. ' + MN[p.m - 1] + ' ' + p.y; };
  D.short = n => { const p = D.p(n); return (p.d < 10 ? '0' : '') + p.d + '.' + (p.m < 10 ? '0' : '') + p.m + '.'; };
  D.mid = n => { const p = D.p(n); return WD[p.w] + ' ' + D.short(n); };
  D.full = n => { const p = D.p(n); return D.short(n) + p.y; };
  D.month = n => MN[D.p(n).m - 1];
  D.satFrom = n => n + ((6 - D.dow(n)) + 7) % 7;
  // Samstag der Woche w einer Saison (Woche 0 = erster Samstag ab dem 8. August)
  D.sat = (w, y) => D.satFrom(D.mk(y, 8, 8)) + 7 * w;
  FS.seasonName = y => y + '/' + String((y + 1) % 100).padStart(2, '0');

  // ---------- Zugriffe ----------
  FS.club = id => S.clubs[id];
  FS.pl = id => S.pl[id];
  FS.nat = c => S.nats[c];
  FS.isNat = id => typeof id === 'string' && id[0] !== 'v';
  FS.isVirt = id => typeof id === 'string' && id[0] === 'v';
  FS.country = c => FS.W.C[c] || { c: c, n: c, iso: '', cf: '' };
  // einheitliche Sicht auf Verein, Nationalteam oder Amateurklub
  FS.T = id => {
    if (typeof id === 'number') { const c = S.clubs[id]; return c ? { id: id, n: c.n, sn: c.sn, c: c.c, r: c.lvl || 60, club: c } : { id: id, n: '?', sn: '?', c: '', r: 50 }; }
    if (id[0] === 'v') { const v = S.virt[id] || { n: 'Amateure', r: 50, c: '' }; return { id: id, n: v.n, sn: v.n.slice(0, 3).toUpperCase(), c: v.c, r: v.r, virt: 1 }; }
    const k = FS.W.C[id] || { n: id }; return { id: id, n: k.n, sn: id, c: id, r: (S.nats[id] || {}).lvl || 60, nat: 1 };
  };
  FS.tn = id => FS.T(id).n;
  FS.age = p => S.year - p.by + (D.p(S.day).m >= 8 || S.day < D.mk(S.year, 8, 1) ? 0 : 1) + (S.day >= D.mk(S.year + 1, 1, 1) ? 0 : 0);
  FS.ageOf = p => { const y = D.p(S.day).y; return y - p.by; };
  FS.POS = ['TW', 'AB', 'MF', 'ST']; FS.POSN = ['Torwart', 'Abwehr', 'Mittelfeld', 'Sturm'];

  // Marktwert in Mio. €
  FS.val = p => {
    const a = FS.ageOf(p); let v = 0.55 * Math.exp((p.r - 60) * 0.175);
    let f = a <= 21 ? 1.2 + Math.max(0, p.pot - p.r) * 0.07 : a <= 26 ? 1.12 + Math.max(0, p.pot - p.r) * 0.03 : a <= 28 ? 0.92 : a <= 30 ? 0.68 : a <= 32 ? 0.4 : a <= 34 ? 0.2 : 0.08;
    if (p.pos === 0) f *= 0.65;
    v *= f; if (v > 180) v = 180 + (v - 180) * 0.25; return v < 0.05 ? 0.05 : Math.round(v * 100) / 100;
  };
  FS.money = v => v >= 100 ? Math.round(v) + ' Mio. €' : v >= 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') + ' Mio. €' : v >= 1 ? (Math.round(v * 10) / 10).toString().replace('.', ',') + ' Mio. €' : Math.round(v * 1000) + ' Tsd. €';

  // ---------- Nachrichten ----------
  // typ: 'title' Titel · 'tr' Transfer · 'coach' Trainer · 'inj' Verletzung · 'aw' Auszeichnung · 'info'
  // Saisonzahlen beim jetzigen Verein: nach einem Wechsel mitten in der Saison zählt es dort wieder ab 0 (p.s bleibt die ganze Saison, p.s0 ist der Stand beim Wechsel)
  FS.cs = p => { const b = p.s0; return b ? p.s.map((v, i) => v - (b[i] || 0)) : p.s; };
  /* geschaetzte Zahlen aus der Zeit vor dem Start der Welt: [Spiele, Tore, Vorlagen] – einmal berechnet, dann gemerkt */
  FS.pre = p => { if (p.pq) return p.pq; if (p.pre) delete p.pre; const n = Math.min(20, FS.DB.year - p.by - 18); if (!(n > 0)) return ZERO; const h = ((p.id * 2654435761) >>> 0) / 4294967296, a = FS.DB.year - p.by, re = Math.min(99, Math.max(p.pk || 0, p.r + Math.max(0, a - 29) * 1.6)), aps = FS.clamp(22 + (re - 60) * 0.35, 8, 38), sp = Math.round(aps * (n - Math.min(n, 2) * 0.5) * (0.85 + 0.3 * h)), q = Math.pow(re / 75, 3.5), h2 = ((p.id * 40503 + 7) % 1000) / 1000; const est = [sp, Math.round(sp * [0, 0.035, 0.1, 0.3][p.pos] * q * (0.8 + 0.4 * h2)), Math.round(sp * [0.002, 0.04, 0.12, 0.13][p.pos] * Math.sqrt(q) * (0.8 + 0.4 * (1 - h2)))], real = FS.PRE && FS.PRE[p.n + '|' + p.by];
    if (real) { const a = Math.round(real[0] * 1.3); return p.pq = [a, Math.round(real[1] * 1.3), sp ? Math.round(est[2] * a / sp) : 0, 1]; } /* echte Ligazahlen von Wikipedia, plus etwa 30 % fuer Pokal und Europa */
    return p.pq = est; };
  const ZERO = [0, 0, 0];
  FS.clubCut = p => { if (!p.cl) return; const s = FS.cs(p); if (s[0] > 0) p.car.push([S.year, p.cl, s[0], s[1], s[2], s[4] ? Math.round(s[3] / s[4]) : 0]); p.s0 = p.s.slice(); };
  FS.news = (type, text, link, big) => { S.news.push([S.day, type, text, link || '', big ? 1 : 0]); if (S.news.length > 900) S.news.splice(0, S.news.length - 700); };
})(typeof window !== 'undefined' ? window : globalThis);
