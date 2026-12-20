/* COIN DROP act 1: the floor. Portholes, the iris into a load, the drum spin between loads. */
(function () {
  'use strict';
  const { $, $$, clamp } = CD;

  const floor = $('#floor');
  const bank = $('#bank');
  const crew = $('#crew');
  const stage = $('#crew-stage');
  const img = $('#crew-img');
  const canvas = $('#crew-canvas');
  const ring = $('#drum-ring');
  const ui = {
    no: $('#crew-no'), cycle: $('#crew-cycle'), line: $('#crew-line'), led: $('#crew-led'),
    count: $('#crew-count'), panel: $('.crew-panel', crew)
  };
  const head = $('.floor-head', floor);
  const bankWrap = $('.bank-wrap', floor);

  const ZOOM = 1.5; // porthole crop: the photo is shown at 1.5x the glass height
  let idx = 0;
  let open = false;
  let busy = false;
  let rolling = false;

  /* ---------- build the bank of machines ---------- */
  bank.innerHTML = LOADS.map((l, i) => `
    <li class="bank-item">
      <button class="machine" type="button" data-i="${i}" aria-label="Machine ${l.no}, ${l.cycle}. Open the load.">
        <span class="m-top"><span class="m-no">${l.no}</span><span class="led m-led"></span></span>
        <span class="m-door"><span class="m-glass"><img src="${l.crew}" alt="" width="2048" height="1152" ${i ? 'loading="lazy"' : ''} decoding="async" style="--turn:${46 + i * 9}s;--from:${i * 67}deg"></span></span>
        <span class="m-cycle">${l.cycle}</span>
        <span class="m-coin" aria-hidden="true"></span>
      </button>
    </li>`).join('');
  const machines = $$('.machine', bank);
  const leds = $$('.m-led', bank);

  function paintLeds() {
    LOADS.forEach((l, i) => CD.led(leds[i], CD.fmt(CD.left[l.no])));
    if (!rolling) CD.led(ui.led, CD.fmt(CD.left[LOADS[idx].no]));
  }
  paintLeds();
  CD.on('cd:tick', paintLeds);

  machines.forEach((m) => m.addEventListener('click', () => enter(+m.dataset.i)));
  $('#start').addEventListener('click', (e) => { e.preventDefault(); enter(0); });

  /* ---------- geometry for the iris ---------- */
  function glassOf(i) {
    const g = $('.m-glass', machines[i]);
    const gi = $('img', g);
    // keep the porthole on screen in the phone swipe row
    const br = bankWrap.getBoundingClientRect();
    const r0 = g.getBoundingClientRect();
    if (r0.left < br.left || r0.right > br.right) bank.scrollLeft += r0.left - br.left - (br.width - r0.width) / 2;
    const r = g.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(getComputedStyle(gi).transform === 'none' ? undefined : getComputedStyle(gi).transform);
    const angle = Math.atan2(m.b, m.a) * 180 / Math.PI;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width, angle };
  }

  function irisFrames(i) {
    const c = crew.getBoundingClientRect();
    const g = glassOf(i);
    const ir = img.getBoundingClientRect();
    const x = g.x - c.left, y = g.y - c.top;
    const R = Math.hypot(Math.max(x, c.width - x), Math.max(y, c.height - y));
    const k = (g.d * ZOOM) / ir.height;
    const dx = g.x - (ir.left + ir.width / 2);
    const dy = g.y - (ir.top + ir.height / 2);
    return {
      clip: [`circle(${g.d / 2}px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`],
      img: [`translate(${dx}px, ${dy}px) rotate(${g.angle}deg) scale(${k})`, 'translate(0px, 0px) rotate(0deg) scale(1)']
    };
  }

  const EASE = 'cubic-bezier(0.7, 0, 0.18, 1)';

  function setText(i) {
    const l = LOADS[i];
    ui.no.textContent = l.no;
    ui.cycle.textContent = l.cycle;
    ui.line.textContent = l.line;
    ui.count.textContent = `${i + 1} of ${LOADS.length}`;
    img.alt = `Machine ${l.no}, ${l.cycle}: the crew of three, shot from above`;
    crew.setAttribute('aria-label', `Machine ${l.no}, ${l.cycle}`);
  }

  async function ready(src) {
    const im = new Image();
    im.src = src;
    try { await im.decode(); } catch (e) { /* draw what we have */ }
    return im;
  }

  /* ---------- enter a load: the porthole iris ---------- */
  async function enter(i) {
    if (busy || open) return;
    busy = true;
    idx = i;
    setText(i);
    img.src = LOADS[i].crew;
    try { await img.decode(); } catch (e) { /* fine */ }
    crew.hidden = false;
    floor.classList.add('is-crew');
    head.inert = true; bankWrap.inert = true;
    CD.pushLayer('crew', leave);
    paintLeds();

    if (CD.reduced()) {
      await crew.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }).finished;
    } else {
      const f = irisFrames(i);
      ui.panel.style.opacity = '0';
      const a = crew.animate({ clipPath: f.clip }, { duration: 1050, easing: EASE });
      img.animate({ transform: f.img }, { duration: 1050, easing: EASE });
      await a.finished;
      ui.panel.style.opacity = '';
      ui.panel.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
    open = true;
    busy = false;
    $('#shop-load').focus({ preventScroll: true });
  }

  /* ---------- back to the floor: the reverse iris ---------- */
  async function leave() {
    if (busy || !open) return;
    busy = true;
    CD.dropLayer('crew');
    if (window.scrollY > floor.offsetTop + 4) window.scrollTo({ top: floor.offsetTop, behavior: 'instant' });
    floor.classList.remove('is-crew');
    head.inert = false; bankWrap.inert = false;
    if (CD.reduced()) {
      await crew.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in' }).finished;
    } else {
      const f = irisFrames(idx);
      const opt = { duration: 900, easing: EASE, fill: 'forwards' };
      ui.panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      const a = crew.animate({ clipPath: f.clip.slice().reverse() }, opt);
      img.animate({ transform: f.img.slice().reverse() }, opt);
      await a.finished;
    }
    crew.hidden = true;
    crew.getAnimations({ subtree: true }).forEach((an) => an.cancel());
    open = false;
    busy = false;
    machines[idx].focus({ preventScroll: true });
  }

  /* ---------- the drum spin ---------- */
  const ctx = canvas.getContext('2d');
  const cache = new Map();

  // the photo with its edges feathered into the floor, and the corner mark kept
  function feathered(im, w, h) {
    const key = im.src + w + 'x' + h;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, w, h);
    const m = document.createElement('canvas');
    m.width = w; m.height = h;
    const mx = m.getContext('2d');
    const blob = (cx, cy, rx, ry, inner) => {
      mx.save();
      mx.translate(cx, cy);
      mx.scale(1, ry / rx);
      const g = mx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(inner, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mx.fillStyle = g;
      mx.fillRect(-rx, -rx, rx * 2, rx * 2);
      mx.restore();
    };
    blob(w / 2, h / 2, w * 0.58, h * 0.6, 0.72);
    blob(w * 0.906, h * 0.82, w * 0.06, h * 0.1, 0.4);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(m, 0, 0);
    cache.set(key, c);
    return c;
  }

  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');

  function fitCanvas() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = layer.width = Math.round(r.width * dpr);
    canvas.height = layer.height = Math.round(r.height * dpr);
    return { r, dpr };
  }

  // one layer with rotational blur: the average of samples along the arc
  function drawSpun(src, angle, spread, scale, alpha, W, H, dw, dh) {
    if (alpha <= 0.002) return;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, W, H);
    const n = spread > 0.01 ? Math.min(14, 4 + Math.ceil(spread * 30)) : 1;
    for (let k = 0; k < n; k++) {
      const a = angle - spread * (k / Math.max(1, n - 1));
      lctx.globalAlpha = 1 / (k + 1);
      lctx.setTransform(1, 0, 0, 1, W / 2, H / 2);
      lctx.rotate(a);
      lctx.scale(scale, scale);
      lctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;
  }

  const easeIn = (t) => t * t * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  function rollLed(from, to, ms) {
    rolling = true;
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / ms, 0, 1);
      const e = 1 - Math.pow(1 - t, 2);
      CD.led(ui.led, CD.fmt(Math.round(from + (to - from) * e)));
      if (t < 1) requestAnimationFrame(step); else rolling = false;
    };
    requestAnimationFrame(step);
  }

  async function spin(dir, target) {
    if (busy || !open) return;
    const next = target != null ? target : (idx + dir + LOADS.length) % LOADS.length;
    if (next === idx) return;
    busy = true;
    const from = idx;
    const [a, b] = await Promise.all([ready(LOADS[from].crew), ready(LOADS[next].crew)]);
    rollLed(CD.left[LOADS[from].no], CD.left[LOADS[next].no], CD.reduced() ? 1 : 900);

    if (CD.reduced()) {
      await img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished;
      idx = next; setText(next);
      img.src = LOADS[next].crew;
      try { await img.decode(); } catch (e) { /* fine */ }
      await img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished;
      img.getAnimations().forEach((an) => an.cancel());
      busy = false;
      return;
    }

    const { dpr } = fitCanvas();
    const ir = img.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const W = canvas.width, H = canvas.height;
    const dw = ir.width * dpr, dh = ir.height * dpr;
    const ox = (ir.left + ir.width / 2 - sr.left) * dpr - W / 2;
    const oy = (ir.top + ir.height / 2 - sr.top) * dpr - H / 2;
    const fa = feathered(a, Math.round(dw), Math.round(dh));
    const fb = feathered(b, Math.round(dw), Math.round(dh));

    canvas.classList.add('is-on');
    img.style.opacity = '0';
    ring.animate([
      { opacity: 0, transform: 'scale(1.35)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.35 },
      { opacity: 1, transform: 'scale(1)', offset: 0.65 },
      { opacity: 0, transform: 'scale(1.35)' }
    ], { duration: 1150, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' });

    const DUR = 1150;
    const TURN = Math.PI * 1.6 * dir;
    let last = { o: 0, i: -TURN };
    let swapped = false;
    const t0 = performance.now();

    await new Promise((resolve) => {
      const frame = (now) => {
        const t = clamp((now - t0) / DUR, 0, 1);
        const p = easeIn(clamp(t / 0.62, 0, 1));
        const q = easeOut(clamp((t - 0.38) / 0.62, 0, 1));
        const ao = TURN * p;
        const ai = -TURN * (1 - q);
        const so = Math.min(0.55, Math.abs(ao - last.o) * 2.2);
        const si = Math.min(0.55, Math.abs(ai - last.i) * 2.2);
        last = { o: ao, i: ai };
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.save();
        ctx.translate(ox, oy);
        drawSpun(fa, ao, so * dir, 1 - 0.14 * p, 1 - smooth(0.36, 0.6, t), W, H, dw, dh);
        drawSpun(fb, ai, si * dir, 0.86 + 0.14 * q, smooth(0.4, 0.64, t), W, H, dw, dh);
        ctx.restore();
        if (!swapped && t > 0.5) {
          swapped = true;
          idx = next;
          setText(next);
          ui.panel.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
        }
        if (t < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });

    img.src = LOADS[next].crew;
    try { await img.decode(); } catch (e) { /* fine */ }
    img.style.opacity = '';
    canvas.classList.remove('is-on');
    busy = false;
  }

  /* ---------- controls: buttons, keys, drag, wheel ---------- */
  $('#crew-next').addEventListener('click', () => spin(1));
  $('#crew-prev').addEventListener('click', () => spin(-1));
  $('#crew-all').addEventListener('click', leave);
  $('#shop-load').addEventListener('click', () => {
    CD.rack.show(LOADS[idx].no);
    $('#rack').scrollIntoView({ behavior: CD.reduced() ? 'instant' : 'smooth' });
    setTimeout(() => CD.$('#conveyor').focus({ preventScroll: true }), CD.reduced() ? 0 : 700);
  });

  document.addEventListener('keydown', (e) => {
    if (!open || CD.topLayer() !== 'crew') return;
    const inCrew = crew.contains(document.activeElement) || document.activeElement === document.body;
    if (!inCrew) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); spin(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); spin(-1); }
  });

  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (!open || busy || e.button !== 0) return;
    drag = { x: e.clientX, id: e.pointerId, dx: 0 };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    if (!CD.reduced()) img.style.transform = `rotate(${clamp(drag.dx * 0.05, -14, 14)}deg)`;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.dx;
    drag = null;
    img.style.transform = '';
    if (Math.abs(dx) > 50) spin(dx < 0 ? 1 : -1);
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  let acc = 0, cool = 0;
  crew.addEventListener('wheel', (e) => {
    if (!open) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!d) return;
    const dir = d > 0 ? 1 : -1;
    const top = Math.abs(window.scrollY - floor.offsetTop) < 4;
    const canMove = (dir > 0 && idx < LOADS.length - 1) || (dir < 0 && idx > 0);
    if (!top || !canMove) { if (busy) e.preventDefault(); return; }
    e.preventDefault();
    const now = performance.now();
    if (busy || now < cool) { acc = 0; return; }
    acc += d;
    if (Math.abs(acc) > 40) { acc = 0; cool = now + 1500; spin(dir); }
  }, { passive: false });

  CD.floor = { enter, leave, spin, current: () => LOADS[idx] };
})();
