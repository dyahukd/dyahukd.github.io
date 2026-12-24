{
const { pages, showDrafts, cv, messageKey } = window.GARDEN;
// With drafts off, a page that has nothing to show yet leaves the pond and the menu until it is filled in.
const filled = d => showDrafts || d.lead || d.text || d.projects?.length || d.photos?.length || d.sections?.some(s => s.rows.length);
const G = pages.filter(filled), $ = id => document.getElementById(id), root = document.documentElement;
const el = (tag, props = {}, ...kids) => { const { aria, ...rest } = props, n = Object.assign(document.createElement(tag), rest); if (aria) for (const k in aria) n.setAttribute('aria-' + k, aria[k]); n.append(...kids.filter(Boolean)); return n; };
const out = (text, url, cls = 'go') => el('a', { className: cls, textContent: text, href: url, target: '_blank', rel: 'noopener' });
const p = (text, cls = '') => text && el('p', { textContent: text, className: cls });
const todo = text => showDrafts && text && el('p', { className: 'draft', textContent: text, lang: 'id' });

/* ---------- pages ---------- */
const cvLine = () => { const n = cv ? el('a', { className: 'cv', href: cv, textContent: 'Download my CV', download: '' }) : todo('Tombol unduh CV muncul di sini setelah file PDF-nya ada'); return n && el('div', { className: 'cvs' }, n); };
const section = s => (s.rows.length || (showDrafts && s.draft)) && el('section', {}, s.title && el('h3', { className: 'part', textContent: s.title }),
  s.rows.length > 0 && el('ul', { className: 'rows' }, ...s.rows.map(r => el('li', {}, el('h3', { textContent: r.name }), el('div', {}, p(r.text), p(r.note, 'soft'), r.url && out(r.link, r.url), todo(r.draft))))), ...[s.draft].flat().map(todo));
function projects(list) {
  const words = x => [el('h3', { textContent: x.name }), p(x.text), p(x.role), p(`Made with ${x.made}`, 'soft'), x.url && out(x.link, x.url)];
  return [ ...list.filter(x => x.image).map(x => el('article', { className: 'big' }, el('img', { src: x.image, alt: `${x.name} home page`, width: 960, height: 540 }), el('div', {}, ...words(x)))),
    el('div', { className: 'small' }, ...list.filter(x => !x.image).map(x => el('article', {}, ...words(x)))) ];
}
function gallery(list) {
  if (list.length) return el('div', { className: 'photos' }, ...list.map((f, i) => { const b = el('button', { type: 'button', aria: { label: `Open photo: ${f.title ?? i + 1}` } }, el('img', { src: f.src, alt: f.title ?? '', loading: 'lazy' })); b.onclick = () => show(i); return b; }));
  if (!showDrafts) return p('The first photos are on their way.', 'lead');
  return el('div', { className: 'photos' }, ...['4/5', '1/1', '3/2', '3/4', '4/3', '4/5'].map((r, i) => { const d = todo(`foto ${i + 1}`); d.style.aspectRatio = r; return d; }));
}

/* the message box: Web3Forms passes each message on to the inbox that owns the key */
let note = { name: '', email: '', message: '' };
function messageBox() {
  if (!messageKey && !showDrafts) return null;
  const field = (id, label, tag, props) => { const f = el(tag, { id: 'msg-' + id, name: id, required: true, value: note[id], ...props }); f.oninput = () => { note[id] = f.value; }; return el('label', {}, label, f); };
  const trap = el('input', { type: 'checkbox', name: 'botcheck', className: 'trap', tabIndex: -1, aria: { hidden: 'true' } }), say = el('output'), send = el('button', { className: 'send', textContent: 'Send message' });
  const form = el('form', {}, field('name', 'Your name', 'input', { autocomplete: 'name', maxLength: 100 }), field('email', 'Your email', 'input', { type: 'email', autocomplete: 'email', maxLength: 200 }), field('message', 'Message', 'textarea', { maxLength: 4000 }), trap, send, say, !messageKey && todo('Kotak ini belum tersambung ke emailmu'));
  form.onsubmit = async e => {
    e.preventDefault(); if (trap.checked) return;
    if (!messageKey) { say.textContent = 'This message box is not connected yet, so nothing was sent.'; return; }
    send.disabled = true; say.textContent = 'Sending your message.';
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: messageKey, subject: `New message from ${note.name}`, from_name: 'Waterlily garden', ...note }) });
      const j = await r.json(); if (!r.ok || !j.success) throw Error();
      note = { name: '', email: '', message: '' }; form.reset(); say.textContent = 'Message sent. Thank you!';
    } catch { say.textContent = 'The message was not sent. Your text is still here, so please try again in a moment.'; }
    send.disabled = false;
  };
  return form;
}
function hello(d) {
  const links = el('ul', { className: 'links' }, ...d.links.map(l => l.url ? el('li', {}, el('span', { textContent: l.label }), out(l.show, l.url, '')) : showDrafts && el('li', {}, el('span', { textContent: l.label }), todo(`Tambahkan: ${l.draft}`))));
  return el('div', { className: 'hello' }, messageBox(), links);
}
function build(d) {
  const next = G[(G.indexOf(d) + 1) % G.length];
  return el('div', { className: 'wrap' },
    el('header', { className: 'bar' }, el('a', { href: '#home', textContent: 'dyah utami' }),
      el('nav', { aria: { label: 'Pages' } }, ...G.map(g => el('a', { href: '#' + g.id, textContent: g.label, aria: g === d ? { current: 'page' } : null })))),
    el('main', {}, el('div', { className: 'top' }, el('div', { className: 'slot' }), el('h2', { textContent: d.label, tabIndex: -1 })),
      p(d.lead, 'lead'), ...(d.text ?? []).map(t => p(t)), ...(d.projects ? projects(d.projects) : []), ...(d.sections ?? []).map(section), d.photos && gallery(d.photos), d.links && hello(d), d.cv && cvLine()),
    el('footer', { className: 'end' }, el('a', { href: '#' + next.id, textContent: 'Next: ' + next.label })));
}
const page = $('page'), $m = $('tools'); let here = null;
function measure() {
  const slot = page.querySelector('.slot'); if (!slot) return null;
  const s = slot.getBoundingClientRect(), w = page.querySelector('.wrap').getBoundingClientRect(), y = page.scrollTop;
  return { x: s.left + s.width / 2, y: s.top + y + s.height / 2, r: s.width / 2, left: w.left, right: w.right, height: page.scrollHeight };
}
const grown = new ResizeObserver(() => here && Pond.layoutPage(measure()));
function route() {
  const d = G.find(g => '#' + g.id === location.hash) ?? null; if (d === here && page.firstChild) return;
  const was = here; here = d; root.classList.toggle('away', !!d); grown.disconnect();
  if (d) {
    page.replaceChildren(build(d)); page.querySelector('.bar').append($m); page.hidden = false; page.scrollTop = 0; document.title = `${d.label}, Dyah Utami`;
    Pond.visit(d.id, measure()); grown.observe(page.firstChild); if (was || document.activeElement !== document.body) page.querySelector('h2').focus({ preventScroll: true });
  } else {
    document.body.append($m); page.hidden = true; page.replaceChildren(); document.title = 'Dyah Utami'; Pond.visit(null);
    if (was) $('lily-' + was.id).focus({ preventScroll: true, focusVisible: false });
  }
}
page.addEventListener('click', e => { if (!e.target.closest('a,p,h2,h3,img,li,button,form')) Pond.tap(e.clientX, e.clientY); });
page.addEventListener('scroll', () => Pond.scrolled(), { passive: true });
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (e.key === 'Escape' && here && !viewer.open && !e.target.closest?.('form')) location.hash = 'home'; });

