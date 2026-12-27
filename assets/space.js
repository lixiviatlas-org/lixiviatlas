/* LixiviATLAS, the space around the globe on the home page.
   Stars, a faint nebula, the Sun, the Moon and the planets, all computed in WebGL2 with no image files. It is
   scenery, not data: sizes and distances are squeezed so the whole family fits on one screen. home.js owns
   the camera and the controls and calls in here; nothing in this file reads or changes the landfill data. */
const Space = (() => {
const D1 = 4;    // how far the eye sits from the Earth at zoom 1, in Earth radii
const AU = 40;   // how far away the Sun is, in the same squeezed units

// ---------- small maths: a vector is [x, y, z], a 3 by 3 matrix is a list of rows ----------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const square = (a, n) => unit(add(a, n, -dot(a, n)));   // the part of a at right angles to n
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const tr = A => [0, 1, 2].map(i => A.map(r => r[i]));
const app = (A, v) => A.map(r => dot(r, v));
const tidy = A => { const x = unit(A[0]), y = square(A[1], x); return [x, y, cross(x, y)]; };   // rounding never adds up to a skew
const flat = A => { const t = tr(A); return [...t[0], ...t[1], ...t[2]]; };   // WebGL wants columns
function quat(A) {
 const [[a, b, c], [d, e, f], [g, h, i]] = A, t = a + e + i;
 if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [s / 4, (h - f) / s, (c - g) / s, (d - b) / s]; }
 if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [(h - f) / s, s / 4, (b + d) / s, (c + g) / s]; }
 if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(c - g) / s, (b + d) / s, s / 4, (f + h) / s]; }
 const s = Math.sqrt(1 + i - a - e) * 2; return [(d - b) / s, (c + g) / s, (f + h) / s, s / 4];
}
function between(A, B, k) {   // part of the way from one view to another, by the shortest turn
 const p = quat(A); let q = quat(B), c = p.reduce((s, v, i) => s + v * q[i], 0);
 if (c < 0) { q = q.map(v => -v); c = -c; }
 const w = Math.acos(Math.min(1, c)), s = Math.sin(w), u = s < 1e-4 ? 1 - k : Math.sin((1 - k) * w) / s, v = s < 1e-4 ? k : Math.sin(k * w) / s;
 const m = p.map((x, i) => x * u + q[i] * v), l = Math.hypot(...m), [a, b, d, e] = m.map(x => x / l);
 return [[1 - 2 * (d * d + e * e), 2 * (b * d - e * a), 2 * (b * e + d * a)], [2 * (b * d + e * a), 1 - 2 * (b * b + e * e), 2 * (d * e - b * a)], [2 * (b * e - d * a), 2 * (d * e + b * a), 1 - 2 * (b * b + d * d)]];
}

