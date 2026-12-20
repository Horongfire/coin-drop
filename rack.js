/* COIN DROP act 2: the rack. A looping garment conveyor with pendulum hangers, and the detail view. */
(function () {
  'use strict';
  const { $, $$, clamp } = CD;

  const conveyor = $('#conveyor');
  const list = $('#hangers');
  const chain = $('#rail-chain');
  const caption = $('#rack-caption');
  const filters = $('#filters');

  const IDS = LOADS.flatMap((l) => l.pieces);
  const tagNo = (id) => id.toUpperCase();

  /* ---------- build ---------- */
  list.innerHTML = IDS.map((id, i) => {
    const p = PIECES[id];
    const c = p.colours[0];
    return `<li class="hanger" data-i="${i}">
      <button class="garment" type="button" data-id="${id}" aria-label="${p.name}, ${CD.money(p.price)}, machine ${CD.loadOf(id).no}">
        <img src="${c.src}" alt="" width="700" height="930" loading="lazy" decoding="async" draggable="false">
        <span class="claim" aria-hidden="true"><span class="claim-string"></span><span class="claim-tag">${tagNo(id)}</span></span>
      </button>
    </li>`;
  }).join('');
  const els = $$('.hanger', list);
  const items = els.map((el, i) => ({
    el, i, id: IDS[i], btn: $('.garment', el), tag: $('.claim', el),
    p: { th: 0, om: 0 }, t: { th: 0, om: 0 }, off: 0, sc: 1, x: 0
  }));

  filters.innerHTML = `<button class="chip" type="button" data-load="all" aria-pressed="true">All</button>` +
    LOADS.map((l) => `<button class="chip" type="button" data-load="${l.no}" aria-pressed="false">${l.no} ${l.cycle}</button>`).join('');

  /* ---------- layout ---------- */
  let W = 0, gw = 0, gh = 0, sp = 0, L = 0, railY = 0;
  function layout() {
    W = conveyor.clientWidth;
    gw = clamp(W * 0.15, 140, 232);
    gh = gw * (930 / 700);
    sp = gw * 1.16;
    L = IDS.length * sp;
    railY = 52;
    conveyor.style.setProperty('--gw', gw + 'px');
    conveyor.style.setProperty('--gh', gh + 'px');
    conveyor.style.setProperty('--rail-y', railY + 'px');
    conveyor.style.setProperty('--hang-top', (railY - 4 - gh * 0.02) + 'px');
  }
  layout();
  window.addEventListener('resize', () => { const k = sp; layout(); pos = pos * (sp / (k || sp)); });

  /* ---------- motion state ---------- */
  let pos = 0, vel = 0, prevVel = 0, accS = 0, target = null;
  let hover = -1, dragging = false, drag = null, justDragged = false;
  let selected = 'all';
  const wrap = (u) => ((u % L) + L) % L;

  function centreOn(i, instant) {
    const want = -i * sp;
    const delta = wrap(want - pos + L / 2) - L / 2;
    if (instant || CD.reduced()) { pos += delta; vel = 0; target = null; }
    else target = pos + delta;
  }

  /* ---------- the loop ---------- */
  let last = performance.now(), frameN = 0;
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const reduced = CD.reduced();

    if (!dragging) {
      if (target != null) {
        const a = 34 * (target - pos) - 11.5 * vel;
        vel += a * dt;
        pos += vel * dt;
        if (Math.abs(target - pos) < 0.4 && Math.abs(vel) < 6) { pos = target; vel = 0; target = null; }
      } else {
        vel *= Math.exp(-2.6 * dt);
        if (Math.abs(vel) < 2) vel = 0;
        pos += vel * dt;
      }
    }
    const rawA = dt > 0 ? (vel - prevVel) / dt : 0;
    prevVel = vel;
    accS += (clamp(rawA, -9000, 9000) - accS) * Math.min(1, dt * 18);

    chain.style.transform = `translate3d(${(wrap(pos) % 24) - 24}px, 0, 0)`;

    const hx = hover > -1 ? items[hover].x : null;
    let nearest = 0, nd = Infinity;
    for (const it of items) {
      const u = wrap(it.i * sp + pos + L / 2) - L / 2;
      it.x = W / 2 + u;
      if (Math.abs(u) < nd) { nd = Math.abs(u); nearest = it.i; }
      let offT = 0, scT = 1;
      if (hx != null) {
        const d = (it.x - hx) / sp;
        if (it.i === hover) scT = 1.07;
        else if (Math.abs(d) < 2.4) offT = Math.sign(d) * 20 * (2.4 - Math.abs(d)) / 2.4;
      }
      it.off += (offT - it.off) * Math.min(1, dt * 12);
      it.sc += (scT - it.sc) * Math.min(1, dt * 12);
      if (reduced) { it.p.th = 0; it.p.om = 0; it.t.th = 0; }
      else {
        const alpha = CD.swing(it.p, accS * 0.55, dt, 2600, gh * 0.55, 1.35);
        // the claim tag lags behind its garment on its own short string
        CD.swing(it.t, -alpha * 22, dt, 2600, 26, 3.2);
      }
      const visible = it.x > -gw * 1.5 && it.x < W + gw * 1.5;
      if (visible !== it.vis) { it.vis = visible; it.el.style.visibility = visible ? '' : 'hidden'; }
      if (!visible) continue;
      it.el.style.transform = `translate3d(${(it.x - gw / 2 + it.off).toFixed(2)}px, 0, 0) rotate(${it.p.th.toFixed(4)}rad) scale(${it.sc.toFixed(4)})`;
      it.tag.style.transform = `rotate(${(it.t.th * 0.9).toFixed(4)}rad)`;
    }
    if (hover < 0 && ++frameN % 12 === 0) setCaption(nearest);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ---------- caption ---------- */
  let capFor = -1;
  function setCaption(i) {
    if (capFor === i) return;
    capFor = i;
    const id = IDS[i], p = PIECES[id], l = CD.loadOf(id);
    caption.innerHTML = `<span class="cap-no">${tagNo(id)}</span><span class="cap-name">${p.name}</span><span class="cap-load">Machine ${l.no}, ${l.cycle}</span><span class="cap-price">${CD.money(p.price)}</span>`;
  }

  /* ---------- filter: highlight a load and run it into view ---------- */
  function show(no) {
    selected = no;
    $$('.chip', filters).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.load === no)));
    items.forEach((it) => it.el.classList.toggle('is-dim', no !== 'all' && CD.loadOf(it.id).no !== no));
    if (no !== 'all') {
      const l = LOADS.find((x) => x.no === no);
      centreOn(IDS.indexOf(l.pieces[1]));
    }
  }
  filters.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) show(b.dataset.load); });

  /* ---------- pointer: drag the rail, hover a piece ---------- */
  conveyor.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, pos0: pos, id: e.pointerId, lastX: e.clientX, lastT: performance.now() };
    justDragged = false;
  });
  conveyor.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !dragging) {
      const h = e.target.closest('.hanger');
      setHover(h ? +h.dataset.i : -1);
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!dragging) {
      if (Math.abs(dx) < 6) return;
      if (e.pointerType !== 'mouse' && Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }
      dragging = true;
      target = null;
      conveyor.classList.add('is-dragging');
      conveyor.setPointerCapture(e.pointerId);
      setHover(-1);
    }
    const now = performance.now();
    const ddt = Math.max(1, now - drag.lastT) / 1000;
    const v = (e.clientX - drag.lastX) / ddt;
    vel += (v - vel) * 0.45;
    drag.lastX = e.clientX; drag.lastT = now;
    pos = drag.pos0 + dx;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (dragging) {
      justDragged = true;
      if (performance.now() - drag.lastT > 90) vel = 0;
    }
    dragging = false;
    drag = null;
    conveyor.classList.remove('is-dragging');
  };
  conveyor.addEventListener('pointerup', endDrag);
  conveyor.addEventListener('pointercancel', endDrag);
  conveyor.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !dragging) setHover(-1); });
  conveyor.addEventListener('click', (e) => { if (justDragged) { e.stopPropagation(); e.preventDefault(); justDragged = false; } }, true);

  function setHover(i) {
    if (i === hover) return;
    const prev = hover;
    hover = i;
    if (i > -1) {
      setCaption(i);
      if (!CD.reduced()) {
        // the neighbours get bumped as the piece comes forward
        items.forEach((it) => {
          const d = (it.x - items[i].x) / sp;
          if (it.i !== i && Math.abs(d) < 1.6) it.p.om += Math.sign(d) * -0.9;
        });
      }
    }
    if (prev > -1 && i < 0) capFor = -1;
  }

  conveyor.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      target = null;
      vel -= e.deltaX * 9;
    } else {
      // page scroll passes through and nudges the rail
      target = null;
      vel += -e.deltaY * 2.2;
    }
    vel = clamp(vel, -3200, 3200);
  }, { passive: false });

  /* ---------- keyboard ---------- */
  items.forEach((it) => {
    it.btn.addEventListener('focus', () => {
      if (it.btn.matches(':focus-visible')) { centreOn(it.i); setCaption(it.i); }
    });
    it.btn.addEventListener('click', () => openDetail(it.id));
  });
  conveyor.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const g = e.target.closest('.garment');
    if (g) {
      const i = (IDS.indexOf(g.dataset.id) + dir + IDS.length) % IDS.length;
      items[i].btn.focus();
      centreOn(i);
    } else {
      const base = target != null ? target : pos;
      target = base - dir * sp;
    }
  });

  /* ================= detail view ================= */
  const dlg = $('#detail');
  const sheet = $('.detail-sheet', dlg);
  const dStage = $('#d-swing');
  const imgA = $('#d-img-a'), imgB = $('#d-img-b');
  const tagsBox = $('#d-tags');
  const sizesBox = $('#sizes');
  const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  sizesBox.innerHTML = SIZES.map((s) => `<button class="chip size" type="button" aria-pressed="${s === 'M'}" data-size="${s}">${s}</button>`).join('');

  const st = { id: null, colour: 0, size: 'M', list: IDS, from: null, open: false };
  const gp = { th: 0, om: 0 };
  let tags = [];
  let front = imgA;

  function fill(id, colour, swap) {
    const p = PIECES[id], l = CD.loadOf(id);
    st.id = id;
    st.colour = colour;
    $('#d-load').textContent = `Machine ${l.no}, ${l.cycle}. Tag ${tagNo(id)}`;
    $('#d-name').textContent = p.name;
    $('#d-price').textContent = CD.money(p.price);
    $('#d-colour').textContent = `Colour: ${p.colours[colour].name}`;
    tagsBox.innerHTML = p.colours.map((c, i) => `
      <button class="tag" type="button" role="radio" aria-checked="${i === colour}" data-c="${i}" style="--swatch:${c.hex};--len:${28 + i * 22}px">
        <span class="tag-string" aria-hidden="true"></span>
        <span class="tag-card"><span class="tag-swatch" aria-hidden="true"></span><span class="tag-name">${c.name}</span></span>
      </button>`).join('');
    tags = $$('.tag', tagsBox).map((el, i) => ({ el, p: { th: CD.reduced() ? 0 : (i % 2 ? -0.22 : 0.26), om: 0 } }));
    setImage(p.colours[colour].src, `${p.name} in ${p.colours[colour].name.toLowerCase()}, on a hanger`, swap);
  }

  function setImage(src, alt, swap) {
    if (!swap) {
      front = imgA;
      imgA.src = src; imgA.alt = alt;
      imgA.classList.add('is-on'); imgB.classList.remove('is-on');
      return;
    }
    const back = front === imgA ? imgB : imgA;
    back.src = src;
    back.alt = alt;
    const go = () => { back.classList.add('is-on'); front.classList.remove('is-on'); front.alt = ''; front = back; };
    if (back.complete) go(); else back.decode().then(go, go);
  }

  function pickColour(i) {
    if (i === st.colour) { kickTag(i, 0.35); return; }
    const p = PIECES[st.id];
    st.colour = i;
    tags.forEach((t, k) => t.el.setAttribute('aria-checked', String(k === i)));
    $('#d-colour').textContent = `Colour: ${p.colours[i].name}`;
    setImage(p.colours[i].src, `${p.name} in ${p.colours[i].name.toLowerCase()}, on a hanger`, true);
    kickTag(i, 0.5);
    if (!CD.reduced()) gp.om += 0.9;
  }
  function kickTag(i, amt) { if (!CD.reduced() && tags[i]) tags[i].p.om += amt * 6; }

  tagsBox.addEventListener('click', (e) => { const t = e.target.closest('.tag'); if (t) pickColour(+t.dataset.c); });
  tagsBox.addEventListener('pointerover', (e) => {
    const t = e.target.closest('.tag');
    if (t && e.pointerType === 'mouse') kickTag(+t.dataset.c, 0.12);
  });
  tagsBox.addEventListener('keydown', (e) => {
    const n = tags.length;
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key) || n < 2) return;
    e.preventDefault();
    const i = (st.colour + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    pickColour(i);
    tags[i].el.focus();
  });

  sizesBox.addEventListener('click', (e) => {
    const b = e.target.closest('.size');
    if (!b) return;
    st.size = b.dataset.size;
    $$('.size', sizesBox).forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
  });

  function step(dir) {
    const i = st.list.indexOf(st.id);
    const id = st.list[(i + dir + st.list.length) % st.list.length];
    fill(id, 0, true);
    if (!CD.reduced()) { gp.th = -0.16 * dir; gp.om = 0; }
    const at = IDS.indexOf(id);
    centreOn(at, true);
    st.from = items[at].btn;
  }
  $('#d-prev').addEventListener('click', () => step(-1));
  $('#d-next').addEventListener('click', () => step(1));
  $('#d-add').addEventListener('click', () => {
    CD.bag.add(st.id, st.colour, st.size);
    CD.ticket.open($('#d-add'));
  });
  $$('[data-close-detail]', dlg).forEach((b) => b.addEventListener('click', closeDetail));
  dlg.addEventListener('keydown', (e) => CD.trap(sheet, e));

  function openDetail(id) {
    st.list = selected === 'all' ? IDS : LOADS.find((l) => l.no === selected).pieces;
    if (!st.list.includes(id)) st.list = IDS;
    st.from = items[IDS.indexOf(id)].btn;
    fill(id, 0, false);
    dlg.hidden = false;
    document.documentElement.classList.add('is-locked');
    CD.pushLayer('detail', closeDetail);
    st.open = true;
    gp.th = CD.reduced() ? 0 : 0.2; gp.om = 0;
    if (!CD.reduced()) {
      $('.detail-scrim', dlg).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      sheet.animate([{ opacity: 0, transform: 'translateY(24px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
    last2 = performance.now();
    requestAnimationFrame(swingDetail);
    const sel = tags[st.colour];
    (sel ? sel.el : $('#d-add')).focus({ preventScroll: true });
  }

  async function closeDetail() {
    if (!st.open) return;
    st.open = false;
    CD.dropLayer('detail');
    if (!CD.reduced()) {
      $('.detail-scrim', dlg).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      await sheet.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    }
    dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    dlg.hidden = true;
    if (CD.topLayer() == null) document.documentElement.classList.remove('is-locked');
    if (st.from) st.from.focus({ preventScroll: true });
  }

  let last2 = 0;
  function swingDetail(now) {
    if (!st.open) return;
    const dt = Math.min(0.033, (now - last2) / 1000);
    last2 = now;
    if (CD.reduced()) { gp.th = 0; tags.forEach((t) => { t.p.th = 0; }); }
    else {
      CD.swing(gp, 0, dt, 2600, 420, 1.1);
      tags.forEach((t) => CD.swing(t.p, 0, dt, 2600, 90, 1.6));
    }
    dStage.style.transform = `rotate(${gp.th.toFixed(4)}rad)`;
    tags.forEach((t) => { t.el.style.transform = `rotate(${t.p.th.toFixed(4)}rad)`; });
    requestAnimationFrame(swingDetail);
  }

  setCaption(0);
  CD.rack = { show, open: openDetail, close: closeDetail };
})();