/* ---------- photo viewer ---------- */
const viewer = $('viewer'); let at = 0;
function show(i) {
  const list = G.find(g => g.photos).photos, f = list[at = (i + list.length) % list.length];
  Object.assign(viewer.querySelector('img'), { src: f.src, alt: f.title ?? '' }); viewer.querySelector('p').textContent = [f.title, f.note].filter(Boolean).join(', ');
  $('prev').hidden = $('next').hidden = list.length < 2; if (!viewer.open) viewer.showModal();
}
$('prev').onclick = () => show(at - 1); $('next').onclick = () => show(at + 1); $('shut').onclick = () => viewer.close();
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

/* ---------- music: two copies take turns, and their quiet ends overlap ---------- */
const music = $('music'), LAP = 6; let decks = null, deck = 0, playing = false, level = 0, ramp = 0;
function fade(to, then) { clearInterval(ramp); ramp = setInterval(() => { level += Math.sign(to - level) * .03; if (Math.abs(to - level) < .031) { level = to; clearInterval(ramp); then?.(); } for (const a of decks) a.volume = level; }, 50); }
function play(on) {
  playing = on; music.setAttribute('aria-pressed', on); music.lastElementChild.textContent = on ? 'pause music' : 'play music';
  if (on && !decks) decks = [0, 1].map(i => { const a = new Audio('sound/pond.mp3'); a.volume = 0; a.ontimeupdate = () => { if (playing && i === deck && a.duration - a.currentTime < LAP) { deck = 1 - i; decks[deck].currentTime = 0; decks[deck].play().catch(() => {}); } }; return a; });
  if (on) decks[deck].play().then(() => fade(.6), () => play(false)); else if (decks) fade(0, () => decks.forEach(a => a.pause()));
}
music.onclick = () => play(!playing);
document.addEventListener('visibilitychange', () => { if (playing) document.hidden ? decks.forEach(a => a.pause()) : decks[deck].play().catch(() => {}); });

