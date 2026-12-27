{
const C = window.GARDEN, { cv, messageKey, repo } = C, $ = id => document.getElementById(id), root = document.documentElement;
const el = (tag, props = {}, ...kids) => { const { aria, ...rest } = props, n = Object.assign(document.createElement(tag), rest); if (aria) for (const k in aria) n.setAttribute('aria-' + k, aria[k]); n.append(...kids.filter(Boolean)); return n; };
const p = (text, cls = '') => text && el('p', { textContent: text, className: cls });
// a pasted link may lack its beginning: "linkedin.com/in/me" and "me@mail.com" work too
const to = u => { u = (u ?? '').trim(); return !u || /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : /^[^\s/]+@[^\s/]+$/.test(u) ? 'mailto:' + u : 'https://' + u.replace(/^\/+/, ''); };
const out = (text, url, cls = 'go') => to(url) && el('a', { className: cls, textContent: text || 'Open', href: to(url), target: '_blank', rel: 'noopener' });

/* ---------- which pages exist: one with nothing in it leaves the pond and the menu ---------- */
const some = list => list?.some(s => s.items?.length);
const G = [
  { id: 'about', label: 'about me', flower: 'pink', show: C.about, cv: true, body: d => [el('div', { className: 'meet' }, el('div', {}, p(d.lead, 'lead'), ...(d.text ?? []).map(t => p(t))), Coin({ alt: `Portrait of ${C.name ?? 'me'}`, ...d.photo }, (x, y) => Pond.ripple(x, y)))] },
  { id: 'projects', label: 'projects', flower: 'white', show: C.projects?.length && C.projects, body: projects },
  { id: 'experience', label: 'experience', flower: 'lilac', show: some(C.experience) && C.experience, cv: true, body: sections },
  { id: 'publications', label: 'publications', flower: 'white', show: some(C.publications) && C.publications, body: sections },
  { id: 'photography', label: 'photography', flower: 'pink', show: C.photography, body: gallery },
  { id: 'skills', label: 'skills', flower: 'lilac', show: C.skills?.length && C.skills, body: d => sections([{ items: d.map(r => ({ ...r, year: r.note })) }]) },
  { id: 'hello', label: 'say hi', flower: 'white', show: C.hello, message: true, body: hello }
].filter(g => g.show);
// names can be changed in content.js: menu = on the lilies and in the top menu, titles = the big title on the page
for (const g of G) { g.label = C.menu?.[g.id]?.trim() || g.label; g.title = C.titles?.[g.id]?.trim() || g.label; }
const h1 = document.querySelector('h1'); if (C.greeting && C.name) h1.replaceChildren(C.greeting + ' ', el('em', { textContent: C.name })); if (C.tagline) document.querySelector('.line').textContent = C.tagline;

/* ---------- pages ---------- */
const cvLine = () => cv && el('div', { className: 'cvs' }, el('a', { className: 'cv', href: cv, textContent: 'Download my CV', download: '' }));
function sections(list) {
  const row = r => el('li', {}, el('h3', { textContent: r.name }), el('div', {},
    ...(r.roles ?? []).map(x => el('p', { className: 'role' }, el('strong', { textContent: x.role }), x.year && el('span', { className: 'soft', textContent: x.year }))), p(r.text), p(r.year, 'soft'), out(r.button, r.link)));
  return list.filter(s => s.items?.length).map(s => el('section', {}, s.title && el('h3', { className: 'part', textContent: s.title }), el('ul', { className: 'rows' }, ...s.items.map(row))));
}
function projects(list) {
  const card = (x, cls) => {
    const img = x.image && el('img', { src: x.image, alt: `${x.name} screen`, width: 960, height: 540 }); if (img) img.onerror = () => img.remove();
    return el('article', { className: cls }, img, el('div', {}, el('h3', { textContent: x.name }), p(x.text), p(x.role), p(x.made && `Made with ${x.made}`, 'soft'), out(x.button, x.link) || p('Coming soon', 'soon')));
  };
  return list.map(x => card(x, 'big'));
}

/* ---------- photos: whatever is in photos/landscape and photos/portrait shows up by itself ---------- */
const ALBUMS = ['landscape', 'portrait'], home = /^(localhost|127\.|\[::1\]|192\.168\.)/.test(location.hostname), PIC = /\.(jpe?g|png|webp|gif|avif)$/i;
const album = f => ALBUMS.find(a => f.path.startsWith(`photos/${a}/`));
async function ask(url, pick) { const r = await fetch(url, { signal: AbortSignal.timeout(7000) }); if (!r.ok) throw Error(r.status); return pick(r); }
async function find() {
  const tries = [
    // on your own computer: read the folders themselves, so photos show before they are pushed
    home && (async () => (await Promise.all(ALBUMS.map(a => ask(`photos/${a}/`, async r => [...new DOMParser().parseFromString(await r.text(), 'text/html').links].map(l => ({ path: `photos/${a}/` + decodeURIComponent(l.getAttribute('href').split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '') })))))).flat()),
    () => ask(`https://api.github.com/repos/${repo}/git/trees/main?recursive=1`, async r => (await r.json()).tree.map(f => ({ path: f.path, v: f.sha?.slice(0, 8) }))),
    () => ask(`https://data.jsdelivr.com/v1/packages/gh/${repo}@main?structure=flat`, async r => (await r.json()).files.map(f => ({ path: f.name.slice(1), v: f.hash?.slice(0, 8) }))),
    () => JSON.parse(localStorage.getItem('photos')) ?? []
  ].filter(Boolean);
  for (const t of tries) try {
    const list = (await t()).filter(f => PIC.test(f.path) && album(f)); if (!list.length) continue;
    try { localStorage.setItem('photos', JSON.stringify(list)); } catch {}
    return list.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
  } catch {}
  return [];
}
const file = f => f.path.split('/').pop(), url = f => f.path.split('/').map(encodeURIComponent).join('/');
// big camera files are shown through wsrv.nl, a free image resizer, so the page stays quick; if it is away, the original is used
const sized = (f, w) => home ? url(f) : `https://wsrv.nl/?url=${encodeURIComponent(location.host + '/' + url(f) + (f.v ? '?v=' + encodeURIComponent(f.v) : ''))}&w=${w}&we&output=webp&q=82`;
const titled = f => { const t = file(f).replace(PIC, '').replace(/[\s_-]*\(\d+\)$/, ''); return /^(contoh|_?img|_?dsc|dscf|dcim|_?mg|pxl|mvimg|photo|foto|image|gambar|screenshot|whatsapp|wa|p|vid)?[\s_.\d-]*(wa\d+|hdr|edit(ed)?)?$/i.test(t) || /^(whatsapp|screenshot)/i.test(t) ? '' : t.replace(/[-_]+/g, ' ').trim(); };
let roll = [], open = 'landscape', finding = null;
function gallery(d) {
  const tabs = el('div', { className: 'tabs' }), wall = el('div', { className: 'photos' }), say = p('Gathering the photos.', 'soft');
  const hang = (all, a) => {
    open = a; roll = all[a]; wall.className = 'photos ' + a; for (const t of tabs.children) t.setAttribute('aria-pressed', t.textContent === a);
    wall.replaceChildren(...roll.map((f, i) => {
      const img = el('img', { alt: titled(f), loading: 'lazy', decoding: 'async' }), b = el('button', { type: 'button', aria: { label: `Open photo ${i + 1}${titled(f) && ': ' + titled(f)}` } }, img);
      img.onload = () => b.classList.add('in'); img.onerror = () => { if (img.dataset.own || home) b.remove(); else { img.dataset.own = 1; img.src = url(f); } };
      img.src = sized(f, 900); b.onclick = () => show(i); return b;
    }));
  };
  (finding ??= find()).then(list => {
    const all = {}; for (const a of ALBUMS) { const mine = list.filter(f => album(f) === a), real = mine.filter(f => !/^contoh/i.test(file(f))); all[a] = real.length ? real : mine; }
    const has = ALBUMS.filter(a => all[a].length); if (!has.length) { finding = null; say.textContent = 'The first photos are on their way.'; return; }
    say.remove(); if (has.length > 1) for (const a of has) { const t = el('button', { type: 'button', textContent: a }); t.onclick = () => hang(all, a); tabs.append(t); }
    hang(all, has.includes(open) ? open : has[0]);
  });
  return [p(d.lead, 'lead'), tabs, say, wall];
}

/* the message box: Web3Forms passes each message on to the inbox that owns the key */
let note = { name: '', email: '', message: '' };
function messageBox() {
  if (!messageKey) return null;
  const field = (id, label, tag, props) => { const f = el(tag, { id: 'msg-' + id, name: id, required: true, value: note[id], ...props }); f.oninput = () => { note[id] = f.value; }; return el('label', {}, label, f); };
  const trap = el('input', { type: 'checkbox', name: 'botcheck', className: 'trap', tabIndex: -1, aria: { hidden: 'true' } }), say = el('output'), send = el('button', { className: 'send', textContent: 'Send message' });
  const form = el('form', {}, field('name', 'Your name', 'input', { autocomplete: 'name', maxLength: 100 }), field('email', 'Your email', 'input', { type: 'email', autocomplete: 'email', maxLength: 200 }), field('message', 'Message', 'textarea', { maxLength: 4000 }), trap, send, say);
  form.onsubmit = async e => {
    e.preventDefault(); if (trap.checked) return;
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
  const links = el('ul', { className: 'links' }, ...(d.links ?? []).filter(l => to(l.link)).map(l => el('li', {}, el('span', { textContent: l.label }), out(l.show || l.label, l.link, ''))));
  return [p(d.lead, 'lead'), el('div', { className: messageKey ? 'hello' : 'hello alone' }, messageBox(), links)];
}
function build(d) {
  const next = G[(G.indexOf(d) + 1) % G.length];
  return el('div', { className: 'wrap' },
    el('header', { className: 'bar' }, el('a', { href: '#home', textContent: C.name || 'home' }),
      el('nav', { aria: { label: 'Pages' } }, ...G.map(g => el('a', { href: '#' + g.id, textContent: g.label, aria: g === d ? { current: 'page' } : null })))),
    el('main', {}, el('div', { className: 'top' }, el('div', { className: 'slot' }), el('h2', { textContent: d.title, tabIndex: -1 })),
      ...d.body(d.show), d.cv && cvLine()),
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
    dinner(false); page.replaceChildren(build(d)); page.querySelector('.bar').append($m); page.hidden = false; page.scrollTop = 0; document.title = `${d.title}, Dyah Utami`;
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
  const f = roll[at = (i + roll.length) % roll.length], img = viewer.querySelector('img');
  img.onerror = () => { img.onerror = null; img.src = url(f); }; img.src = sized(f, 2000); img.alt = titled(f); viewer.querySelector('p').textContent = titled(f);
  $('prev').hidden = $('next').hidden = roll.length < 2; if (!viewer.open) viewer.showModal();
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
const feedBtn = $('feed'), line = document.querySelector('.line'), greeting = line.textContent;
function dinner(on) {
  Pond.feeding(on); root.classList.toggle('feeding', on); feedBtn.setAttribute('aria-pressed', on); feedBtn.lastElementChild.textContent = on ? 'done feeding' : 'feed the koi'; line.textContent = on ? 'tap the water to drop some food' : greeting;
  if (on) { const r = [innerWidth * (.36 + .28 * Math.random()), innerHeight * (.56 + .06 * Math.random())]; Pond.feed(...r); }                  // the first pinch is on the house
}
feedBtn.onclick = () => dinner(feedBtn.getAttribute('aria-pressed') !== 'true');
let air = null; function gulp() {                           // a small bubble sound, only while the music is on
  if (!playing) return; try { air ??= new AudioContext(); const t = air.currentTime, o = air.createOscillator(), g = air.createGain(), f = 340 + Math.random() * 260;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + .16); o.connect(g).connect(air.destination); o.start(t); o.stop(t + .18); } catch {}
}
function hold(on) { feedBtn.hidden = on; if (on) dinner(false); still.setAttribute('aria-pressed', on); still.setAttribute('aria-label', on ? 'Let the water move' : 'Pause the water'); Pond.pause(on); }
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
let settle = 0;
function mood(m, x, y) {                                    // the light spreads from the moon or the sun, and each word changes as it gets there
  if (Pond.mood(m, x, y) === false) return;
  const words = [h1, h1.querySelector('em'), line, moon, ...document.querySelectorAll('#menu span,#tools button')].filter(Boolean);
  for (const w of words) { const r = w.getBoundingClientRect(), c = w === h1 ? r.left + r.width * .32 : r.left + r.width / 2; w.style.setProperty('--wait', Math.max(0, Pond.arrives(c, r.top + r.height / 2) - .5).toFixed(2) + 's'); }
  root.classList.add('turning'); root.dataset.mood = m; clearTimeout(settle); settle = setTimeout(() => { root.classList.remove('turning'); for (const w of words) w.style.removeProperty('--wait'); }, 6600);
  moon.setAttribute('aria-label', m === 'night' ? 'Change night to day' : 'Change to night');
}
moon.onclick = () => { const r = moon.getBoundingClientRect(); Pond.ripple(r.left + r.width / 2, r.top + r.height / 2); mood(root.dataset.mood === 'night' ? 'day' : 'night'); };

Pond.start($('pond'), G, {
  scroll: () => here ? page.scrollTop : 0,
  onEat: gulp,
  onRose: (x, y) => mood(root.dataset.mood === 'rose' ? 'night' : 'rose', x, y),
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
