// The photo on the about page: a coin you can flip. The front is a photo, the back is the same photo drawn in dots.
// Everything happens in the visitor's browser, so changing the photo file changes both sides.
window.Coin = (() => {
const S = 300, IVORY = '#fbf3e9', PINK = '#dc5b8d';         // S: size of the drawing grid
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wait = ms => new Promise(r => setTimeout(r, ms));
const known = new Map(); let ids = 0;                       // gold pigura: petal frame drawn as thin lines only
function pigura() {                                         // vintage filigree frame in pink: double ring, scroll curls, leaves; lines only
  const id = 'pink' + (++ids), N = 18, f = v => v.toFixed(1), at = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  const path = pts => 'M' + pts.map(([x, y]) => f(x) + ',' + f(y)).join('L');
  const ring = (r, n = 360) => Array.from({ length: n + 1 }, (_, i) => at(r, i * 2 * Math.PI / n));
  const out = [];
  out.push(`<path d="${path(ring(119))}"/>`, `<path d="${path(ring(126))}"/>`, `<path d="${path(Array.from({ length: 721 }, (_, i) => at(139 + 3.2 * Math.cos(N * i * Math.PI / 360), i * Math.PI / 360)))}"/>`);
  for (let k = 0; k < N; k++) {                               // scroll curls on the outer edge, turning in alternate directions
    const t = k * 2 * Math.PI / N, sg = k % 2 ? -1 : 1, [cx, cy] = at(141, t), pts = [];
    for (let i = 0; i <= 48; i++) { const u = i / 48, rad = 8.5 * (1 - .8 * u), ang = t + sg * (Math.PI / 2 + u * Math.PI * 3.2); pts.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]); }
    out.push(`<path d="${path(pts)}"/>`);
    const tm = t + Math.PI / N, [x0, y0] = at(129, tm), [x1, y1] = at(151, tm), [q1, r1] = at(141, tm + .07), [q2, r2] = at(141, tm - .07);   // leaf between two curls
    out.push(`<path d="M${f(x0)},${f(y0)}Q${f(q1)},${f(r1)} ${f(x1)},${f(y1)}Q${f(q2)},${f(r2)} ${f(x0)},${f(y0)}Z"/>`);
  }
  return `<svg class="pigura" viewBox="-150 -150 300 300" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbd3e2"/><stop offset=".5" stop-color="#dc5b8d"/><stop offset="1" stop-color="#f7b8cf"/></linearGradient></defs>`
    + `<g fill="none" stroke="url(#${id})" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${out.join('')}</g></svg>`;
}
function crop(img, o, size) {                               // the same framing as the front: object-fit cover, position x y, zoom
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  const s = Math.max(size / img.naturalWidth, size / img.naturalHeight) * o.zoom, w = img.naturalWidth * s, h = img.naturalHeight * s;
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.drawImage(img, (size - w) * o.x / 100, (size - h) * o.y / 100, w, h);
  return g.getImageData(0, 0, size, size).data;
}
function blur(src, r) {                                     // box blur, both ways
  let a = src; for (const [dx, dy] of [[1, 0], [0, 1]]) { const out = new Float32Array(S * S);
    for (let k = 0; k < S; k++) { let sum = 0; const at = i => (i = clamp(i, 0, S - 1), dx ? a[k * S + i] : a[i * S + k]); for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < S; i++) { out[dx ? k * S + i : i * S + k] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } }
    a = out; }
  return a;
}
function ink(px, o) {                                       // how much ink each spot wants, 0..1
  const n = S * S, l = new Float32Array(n), inside = new Uint8Array(n), c = (S - 1) / 2, R = S * .478; const seen = [];
  for (let i = 0; i < n; i++) { l[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255; const x = i % S - c, y = (i / S | 0) - c; if (x * x + y * y < R * R) { inside[i] = 1; seen.push(l[i]); } }
  seen.sort((a, b) => a - b); const lo = seen[seen.length * .02 | 0], hi = seen[seen.length * .96 | 0], span = Math.max(hi - lo, .08);
  for (let i = 0; i < n; i++) l[i] = clamp((l[i] - lo) / span, 0, 1);
  const wide = blur(blur(l, 14), 14), fine = blur(l, 1), d = new Float32Array(n);
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (!inside[i]) continue;
    const gx = fine[i + 1] - fine[i - 1] + .5 * (fine[i + 1 - S] - fine[i - 1 - S] + fine[i + 1 + S] - fine[i - 1 + S]), gy = fine[i + S] - fine[i - S] + .5 * (fine[i + S - 1] - fine[i - S - 1] + fine[i + S + 1] - fine[i - S + 1]);
    const tone = clamp(l[i] + .75 * (fine[i] - wide[i]), 0, 1), dark = Math.pow(1 - tone, 1.55), line = clamp((Math.hypot(gx, gy) - .10) * 1.5, 0, .6);   // local contrast keeps the eyes and lips; edges make it read as a sketch
    const v = dark * .92 + line * (1 - dark * .6); d[i] = v < .035 ? 0 : v; }
  return d;
}
async function dots(img, o) {                               // weighted Voronoi stippling: dots push apart until they sit evenly in the ink
  const d = ink(crop(img, o, S), o), n = S * S; let mass = 0; for (const v of d) mass += v;
  const N = Math.round(clamp(mass * .42, 1500, o.dots)), X = new Float32Array(N), Y = new Float32Array(N); let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let top = 0; for (const v of d) if (v > top) top = v; if (!top) return { N: 0 };
  for (let i = 0; i < N;) { const x = R() * S, y = R() * S; if (R() * top < d[(y | 0) * S + (x | 0)]) { X[i] = x; Y[i++] = y; } }
  const near = new Float32Array(n), own = new Int32Array(n), sx = new Float32Array(N), sy = new Float32Array(N), sm = new Float32Array(N), reach = 8;
  for (let turn = 0; turn < 26; turn++) {
    near.fill(1e9); own.fill(-1);
    for (let i = 0; i < N; i++) { const x0 = Math.max(0, X[i] - reach | 0), x1 = Math.min(S - 1, X[i] + reach | 0), y0 = Math.max(0, Y[i] - reach | 0), y1 = Math.min(S - 1, Y[i] + reach | 0);
      for (let y = y0; y <= y1; y++) { const dy = y + .5 - Y[i], row = y * S; for (let x = x0; x <= x1; x++) { const dx = x + .5 - X[i], q = dx * dx + dy * dy; if (q < near[row + x]) { near[row + x] = q; own[row + x] = i; } } } }
    sx.fill(0); sy.fill(0); sm.fill(0);
    for (let i = 0; i < n; i++) { const k = own[i], v = d[i]; if (k < 0 || !v) continue; sx[k] += (i % S + .5) * v; sy[k] += ((i / S | 0) + .5) * v; sm[k] += v; }
    for (let i = 0; i < N; i++) if (sm[i]) { X[i] = sx[i] / sm[i]; Y[i] = sy[i] / sm[i]; }
    if (turn % 3 === 2) await wait(0);                      // let the page breathe
  }
  const r = new Float32Array(N), fx = new Float32Array(N), fy = new Float32Array(N);
  for (let i = 0; i < N; i++) { r[i] = .52 + .62 * Math.sqrt(d[clamp(Y[i] | 0, 0, S - 1) * S + clamp(X[i] | 0, 0, S - 1)]); const a = R() * 6.283, q = Math.sqrt(R()) * S * .47; fx[i] = S / 2 + Math.cos(a) * q; fy[i] = S / 2 + Math.sin(a) * q; }
  return { N, X, Y, r, fx, fy };
}

