/* Your Fence Company: sample site. Fence picker, quote form and the demo result.
   Nothing typed here is sent, stored or shared. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The phone menu closes once you pick something, or press Escape.
  const menu = $('.menu');
  if (menu) {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    menu.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  }

  const form = $('#quote-form');
  if (!form) return;

  const TYPES = {
    wood: ['Wood privacy fence', 'Get a wood fence quote', 'a wood privacy fence'],
    picket: ['Picket fence', 'Get a picket fence quote', 'a white picket fence'],
    vinyl: ['Vinyl fence', 'Get a vinyl fence quote', 'a white vinyl privacy fence'],
    aluminum: ['Aluminum fence', 'Get an aluminum fence quote', 'a black aluminum fence'],
    chainlink: ['Chain link fence', 'Get a chain link fence quote', 'a chain link fence'],
    farm: ['Farm fence', 'Get a farm fence quote', 'a three-board farm fence']
  };
  const known = key => Object.prototype.hasOwnProperty.call(TYPES, key);

  /* ---- picker and scene ---- */
  const scene = $('#scene'), tiles = $$('.tile'), cta = $('#hero-quote');
  let turn = 0;

  async function show(key) {
    const src = 'fence-' + key + '.svg', mine = ++turn;
    if (scene.lastElementChild.getAttribute('src') === src) return;
    const next = new Image(2200, 900);
    next.src = src;
    next.alt = 'Drawing of ' + TYPES[key][2] + ' with a gate in front of a house';
    try { await next.decode(); } catch (e) { /* show it anyway */ }
    if (mine !== turn) return; // someone already picked another one
    const old = Array.from(scene.children);
    old.forEach(i => { i.alt = ''; });
    scene.append(next);
    const tidy = () => old.forEach(i => i.remove());
    if (calm.matches || !next.animate) return tidy();
    next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }).finished.then(tidy, tidy);
  }

  function pick(key) {
    tiles.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.fence === key)));
    $('input[name="fence"][value="' + (known(key) ? key : 'unsure') + '"]', form).checked = true;
    cta.textContent = known(key) ? TYPES[key][1] : 'Get a quote';
    if (known(key)) show(key);
  }

  tiles.forEach(t => t.addEventListener('click', () => pick(t.dataset.fence)));
  $$('a[data-fence]').forEach(a => a.addEventListener('click', () => { edit(false); pick(a.dataset.fence); }));
  form.addEventListener('change', e => { if (e.target.name === 'fence') pick(e.target.value); });

  /* ---- length, gates and the yard drawing ---- */
  const len = $('#length'), unsure = $('#length-unsure'), out = $('#length-out'), like = $('#length-like'), box = $('#length-box');
  const plan = $('#plan'), yard = $('#plan-yard'), line = $('#plan-line'), house = $('#plan-house'), gatesOn = $('#plan-gates');
  const wText = $('#plan-w'), dText = $('#plan-d');
  const put = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); };
  const one = v => Math.round(v * 10) / 10;
  const gateWords = n => n === 0 ? 'no gates' : n === 1 ? '1 gate' : n + ' gates';

  function draw() {
    const feet = +len.value, off = unsure.checked;
    const gates = +$('input[name="gates"]:checked', form).value;
    len.style.setProperty('--p', (feet - len.min) / (len.max - len.min));
    len.setAttribute('aria-valuetext', off ? 'not sure yet' : 'about ' + feet + ' feet');
    box.classList.toggle('is-off', off);
    out.textContent = off ? 'Not sure yet' : 'About ' + feet + ' feet';
    // Three fenced sides: the back and two sides. Depth to the nearest 5 feet, width is what is left.
    const deep = Math.round(feet * 2 / 7 / 5) * 5, wide = feet - 2 * deep;
    like.textContent = off ? 'That’s fine. We’ll measure it when we come out.' : 'That’s three sides of a yard ' + wide + ' feet wide and ' + deep + ' feet deep.';
    const k = .84 * Math.sqrt(210 / wide), w = wide * k, h = deep * k, cx = 115, x = cx - w / 2, y = one(91 - h / 2);
    put(yard, { x: one(x), y: y, width: one(w), height: one(h) });
    put(house, { x1: one(x), x2: one(x + w), y1: y, y2: y });
    put($('.faint', plan), { x: cx, y: one(y - 9) });
    line.setAttribute('d', 'M' + one(x) + ' ' + y + 'V' + one(y + h) + 'H' + one(x + w) + 'V' + y);
    put(wText, { x: cx, y: one(y + h + 18) }); wText.textContent = wide + ' ft';
    put(dText, { x: one(x + w + 9), y: one(y + h / 2 + 5) }); dText.textContent = deep + ' ft';
    // Gates: right side, left side, then the back.
    const g = Math.min(15, h * .4), b = Math.min(15, w * .3);
    const spots = [[x + w, y + h * .3, 0, g], [x, y + h * .3, 0, g], [x + w * .3 - b / 2, y + h, b, 0], [x + w * .7 - b / 2, y + h, b, 0]];
    gatesOn.setAttribute('d', spots.slice(0, gates).map(s => 'M' + one(s[0]) + ' ' + one(s[1]) + (s[2] ? 'h' + one(s[2]) : 'v' + one(s[3]))).join(''));
    put(plan, { 'aria-label': off ? 'Drawing of a yard' : 'Drawing of a yard ' + wide + ' by ' + deep + ' feet, fenced on three sides, ' + gateWords(gates) });
  }

  len.addEventListener('input', () => { unsure.checked = false; draw(); });
  unsure.addEventListener('change', draw);
  form.addEventListener('change', e => { if (e.target.name === 'gates') draw(); });
  plan.removeAttribute('hidden');

  /* ---- sending, or rather not sending ---- */
  const done = $('#done'), doneTitle = $('#done-title'), again = $('#again');
  const CHECK = {
    name: [v => v.length > 1, 'Add your name so we know who to ask for.'],
    phone: [v => v.replace(/\D/g, '').length >= 10, 'Add a phone number with the area code.'],
    town: [v => v.length > 1, 'Add your town or ZIP code.']
  };
  const WHEN = { any: 'Call any time', morning: 'Call in the morning', afternoon: 'Call in the afternoon', evening: 'Call in the evening' };

  function check(id) {
    const f = $('#' + id), note = $('#' + id + '-err'), ok = CHECK[id][0](f.value.trim());
    f.setAttribute('aria-invalid', String(!ok));
    note.textContent = ok ? '' : CHECK[id][1];
    note.hidden = ok;
    return ok;
  }
  Object.keys(CHECK).forEach(id => $('#' + id).addEventListener('input', () => { if ($('#' + id).getAttribute('aria-invalid') === 'true') check(id); }));

  function edit(focus) {
    if (done.hidden) return;
    done.hidden = true; form.hidden = false;
    if (focus) { $('#quote-title').focus({ preventScroll: true }); $('#quote-panel').scrollIntoView({ block: 'start' }); }
  }

  form.noValidate = true;
  form.addEventListener('submit', e => {
    e.preventDefault(); // this is a sample, so nothing goes anywhere
    const wrong = Object.keys(CHECK).filter(id => !check(id));
    if (wrong.length) { $('#' + wrong[0]).focus(); return; }
    const val = n => $('input[name="' + n + '"]:checked', form).value, text = id => $('#' + id).value.trim();
    const type = val('fence'), gates = +val('gates');
    const lines = [
      'New quote request',
      text('name'),
      text('phone'),
      known(type) ? TYPES[type][0] : 'Not sure which fence yet',
      (unsure.checked ? 'Length not sure yet' : 'About ' + len.value + ' ft') + ', ' + gateWords(gates),
      text('town'),
      WHEN[val('when')]
    ];
    // textContent keeps whatever was typed as plain text
    $('#sms-text').replaceChildren(...lines.map(l => { const p = document.createElement('p'); p.textContent = l; return p; }));
    $('#sms-time').textContent = 'Today ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    form.hidden = true; done.hidden = false;
    $('#quote-panel').scrollIntoView({ block: 'start' });
    doneTitle.focus({ preventScroll: true });
  });
  again.addEventListener('click', () => edit(true));

  /* ---- start ---- */
  draw();
  const asked = new URLSearchParams(location.search).get('fence');
  pick(asked && known(asked) ? asked : $('input[name="fence"]:checked', form).value);
})();