/* ---------- pause button, for visitors whose device asks for less motion ---------- */
const still = $('still'), keep = on => { try { localStorage.setItem('pond-paused', on ? '1' : ''); } catch {} }, kept = () => { try { return localStorage.getItem('pond-paused') === '1'; } catch { return false; } };
function hold(on) { still.setAttribute('aria-pressed', on); still.setAttribute('aria-label', on ? 'Let the water move' : 'Pause the water'); Pond.pause(on); }
still.onclick = () => { const on = still.getAttribute('aria-pressed') !== 'true'; keep(on); hold(on); };
const offer = () => { still.hidden = !Pond.calm.matches; hold(Pond.calm.matches && kept()); };

/* ---------- pond ---------- */
const lilies = G.map(m => {
  const a = el('a', { href: '#' + m.id, id: 'lily-' + m.id }, el('span', { textContent: m.label })); a.style.setProperty('--tone', `var(--${m.flower})`);
  a.onpointerenter = a.onfocus = () => Pond.hover(m.id, true);
  a.onpointerleave = a.onblur = () => Pond.hover(m.id, false);
  a.addEventListener('click', () => { const r = a.getBoundingClientRect(); Pond.ripple(r.left + r.width / 2, r.top + r.height / 2); });
  $('menu').append(a); return a;
});
const moon = $('moon');
function mood(m) { root.dataset.mood = m; Pond.mood(m); moon.setAttribute('aria-label', m === 'night' ? 'Change night to day' : 'Change to night'); }
moon.onclick = () => { const r = moon.getBoundingClientRect(); Pond.ripple(r.left + r.width / 2, r.top + r.height / 2); mood(root.dataset.mood === 'night' ? 'day' : 'night'); };

Pond.start($('pond'), G, {
  scroll: () => here ? page.scrollTop : 0,
  onRose: () => mood(root.dataset.mood === 'rose' ? 'night' : 'rose'),
  onMove: menu => menu.forEach((q, i) => { lilies[i].style.transform = `translate(${(q.x - q.r * .95).toFixed(2)}px,${(q.y - q.r * .95).toFixed(2)}px)`; }),
  onLayout: l => {
    l.menu.forEach((q, i) => { lilies[i].style.width = lilies[i].style.height = q.r * 1.9 + 'px'; });
    Object.assign(moon.style, { left: l.moon.x + 'px', top: l.moon.y + 'px', width: l.moon.r * 2.4 + 'px', height: l.moon.r * 2.4 + 'px' });
    if (here) Pond.layoutPage(measure());
  }
});
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ note })); hot?.ready?.(s => { if (s?.note) { note = s.note; if (here?.message) { document.body.append($m); page.replaceChildren(); route(); } } });
offer(); Pond.calm.addEventListener('change', offer);
route(); document.fonts?.ready.then(() => here && Pond.layoutPage(measure()));
}