return function coin(opt = {}, onFlip) {
  const o = { file: 'images/foto-saya.jpg', x: 50, y: 40, zoom: 1, dots: 7000, dotColor: PINK, backColor: IVORY, alt: 'Portrait', hint: 'tap or drag to flip', ...opt };
  const make = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
  const img = make('img'); img.alt = o.alt; img.draggable = false; img.decoding = 'async'; Object.assign(img.style, { objectPosition: `${o.x}% ${o.y}%`, transform: `scale(${o.zoom})`, transformOrigin: `${o.x}% ${o.y}%` });
  const back = make('canvas'); back.width = back.height = S * 2.4; back.style.background = o.backColor; const front = make('span', 'side front', img), rear = make('span', 'side rear', back);
  front.insertAdjacentHTML('beforeend', pigura()); rear.insertAdjacentHTML('beforeend', pigura());
  const edge = Array.from({ length: 3 }, (_, i) => { const e = make('span', 'edge'); e.style.transform = `translateZ(${i - 1}px)`; return e; });
  const disc = make('span', 'disc', ...edge, rear, front), shade = make('span', 'shade'), b = make('button', 'coin', shade, disc); b.type = 'button';
  const box = make('figure', 'medal', b, make('figcaption', 'soft', o.hint));
  const say = () => { const f = Math.abs(Math.round(target / 180)) % 2; b.setAttribute('aria-label', f ? 'Show the photo' : 'Show the dot drawing'); };
  let a = 0, v = 0, target = 0, held = null, moved = false, last = 0, t0 = performance.now(), art = null, shown = 0, begun = 0;

  const g = back.getContext('2d');
  function paint(k) {                                       // k 0: dots scattered like petals, 1: the portrait
    const z = back.width / S; g.clearRect(0, 0, back.width, back.height); if (!art?.N) return; g.fillStyle = o.dotColor; g.beginPath();
    for (let i = 0; i < art.N; i++) { const q = clamp(k * 1.5 - (i % 97) / 194, 0, 1), e = 1 - (1 - q) ** 3, x = (art.fx[i] + (art.X[i] - art.fx[i]) * e) * z, y = (art.fy[i] + (art.Y[i] - art.fy[i]) * e) * z, r = art.r[i] * z; g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); }
    g.fill();
  }
  function frame(now) {
    if (!b.isConnected) { if (now - t0 < 1500) requestAnimationFrame(frame); return; }
    const dt = Math.min(.032, (now - last) / 1000 || .016); last = now;
    if (!held) { v += ((target - a) * 46 - v * 7.5) * dt; a += v * dt; }
    const s = (now - t0) / 1000, sway = held ? 0 : 1, ry = a + sway * 3.2 * Math.sin(s * .9), rx = sway * 2.6 * Math.sin(s * .7 + 1); disc.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    shade.style.transform = `scaleX(${(.25 + .75 * Math.abs(Math.cos(a * Math.PI / 180))).toFixed(3)})`;
    const rearSeen = Math.cos(a * Math.PI / 180) < 0;
    if (rearSeen && art && shown < 1) { begun ||= now; shown = clamp((now - begun) / 1500, 0, 1); paint(shown); }
    requestAnimationFrame(frame);
  }
  const flip = way => { target += 180 * way; say(); const r = b.getBoundingClientRect(); onFlip?.(r.left + r.width / 2, r.top + r.height / 2); };
  b.addEventListener('pointerdown', e => { if (e.button) return; held = { x: e.clientX, a, t: e.timeStamp }; moved = false; });
  addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  function move(e) { if (!b.isConnected && performance.now() - t0 > 1500) { removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); return; }
    if (!held) return; const dx = e.clientX - held.x; if (Math.abs(dx) > 6) moved = true; if (!moved) return; const n = held.a + dx * .75, dt = Math.max(8, e.timeStamp - held.t); v = v * .6 + (n - a) / dt * 1000 * .4; held.t = e.timeStamp; a = n; }
  function drop() { if (!held) return; held = null; if (moved) { const was = target; target = Math.round((a + v * .18) / 180) * 180; if (target !== was) { say(); const r = b.getBoundingClientRect(); onFlip?.(r.left + r.width / 2, r.top + r.height / 2); } } }
  b.addEventListener('click', e => { if (moved && e.detail) { moved = false; return; } const r = b.getBoundingClientRect(); flip(e.detail && e.clientX < r.left + r.width / 2 ? -1 : 1); });

  img.onload = async () => {
    setTimeout(() => { if (!target && !held) v = 170; }, 1300);              // a small wobble, to show that it turns
    const key = JSON.stringify([o.file, o.x, o.y, o.zoom, o.dots]);
    try { if (!known.has(key)) { await wait(350); known.set(key, dots(img, o)); } art = await known.get(key); } catch { known.delete(key); }
  };
  img.onerror = () => { box.parentElement?.classList.add('solo'); box.remove(); };                // no photo yet: the text simply takes the whole width
  say(); requestAnimationFrame(frame); img.src = o.file; return box;
};
})();