// ---------- the family. The sky is fixed to the opening view: x right, y up, z towards the reader ----------
const S0 = unit([-.62, -.1, .78]), SUN = S0.map(v => v * AU);   // behind the reader's left shoulder: half a turn to either side brings it out from behind the Earth
const N0 = square([.05, .86, .5], S0), U0 = S0.map(v => -v), V0 = cross(N0, U0);   // north, and the plane the planets move in
const M0 = unit([-1.95, 1.7, -4]), M1 = cross(square([.15, 1, .2], M0), M0);   // the Moon opens in the free corner beside the globe
const BODIES = [
 {id: 'sun', name: 'The Sun', r: 6, reach: 7},
 {id: 'mercury', name: 'Mercury', a: 13, th: 2.3, r: .6, kind: 0, spin: .05, tilt: [0, 0]},
 {id: 'venus', name: 'Venus', a: 25, th: -1.25, r: .95, kind: 1, spin: -.04, tilt: [.05, 0]},
 {id: 'moon', name: 'The Moon', r: .27, kind: 0, spin: 0, tilt: [.1, .1]},
 {id: 'mars', name: 'Mars', a: 57, th: .42, r: .72, kind: 2, spin: .22, tilt: [.4, .1]},
 {id: 'jupiter', name: 'Jupiter', a: 86, th: -.55, r: 4.2, kind: 3, spin: .3, tilt: [.05, 0]},
 {id: 'saturn', name: 'Saturn', a: 118, th: .95, r: 3.4, reach: 2.35, kind: 4, spin: .28, tilt: [.42, .25]},
 {id: 'uranus', name: 'Uranus', a: 144, th: 2.75, r: 2.1, kind: 5, spin: .15, tilt: [1.6, .3]},
 {id: 'neptune', name: 'Neptune', a: 168, th: -2.3, r: 2, kind: 6, spin: .16, tilt: [.5, -.2]},
 // Three small things to find, never named on screen: a moon of Saturn, a shark-shaped cruiser of our own design and a lost garbage truck.
 {id: 'hyperion', egg: true, round: 'saturn', from: 11, th: 2.2, pace: .05, r: .5, kind: 0, spin: .9, tilt: [.8, .5]},
 {id: 'cruiser', egg: true, round: 'mars', from: 2, th: 2.5, pace: .12, r: .6, craft: 0, reach: 2.6},
 {id: 'truck', egg: true, r: .34, craft: 1}
];
// The truck drifts round the Sun on a long ellipse, from about the distance of the Earth to a little beyond Mars.
const LOST = {a: 51.2, e: .23, turn: 2.4, start: 3.42};
LOST.p = add(U0.map(v => v * Math.cos(LOST.turn)), V0, Math.sin(LOST.turn)); LOST.q = add(U0.map(v => -v * Math.sin(LOST.turn)), V0, Math.cos(LOST.turn));
function lostAt() {   // how far round the ellipse, and where that is
 const m = LOST.start + clock * .02 * (AU / LOST.a) ** 1.5; let x = m;
 for (let i = 0; i < 6; i++) x -= (x - LOST.e * Math.sin(x) - m) / (1 - LOST.e * Math.cos(x));
 return [x, add(add(SUN, LOST.p, LOST.a * (Math.cos(x) - LOST.e)), LOST.q, LOST.a * Math.sqrt(1 - LOST.e ** 2) * Math.sin(x))];
}
const LEAN = unit(add(V0, N0, .35));   // the small orbits are tipped a little
let clock = 0;   // moves only while something on screen is meant to move
const angle = b => b.th + clock * .02 * (AU / b.a) ** 1.5;
function at(b) {   // the Earth itself stands still at [0, 0, 0]
 if (b.id === 'sun') return SUN;
 if (b.id === 'moon') { const t = clock * .05; return add(M0.map(v => v * 4.84 * Math.cos(t)), M1, 4.84 * Math.sin(t)); }
 if (b.id === 'truck') return lostAt()[1];
 if (b.round) { const s = b.th + clock * b.pace, o = at(BODIES.find(x => x.id === b.round)); return add(add(o, U0, b.from * grow * Math.cos(s)), LEAN, b.from * grow * Math.sin(s)); }
 const t = angle(b);
 return add(add(SUN, U0, b.a * Math.cos(t)), V0, b.a * Math.sin(t));
}
// ---------- the camera, set by home.js before anything is drawn ----------
let Q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], D = D1, T = [0, 0, 0], F = 1400, grow = 1, seen = [];
function place(p, r = 0) {   // px from the middle of the stage, y down; z is the distance from the eye
 const v = app(Q, add(p, T, -1)), z = D - v[2];
 return {x: F * v[0] / z, y: -F * v[1] / z, z, r: F * r * grow / Math.max(.05, z)};
}
function camera(q, d, f) {   // q turns the sky into the view, d is the distance and f the focal length in px
 Q = q; D = d; F = f; T = SUN.map(v => v * .92 * smooth(60, 480, d));   // far out, the Sun drifts to the middle
 grow = 1 + 1.7 * smooth(90, 420, d);   // and everything is drawn bigger, so it can still be seen
 const e = place([0, 0, 0], 1);
 seen = BODIES.map(b => {
  const p = at(b), s = place(p, b.r);
  s.r = Math.max(s.r, b.id === 'sun' ? 5 : b.egg ? 1.2 : 1.6);
  return Object.assign(s, {b, p, front: s.z < e.z && Math.hypot(s.x - e.x, s.y - e.y) < e.r * 1.2 + s.r * Math.min(2.4, b.reach || 1.2)});
 }).filter(s => s.z > .4).sort((x, y) => y.z - x.z);
}

