// The pond: WebGL2, no libraries.
// Each frame: 1) floor, shadows and koi go into a texture; 2) the water bends and lights it; 3) pads and blooms float on top.
window.Pond = (() => {
const KOI = ['kohaku', 'pink', 'gold', 'blue', 'white'], BLOOM = ['pink', 'white', 'lilac'], FRAMES = 8, REST = 5 / 7;
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
// Phones ask for reduced motion in battery saver too, so the pond keeps living there, only softer:
// a little slower, no darting, no swooping page changes. The pause button stops it completely.
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let paused = false;
// tint, how much it covers the floor, light on the plants, caustic strength, edge colour
const MOOD = {
  night: { tint: [.045, .20, .195], cover: .66, light: [.86, .91, .92], caus: .085, edge: [.012, .075, .08], vig: .72, day: 0 },
  day:   { tint: [.62, .82, .71],  cover: .60, light: [1.05, 1.05, 1.0], caus: .12, edge: [.40, .66, .55], vig: .38, day: 1 },
  rose:  { tint: [.90, .64, .70],  cover: .64, light: [1.05, .98, 1.0], caus: .12, edge: [.76, .40, .50], vig: .40, day: 1 }
};
const lite = /Android/i.test(navigator.userAgent);            // phones whose graphics chip is often modest
let gl, cv, W = 0, H = 0, S = 1, quality = 1, prog = {}, tex = {}, fbo, scene, glow, vao, vbo, quad;
let pads = [], blooms = [], petals = [], menu = [], moon = { x: 0, y: 0, r: 40 }, koi = [], ripples = [], cb = {}, menuDef = [];
let from = 'night', to = 'night', turn = 1, src = { x: 0, y: 0 };     // the change of light: from one mood to another, spreading out from src
let now = 0, last = 0, here = null, slot = null, view = 0, pageAlpha = 0, wet = [], wetBlooms = [], ptr = { x: 0, y: 0, t: -99 }, raf = 0, ready = false;

/* ---------- shaders ---------- */
const VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec2 uv; uniform vec2 res, off; out vec2 v; out vec2 at;
void main(){ v=uv; at=p+off; gl_Position=vec4(at.x/res.x*2.-1., 1.-at.y/res.y*2., 0, 1); }`;
// 0 where the old light still lies, 1 where the new light has arrived; the edge is wide and a little uneven, like light through water
const TURN = `uniform vec4 wave; float turned(vec2 p){ if(wave.z>1e5) return 1.; vec2 d=p-wave.xy; float a=atan(d.y,d.x+.0001), r=length(d)*(1.+.05*sin(a*3.+1.)+.035*sin(a*7.-2.)); return 1.-smoothstep(wave.z-wave.w,wave.z,r); }
`;
const FS_SPRITE = `#version 300 es
precision highp float; in vec2 v; in vec2 at; out vec4 o; uniform sampler2D t; uniform vec3 light[2]; uniform vec4 opt; uniform vec4 f0; uniform vec4 f1; uniform float fm;
// opt: x shadow, y blur, z opacity. Pairs hold the old and the new mood
uniform vec3 tint[2]; uniform vec2 sh; uniform vec2 deep; ${TURN}
void main(){ float k=turned(at); vec3 tn=mix(tint[0],tint[1],k); vec4 c=texture(t,f0.xy+v*f0.zw,opt.y); if(fm>.002) c=mix(c,texture(t,f1.xy+v*f1.zw,opt.y),fm);
  if(opt.x>.5){ vec2 b=smoothstep(vec2(0),vec2(.16),min(v,1.-v)); c.a*=b.x*b.y*mix(sh.x,sh.y,k)*opt.z; o=vec4(tn*.12*c.a, c.a); return; }
  c.rgb*=mix(light[0],light[1],k); c.rgb=mix(c.rgb,tn*c.a,mix(deep.x,deep.y,k)); o=c*opt.z; }`;
const FS_FLOOR = `#version 300 es
precision highp float; in vec2 v; in vec2 at; out vec4 o; uniform sampler2D t; uniform vec2 res; uniform vec3 tint[2]; uniform vec2 cover; ${TURN}
void main(){ float k=turned(at); vec3 tn=mix(tint[0],tint[1],k); float a=res.x/res.y, b=1600./1024.; vec2 u=v-.5; if(a>b) u.y*=b/a; else u.x*=a/b; u=u*.96+.5;
  vec3 c=texture(t,u,2.4).rgb; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.55); o=vec4(mix(c*mix(vec3(1),tn*1.5,.55),tn,mix(cover.x,cover.y,k)),1); }`;
// The water a hand or a pointer stirs: a real wave equation on a coarse grid. x is the height now, y the height one step ago
const FS_STIR = `#version 300 es
precision highp float; in vec2 at; out vec4 o; uniform sampler2D t; uniform vec4 seg; uniform vec2 push;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy), m=textureSize(t,0)-1; vec2 c=texelFetch(t,i,0).xy;
  #define H(dx,dy) texelFetch(t,clamp(i+ivec2(dx,dy),ivec2(0),m),0).x
  float cross=H(1,0)+H(-1,0)+H(0,1)+H(0,-1), diag=H(1,1)+H(-1,1)+H(1,-1)+H(-1,-1);
  float next=c.x*2.-c.y+.42*((cross*4.+diag)/20.*6.-6.*c.x)*.5; next=mix(next,(cross*2.+diag)/12.,.012)*.991;
  vec2 ab=seg.zw-seg.xy, ap=at-seg.xy; float h=clamp(dot(ap,ab)/max(dot(ab,ab),1e-4),0.,1.), d=length(ap-ab*h)/push.y, q=d*d; next-=push.x*(1.-q)*exp(-q);
  o=vec4(clamp(next,-4.,4.),c.x,0,1); }`;
// The cells of light and the slow noise are smooth, so they are painted small (one dot for two pixels, with a margin of 48) and the water reads them back
const FS_CELLS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 full; uniform float time,U;
float web(vec2 p){ float T=time*.22; float m=1.; // moving cells, bright where edges meet
  vec2 g=floor(p),f=fract(p); float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=vec2(x,y); vec2 h=fract(sin(vec2(dot(g+c,vec2(127.1,311.7)),dot(g+c,vec2(269.5,183.3))))*43758.5);
    vec2 r=c+.5+.42*sin(T*3.+6.283*h)-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return 1.-smoothstep(0.,.32,sqrt(b)-sqrt(a)); }
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4578.3);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vec2(v.x,1.-v.y)*(full+96.)-48., q=p/(150.*U); q+=.22*vec2(sin(q.y*2.1+time*.2),cos(q.x*1.9-time*.17));
  o=vec4(web(q),web(q*1.7+4.),ns(p/(330.*U)+time*.02),ns(p/(480.*U)+vec2(time*.011,3.))); }`;
