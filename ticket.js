/* COIN DROP act 3: the ticket. The bag printed as a dry-cleaning claim ticket. */
(function () {
  'use strict';
  const { $, $$ } = CD;

  const dlg = $('#ticket');
  const panel = $('.ticket-panel', dlg);
  const well = $('#paper-well');
  const paper = $('#paper');
  const btn = $('#ticket-btn');
  const count = $('#ticket-count');
  const note = $('#demo-note');
  const ticketNo = String(1000 + Math.floor(Math.random() * 9000));
  let isOpen = false;
  let returnTo = null;
  let printTimer = 0;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const row = (l, r, cls) => `<div class="ln ${cls || ''}"><span>${l}</span><span>${r}</span></div>`;
  const pad = (n) => String(n).padStart(2, '0');

  function barcode(text) {
    let x = 0, bars = '';
    const unit = 2;
    const draw = (w, on) => { if (on) bars += `<rect x="${x}" y="0" width="${w * unit}" height="44"/>`; x += w * unit; };
    draw(1, true); draw(1, false); draw(1, true); draw(1, false);
    for (const ch of text) {
      const c = ch.charCodeAt(0);
      for (let k = 0; k < 5; k++) draw(((c * (k + 3) + k * 7) % 3) + 1, k % 2 === 0);
      draw(1, false);
    }
    draw(1, true); draw(1, false); draw(1, true);
    return `<svg class="barcode" viewBox="0 0 ${x} 44" preserveAspectRatio="none" role="img" aria-label="Barcode for ticket ${text}">${bars}</svg>`;
  }

  function lines() {
    const now = new Date();
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const load = CD.floor ? CD.floor.current() : LOADS[0];
    const items = CD.bag.items();
    const out = [];
    out.push('<div class="ln ln-mark">COIN DROP</div>');
    out.push('<div class="ln ln-c">24-hour coin laundry and label</div>');
    out.push('<div class="ln ln-c">Open 24 hours</div>');
    out.push('<div class="ln ln-rule"></div>');
    out.push(row('Ticket', `No. ${ticketNo}`));
    out.push(row('Machine', `${load.no} ${esc(load.cycle)}`));
    out.push(row('Date', date));
    out.push('<div class="ln ln-rule"></div>');
    if (!items.length) {
      out.push('<div class="ln ln-c">Nothing in the drum yet.</div>');
      out.push('<div class="ln ln-c">Pick a piece from the rack.</div>');
    }
    items.forEach((it, i) => {
      const p = PIECES[it.id];
      out.push(`<div class="ln ln-item"><span>${esc(p.name)}</span><span>${(p.price * it.qty).toFixed(2)}</span></div>`);
      out.push(`<div class="ln ln-sub"><span>${it.id.toUpperCase()} ${esc(p.colours[it.colour].name)}, ${it.size}, ${it.qty} x ${p.price.toFixed(2)}</span><button class="ln-remove" type="button" data-rm="${i}" aria-label="Remove ${esc(p.name)}">Remove</button></div>`);
    });
    out.push('<div class="ln ln-rule"></div>');
    out.push(row('Pieces', String(CD.bag.count())));
    out.push(row('Subtotal', CD.money(CD.bag.total())));
    out.push(row('Total', CD.money(CD.bag.total()), 'ln-total'));
    out.push('<div class="ln ln-rule ln-rule-double"></div>');
    out.push(`<div class="ln ln-code">${barcode(ticketNo + load.no)}</div>`);
    out.push(`<div class="ln ln-c">${ticketNo} ${load.no} ${pad(now.getHours())}${pad(now.getMinutes())}</div>`);
    out.push('<div class="ln ln-c ln-ready">Ready after 6 pm</div>');
    out.push('<div class="ln ln-c">Thank you. Mind your coins.</div>');
    out.push('<div class="ln ln-tear" aria-hidden="true"></div>');
    return out;
  }

  function print(animate) {
    clearTimeout(printTimer);
    paper.innerHTML = lines().join('');
    const rows = Array.from(paper.children);
    dlg.classList.remove('is-printing');
    paper.style.transition = 'none';
    if (!animate || CD.reduced()) { paper.style.transform = 'none'; return; }
    dlg.classList.add('is-printing');
    well.scrollTop = 0;
    const H = paper.offsetHeight;
    paper.style.transform = `translateY(${-H}px)`;
    void paper.offsetHeight;
    let k = rows.length - 1;
    const feed = () => {
      if (k < 0) {
        paper.style.transform = 'none';
        dlg.classList.remove('is-printing');
        return;
      }
      const r = rows[k];
      paper.style.transition = 'transform 90ms steps(3, end)';
      paper.style.transform = `translateY(${-r.offsetTop}px)`;
      const tall = r.offsetHeight > 30 ? 160 : 0;
      k--;
      printTimer = setTimeout(feed, 95 + tall + Math.random() * 30);
    };
    printTimer = setTimeout(feed, 260);
  }

  function open(from) {
    note.textContent = '';
    if (isOpen) { print(true); return; }
    returnTo = from || document.activeElement;
    isOpen = true;
    dlg.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('is-locked');
    CD.pushLayer('ticket', close);
    if (!CD.reduced()) {
      $('.ticket-scrim', dlg).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      panel.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
    print(true);
    $('[data-close-ticket].btn', dlg).focus({ preventScroll: true });
  }

  async function close() {
    if (!isOpen) return;
    isOpen = false;
    clearTimeout(printTimer);
    CD.dropLayer('ticket');
    btn.setAttribute('aria-expanded', 'false');
    if (!CD.reduced()) {
      $('.ticket-scrim', dlg).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
      await panel.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 300, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' }).finished;
    }
    dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    dlg.hidden = true;
    if (CD.topLayer() == null) document.documentElement.classList.remove('is-locked');
    if (returnTo && returnTo.focus) returnTo.focus({ preventScroll: true });
  }

  function setCount() {
    const n = CD.bag.count();
    count.textContent = String(n);
    btn.setAttribute('aria-label', `Ticket, ${n} ${n === 1 ? 'piece' : 'pieces'}`);
  }
  setCount();
  CD.on('bag:change', setCount);

  btn.addEventListener('click', () => (isOpen ? close() : open(btn)));
  $$('[data-close-ticket]', dlg).forEach((b) => b.addEventListener('click', close));
  dlg.addEventListener('keydown', (e) => CD.trap(panel, e));
  paper.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    CD.bag.remove(+b.dataset.rm);
    print(false);
    const next = $('[data-rm]', paper) || $('#add-load');
    next.focus({ preventScroll: true });
  });
  $('#add-load').addEventListener('click', () => {
    const load = CD.floor ? CD.floor.current() : LOADS[0];
    load.pieces.forEach((id) => CD.bag.add(id, 0, 'M', true));
    CD.emit('bag:change');
    note.textContent = `Added machine ${load.no}, ${load.cycle}, in size M.`;
    print(true);
  });
  $('#checkout').addEventListener('click', () => {
    note.textContent = 'This is a demo shop. Nothing is charged and nothing ships.';
  });

  CD.ticket = { open, close };
})();
