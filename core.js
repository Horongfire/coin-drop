/* COIN DROP core: shared helpers, the 7-segment LED, the bag, the Esc stack. */
(function () {
  'use strict';

  const CD = (window.CD = {});
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  CD.reduced = () => mq.matches;
  CD.$ = (s, r) => (r || document).querySelector(s);
  CD.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  CD.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  CD.money = (n) => '$' + n.toFixed(2);
  CD.loadOf = (id) => LOADS.find((l) => l.pieces.includes(id));
  CD.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  CD.emit = (type, detail) => document.dispatchEvent(new CustomEvent(type, { detail }));
  CD.on = (type, fn) => document.addEventListener(type, (e) => fn(e.detail));

  /* ---------- 7-segment LED, drawn in SVG ---------- */
  const SEGS = {
    0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg',
    6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': ''
  };
  const h = (cy, x1, x2) => `${x1},${cy} ${x1 + 2},${cy - 2} ${x2 - 2},${cy - 2} ${x2},${cy} ${x2 - 2},${cy + 2} ${x1 + 2},${cy + 2}`;
  const v = (cx, y1, y2) => `${cx},${y1} ${cx + 2},${y1 + 2} ${cx + 2},${y2 - 2} ${cx},${y2} ${cx - 2},${y2 - 2} ${cx - 2},${y1 + 2}`;
  const GEO = {
    a: h(2, 3.5, 16.5), g: h(18, 3.5, 16.5), d: h(34, 3.5, 16.5),
    f: v(2, 3.5, 16.5), b: v(18, 3.5, 16.5), e: v(2, 19.5, 32.5), c: v(18, 19.5, 32.5)
  };
  CD.led = function (el, text) {
    if (el._led === text) return;
    el._led = text;
    let x = 2, out = '';
    for (const ch of text) {
      if (ch === ':') {
        out += `<rect class="on" x="${x + 1}" y="10" width="3.2" height="3.2"/><rect class="on" x="${x + 1}" y="23" width="3.2" height="3.2"/>`;
        x += 8;
        continue;
      }
      const lit = SEGS[ch] || '';
      out += `<g transform="translate(${x} 0) skewX(-7)">`;
      for (const s of 'abcdefg') out += `<polygon class="${lit.includes(s) ? 'on' : 'off'}" points="${GEO[s]}"/>`;
      out += '</g>';
      x += 24;
    }
    el.innerHTML = `<svg viewBox="0 0 ${x} 36" width="${x}" height="36" focusable="false">${out}</svg>`;
  };

  /* ---------- cycle clocks: every machine counts down, then restarts ---------- */
  const parse = (t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
  CD.fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  CD.left = {};
  LOADS.forEach((l) => { CD.left[l.no] = parse(l.timer); });
  setInterval(() => {
    LOADS.forEach((l) => { CD.left[l.no] = CD.left[l.no] > 0 ? CD.left[l.no] - 1 : parse(l.timer); });
    CD.emit('cd:tick');
  }, 1000);

  /* ---------- the bag ---------- */
  const KEY = 'coin-drop-bag';
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY) || '[]').filter((i) => PIECES[i.id]); } catch (e) { items = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ } };
  CD.bag = {
    items: () => items.slice(),
    count: () => items.reduce((n, i) => n + i.qty, 0),
    total: () => items.reduce((n, i) => n + i.qty * PIECES[i.id].price, 0),
    add(id, colour, size, quiet) {
      const hit = items.find((i) => i.id === id && i.colour === colour && i.size === size);
      if (hit) hit.qty += 1; else items.push({ id, colour, size, qty: 1 });
      save();
      if (!quiet) CD.emit('bag:change');
    },
    remove(index) { items.splice(index, 1); save(); CD.emit('bag:change'); }
  };

  /* ---------- Esc stack: the top layer closes first ---------- */
  const layers = [];
  CD.pushLayer = (name, close) => { CD.dropLayer(name); layers.push({ name, close }); };
  CD.dropLayer = (name) => { const i = layers.findIndex((l) => l.name === name); if (i > -1) layers.splice(i, 1); };
  CD.topLayer = () => (layers.length ? layers[layers.length - 1].name : null);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !layers.length) return;
    e.preventDefault();
    layers[layers.length - 1].close();
  });

  /* keep Tab inside an open dialog */
  CD.trap = function (root, e) {
    if (e.key !== 'Tab') return;
    const f = CD.$$('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"]), input:not([disabled])', root)
      .filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* shared pendulum step: theta'' = -(g/L) sin theta + (a/L) cos theta - c omega */
  CD.swing = function (p, accel, dt, g, L, damp) {
    const alpha = -(g / L) * Math.sin(p.th) + (accel / L) * Math.cos(p.th) - damp * p.om;
    p.om += alpha * dt;
    p.th += p.om * dt;
    if (p.th > 0.75) { p.th = 0.75; p.om *= -0.3; }
    if (p.th < -0.75) { p.th = -0.75; p.om *= -0.3; }
    return alpha;
  };
})();