const FS_WATER = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform sampler2D stir; uniform sampler2D cells; uniform vec4 grid; uniform vec2 res; uniform float time,U; uniform vec2 cA,cV,cD; uniform vec3 edge[2]; ${TURN} uniform vec4 rp[12]; uniform vec3 moon;
vec2 rings=vec2(0);
vec2 slope(vec2 p){ vec2 s=vec2(0);
  p/=U; float T=time;
  s+=vec2(1,.4)*cos(dot(p,vec2(.011,.0045))+T*.7)*.5; s+=vec2(-.5,1)*cos(dot(p,vec2(-.007,.013))-T*.55)*.5;
  s+=vec2(.7,-.8)*cos(dot(p,vec2(.021,-.024))+T*.95)*.28; s+=vec2(.2,1)*cos(dot(p,vec2(.006,.037))+T*1.2)*.16;
  for(int i=0;i<12;i++){ float a=rp[i].z; if(a<0.) break; vec2 d=p-rp[i].xy/U; float r=length(d)+.001, w=r-a*168.;
    float e=exp(-w*w/1050.)*exp(-a*1.12)*smoothstep(0.,14.,r); rings+=d/r*cos(w*.158)*e*4.*rp[i].w; }
  return s+rings; }
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4578.3);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float glint(vec2 p,float cell,float n){ vec2 c=p/cell, id=floor(c), f=fract(c)-.5; float h=hash(id+n); f-=(vec2(hash(id+n+3.),hash(id+n+9.))-.5)*.5;
  float a=.5+h*1.1, w=pow(max(0.,sin(time*(.28+h*.3)+h*40.)),5.); if(w<.002) return 0.; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; return exp(-f.x*f.x*340.-f.y*f.y*5200.)*w; }