// ---------- shaders ----------
const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const NOISE = `
float hash(vec3 p) { p = fract(p * .3183099 + vec3(.71, .113, .419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = .5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }`;
const GOLD = `
vec3 gold(vec3 c, float k) { float l = dot(c, vec3(.299, .587, .114)); return mix(c, vec3(1.0, .7, .3) * l * 1.1, k); }`;
const WIN = `
uniform vec4 win; uniform vec2 span; uniform float px;
float inside(vec2 f) {   // bright things fade out before they reach the text beside the globe
  vec2 p = vec2(f.x, span.y * px - f.y) / px;
  return smoothstep(win.x - 60.0, win.x + 30.0, p.x) * smoothstep(win.y - 60.0, win.y + 30.0, p.y) * (1.0 - smoothstep(win.z - 30.0, win.z + 60.0, p.x)) * (1.0 - smoothstep(win.w - 30.0, win.w + 60.0, p.y));
}`;
const FULL = HEAD + 'out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }';
// The nebula is drawn small and stretched (as a square root, to keep its darks smooth). It is barely there in the
// opening view and warms up a little as the camera swings away or moves out.
const NEBULA = HEAD + `in vec2 uv; out vec4 o;
uniform mat3 Q; uniform vec2 span, ctr; uniform vec3 galaxy; uniform float F, time, glow;` + NOISE + `
void main() {
  vec2 p = vec2(uv.x * span.x - ctr.x, ctr.y - (1.0 - uv.y) * span.y);
  vec3 d = normalize(transpose(Q) * vec3(p, -F));
  float b = dot(d, galaxy), band = exp(-b * b * 26.0);
  vec3 e = d * 2.3, q = vec3(fbm(e + vec3(0.0, 0.0, time * .012)), fbm(e + vec3(5.2, 1.3, -time * .01)), fbm(e + vec3(9.1, 4.4, time * .008)));
  float c = fbm(e * 1.5 + 3.4 * (q - .5)), veil = smoothstep(.36, .86, c + band * .16), dust = band * smoothstep(.3, .75, fbm(d * 7.0));
  vec3 calm = vec3(.16, .2, .36) * veil * .35 + vec3(.34, .33, .42) * dust * .3;
  vec3 warm = mix(mix(vec3(.12, .10, .40), vec3(.03, .34, .46), smoothstep(.35, .65, q.x)), vec3(.62, .22, .30), smoothstep(.5, .75, q.y)) + vec3(.7, .42, .12) * smoothstep(.55, .8, c) * smoothstep(.45, .7, q.z);
  warm = warm * veil * (.25 + 1.1 * fbm(e * 5.0 + 3.0 * q)) + vec3(.45, .42, .54) * dust * .45;
  o = vec4(sqrt(mix(calm, warm, glow)), 1.0);
}`;
const PAPER = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D neb; uniform vec3 band; uniform float tint;` + WIN + GOLD + NOISE + `
void main() {
  vec3 c = texture(neb, uv).rgb;
  c = gold(c * c, tint) * inside(gl_FragCoord.xy);
  o = vec4(band + c + (hash(vec3(gl_FragCoord.xy * .37, 1.0)) - .5) / 200.0, 1.0);
}`;
const STARS = HEAD + `in vec3 dir; in vec4 look; out vec4 c;
uniform mat3 Q; uniform vec2 span, ctr; uniform float F, px, time, tint; uniform vec4 keep[4];` + GOLD + `
void main() {
  vec3 v = Q * dir; vec2 p = ctr + vec2(v.x, -v.y) * F / max(-v.z, .001); float a = step(v.z, -.05) * (.8 + .2 * sin(time * (1.0 + look.w) + dir.x * 90.0));
  for (int i = 0; i < 4; i++) { vec2 k = max(keep[i].xy - p, p - keep[i].zw); a *= smoothstep(-2.0, 12.0, max(k.x, k.y)); }   // none behind the text
  gl_Position = vec4(p / span * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = max(1.0, look.w * px);
  c = vec4(gold(look.rgb, tint) * a, 0.0);
}`;
const STAR = HEAD + `in vec4 c; out vec4 o; void main() { o = c * smoothstep(.5, .1, length(gl_PointCoord - .5)); }`;
const ORBIT = HEAD + `out float k; uniform mat3 Q; uniform vec3 sun, u, v, eye; uniform vec2 span, ctr; uniform float R, D, F, th;
void main() {
  float a = float(gl_VertexID) / 360.0 * 6.2831853;
  vec3 e = Q * (sun + R * (cos(a) * u + sin(a) * v) - eye); float z = D - e.z;
  vec2 q = (ctr * z + F * vec2(e.x, -e.y)) / span;
  gl_Position = vec4(q.x * 2.0 - z, z - q.y * 2.0, 0.0, z);
  k = fract((th - a) / 6.2831853);
}`;
const LINE = HEAD + `in float k; out vec4 o; uniform vec3 ink; uniform float power;` + WIN + `
void main() { o = vec4(ink * power * (.16 + .75 * pow(1.0 - k, 5.0)) * inside(gl_FragCoord.xy), 0.0); }`;
const QUAD = HEAD + `out vec2 q; uniform vec2 span2, at; uniform float half2, rad;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; q = c * half2 / rad; vec2 p = at + vec2(c.x, -c.y) * half2; gl_Position = vec4(p / span2 * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); }`;
const FLAME = HEAD + `in vec2 q; out vec4 o; uniform float time, tint, reach;` + WIN + GOLD + NOISE + `
void main() {
  float d = length(q), a = atan(q.y, q.x), rim = max(d, 1.0), core = 1.0 - smoothstep(.985, 1.03, d);
  float ray = fbm(vec3(cos(a) * 2.6, sin(a) * 2.6, time * .11)) * .75 + .25 * fbm(vec3(cos(a) * 8.0, sin(a) * 8.0, d * .35 - time * .22));
  vec3 c = vec3(1.0, .56, .2) * pow(rim, -2.1) * (.32 + 1.25 * pow(ray, 1.6)) * smoothstep(reach, 1.0, d) + vec3(1.0, .8, .5) * exp(-(rim - 1.0) * 5.0) * .7;
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - d * d)));
  float g = fbm(n * 5.0 + vec3(0.0, 0.0, time * .08)), s = fbm(n * 14.0 - vec3(time * .05));
  vec3 face = mix(vec3(1.0, .5, .12), vec3(1.0, .95, .74), smoothstep(.22, .72, g * .7 + s * .3 + n.z * .28)) * (.72 + .42 * n.z);
  o = vec4(gold(mix(c, face, core), tint), core) * inside(gl_FragCoord.xy);
}`;
// One program for each kind of planet, built the first time that kind comes into view
const SKIN = [
 'float g = fbm(p * 2.4); return vec3(.62, .6, .57) * (.55 + .7 * smoothstep(.3, .7, g)) + .12 * pits(p * 3.2) + .07 * pits(p * 7.0);',
 'float s = fbm(p * vec3(1.4, 4.2, 1.4) + 1.6 * fbm(p * 2.0)); return mix(vec3(.72, .5, .27), vec3(.98, .88, .66), smoothstep(.3, .72, s));',
 `float g = fbm(p * 2.3 + .6 * fbm(p * 4.0)); vec3 c = mix(vec3(.86, .46, .24), vec3(.4, .19, .13), smoothstep(.48, .66, g));
  return mix(c, vec3(.96, .94, .92), smoothstep(.9, .95, abs(p.y) + .05 * fbm(p * 9.0)));`,
 `float w = fbm(p * vec3(3.0, 9.0, 3.0)), y = p.y + .05 * (w - .5) + .02 * sin(atan(p.z, p.x) * 6.0 + p.y * 30.0) * (1.0 - abs(p.y));
  float b = .5 + .5 * sin(y * 21.0), t = noise(vec3(y * 16.0, 2.0, 5.0));
  vec3 c = mix(vec3(.95, .89, .78), mix(vec3(.72, .47, .3), vec3(.83, .66, .47), t), smoothstep(.35, .75, b * .7 + t * .35));
  float d = length(vec2(atan(p.z, p.x) - .9, (p.y + .36) * 3.4));
  c = mix(c, vec3(.98, .93, .84), smoothstep(.42, .3, d)); return mix(c, vec3(.78, .3, .17) * (.85 + .3 * w), smoothstep(.29, .2, d));`,
 'float y = p.y + .015 * fbm(p * vec3(2.0, 8.0, 2.0)); return mix(vec3(.96, .87, .66), vec3(.77, .62, .4), .5 + .5 * sin(y * 17.0) * noise(vec3(y * 9.0, 1.0, 1.0)));',
 'return mix(vec3(.6, .87, .9), vec3(.78, .95, .95), smoothstep(.1, .95, abs(p.y)));',
 `float s = fbm(p * vec3(2.0, 11.0, 2.0)); vec3 c = mix(vec3(.16, .3, .82), vec3(.36, .58, .98), smoothstep(.35, .7, s));
  c = mix(c, vec3(.95), .7 * smoothstep(.7, .8, fbm(p * vec3(3.0, 22.0, 3.0) + 4.0))); return mix(c, vec3(.08, .14, .5), smoothstep(.24, .14, length(vec2(atan(p.z, p.x) + .6, (p.y + .3) * 2.0))));`
];
const AIR = ['0.0', '1.0, .86, .6', '.9, .5, .35', '.9, .75, .55', '.9, .75, .55', '.45, .72, 1.0', '.45, .72, 1.0'];
const PITS = `
float pits(vec3 p) {   // craters: a dark floor and a bright lip around scattered points
  float s = 0.0; vec3 i = floor(p - .5);
  for (int k = 0; k < 8; k++) {
    vec3 c = i + vec3(k & 1, (k >> 1) & 1, k >> 2);
    float r = .12 + .2 * hash(c + 1.7), d = length(c + .25 + .5 * vec3(hash(c), hash(c + 7.3), hash(c + 3.9)) - p) / r;
    s += smoothstep(.22, 0.0, abs(d - 1.0)) * .5 - smoothstep(1.0, .8, d) * .55;
  }
  return s;
}`;
const BALL = kind => HEAD + `in vec2 q; out vec4 o; uniform mat3 M; uniform vec3 L, ring; uniform float rad, tint;` + WIN + GOLD + NOISE + (kind ? '' : PITS) + `
vec3 skin(vec3 p) { ${SKIN[kind]} }
void main() {
  float r = length(q), zs = sqrt(max(0.0, 1.0 - r * r)), a = 1.0 - smoothstep(1.0 - 1.4 / rad, 1.0 + .6 / rad, r);
  vec3 n = r > 1.0 ? vec3(q / r, 0.0) : vec3(q, zs), air = vec3(${AIR[kind]});
  float l = dot(n, L), day = smoothstep(-.12, .55, l);
  vec3 c = skin(normalize(M * n)) * (.07 + 1.07 * day) * (.74 + .26 * zs) + air * pow(1.0 - zs, 3.0) * day * .55;
  ${kind === 4 ? `float k = dot(ring, L), t = abs(k) > .01 ? -dot(ring, n) / k : -1.0, hit = length(n + L * t);   // the rings shade the planet
  if (t > 0.0) c *= 1.0 - .6 * smoothstep(1.3, 1.4, hit) * (1.0 - smoothstep(2.1, 2.25, hit));` : ''}
  c = c * a + air * exp(-max(0.0, r - 1.0) * 26.0) * step(1.0, r) * smoothstep(-.3, .6, l) * .5 * step(6.0, rad);
  ${kind === 4 ? `float zr = abs(ring.z) > .015 ? -(ring.x * q.x + ring.y * q.y) / ring.z : 99.0; vec3 P = vec3(q, zr); float d = length(P);
  float b = smoothstep(1.26, 1.32, d) * (1.0 - smoothstep(2.22, 2.28, d)) * (.45 + .55 * noise(vec3(d * 26.0, 3.0, 1.0))) * (1.0 - .85 * smoothstep(.045, .02, abs(d - 1.93)));
  b *= .92 * (r < 1.0 ? step(zs, zr) : 1.0);
  float s = dot(P, L), lit = s < 0.0 ? smoothstep(.93, 1.05, length(P - s * L)) : 1.0;   // and the planet shades the rings
  c = mix(c, vec3(.92, .82, .63) * (.1 + .95 * lit * (.35 + .65 * abs(dot(ring, L)))), b); a = a + b - a * b;` : ''}
  o = vec4(gold(c, tint), a) * inside(gl_FragCoord.xy);
}`;

// The cruiser and the truck are flat drawings of our own, turned to the way they move and lit by the Sun
const CRAFT = HEAD + `in vec2 q; out vec4 o; uniform vec2 way; uniform vec3 L; uniform float rad, tint, time, which;` + WIN + GOLD + NOISE + `
float box(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float slab(vec2 p, float x0, float x1, vec2 top, vec2 low) {   // a plate with straight, sloping edges: height at the back, height at the front
  float t = clamp((p.x - x0) / (x1 - x0), 0.0, 1.0); return max(max(x0 - p.x, p.x - x1), max(p.y - mix(top.x, top.y, t), mix(low.x, low.y, t) - p.y));
}
vec3 c = vec3(0.0); float a = 0.0;
void put(float d, vec3 ink) { float k = 1.0 - smoothstep(-1.0 / rad, 1.0 / rad, d); c = mix(c, ink, k); a = max(a, k); }
void cut(float d, vec3 ink) { float k = 1.0 - smoothstep(-1.0, 1.0, d / max(fwidth(d), 1e-4)); c = mix(c, ink, k); a = max(a, k); }   // the same for curved shapes
float fin(vec2 p, vec2 foot, float wide, float tall, float lean) {   // a swept fin: straight in front, hollow behind
  vec2 q = p - foot; float s = clamp(q.y / tall, 0.0, 1.0), mid = -lean * s * s * .35 - lean * s * .65;
  return max(max(q.x - mid - wide * .5 * (1.0 - s), mid - wide * .5 * (1.0 - s) * (1.0 - .55 * s) - q.x), max(-q.y, q.y - tall));
}
void main() {
  vec2 up = vec2(-way.y, way.x) * (which < .5 && way.x < 0.0 ? -1.0 : 1.0), p = vec2(dot(q, way), dot(q, up)); vec3 l = vec3(dot(L.xy, way), dot(L.xy, up), L.z);
  float lit = .42 + .5 * clamp(l.z * .7 + l.y * p.y * 1.4 + .3, 0.0, 1.0);
  if (which < .5) {   // a warship built like a shark: blunt snout, fins, gills that glow, a grin, and a drop on its side
    vec3 hull = vec3(.22, .42, .45) * (lit + .12), dark = hull * .6, brass = vec3(.8, .56, .27) * (lit + .1), pale = vec3(.84, .86, .8) * (lit + .06);
    float nose = p.x > .42 ? sqrt(max(0.0, 1.0 - pow((p.x - .4) / .68, 4.6))) : 1.0;
    float top = mix(.05, .25, smoothstep(-1.0, .3, p.x)) * nose, low = -mix(.045, .225, smoothstep(-.95, .2, p.x)) * nose;
    for (int i = 0; i < 2; i++) {   // the drives: one in the tail, one under the belly
      vec2 g = p - (i == 0 ? vec2(-1.0, 0.0) : vec2(-.5, -.165)); float w = i == 0 ? 300.0 : 520.0, f = exp(-w * g.y * g.y) * smoothstep(-.5, -.03, g.x) * step(g.x, .02) * (.78 + .22 * sin(time * 21.0 + float(i) * 2.0));
      c = mix(c, mix(vec3(1.0, .5, .14), vec3(1.0, .92, .7), smoothstep(-.28, -.03, g.x)), f); a = max(a, f * .7);
    }
    cut(fin(p, vec2(-.9, .0), .3, .5, .36), dark * 1.15); cut(fin(vec2(p.x, -p.y), vec2(-.9, .0), .24, .3, .24), dark);   // tail
    cut(fin(p, vec2(-.5, .1), .17, .17, .12), dark);
    cut(fin(vec2(p.x, -p.y), vec2(-.42, .08), .2, .2, .13), dark);
    put(slab(p - vec2(-.5, -.165), -.06, .24, vec2(.055, .035), vec2(-.055, -.035)), vec3(.36, .38, .4) * lit);
    put(slab(p, -1.04, -.86, vec2(.075, .055), vec2(-.075, -.055)), vec3(.36, .38, .4) * lit);
    cut(fin(p, vec2(.06, .17), .5, .4, .3), hull * .84);   // the big fin is the command tower
    put(box(p - vec2(-.1, .43), vec2(.05, .013), .006), vec3(.45, .92, .95)); put(box(p - vec2(-.045, .36), vec2(.075, .013), .006), vec3(.45, .92, .95));
    for (int i = 0; i < 2; i++) { vec2 g = p - vec2(i == 0 ? .42 : -.34, i == 0 ? .25 : .175); put(box(g - vec2(.13, .024), vec2(.11, .012), .005), pale * .8); put(max(length(g * vec2(1.0, 1.35)) - .07, -g.y - .012), brass); }
    if (p.x > -1.02 && p.x < 1.1) {
      float d = max(p.y - top, low - p.y), belly = -.055 - .035 * sin(p.x * 3.0 + .4) + .1 * smoothstep(.5, 1.1, p.x);
      cut(d, mix(hull * (1.0 + .25 * smoothstep(-.05, .22, p.y)), pale, smoothstep(.012, -.012, p.y - belly)));
      if (d < -.01) {
        for (int i = 0; i < 5; i++) { vec2 g = p - vec2(.28 + .06 * float(i), .01); g.x += g.y * .3 + g.y * g.y * 1.6; put(box(g, vec2(.011, .1 - .008 * float(4 - i)), .008), vec3(1.0, .66, .24)); }
        float bite = -.092 + .5 * (p.x - .84) * (p.x - .84), saw = abs(fract(p.x * 17.0) - .5) * 2.0;   // the grin
        if (p.x > .64 && p.x < 1.04) { put(abs(p.y - bite) - .034, vec3(.07, .09, .11)); put(max(bite + .034 - .05 * saw - p.y, p.y - bite - .034), vec3(.95, .95, .9)); put(max(p.y - bite + .034 - .04 * (1.0 - saw), bite - .034 - p.y), vec3(.95, .95, .9)); }
        put(length(p - vec2(.83, .07)) - .036, dark * .7); put(length(p - vec2(.835, .072)) - .022, vec3(.45, .95, 1.0));
        for (int i = 0; i < 4; i++) put(box(p - vec2(-.72 + .26 * float(i), .05), vec2(.004, .09), .002), dark);
        float row = floor((p.x + .8) / .052), on = step(.35, hash(vec3(row, 3.0, 7.0)));   // lit windows along the side
        if (p.x < .16 && p.x > -.8 && on > .5) put(box(vec2(p.x + .8 - (row + .5) * .052, p.y - .085 + .05 * smoothstep(-.3, -.8, p.x)), vec2(.012, .009), .004), vec3(1.0, .86, .55));
        vec2 w = p - vec2(.07, -.005); put(min(length(w) - .04, max(abs(w.x) * .866 + w.y * .5 - .04, .012 - w.y)), vec3(1.0, .74, .28));   // the drop
      }
    }
    cut(fin(vec2(p.x, -p.y), vec2(.2, .1), .36, .42, .36), hull * .72);   // the near wing, with a gun
    put(box(p - vec2(.2, -.27), vec2(.17, .013), .006), pale * .8); put(box(p - vec2(.08, -.27), vec2(.07, .03), .02), brass);
    for (int i = 0; i < 5; i++) {   // now and then a turret fires: three shots from the back, and a little later two from the wing
      bool wing = i > 2; float t = mod(time + (wing ? 5.2 : 9.4), 11.0) - .3 * float(wing ? i - 3 : i);
      if (t > 0.0 && t < .75) {
        vec2 m = wing ? vec2(.38, -.27) : vec2(.67, .275), g = p - m - vec2(t * 2.6, 0.0); float gone = 1.0 - smoothstep(.45, .75, t);
        float bolt = exp(-900.0 * g.y * g.y) * smoothstep(-.34, .02, g.x) * smoothstep(.05, .02, g.x) * gone * step(m.x, p.x), flash = exp(-140.0 * dot(p - m, p - m)) * smoothstep(.13, 0.0, t);
        c += vec3(.45, 1.0, .82) * bolt * 1.3 + vec3(.85, 1.0, .9) * flash; a = max(a, max(bolt, flash) * .7);
      }
    }
  } else {   // a small garbage truck: a green body with a hopper, a white cab, a blinking light
    vec3 green = vec3(.2, .62, .36) * (lit + .12);
    put(box(p - vec2(0.0, -.2), vec2(.86, .05), .02), vec3(.3, .32, .35) * lit);
    put(box(p - vec2(-.2, .1), vec2(.52, .3), .07), green);
    vec2 h = p - vec2(-.78, .02); h.y -= h.x * .55; put(box(h, vec2(.14, .24), .05), green * .72);
    for (int i = 0; i < 3; i++) put(box(p - vec2(-.5 + .3 * float(i), .1), vec2(.018, .24), .01), green * .7);
    put(box(p - vec2(.6, .03), vec2(.23, .23), .07), vec3(.93, .94, .92) * lit);
    put(box(p - vec2(.68, .1), vec2(.11, .09), .03), vec3(.42, .72, .85) * (.4 + .6 * lit));
    for (int i = 0; i < 3; i++) { vec2 m = p - vec2(i == 2 ? .56 : -.56 + .36 * float(i), -.28); put(length(m) - .14, vec3(.09, .09, .1) * (.6 + lit)); put(length(m) - .06, vec3(.72, .74, .76) * lit); }
    put(box(p - vec2(.52, .3), vec2(.05, .035), .02), mix(vec3(.5, .3, .08), vec3(1.0, .72, .2), step(0.0, sin(time * 4.0))));
  }
  o = vec4(gold(c, tint), a) * inside(gl_FragCoord.xy);
}`;

// ---------- WebGL ----------
function program(gl, vs, fs) {
 const p = gl.createProgram();
 for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
 gl.bindAttribLocation(p, 0, 'dir'); gl.bindAttribLocation(p, 1, 'look');
 gl.linkProgram(p);
 return {p, u: null, bad: false};
}
function ready(gl, q) {   // building a shader can take a while, so ask first and never hold up the page
 if (q.u || q.bad) return !q.bad;
 const x = gl.getExtension('KHR_parallel_shader_compile');
 if (x && !gl.getProgramParameter(q.p, x.COMPLETION_STATUS_KHR)) return false;
 if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { q.bad = true; console.warn('Sky shader:', gl.getProgramInfoLog(q.p), gl.getAttachedShaders(q.p).map(s => gl.getShaderInfoLog(s)).join('\n')); return false; }
 q.u = {};
 for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(q.p, i).name; q.u[n.replace('[0]', '')] = gl.getUniformLocation(q.p, n); }
 return true;
}
const kits = new WeakMap();   // planets can be drawn on two canvases: behind the Earth and, now and then, in front of it
function balls(gl, list, o) {   // returns false while a shader is still being built
 if (!kits.has(gl)) kits.set(gl, {vao: gl.createVertexArray()});
 const kit = kits.get(gl), tq = tr(Q);
 let done = true;
 gl.bindVertexArray(kit.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
 for (const s of list) {
  const b = s.b, sun = b.id === 'sun', reach = b.reach || 1.2, x = o.cx + s.x, y = o.cy + s.y, h = s.r * reach + 2;
  if (x + h < 0 || x - h > o.w || y + h < 0 || y - h > o.h) continue;
  const ship = b.craft != null, q = kit[ship ? 'craft' : b.kind ?? 'sun'] ||= program(gl, QUAD, ship ? CRAFT : sun ? FLAME : BALL(b.kind));
  if (!ready(gl, q)) { done = done && q.bad; continue; }
  const u = q.u;
  gl.useProgram(q.p);
  gl.uniform2f(u.span2, o.w, o.h); gl.uniform2f(u.span, o.w, o.h); gl.uniform1f(u.px, o.px); gl.uniform4fv(u.win, o.win);
  gl.uniform2f(u.at, x, y); gl.uniform1f(u.half2, h); gl.uniform1f(u.rad, s.r); gl.uniform1f(u.tint, o.tint);
  if (sun) { gl.uniform1f(u.time, clock); gl.uniform1f(u.reach, reach); }
  else if (ship) {   // the cruiser points where it is going; the truck tumbles slowly
   const s1 = b.th + clock * b.pace, go = b.craft ? null : app(Q, add(U0.map(v => -v * Math.sin(s1)), LEAN, Math.cos(s1))), l = go && Math.hypot(go[0], go[1]), t = .5 + clock * .12;
   gl.uniform2f(u.way, ...(!go ? [Math.cos(t), Math.sin(t)] : l > .05 ? [go[0] / l, go[1] / l] : [1, 0]));
   gl.uniform3fv(u.L, app(Q, unit(add(SUN, s.p, -1)))); gl.uniform1f(u.time, clock); gl.uniform1f(u.which, b.craft);
  } else {
   const ax = unit(add(add(N0, U0, b.tilt[0]), V0, b.tilt[1])), x0 = square(U0, ax), t = clock * b.spin * 2, X = add(x0.map(v => v * Math.cos(t)), cross(x0, ax), Math.sin(t));
   gl.uniformMatrix3fv(u.M, false, flat(mul([X, ax, cross(X, ax)], tq)));
   gl.uniform3fv(u.L, app(Q, unit(add(SUN, s.p, -1)))); gl.uniform3fv(u.ring, app(Q, ax));
  }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 }
 gl.disable(gl.BLEND); gl.bindVertexArray(null);
 return done;
}
let gl = null, G = null;
const GAL = unit([.52, .84, .12]), NS = 14000;
function init(canvas) {
 gl = canvas.getContext('webgl2', {alpha: false, antialias: true, depth: false});
 if (!gl) return false;
 G = {neb: program(gl, FULL, NEBULA), paper: program(gl, FULL, PAPER), stars: program(gl, STARS, STAR), orbit: program(gl, ORBIT, LINE)};
 let seed = 20261221; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
 const d = new Float32Array(NS * 7), ga = square([1, 0, 0], GAL), gb = cross(GAL, ga);
 for (let i = 0; i < NS; i++) {   // two thirds of the stars anywhere, the rest along the Milky Way
  let v; const a = rnd() * 6.2831853;
  if (i % 14 < 9) { const z = rnd() * 2 - 1, r = Math.sqrt(1 - z * z); v = [r * Math.cos(a), r * Math.sin(a), z]; }
  else v = unit(add(add(ga.map(x => x * Math.cos(a)), gb, Math.sin(a)), GAL, (rnd() + rnd() + rnd() - 1.5) * .3));
  const m = rnd(), b = .3 + rnd() * .7, t = rnd(), c = t > .88 ? [.74, .83, 1] : t > .8 ? [1, .86, .7] : [1, 1, 1];
  d.set([...v, c[0] * b, c[1] * b, c[2] * b, m > .985 ? 3 + rnd() * 1.4 : m > .9 ? 1.9 + rnd() * .8 : .9 + rnd() * .8], i * 7);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
 G.dots = gl.createVertexArray(); G.none = gl.createVertexArray(); gl.bindVertexArray(G.dots);
 for (const [a, n, off] of [[0, 3, 0], [1, 4, 12]]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, off); }
 gl.bindVertexArray(null);
 G.nw = 384; G.nh = 224; G.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, G.nw, G.nh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
 for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
 G.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
 return true;
}
// Draws the sky. o: canvas size w and h, the middle of the stage cx and cy, px canvas pixels for each CSS pixel, the
// window win where bright things may show, keep: boxes with text, glow from 0 to 1 for the nebula. Returns 'wait' while a
// shader is still being built, 'done' once all is drawn, or null if the sky cannot be drawn at all.
function sky(canvas, o) {
 const core = [G.neb, G.paper, G.stars, G.orbit];
 if (gl.isContextLost() || core.some(q => q.bad)) return null;
 if (!core.map(q => ready(gl, q)).every(Boolean)) return core.some(q => q.bad) ? null : 'wait';
 const W = Math.max(1, Math.round(o.w * o.px)), H = Math.max(1, Math.round(o.h * o.px));
 if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
 const cam = u => { gl.uniformMatrix3fv(u.Q, false, flat(Q)); gl.uniform2f(u.span, o.w, o.h); gl.uniform2f(u.ctr, o.cx, o.cy); gl.uniform1f(u.F, F); };
 const frame = u => { gl.uniform4fv(u.win, o.win); gl.uniform2f(u.span, o.w, o.h); gl.uniform1f(u.px, o.px); };
 gl.disable(gl.BLEND); gl.bindVertexArray(G.none);
 let u = G.neb.u;
 gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo); gl.viewport(0, 0, G.nw, G.nh); gl.useProgram(G.neb.p); cam(u);
 gl.uniform3fv(u.galaxy, GAL); gl.uniform1f(u.time, clock); gl.uniform1f(u.glow, o.glow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 u = G.paper.u;
 gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(G.paper.p); frame(u);
 gl.bindTexture(gl.TEXTURE_2D, G.tex); gl.uniform1i(u.neb, 0); gl.uniform3fv(u.band, o.band); gl.uniform1f(u.tint, o.tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 u = G.stars.u;
 gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(G.stars.p); cam(u);
 const keep = new Float32Array(16).fill(-9e4); o.keep.slice(0, 4).forEach((k, i) => keep.set(k, i * 4));
 gl.uniform4fv(u.keep, keep); gl.uniform1f(u.px, o.px); gl.uniform1f(u.time, clock); gl.uniform1f(u.tint, o.tint);
 gl.bindVertexArray(G.dots); gl.drawArrays(gl.POINTS, 0, NS);
 const far = smooth(9, 40, D);
 if (far > 0) {
  u = G.orbit.u; gl.useProgram(G.orbit.p); cam(u); frame(u); gl.bindVertexArray(G.none);
  gl.uniform3fv(u.sun, SUN); gl.uniform3fv(u.u, U0); gl.uniform3fv(u.v, V0); gl.uniform3fv(u.eye, T); gl.uniform1f(u.D, D); gl.uniform1f(u.power, far * .8); gl.uniform3fv(u.ink, o.tint ? [1, .72, .32] : [.62, .78, 1]);
  for (const [a, th] of [[AU, 0], ...BODIES.filter(b => b.a).map(b => [b.a, angle(b)])]) { gl.uniform1f(u.R, a); gl.uniform1f(u.th, th); gl.drawArrays(gl.LINE_STRIP, 0, 361); }
  gl.uniform3fv(u.sun, add(SUN, LOST.p, -LOST.a * LOST.e)); gl.uniform3fv(u.u, LOST.p); gl.uniform3fv(u.v, LOST.q.map(v => v * Math.sqrt(1 - LOST.e ** 2)));   // the path of the truck, fainter
  gl.uniform1f(u.R, LOST.a); gl.uniform1f(u.th, lostAt()[0]); gl.uniform1f(u.power, far * .35); gl.drawArrays(gl.LINE_STRIP, 0, 361);
 }
 return balls(gl, seen.filter(s => !s.front), o) ? 'done' : 'wait';
}
return {D1, smooth, mul, tr, tidy, between, camera, place, init, sky, step: dt => { clock += dt; }, now: () => clock, bodies: () => seen,
 light: () => app(Q, S0), infront: (g, o) => balls(g, seen.filter(s => s.front), o)};
})();