void main(){ vec2 p=v*res; vec2 s=slope(p);
  float K=turned(p), caus=mix(cA.x,cA.y,K), vig=mix(cV.x,cV.y,K), day=mix(cD.x,cD.y,K), front=4.*K*(1.-K); vec3 rim=mix(edge[0],edge[1],K);
  s+=normalize(p-wave.xy+.01)*front*.7;                       // the arriving light lifts the water a little
  vec2 w=vec2(0); if(grid.z>0.){ vec2 g=vec2(v.x,1.-v.y); w=vec2(texture(stir,g-vec2(grid.x,0)).x-texture(stir,g+vec2(grid.x,0)).x, texture(stir,g+vec2(0,grid.y)).x-texture(stir,g-vec2(0,grid.y)).x)*grid.z; s+=w; }
  vec2 u=(p+s*3.2*U)/res; vec3 c=texture(t,vec2(u.x,1.-u.y)).rgb;
  vec4 cell=texture(cells,(p+s*7.*U+48.)/(res+96.)); float k=pow(cell.x,2.6)*.7+pow(cell.y,3.)*.35, patches=smoothstep(.3,.75,cell.z);
  c+=c*k*caus*3.2*(.25+patches)+vec3(.7,.95,.85)*k*caus*.09*patches;
  float sp=pow(clamp(dot(normalize(vec3(-s*.42,1)),normalize(vec3(-.42,-.5,.76))),0.,1.),34.); c+=sp*mix(.13,.24,day)*vec3(.85,1,.96); float crest=dot(w+rings*.34,vec2(-.6,-.75)); c+=clamp(crest,0.,2.2)*mix(vec3(.085,.135,.130),vec3(.11,.12,.10),day); c*=1.+clamp(crest,-2.2,0.)*mix(.17,.11,day);     // one side of each wave catches the light, the other falls into shade
  c+=front*mix(vec3(.30,.42,.44),vec3(.42,.36,.24),cD.y)*.20;
  c+=vec3(.17,.215,.215)*smoothstep(.42,.95,cell.w)*.42*(1.-day);      // pale sky caught in the water
  c+=mix(vec3(.62,.80,.78),vec3(1),day)*(glint(p/U,190.,0.)+glint(p/U+90.,310.,5.))*.42;
  // the moon lies on the water, whole at the top and torn into strips below; as day comes it fills up, settles and becomes the sun
  float R=moon.z, calmed=1.-day; vec2 mp=(p-moon.xy)/R; float tear=smoothstep(-.7,1.1,mp.y), d=length(mp), disc=0.;
  if(d<3.2){
  vec2 q2=mp+vec2((ns(vec2(mp.y*5.5-time*.55,time*.4))-.5)*(.05+.42*tear*tear)*calmed+s.x*.04,s.y*.04);
  float strips=ns(vec2(q2.x*1.1+5.,mp.y*7.5-time*.8)), bite=mix(.90,-.12,day);
  disc=(1.-smoothstep(.95,1.04,length(q2)))*smoothstep(bite-.06,bite+.05,length(q2-vec2(.50,-.20)))*mix(1.,smoothstep(.22,.40,strips),tear*.9*calmed);
  float shard=smoothstep(.60,.72,strips)*(1.-smoothstep(.15,.62,abs(q2.x+.32)))*smoothstep(.75,1.,mp.y)*(1.-smoothstep(1.2,2.1,mp.y))*.55*calmed;
  c=mix(c,mix(vec3(.90,.95,.90),vec3(1.,.985,.88),day),min(disc+shard,1.)*.92);
  }
  c+=mix(vec3(.45,.62,.6),vec3(1.,.95,.75),day)*mix(.16,.34,day)*exp(-max(d-1.,0.)*1.5)*(1.-disc);
  vec2 e=(v-.5)*vec2(1.,.95); c=mix(c,rim,vig*smoothstep(.32,.78,length(e)));
  o=vec4(c,1); }`;
function program(fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
function paintPellet() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), s = g.createRadialGradient(25, 22, 2, 32, 32, 27);
  s.addColorStop(0, '#ffe3b8'); s.addColorStop(.45, '#eda45c'); s.addColorStop(1, '#a75a2c'); g.fillStyle = s; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.fill();
  return c;
}
async function load(name) {
  let im; if (name === 'pellet') im = paintPellet(); else { im = new Image(); im.src = `pond/${name}.webp`; await im.decode(); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  tex[name] = t;
}

/* ---------- drawing ---------- */
const FULL = [0, 0, 1, 1];
const cell = i => [(i % 4) / 4, (i >> 2) / 2, .25, .5];
function upload(data, count, mode) { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.drawArrays(mode, 0, count); }
const DRY = [0, 0], LIT = new Float32Array(6), two = f => [f(MOOD[from]), f(MOOD[to])];           // a value for the old mood and for the new one
function look(t, { shadow = 0, blur = 0, alpha = 1, water = DRY, open = null, light = 1 }) {
  const u = prog.sprite.u; gl.bindTexture(gl.TEXTURE_2D, tex[t]);
  gl.uniform4f(u.opt, shadow, blur, alpha, 0); gl.uniform2f(u.deep, water[0], water[1]);
  const [a, b] = light.length ? light : [light, light], A = MOOD[from].light, B = MOOD[to].light; LIT[0] = A[0] * a; LIT[1] = A[1] * a; LIT[2] = A[2] * a; LIT[3] = B[0] * b; LIT[4] = B[1] * b; LIT[5] = B[2] * b; gl.uniform3fv(u.light, LIT);
  if (open === null) { gl.uniform4fv(u.f0, FULL); gl.uniform4fv(u.f1, FULL); gl.uniform1f(u.fm, 0); }
  else { const f = clamp(open, 0, 1) * (FRAMES - 1), whole = Math.abs(f - Math.round(f)) < .004, i = whole ? Math.round(f) : f | 0; gl.uniform4fv(u.f0, cell(i)); gl.uniform4fv(u.f1, cell(Math.min(FRAMES - 1, i + 1))); gl.uniform1f(u.fm, whole ? 0 : f - i); }
}
const Q = new Float32Array(16);
function sprite(t, x, y, r, a, o = {}) {
  look(t, o); const c = Math.cos(a) * r, s = Math.sin(a) * r; let k = 0;
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { Q[k++] = x + i * c - j * s; Q[k++] = y + i * s + j * c; Q[k++] = i * .5 + .5; Q[k++] = j * .5 + .5; }
  upload(Q, 4, gl.TRIANGLE_STRIP);
}
const target = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); };
const use = (p, w = W, h = H) => { gl.useProgram(p.p); gl.uniform2f(p.u.res, w, h); };

/* ---------- koi ---------- */
const N = 18, MX = 44, MY = 9, koiBuf = new Float32Array(MX * (MY * 2 + 4) * 4);
function newKoi(kind, i) {
  const a = i / KOI.length * TAU + .7, x = W * (.5 + .30 * Math.cos(a)), y = H * (.52 + .28 * Math.sin(a)), h = a + Math.PI / 2;
  return { kind, x, y, h, turn: 0, v: 30, ph: i * 1.7, dart: 0, wx: x, wy: y, wt: 0, seed: i * 7.3, sp: Array.from({ length: N }, (_, k) => [x - Math.cos(h) * k * 14, y - Math.sin(h) * k * 14]) };
}
const koiLen = () => clamp(Math.min(W, H) * .43, 200, 390);
const gone = k => { const L = koiLen(), t = k.sp[N - 1]; const o = (x, y) => x < -L * .3 || x > W + L * .3 || y < -L * .3 || y > H + L * .3; return o(k.x, k.y) && o(t[0], t[1]); };
// A page opens: every koi leaves by the edge that suits it, counting both the distance and how far it would have to turn.
function wayOut(k) {
  const L = koiLen(); let best = 1e9, way = k.h;
  for (let i = 0; i < 24; i++) { const a = k.h + (i - 12) / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a), d = Math.min(c > .01 ? (W - k.x) / c : c < -.01 ? -k.x / c : 1e9, s > .01 ? (H - k.y) / s : s < -.01 ? -k.y / s : 1e9);
    const cost = Math.max(0, d) / (L * 1.7) + Math.abs(i - 12) / 12 * Math.PI / 2.4; if (cost < best) { best = cost; way = a; } }
  return way;
}
function comeBack(k, i) {                                    // slip in from just past an edge, tail still outside
  k.wt = 0; k.exit = null; k.hurry = now + 2.6; if (k.sp.some(([x, y]) => x > -12 && x < W + 12 && y > -12 && y < H + 12)) return;      // still in sight: it just turns round
 
  const L = koiLen(), left = i % 2 === 0; k.x = left ? 0 : W; k.y = H * [.22, .3, .62, .55, .8][i % 5]; k.h = left ? .15 : Math.PI - .15; k.turn = 0; k.v = L * .4;
  k.sp = k.sp.map((_, n) => [k.x - Math.cos(k.h) * n * L / N, k.y - Math.sin(k.h) * n * L / N]);
}
/* ---------- dinner ---------- */
let food = [], feeding = false, left = 0;                   // left: when the koi were last asked to go
function pick(k) {                                          // the nearest pellet, preferring one nobody else is after
  if (k.prey && !k.prey.gone && now - k.since < 5) return k.prey;
  const last = k.prey; k.prey = null; let best = 1e9;
  for (const f of food) { if (f.gone || f.t > now || f === last) continue; const d = Math.hypot(f.x - k.x, f.y - k.y) + (koi.some(o => o !== k && o.prey === f) ? 130 : 0); if (d < best) { best = d; k.prey = f; } }
  k.since = now; return k.prey;
}
function feed(x, y) {
  if (!ready || here || paused) return; const U = clamp(Math.sqrt(W * H) / 1150, .6, 1.35), n = 6 + Math.random() * 3 | 0;
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = (14 + 46 * Math.sqrt(Math.random())) * U; food.push({ x: clamp(x + Math.cos(a) * r, 24, W - 24), y: clamp(y + Math.sin(a) * r, 24, H - 24), vx: 0, vy: 0, r: (4.6 + 1.6 * Math.random()) * U, t: now + i * .055, a: a * 3, wet: i > 2 }); }
  if (food.length > 60) food.splice(0, food.length - 60);
}
function serve(dt) {
  const U = clamp(Math.sqrt(W * H) / 1150, .6, 1.35);
  for (const f of food) {
    const age = now - f.t; if (age < .3) continue; if (!f.wet) { f.wet = true; ripple(f.x, f.y, .3); }
    push(f, dt, 120); for (const [x, y, r] of [...pads.map(p => [p.x, p.y, p.r * .98]), ...menu.map(m => [m.x + m.leaf.dx * m.r * .5, m.y + m.leaf.dy * m.r, m.r * 1.35])]) { const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1; if (d < r) { f.vx += dx / d * 90 * dt; f.vy += dy / d * 90 * dt; } }     // pellets slide off the leaves
    const q = Math.exp(-dt * 1.5); f.vx *= q; f.vy *= q; f.x = clamp(f.x + f.vx * dt, 14, W - 14); f.y = clamp(f.y + f.vy * dt, 14, H - 14);
    if (age > 26) f.gone = true;
    for (const k of koi) if (!f.gone && now >= (k.full ?? 0) && Math.hypot(f.x - k.x, f.y - k.y) < 17 * U) {
      f.gone = f.eaten = true; k.ate = (k.ate ?? 0) + 1; k.fat = Math.min(1, (k.fat ?? 0) + .17); ripple(f.x, f.y, .42); cb.onEat?.();
      if (k.ate >= 7) { k.ate = 0; k.full = now + 16; k.prey = null; k.wt = 0; }           // full: off for a slow swim
    }
  }
  food = food.filter(f => !f.gone); for (const k of koi) if (k.fat) k.fat = Math.max(0, k.fat - dt * .011);
}
function swim(k, dt) {
  if (here && gone(k)) return;
  const L = koiLen(), prey = here || now < k.full ? null : pick(k), chasing = !here && !prey && now - ptr.t < 4 && k.dart < .2;
  k.wt -= dt;
  if (k.wt < 0 || Math.hypot(k.wx - k.x, k.wy - k.y) < 60) { k.wt = 5 + Math.random() * 6; k.wx = W * (.14 + .72 * Math.random()); k.wy = H * (.14 + .62 * Math.random()); }
  let tx = k.wx, ty = k.wy;
  if (chasing) { const a = now * .35 + k.seed; tx = ptr.x + Math.cos(a) * L * .4; ty = ptr.y + Math.sin(a) * L * .4; }
  if (prey) { tx = prey.x; ty = prey.y; }
  let ax = tx - k.x, ay = ty - k.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
  const room = prey ? .5 : here ? .9 : 2.4;                              // at dinner nobody minds a little crowding
  for (const o of koi) if (o !== k) { const mx = k.x - (o.sp[5][0] + o.x) / 2, my = k.y - (o.sp[5][1] + o.y) / 2, m = Math.hypot(mx, my) || 1, r = L * .62; if (m < r) { ax += mx / m * (1 - m / r) * room; ay += my / m * (1 - m / r) * room; } }
  if (k.dart > .15) { ax = k.fx; ay = k.fy; }
  if (here) { k.exit ??= wayOut(k); ax = ax * .35 + Math.cos(k.exit + .16 * Math.sin(now * 2.1 + k.seed)) * 1.6; ay = ay * .35 + Math.sin(k.exit + .16 * Math.sin(now * 2.1 + k.seed)) * 1.6; }
  const e = here ? -1e6 : 30; if (k.x < e) ax += 1.5; if (k.x > W - e) ax -= 1.5; if (k.y < e) ay += 1.5; if (k.y > H - e) ay -= 1.5;
  let da = Math.atan2(ay, ax) - k.h; da = Math.atan2(Math.sin(da), Math.cos(da));
  const maxTurn = k.dart > .15 ? 3.4 : prey ? 2.7 : here ? 3 : now < k.hurry ? 2.2 : 1.05; k.turn = lerp(k.turn, clamp(da * (prey ? 3 : here ? 2.4 : 1.5), -maxTurn, maxTurn), 1 - Math.exp(-dt * 3.5)); k.h += k.turn * dt;
  k.dart *= Math.exp(-dt * 1.5);
  const eager = prey ? (.16 + .30 * clamp(d / L, 0, 1)) * (.35 + .65 * Math.max(0, Math.cos(da))) : 0;      // hurry when far, slow down to turn and to bite
  const want = prey && k.dart < .15 ? L * eager : L * (.13 + .035 * Math.sin(now * .5 + k.seed) + (chasing && d > L * .5 ? .13 : 0) + k.dart * 1.25 + (here ? .55 + 1.15 * clamp((now - left) / .7, 0, 1) * (.35 + .65 * Math.max(0, Math.cos(da))) : now < k.hurry ? .28 : 0));
  k.v = lerp(k.v, want, 1 - Math.exp(-dt * (k.dart > .5 ? 9 : 1.6))); k.ph += dt * (1.5 + k.v / L * 9);
  k.x += Math.cos(k.h) * k.v * dt; k.y += Math.sin(k.h) * k.v * dt;
  // body follows the nose; each joint may only bend a little
  const g = L * .97 / (N - 1); k.sp[0][0] = k.x; k.sp[0][1] = k.y; let pa = k.h + Math.PI;
  for (let i = 1; i < N; i++) { const a = k.sp[i - 1], b = k.sp[i]; let an = Math.atan2(b[1] - a[1], b[0] - a[0]), r = an - pa; r = Math.atan2(Math.sin(r), Math.cos(r)); an = pa + clamp(r, -.17, .17); b[0] = a[0] + Math.cos(an) * g; b[1] = a[1] + Math.sin(an) * g; pa = an; }
}
const MESH = new Float32Array((MX + 1) * (MY + 1) * 2);
function meshKoi(k) {                                       // bends the picture of the koi along its spine
  const L = koiLen(), power = .55 + clamp(k.v / L, 0, 1) * 1.1; let c = 0;
  for (let i = 0; i <= MX; i++) for (let j = 0; j <= MY; j++) {
    const n = j / MY - .5, far = Math.abs(n) > .1, s = i / MX + (far ? (Math.abs(n) - .1) * .09 * Math.sin(k.ph * 1.1 + i / MX * 5) : 0);          // s along the picture 0..1, n across -.5...5
    const f = clamp((s - .03) / .97, 0, .9999) * (N - 1), h = f | 0, m = f - h, A = k.sp[Math.max(0, h - 1)], B = k.sp[h], C = k.sp[h + 1], D = k.sp[Math.min(N - 1, h + 2)];
    const x = B[0] + .5 * m * (C[0] - A[0] + m * (2 * A[0] - 5 * B[0] + 4 * C[0] - D[0] + m * (3 * (B[0] - C[0]) + D[0] - A[0]))), y = B[1] + .5 * m * (C[1] - A[1] + m * (2 * A[1] - 5 * B[1] + 4 * C[1] - D[1] + m * (3 * (B[1] - C[1]) + D[1] - A[1])));
    const an = Math.atan2(lerp(C[1] - A[1], D[1] - B[1], m), lerp(C[0] - A[0], D[0] - B[0], m)), wave = Math.sin(k.ph * 1.7 - s * 6.2) * L * .045 * (.1 + 1.25 * s * s) * power;
    const fold = 1 + (far ? .07 * Math.sin(k.ph * .8 - s * 7 + (n > 0 ? .7 : 0)) : 0), belly = 1 + .30 * (k.fat ?? 0) * (1 - Math.abs(n)) * Math.exp(-(((s - .3) / .2) ** 2)), w = n * L * .5 * fold * belly + wave;      // a well fed koi gets a round tummy
    const ahead = s < .03 ? (.03 - s) * L : 0, si = Math.sin(an), co = Math.cos(an); MESH[c++] = x - si * w - co * ahead; MESH[c++] = y + co * w - si * ahead;
  }
  c = 0; const put = (i, j) => { const g = (i * (MY + 1) + j) * 2; koiBuf[c++] = MESH[g]; koiBuf[c++] = MESH[g + 1]; koiBuf[c++] = i / MX; koiBuf[c++] = j / MY; };
  for (let i = 0; i < MX; i++) { if (i) put(i, 0); for (let j = 0; j <= MY; j++) { put(i, j); put(i + 1, j); } if (i < MX - 1) put(i + 1, MY); }
  if (!k.vao) { k.vao = gl.createVertexArray(); k.vbo = gl.createBuffer(); gl.bindVertexArray(k.vao); wire(k.vbo); } else gl.bindBuffer(gl.ARRAY_BUFFER, k.vbo);
  gl.bufferData(gl.ARRAY_BUFFER, koiBuf.subarray(0, c), gl.DYNAMIC_DRAW); gl.bindVertexArray(vao); k.count = c / 4;
}
function wire(b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8); }
const leaf = (p, x, y, r, a, o) => sprite('pad_' + p.k, x, y, r * 1.28, a, o);
const drawKoi = (k, ox, oy, o) => { look('koi_' + k.kind, o); gl.uniform2f(prog.sprite.u.off, ox, oy); gl.bindVertexArray(k.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, k.count); gl.bindVertexArray(vao); gl.uniform2f(prog.sprite.u.off, 0, 0); };

/* ---------- planting ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const newPad = (x, y, r, k, a) => ({ x0: x, y0: y, x, y, vx: 0, vy: 0, r, k, a, ph: x * .7 + y });
const newBloom = (pad, dx, dy, r, kind, a, rest = 1) => ({ pad, dx: dx * pad.r, dy: dy * pad.r, r, kind, a, rest, open: rest, taps: 0, kick: 0 });
// The home pond is arranged by hand: a few leaves in the corners, open water in the middle.
// leaf: x, y (share of the screen), size, picture, turn, then an optional flower: dx, dy, size, kind, how open
const WIDE = [
  [.012, .05, 84, 0, 2.2], [.985, .06, 70, 1, 2.6, -.12, .16, 46, 'white', 1], [.985, .93, 96, 0, 3.8, -.34, -.3, 58, 'pink', 1], [.90, 1.0, 48, 1, 4.6],
  [.0, .985, 92, 1, 5.4], [.105, 1.01, 46, 3, 4.2]];
const TALL = [
  [.02, .03, 60, 0, 1.6, .3, .25, 36, 'white', 1], [1.0, .27, 34, 1, 3.2], [1.0, .985, 50, 0, 4.0], [.5, 1.005, 34, 3, 4.6]];
function plant() {
  const phone = W < 640, low = H < 520, U = clamp(Math.sqrt(W * H) / 1150, .55, 1.35), size = phone ? clamp(W / 390, .82, 1.4) : U, R = rng(9);
  const mr = phone ? clamp(W * .112, 35, 58) : low ? H * .098 : clamp(Math.min(W * .05, H * .093), 40, 108);
  // where each lily floats, for up to five, six or seven of them
  const n = menuDef.length, a = low ? .2 : .175, b = low ? .17 : .14, mid = H < 680 ? .675 : .70;
  const spots = phone
    ? n <= 5 ? [[.27, .185], [.215, .655], [.77, .64], [.31, .85], [.72, .865]] : n === 6 ? [[.27, .185], [.2, .645], [.53, mid], [.79, .64], [.31, .86], [.71, .87]] : [[.27, .185], [.2, .645], [.53, mid], [.79, .64], [.215, .85], [.53, .895], [.82, .85]]
    : n <= 5 ? [[.235, a], [.1, .62], [.34, .80], [.655, .80], [.9, .57]] : n === 6 ? [[.235, a], [.095, .62], [.33, .80], [.64, .80], [.905, .57], [.585, b]] : [[.235, a], [.095, .6], [.285, .81], [.5, .785], [.715, .81], [.905, .57], [.585, b]];
  const roam = phone ? 9 : clamp(W * .03, 16, 46);
  menu = menuDef.map((m, i) => { const x = spots[i][0] * W, y = spots[i][1] * H; return { id: m.id, kind: m.flower, ax: x, ay: y, x, y, vx: 0, vy: 0, roam, ph: i * 2.3 + .6, r: mr, a: i * .8 + .3, tilt: 0, open: here === m.id ? 1 : REST, hover: false, go: here === m.id ? 1 : 0, alpha: here && here !== m.id ? 0 : 1,
    leaf: { dx: i % 2 ? .42 : -.42, dy: .2, s: 1.16, a: i % 2 ? .5 : 2.7, k: [0, 1, 3][i % 3] } }; });
  moon = phone ? { x: W * .8, y: H * .13, r: 25 } : { x: W * .81, y: H * .22, r: 43 * U };
  pads = []; blooms = []; petals = [];
  for (const [x, y, r, k, a, dx, dy, fr, kind, rest] of phone ? TALL : WIDE) {
    if (low && y > .3 && y < .6) continue;
    const p = newPad(x * W, y * H, r * size, k, a); pads.push(p);
    if (kind) blooms.push(newBloom(p, dx, dy, fr * size, kind, a * 2, rest));
  }
  for (let i = 0; i < (phone ? 3 : 5); i++) petals.push({ x: R() * W, y: R() * H, r: (8 + 5 * R()) * Math.max(U, .8), a: R() * TAU, k: i % 2, ph: R() * 9, vx: 0, vy: 0 });
  cb.onLayout?.({ menu, moon }); cb.onMove?.(menu);
}
// On a page the leaves lie along the margins and scroll with the text; none of them sits under a word.
function layoutPage(m) {
  if (!m) return; slot = m; pinned.wet = pinned.title = false; wet = []; wetBlooms = []; const R = rng(menuDef.findIndex(d => d.id === here) + 3), gap = m.left - 34;
  if (gap > 96) for (let y = 330, i = (R() * 2) | 0; y < m.height - 330; y += 330 + R() * 150, i++) {
    const r = clamp(gap * .42, 40, 96) * (.72 + .28 * R()), x = Math.min(r * (.15 + .7 * R()), gap - r), p = newPad(i % 2 ? W - x : x, y, r, [0, 1, 3][i % 3], R() * TAU); wet.push(p);
    if (i % 2 === 0) wetBlooms.push(newBloom(p, .1, .05, r * .68, i % 4 ? 'white' : 'pink', R() * TAU, R() < .3 ? 3 / 7 : 1));
  }
  const s = W < 640 ? .72 : 1, x = m.right - 74 * s, y = m.height - 112 * s, big = newPad(x, y, 80 * s, 0, 3.6), wee = newPad(x - 112 * s, y + 52 * s, 38 * s, 3, .8);
  wet.push(big, wee); wetBlooms.push(newBloom(big, -.08, -.1, 56 * s, menuDef.find(d => d.id === here)?.flower ?? 'pink', 1.1));
  for (const p of wet) p.fixed = true; if (paused) still(); else if (ready && pins.length) draw();
}
function push(o, dt, amount) { for (const r of ripples) { const age = now - r.t, d = Math.hypot(o.x - r.x, o.y - r.y) || 1, w = d - age * 168 * r.u; if (Math.abs(w) < 26) { const f = amount * Math.exp(-age * 1.2) * dt * r.s; o.vx += (o.x - r.x) / d * f; o.vy += (o.y - r.y) / d * f; } } }
function ripple(x, y, s = 1) { ripples.push({ x, y, t: now, s, u: clamp(Math.sqrt(W * H) / 1150, .6, 1.35) }); if (ripples.length > 12) ripples.shift(); }

/* ---------- time ---------- */
function step(dt) {
  now += dt; if (turn < 1) { turn = Math.min(1, turn + dt / TURNING); if (turn === 1) from = to; }
  ripples = ripples.filter(r => now - r.t < 5);
  serve(dt);
  for (const k of koi) { swim(k, dt); if (Math.random() < dt * .10) ripple(k.x, k.y, .28); }
  view = lerp(view, here ? 1 : 0, 1 - Math.exp(-dt * 3.2)); pageAlpha = lerp(pageAlpha, here ? 1 : 0, 1 - Math.exp(-dt * (here ? 2.2 : 7)));
  for (const p of pads) { push(p, dt, 90); p.vx += (p.x0 + Math.sin(now * .23 + p.ph) * 5 - p.x) * dt * 1.4; p.vy += (p.y0 + Math.cos(now * .19 + p.ph * 2) * 5 - p.y) * dt * 1.4; const f = Math.exp(-dt * 1.6); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (const m of menu) {
    if (!here) {
      if (m.hover) { const f = Math.exp(-dt * 7); m.vx *= f; m.vy *= f; }                       // hold still under the pointer
      else {
        const tx = m.ax + m.roam * (Math.sin(now * .30 + m.ph) + .45 * Math.sin(now * .53 + m.ph * 2.1)), ty = m.ay + m.roam * .5 * (Math.cos(now * .26 + m.ph * 1.7) + .5 * Math.sin(now * .47 + m.ph));
        push(m, dt, 120); const f = Math.exp(-dt * 1.3);
        for (const k of koi) { const kx = k.sp[2][0], ky = k.sp[2][1], d = Math.hypot(m.x - kx, m.y - ky) || 1, q = 1 - d / (m.r * 1.7); if (q > 0) { m.vx += (m.x - kx) / d * q * 30 * dt; m.vy += (m.y - ky) / d * q * 30 * dt; } }   // a passing koi nudges it
        m.vx = (m.vx + (tx - m.x) * dt * 1.4) * f; m.vy = (m.vy + (ty - m.y) * dt * 1.4) * f; m.tilt = lerp(m.tilt, .16 * Math.sin(now * .21 + m.ph) + m.vx * .012, 1 - Math.exp(-dt * 1.5));
      }
      const edge = Math.max(m.r * .95, 68); m.x = clamp(m.x + m.vx * dt, edge, W - edge); m.y = clamp(m.y + m.vy * dt, m.r * .95, H - m.r * 1.05 - 46);
    }
    const on = here === m.id; m.open = lerp(m.open, m.hover || on ? 1 : REST, 1 - Math.exp(-dt * 4));
    if (on && m.alpha < .05) m.go = 1; if (!on && here && m.alpha < .05) m.go = 0;              // out of sight: change places
    m.alpha = lerp(m.alpha, !here || on ? 1 : 0, 1 - Math.exp(-dt * (here ? 6 : 3)));
    if (on || !here) m.go = lerp(m.go, on ? 1 : 0, 1 - Math.exp(-dt * 3.6));
  }
  for (const b of [...blooms, ...wetBlooms]) { b.kick = Math.max(0, b.kick - dt); b.open = lerp(b.open, b.kick > 0 ? .12 : b.rest, 1 - Math.exp(-dt * (b.kick > 0 ? 7 : 2.6))); }
  for (const p of petals) { push(p, dt, 260); const f = Math.exp(-dt * .9); p.vx *= f; p.vy *= f; p.x += (p.vx + 4 + 3 * Math.sin(now * .2 + p.ph)) * dt; p.y += (p.vy + 2.5 * Math.cos(now * .17 + p.ph)) * dt; p.a += dt * .08 * Math.sin(p.ph + now * .1); if (p.x > W + 30) p.x = -25; if (p.x < -30) p.x = W + 25; if (p.y > H + 30) p.y = -25; if (p.y < -30) p.y = H + 25; }
}
/* ---------- the change of light ---------- */
const TURNING = 4.4, ease = q => .5 - .5 * Math.cos(Math.PI * q);
const span = () => { const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - src.x, y - src.y))) * 1.08, soft = far * .85; return [far, soft]; };
function front() { if (turn >= 1) return [src.x, src.y, 1e6, 1]; const [far, soft] = span(); return [src.x, src.y, ease(turn) * (far + soft), soft]; }
function arrives(x, y) {                                    // seconds until the new light reaches a point, so the words can change with it
  const [far, soft] = span(), want = (Math.hypot(x - src.x, y - src.y) + soft / 2) / (far + soft); let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (ease(m) < want) a = m; else b = m; } return a * TURNING / (calm.matches ? .8 : 1);
}
function mood(m, x = moon.x, y = moon.y) { if (m === to || turn < 1) return false; from = to; to = m; turn = 0; src = { x, y }; still(); return true; }

/* ---------- water that follows a hand ---------- */
let pool = null; const hand = { x: 0, y: 0, px: 0, py: 0, t: -99, fresh: true, due: 0 };
function digPool() {                                        // needs drawable half-float textures; without them a trail of small rings stands in
  if (!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  if (pool) { pool.tex.forEach(t => gl.deleteTexture(t)); pool.fbo.forEach(f => gl.deleteFramebuffer(f)); }
  const p = { w: Math.max(32, Math.ceil(W / 5)), h: Math.max(32, Math.ceil(H / 5)), i: 0, tex: [], fbo: [] };
  for (let i = 0; i < 2; i++) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, p.w, p.h, 0, gl.RG, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { pool = null; return; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); p.tex.push(t); p.fbo.push(f); }
  pool = p;
}
function stirWater() {
  if (!pool || now - hand.t > 7) return; gl.disable(gl.BLEND); use(prog.stir); const u = prog.stir.u, steps = Math.min(3, Math.floor(hand.due * 60)); hand.due -= steps / 60; if (hand.due > .1) hand.due = 0;
  for (let i = 0; i < steps; i++) {
    const a = i / steps, b = (i + 1) / steps, x0 = lerp(hand.px, hand.x, a), y0 = lerp(hand.py, hand.y, a), x1 = lerp(hand.px, hand.x, b), y1 = lerp(hand.py, hand.y, b), go = Math.hypot(x1 - x0, y1 - y0);
    gl.uniform4f(u.seg, x0, y0, x1, y1); gl.uniform2f(u.push, go > .3 ? .05 + .22 * clamp(go / 16, 0, 1) : 0, 13.5);
    target(pool.fbo[1 - pool.i], pool.w, pool.h); gl.bindTexture(gl.TEXTURE_2D, pool.tex[pool.i]); upload(quad, 4, gl.TRIANGLE_STRIP); pool.i = 1 - pool.i;
  }
  if (steps) { hand.px = hand.x; hand.py = hand.y; }
}
function stir(x, y) {                                       // only on the pages; the home pond answers to taps
  if (!here || paused || !ready) return; if (hand.fresh || now - hand.t > 1.2) { hand.px = x; hand.py = y; hand.fresh = false; }
  const go = Math.hypot(x - hand.x, y - hand.y); if (!pool && (hand.far = (hand.far ?? 0) + go) > 70) { hand.far = 0; ripple(x, y, .35); }
  hand.x = x; hand.y = y; hand.t = now;
}
const LEAF = m => m.day ? .98 : .80;
function floatLeaf([p, x, y, r, al], light) { const a = p.a + (p.fixed ? 0 : Math.sin(now * .15 + p.ph) * .05); leaf(p, x + 3, y + 5, r * 1.01, a, { shadow: 1, blur: 2.5, alpha: .7 * al }); leaf(p, x, y, r, a, { light, alpha: al }); }
function floatFlower([kind, x, y, r, a, open, al, br]) { sprite(kind, x + r * .1, y + r * .16, r * 1.02, a, { shadow: 1, blur: 3, alpha: .85 * al, open }); sprite(kind, x, y, r, a, { open, alpha: al, light: br }); }
function lily(m, x, y, r) {                                 // a menu lily: its leaf and its flower
  const l = m.leaf, c = Math.cos(m.tilt), n = Math.sin(m.tilt);
  return [[{ k: l.k, a: l.a + m.tilt, ph: 0, fixed: true }, x + (l.dx * c - l.dy * n) * r, y + (l.dx * n + l.dy * c) * r, r * l.s, m.alpha], [m.kind, x, y, r * 1.12, m.a + m.tilt + m.go * .5, m.open, m.alpha, 1.05]];
}
/* ---------- the lilies of a page: painted once, then laid into the page itself, so they scroll with the words and keep still ---------- */
const pinned = { wet: false, title: false }; let pins = [];
function pin() {
  const shelf = cb.shelf?.(); if (!shelf || !ready) return;
  if (!here || turn < 1) { pinned.wet = pinned.title = false; if (pins.length) { pins = []; shelf.replaceChildren(); } return; }      // while the light changes, the pond draws them
  const m = menu.find(m => m.id === here), home = m && slot && m.go > .995 && m.alpha > .985 && m.open > .98; if (pinned.wet && (pinned.title || !home)) return;
  const U = clamp(Math.sqrt(W * H) / 1150, .6, 1.35), before = new Map(pins.map(q => [q.key, q])), had = pins.length > 0; pins = [];
  const lay = (x, y, half, leaves, flowers, now) => {
    const z = Math.min(Math.min(devicePixelRatio || 1, 2), Math.min(cv.width, cv.height) / half / 2), n = Math.round(half * 2 * z), rel = v => Math.round(v * 10), key = JSON.stringify([to, n, U.toFixed(3), leaves.map(([p, a, b, r]) => [p.k, rel(p.a), rel(a - x), rel(b - y), rel(r)]), flowers.map(([k, a, b, r, t, o]) => [k, rel(a - x), rel(b - y), rel(r), rel(t), rel(o)])]);
    let q = before.get(key); before.delete(key);
    if (!q) {
      const c = document.createElement('canvas'), u = prog.sprite.u; c.width = c.height = n; c.style.width = c.style.height = half * 2 + 'px'; if (now) c.className = 'now';
      target(null, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0);
      use(prog.sprite, cv.width / z, cv.height / z); gl.uniform4fv(u.wave, front()); gl.uniform3fv(u.tint, two(m => m.tint).flat()); gl.uniform2fv(u.sh, two(m => m.day ? .26 : .62)); gl.uniform2f(u.off, half - x, half - y);
      for (const [p, a, b, r] of leaves) leaf(p, a + 20 * U, b + 30 * U, r * 1.07, p.a, { shadow: 1, blur: 4.6 });
      for (const l of leaves) floatLeaf(l, two(LEAF)); flowers.forEach(floatFlower); gl.uniform2f(u.off, 0, 0);
      c.getContext('2d').drawImage(cv, 0, 0, n, n, 0, 0, n, n); q = { key, c };
    }
    const d = devicePixelRatio || 1; q.c.style.left = Math.round((x - half) * d) / d + 'px'; q.c.style.top = Math.round((y - half) * d) / d + 'px'; pins.push(q);
  };
  for (const p of wet) lay(p.x, p.y, Math.ceil(p.r * 1.37 + 32 * U), [[p, p.x, p.y, p.r, 1]], wetBlooms.filter(b => b.pad === p).map(b => [b.kind, p.x + b.dx, p.y + b.dy, b.r, b.a, b.rest, 1, 1]), had || pageAlpha > .98);
  if (home) { m.go = m.alpha = m.open = 1; const r = slot.r * .84, [l, f] = lily(m, slot.x, slot.y, r); lay(slot.x, slot.y, Math.ceil(r * 2.05 + 32 * U), [l], [f], true); }
  pinned.wet = true; pinned.title = !!home; shelf.style.height = slot.height + 'px'; const on = new Set(pins.map(q => q.c)); for (const c of [...shelf.children]) if (!on.has(c)) c.remove(); for (const c of on) if (c.parentNode !== shelf) shelf.append(c);
}
function draw() {
  pin(); if (!here) cb.onMove?.(menu);
  const w = cv.width, h = cv.height, U = clamp(Math.sqrt(W * H) / 1150, .6, 1.35);
  gl.activeTexture(gl.TEXTURE0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  target(fbo, w, h);
  const tints = two(m => m.tint).flat(), wave = front(); stirWater(); gl.disable(gl.BLEND);
  target(glow.fbo, glow.w, glow.h); use(prog.cells); gl.uniform2f(prog.cells.u.full, W, H); gl.uniform1f(prog.cells.u.time, now); gl.uniform1f(prog.cells.u.U, U); upload(quad, 4, gl.TRIANGLE_STRIP); target(fbo, w, h); gl.enable(gl.BLEND);
  use(prog.floor); gl.uniform4fv(prog.floor.u.wave, wave); gl.uniform3fv(prog.floor.u.tint, tints); gl.uniform2fv(prog.floor.u.cover, two(m => lerp(m.cover, .84, view))); gl.bindTexture(gl.TEXTURE_2D, tex.floor); upload(quad, 4, gl.TRIANGLE_STRIP);
  use(prog.sprite); gl.uniform4fv(prog.sprite.u.wave, wave); gl.uniform3fv(prog.sprite.u.tint, tints); gl.uniform2fv(prog.sprite.u.sh, two(m => m.day ? .26 : .62));
  const sy = cb.scroll?.() ?? 0, soft = calm.matches || paused, fade = !here ? 1 : paused ? 0 : clamp(1 - (now - left - 5) / 1.5, 0, 1),      // they swim away by themselves; this only catches a straggler
     fish = fade < .01 ? [] : koi.filter(k => !(here && gone(k)));
  // home leaves slip outwards and fade while a page is open; page leaves do the reverse
  const leaves = [], flowers = [], out = 1 + (soft ? 0 : view * .22), homeA = clamp(1 - view * 1.25, 0, 1);
  const hx = x => W / 2 + (x - W / 2) * out, hy = y => H / 2 + (y - H / 2) * out;
  if (homeA > .01) { for (const p of pads) leaves.push([p, hx(p.x), hy(p.y), p.r, homeA]); for (const b of blooms) flowers.push([b.kind, hx(b.pad.x + b.dx), hy(b.pad.y + b.dy), b.r, b.a, b.open, homeA, 1]); }
  if (pageAlpha > .01 && !pinned.wet) { const seen = (y, r) => y > -r * 2 && y < H + r * 2;
    for (const p of wet) if (seen(p.y - sy, p.r)) leaves.push([p, p.x, p.y - sy, p.r, pageAlpha]);
    for (const b of wetBlooms) if (seen(b.pad.y - sy, b.r)) flowers.push([b.kind, b.pad.x + b.dx, b.pad.y + b.dy - sy, b.r, b.a, b.open, pageAlpha, 1]); }
  for (const m of menu) { if (m.alpha < .01 || pinned.title && m.id === here) continue; const g = m.go, x = slot ? lerp(m.x, slot.x, g) : m.x, y = slot ? lerp(m.y, slot.y - sy, g) : m.y, r = slot ? lerp(m.r, slot.r * .84, g) : m.r, [l, f] = lily(m, x, y, r); leaves.push(l); flowers.push(f); }
  fish.forEach(meshKoi); for (const k of fish) drawKoi(k, 22 * U, 34 * U, { shadow: 1, blur: 4.6, alpha: .8 * fade });
  for (const [p, x, y, r, al] of leaves) leaf(p, x + 20 * U, y + 30 * U, r * 1.07, p.a, { shadow: 1, blur: 4.6, alpha: al });
  for (const k of fish) drawKoi(k, 0, 0, { alpha: fade, water: two(m => m.day ? .06 : k.kind === 'white' ? .27 : .14), light: 1.04 });
  target(null, w, h);
  use(prog.water); const u = prog.water.u; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pool ? pool.tex[pool.i] : scene); gl.uniform1i(u.stir, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glow.tex); gl.uniform1i(u.cells, 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene);
  gl.uniform4f(u.grid, pool ? 1 / pool.w : 0, pool ? 1 / pool.h : 0, pool && now - hand.t < 7 ? 5.5 : 0, 0);
  gl.uniform1f(u.time, now); gl.uniform4fv(u.wave, wave); gl.uniform2fv(u.cA, two(m => m.caus * lerp(1, .4, view))); gl.uniform2fv(u.cV, two(m => m.vig)); gl.uniform2fv(u.cD, two(m => m.day)); gl.uniform1f(u.U, U); gl.uniform3fv(u.edge, two(m => m.edge).flat()); gl.uniform3f(u.moon, moon.x, lerp(moon.y, -moon.r * 6, view), moon.r);
  const rp = new Float32Array(48).fill(-1); ripples.forEach((r, i) => rp.set([r.x, r.y, now - r.t, r.s], i * 4)); gl.uniform4fv(u.rp, rp); upload(quad, 4, gl.TRIANGLE_STRIP);
  use(prog.sprite);
  const leafLight = two(LEAF);
  for (const l of leaves) floatLeaf(l, leafLight);
  if (homeA > .01) for (const f of food) { const age = now - f.t; if (age < 0) continue; const fall = clamp(age / .3, 0, 1), z = 1 + (1 - fall) * 1.6, al = homeA * clamp(age * 8, 0, 1) * clamp((26 - age) / 3, 0, 1);
    sprite('pellet', f.x + 2 + (1 - fall) * 16, f.y + 3 + (1 - fall) * 26, f.r * 1.5, f.a, { shadow: 1, blur: 1.5, alpha: al }); sprite('pellet', f.x, f.y, f.r * z, f.a, { alpha: al }); }
  if (homeA > .01) for (const p of petals) { sprite('petal_' + p.k, p.x + 2, p.y + 4, p.r, p.a, { shadow: 1, blur: 2, alpha: .6 * homeA }); sprite('petal_' + p.k, p.x, p.y, p.r, p.a, { alpha: homeA }); }
  flowers.forEach(floatFlower);
}
// Keeping pace: a slow device gets a slightly smaller picture, but never one small enough to look blurred, only if that really helps, and it is
// sharpened again once things are quick. The change of light is not counted: it is heavy for a moment, and the pond must be as sharp after it as before.
// Android phones start a little smaller; one that still cannot draw every frame draws every other one, which looks calmer than an uneven beat.
let times = [], trial = null, stuck = false, good = 0, ups = 0, strain = 0, halved = false;
const sharpest = () => Math.min(devicePixelRatio || 1, 2), most = lite ? .7 : 1, slow = lite ? 21 : 27, least = () => Math.min(most, lite ? .5 : Math.max(1 / sharpest(), .75));
quality = most;
function pace(real) {
  if (turn < 1 || real > 400 || halved) { times = []; return; }
  if (times.push(real) < 70) return; const mid = times.sort((a, b) => a - b).slice(0, 65).reduce((a, b) => a + b) / 65; times = [];          // the usual frame, leaving out a few hiccups
  const set = q => { quality = q; good = 0; size(true); };
  strain = mid > slow && mid < 30 ? strain + 1 : 0; if (lite && strain > 4) { halved = true; return; }
  if (trial) { const t = trial; trial = null; if (mid > t.mid * .88) { if (lite && quality > least()) { trial = t; set(least()); } else { stuck = true; set(t.q); } return; } }        // no quicker than before, so give the sharpness back
  if (mid > slow) { if (!stuck && quality > least()) { trial = { q: quality, mid }; set(Math.max(least(), quality * .82)); } }
  else if (mid < 20 && quality < most && ups < (lite ? 1 : 3) && ++good >= 5) { ups++; set(Math.min(most, quality / .82)); }
}
function frame(t) {
  raf = requestAnimationFrame(frame); if (halved && t - last < 28) return;
  const dt = Math.min(.05, (t - last) / 1000 || .016), real = t - last; last = t; pace(real);
  hand.due += dt; step(calm.matches ? dt * .8 : dt); draw();
}
const wake = () => { cancelAnimationFrame(raf); if (!ready) return; if (paused) draw(); else if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const still = () => { if (ready && paused) { const save = koi; koi = []; for (let i = 0; i < 60; i++) step(.05); koi = save; ripples = []; draw(); } };   // while paused: jump to the new state
function canvasFor(t, f, w, h) {                             // a texture that can be painted on
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
}
function size(keep) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const changed = w !== W || h !== H, sx = W ? w / W : 1, sy = H ? h / H : 1; W = w; H = h;
  S = Math.min(devicePixelRatio || 1, 2) * quality; cv.width = Math.round(W * S); cv.height = Math.round(H * S);
  quad = new Float32Array([0, 0, 0, 0, W, 0, 1, 0, 0, H, 0, 1, W, H, 1, 1]);
  canvasFor(scene, fbo, cv.width, cv.height); if (changed) { glow.w = Math.ceil((W + 96) / 2); glow.h = Math.ceil((H + 96) / 2); canvasFor(glow.tex, glow.fbo, glow.w, glow.h); }
  if (changed) digPool();
  if (changed && !keep) { for (const k of koi) { k.x *= sx; k.y *= sy; k.wt = 0; } plant(); }
}

/* ---------- touch ---------- */
function tap(x, y) {
  if (feeding && !here && !paused) { feed(x, y); return; }
  ripple(x, y); ptr.t = -99; const sy = cb.scroll?.() ?? 0;
  if (!here) for (const k of koi) { const mx = (k.x + k.sp[6][0]) / 2, my = (k.y + k.sp[6][1]) / 2, d = Math.hypot(mx - x, my - y); if (d < 420) { k.dart = clamp(1.25 - d / 480, .35, 1) * (calm.matches ? .45 : 1); k.fx = (mx - x) / (d || 1); k.fy = (my - y) / (d || 1); k.wt = 0; } }
  const b = (here ? wetBlooms : blooms).findLast(b => Math.hypot(b.pad.x + b.dx - x, b.pad.y + b.dy - sy - y) < Math.max(b.r, 24));
  if (b) { b.kick = here ? 0 : .45; b.taps = now - (b.at ?? -9) < 2.5 ? b.taps + 1 : 1; b.at = now; if (b.taps >= 5) { b.taps = 0; cb.onRose?.(b.pad.x + b.dx, b.pad.y + b.dy - sy); } }
  still();
}
async function start(canvas, defs, callbacks) {
  if (lite) document.documentElement.classList.add('lite'); cv = canvas; menuDef = defs; cb = callbacks; W = innerWidth; H = innerHeight; plant();
  gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return;                                           // the words and menu still work on a plain ground
  prog = { sprite: program(FS_SPRITE), floor: program(FS_FLOOR), water: program(FS_WATER), cells: program(FS_CELLS), stir: program(FS_STIR) };
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); vbo = gl.createBuffer(); wire(vbo);
  fbo = gl.createFramebuffer(); scene = gl.createTexture(); glow = { fbo: gl.createFramebuffer(), tex: gl.createTexture(), w: 1, h: 1 }; W = H = 0; size();
  await Promise.all(['floor', ...KOI.map(k => 'koi_' + k), ...BLOOM, 'pad_0', 'pad_1', 'pad_3', 'petal_0', 'petal_1', 'pellet'].map(load));
  koi = KOI.map(newKoi); for (let i = 0; i < 160; i++) step(1 / 30); ripples = [];
  ready = true; cv.style.opacity = 1; wake();
  new ResizeObserver(() => { size(); still(); }).observe(cv);
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { stir(e.clientX, e.clientY); ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now; } });
  // touch events keep coming while the page scrolls under the finger, so the water follows it all the way
  addEventListener('touchstart', e => { hand.fresh = true; const t = e.touches[0]; stir(t.clientX, t.clientY); }, { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; stir(t.clientX, t.clientY); }, { passive: true });
  cv.addEventListener('click', e => tap(e.clientX, e.clientY));
}
return { start, ripple, mood, arrives, hover: (id, on) => { for (const m of menu) if (m.id === id) m.hover = on; still(); }, tap, layoutPage,
  visit: (id, m) => { if (id && !here) left = now; here = id; pinned.wet = pinned.title = false; pins = []; cb.shelf?.().replaceChildren(); if (id) { pageAlpha = 0; layoutPage(m); } else koi.forEach(comeBack); food = []; still(); },
  feed, feeding: on => { feeding = on; },
  scrolled: () => { if (ready && paused) draw(); },
  pause: on => { paused = on; wake(); }, calm,

  _step: s => { cancelAnimationFrame(raf); for (let i = 0; i < s * 30; i++) { hand.due += 1 / 30; step(1 / 30); if (i % 1 === 0) stirWater(); } draw(); }, _food: () => food, _hand: () => ({ on: now - hand.t < 7, x: hand.x, y: hand.y }), _rings: () => ripples.filter(r => r.s > .28).length, _light: () => [from, to, turn], _state: () => ({ koi, blooms, pads, menu, W, H, ready, quality }) };
})();
