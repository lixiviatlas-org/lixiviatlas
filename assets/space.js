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
 // Three small things to find, never named on screen: a moon of Saturn, the ship of the atlas and a lost garbage truck.
 {id: 'hyperion', egg: true, round: 'saturn', from: 11, th: 2.2, pace: .05, r: .5, kind: 0, spin: .9, tilt: [.8, .5]},
 {id: 'cruiser', egg: true, round: 'mars', from: 2.1, th: 2.5, pace: .08, r: .85, craft: 0, reach: 2.4},
 {id: 'truck', egg: true, r: .5, craft: 1}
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

// The ship and the truck are small solid models: simple shapes joined by distance functions and traced ray by ray, lit by
// the Sun, with their own shadows. Lengths are in units of half the model; x points forward and y up.
const SHAPES = `
float ball(vec3 p, float r) { return length(p) - r; }
float brick(vec3 p, vec3 b, float r) { vec3 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }
float tubeX(vec3 p, float h, float r) { vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float tubeY(vec3 p, float h, float r) { return tubeX(p.yxz, h, r); }
float tubeZ(vec3 p, float h, float r) { return tubeX(p.zyx, h, r); }
float plate(vec3 p, vec3 b, float e) { vec3 d = abs(p) - b; return max(max(d.x, max(d.y, d.z)), max(max(d.x + d.y, d.y + d.z), d.x + d.z) * .7071 + e); }   // a block with cut edges
void add(inout vec2 a, float d, float id) { if (d < a.x) a = vec2(d, id); }`;
const SHIP = `
const vec3 BOX = vec3(1.03, .5, .34);
float hullw(float x) { return .155 + .05 * smoothstep(-.1, .25, x) - .075 * smoothstep(.55, 1.0, x) - .03 * smoothstep(-.5, -.8, x); }
vec2 map(vec3 p) {
  vec3 m = vec3(p.xy, abs(p.z)); float w = hullw(p.x); vec2 a = vec2(9.0, 0.0);
  float rise = .02 * smoothstep(0.0, 1.0, p.x);
  float main = max(max(abs(p.x - .02) - .9, abs(p.y + .015) - .115 + rise), max(m.z - w, (m.z + abs(p.y + .015)) * .7071 - (w + .06) * .7071)) * .85;
  main = max(main, -brick(m - vec3(.42, -.02, w + .01), vec3(.27, .026, .05), .004));    // the long bay with lights
  main = max(main, -brick(m - vec3(-.62, .02, w + .01), vec3(.05, .06, .035), .004));
  add(a, main, 1.0);
  float roof = max(max(p.x - .82, -.34 - p.x), max(p.y - .2 + .14 * smoothstep(.0, .95, p.x), max(.05 - p.y, (m.z * .62 + p.y * .78) - .163 - .012 * smoothstep(.0, .25, p.x) + .05 * smoothstep(.3, 1.0, p.x)))) * .85;
  add(a, roof, 2.0);
  add(a, plate(m - vec3(.93, -.02, 0.0), vec3(.085, .066, .1), .02), 2.0);                                  // the blunt bow
  add(a, plate(m - vec3(.72, -.075, .1), vec3(.2, .045, .055), .02), 1.0);
  float cell = floor(p.x / .115), k = hash(vec3(cell, 2.0, 5.0));                                          // blocks under the keel
  add(a, max(plate(vec3(p.x - (cell + .5) * .115, p.y + .13, m.z - .055), vec3(.05, .035 + .035 * k, .05 + .04 * k), .012), abs(p.x - .05) - .74) * .8, 3.0);
  add(a, plate(m - vec3(-.62, .135, .07), vec3(.2, .05, .075), .02), 2.0);                                   // decks at the back
  add(a, plate(m - vec3(-.8, .165, .09), vec3(.13, .04, .055), .015), 1.0);
  add(a, plate(m - vec3(-.56, .2, .0), vec3(.09, .035, .1), .02), 1.0);
  add(a, plate(p - vec3(-.27, .215, 0.0), vec3(.11, .05, .06), .02), 3.0);                                   // the tower
  add(a, plate(p - vec3(-.27, .285, 0.0), vec3(.175, .045, .125), .035), 2.0);
  add(a, plate(p - vec3(-.3, .345, 0.0), vec3(.11, .025, .075), .015), 1.0);
  add(a, tubeY(p - vec3(-.33, .43, .02), .07, .006), 3.0); add(a, tubeY(p - vec3(-.36, .4, -.02), .04, .006), 3.0);
  vec3 g = p - vec3(-.235, .405, 0.0); g.xy = mat2(.82, .57, -.57, .82) * g.xy;                             // and its dish
  add(a, max(abs(length(g - vec3(0.0, .06, 0.0)) - .075) - .005, g.y - .012), 2.0); add(a, tubeY(p - vec3(-.235, .375, 0.0), .02, .012), 3.0);
  for (int i = 0; i < 4; i++) {                                                                             // turrets on the back
    float x = -.02 + .2 * float(i); vec3 s = p - vec3(x, .208 - .14 * smoothstep(.0, .95, x), 0.0);
    add(a, plate(s, vec3(.045, .018, .038), .01), 1.0); add(a, tubeX(vec3(s.x - .07, s.y - .003, abs(s.z) - .016), .045, .006), 3.0);
  }
  vec3 e = vec3(m.x, m.y, m.z - .15);                                                                        // four engines
  add(a, max(min(tubeX(e - vec3(-.86, .055, .0), .135, .064), tubeX(e - vec3(-.84, -.065, .0), .125, .058)), -min(tubeX(e - vec3(-1.0, .055, .0), .06, .05), tubeX(e - vec3(-.98, -.065, .0), .06, .045))), 3.0);
  add(a, plate(m - vec3(-.72, -.005, .13), vec3(.075, .125, .075), .02), 1.0);
  return a;
}
void paint(vec3 p, vec3 n, float id, out vec3 c, out vec3 glow, out float gloss) {
  float side = abs(n.y) > .6 ? p.z : p.y, row = floor(side / .05), worn = fbm(p * 13.0), z = abs(p.z), w = hullw(p.x), seam = 1.0, tone = 0.0;
  for (int i = 0; i < 2; i++) {   // plates of two sizes, cut at odd places
    vec2 u = i == 0 ? vec2(.31, .1) : vec2(.105, .05); float band = floor(side / u.y + .5 * float(i)), x = p.x / u.x + hash(vec3(band, id, 4.0 + float(i))) * 5.0; vec3 key = vec3(floor(x), band, id + sign(p.z) + float(i) * 9.0);
    vec2 f = vec2(fract(x), fract(side / u.y + .5 * float(i))) * u; float cutit = i == 0 ? 1.0 : step(.52, hash(key + 2.0));
    seam = min(seam, mix(1.0, smoothstep(0.0, .005, min(min(f.x, u.x - f.x), min(f.y, u.y - f.y))), cutit * (i == 0 ? .75 : .5))); tone += (hash(key) - .5) * (i == 0 ? .3 : .34 * cutit);
  }
  c = (id > 2.5 ? vec3(.085, .09, .1) : id > 1.5 ? vec3(.38, .375, .37) : vec3(.235, .24, .25)) * (1.0 + tone) * mix(.42, 1.0, seam) * (.62 + .7 * worn);
  c *= 1.0 - .35 * smoothstep(.45, .7, fbm(vec3(p.x * 6.0, p.y * 30.0, p.z * 30.0)));                          // soot, drawn along the hull
  c = mix(c, vec3(.46, .43, .39), .55 * smoothstep(.6, .78, worn) * step(id, 2.5)); gloss = id > 2.5 ? .25 : .5; glow = vec3(0.0);
  if (id > 1.5 && id < 2.5 && (abs(p.x - .33) < .013 || abs(p.x - .365) < .006) && n.y > -.2 || id < 1.5 && abs(p.y - .058) < .005 && p.x < .15 && p.x > -.4 && abs(n.z) > .3) c = mix(c, vec3(.72, .4, .07) * (.6 + .6 * worn), .85);   // amber bands, a little worn
  vec3 blue = vec3(.16, .48, 1.0); float lamp = step(.3, hash(vec3(floor(p.x / .03), row, 3.0)));
  if (abs(n.z) > .5 && p.x > -.36 && p.x < .13 && p.y > -.075 && p.y < .05 && id < 1.5) {   // the name plate, and light where the letters are
    c = vec3(.025, .03, .04); vec2 u = vec2((sign(p.z) > 0.0 ? p.x + .33 : .1 - p.x) / .43, (p.y + .055) / .085);
    vec4 k = textureLod(tag, vec2(u.x, 1.0 - u.y), max(0.0, log2(330.0 / (.43 * rad * px)))); if (u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0) c = mix(c, k.rgb * .95, k.a);
  }
  if (z < w - .008 && p.x > .16 && p.x < .69 && abs(p.y + .02) < .024 && id < 1.5) { c *= .4; glow = blue * 1.9 * step(abs(p.y + .02), .008) * lamp; }
  if (id < 1.5 && abs(p.x + .62) < .045 && abs(p.y - .02) < .055 && z < w - .008) glow = blue * 2.2 * step(abs(abs(p.y - .02) - .026), .011);
  if (abs(p.y - .287) < .013 && p.x > -.5 && p.x < -.05 && id > 1.5 && id < 2.5 && abs(n.y) < .5) glow = blue * 2.0 * lamp;
  if (p.x > .97 && n.x > .5 && abs(p.y + .02) < .026 && abs(z - .043) < .026) glow = blue * 1.5;
  if (p.x > .86 && abs(n.z) > .5 && abs(p.y + .02) < .016 && p.x < .97) glow = blue * 1.6;
  if (id < 2.5 && abs(n.z) > .4 && abs(p.y + .092) < .006 && p.x > -.5 && p.x < .5) glow = blue * .9 * lamp;
  if (id > 2.5 && p.x < -.9 && p.x > -.965 && n.x < -.5) glow = vec3(.45, .75, 1.0) * 4.0;
}`;
const TRUCK = `
const vec3 BOX = vec3(1.05, .62, .4);
vec2 map(vec3 p) {
  vec3 m = vec3(p.xy, abs(p.z)); vec2 a = vec2(9.0, 0.0); float dent = .012 * (noise(p * 5.0) - .5);
  add(a, brick(p - vec3(-.03, -.3, 0.0), vec3(.9, .035, .15), .01), 3.0);                                    // frame
  float body = brick(p - vec3(-.14, .11, 0.0), vec3(.52, .33, .3), .07) + dent;                               // the box, with ribs
  float rib = brick(vec3(mod(p.x + .06, .17) - .085, p.y - .1, m.z - .305), vec3(.014, .3, .016), .006);
  add(a, min(body, max(rib, abs(p.x + .14) - .48)), 1.0);
  vec3 h = p - vec3(-.8, .06, 0.0); h.x += h.y * .28;                                                          // the hopper, open at the back
  add(a, max(brick(h, vec3(.17, .33, .31), .03) + dent, -brick(h - vec3(-.13, -.09, 0.0), vec3(.16, .17, .25), .02)), 1.0);
  add(a, tubeY(vec3(h.x - .02, h.y - .04, m.z - .325), .2, .018), 3.0);
  add(a, brick(h - vec3(-.05, -.3, 0.0), vec3(.2, .03, .3), .01), 3.0);
  add(a, ball((h - vec3(-.13, -.15, .08)) * vec3(1.0, 1.15, .9), .1) + .02 * (noise(p * 16.0) - .5), 6.0); add(a, ball(h - vec3(-.15, -.18, -.1), .085) + .02 * (noise(p * 18.0) - .5), 6.0);
  float cab = brick(p - vec3(.66, .02, 0.0), vec3(.215, .29, .27), .045) + dent * .6;                         // cab, sloping in front
  add(a, max(cab, dot(p - vec3(.86, .06, 0.0), vec3(.94, .34, 0.0))), 2.0);
  add(a, brick(p - vec3(.87, -.26, 0.0), vec3(.045, .05, .285), .015), 3.0);
  add(a, tubeY(p - vec3(.41, .2, .24), .25, .022), 5.0); add(a, brick(p - vec3(.41, .02, .0), vec3(.02, .24, .22), .01), 3.0);
  add(a, brick(vec3(p.x - .84, p.y - .12, m.z - .325), vec3(.012, .075, .028), .008), 3.0);
  add(a, tubeY(p - vec3(.62, .335, .1), .022, .035), 7.0);
  for (int i = 0; i < 3; i++) {
    vec3 s = m - vec3(i == 0 ? .64 : i == 1 ? -.3 : -.6, -.36, .235);
    float tyre = max(tubeZ(s, .06, .155) - .008, -tubeZ(s - vec3(0.0, 0.0, .06), .025, .085)); add(a, tyre, 4.0); add(a, tubeZ(s - vec3(0.0, 0.0, .02), .025, .04), 5.0);
  }
  add(a, brick(m - vec3(.18, -.26, .22), vec3(.12, .07, .05), .02), 5.0);                                      // fuel tank
  return a;
}
void paint(vec3 p, vec3 n, float id, out vec3 c, out vec3 glow, out float gloss) {
  float g = fbm(p * 4.0 + 3.0), f = fbm(p * 15.0), run = fbm(vec3(p.x * 22.0, p.y * 2.2, p.z * 22.0)), z = abs(p.z); glow = vec3(0.0); gloss = .18;
  c = id < 1.5 ? vec3(.08, .165, .1) : id < 2.5 ? vec3(.55, .52, .44) : id < 3.5 ? vec3(.06, .06, .062) : id < 4.5 ? vec3(.028, .028, .03) : id < 5.5 ? vec3(.33, .32, .3) : id < 6.5 ? vec3(.03, .032, .04) : vec3(.75, .36, .05);
  if (id < 2.5) {
    c = mix(c, c * 1.35 + .045, .6 * smoothstep(.4, .7, g));                                                 // paint bleached by the Sun
    c = mix(c, vec3(.15, .062, .028) * (.6 + f), smoothstep(.51, .63, f * .55 + run * .5 - .055 * smoothstep(.4, .9, n.y)) * (id < 1.5 ? .92 : .7));   // rust, running down
    c = mix(c, vec3(.045, .042, .038), .8 * smoothstep(.42, .66, run) * smoothstep(.45, -.15, p.y));            // grease
  }
  if (id > 1.5 && id < 2.5) {
    bool pane = (n.x > .5 && p.y > .05 && p.y < .25 && z < .225) || (abs(n.z) > .7 && p.y > .05 && p.y < .23 && p.x > .55 && p.x < .79);
    if (pane) { c = vec3(.02, .028, .032); gloss = 1.0; } else if (abs(n.z) > .7 && (abs(abs(p.x - .67) - .15) < .006 || abs(p.y - .035) < .005) && p.x < .83) c *= .3;
    if (n.x > .5 && abs(p.y + .1) < .05 && z < .15) c = vec3(.05) + .05 * step(.5, fract(p.y * 45.0));
    if (n.x > .5 && length(vec2(p.y + .12, z - .205)) < .04) { c = vec3(.5, .48, .42); if (p.z > 0.0) glow = vec3(1.0, .82, .5) * (.9 + .5 * step(.2, noise(vec3(time * 7.0)))); }   // one headlight is out
  }
  if (id < 1.5 && abs(n.z) > .7 && p.y > -.02 && p.y < .035 && p.x > -.62) c = mix(c, vec3(.55, .5, .36), .7 * smoothstep(.3, .5, f));   // what is left of a stripe
  if (id > 6.5) glow = vec3(1.0, .5, .08) * 3.0 * pow(max(0.0, sin(time * 3.2)), 6.0);
  float dust = clamp(.8 * smoothstep(.2, -.45, p.y) + .62 * max(0.0, n.y) + .5 * (g - .4) + .5 * (run - .45), 0.0, 1.0) * (.55 + .6 * fbm(p * 28.0));
  c = mix(c, vec3(.36, .29, .2) * (.75 + .5 * f), min(dust * (id > 5.5 ? .3 : id > 2.5 && id < 4.5 ? .45 : id > 1.5 && gloss > .9 ? .5 : 1.0), .9)); gloss *= 1.0 - .85 * dust;
}`;
const MODEL = k => HEAD + `in vec2 q; out vec4 o; uniform mat3 M; uniform vec3 L, K; uniform float rad, tint, time; uniform sampler2D tag;` + WIN + GOLD + NOISE + SHAPES + (k ? TRUCK : SHIP) + `
float shade(vec3 p, vec3 l) { float s = 1.0, t = .03; for (int i = 0; i < 14; i++) { float d = map(p + l * t).x; s = min(s, 9.0 * d / t); t += clamp(d, .02, .12); if (s < .02 || t > .9) break; } return clamp(s, 0.0, 1.0); }
vec4 look(vec2 v, vec3 l, vec3 k) {   // colour, and how far towards the reader the surface is (-9 where there is none)
  vec3 r = M * vec3(0.0, 0.0, -1.0), a = M * vec3(v, 2.5); r += vec3(1e-5); vec3 A = (-BOX - a) / r, B = (BOX - a) / r, lo = min(A, B), hi = max(A, B);
  float t = max(lo.x, max(lo.y, lo.z)), end = min(hi.x, min(hi.y, hi.z)); vec2 h = vec2(1.0); if (t > end) return vec4(0.0, 0.0, 0.0, -9.0);
  for (int i = 0; i < 60; i++) { h = map(a + r * t); if (h.x < .0025 || t > end) break; t += h.x * .92; }
  if (t > end || h.x > .02) return vec4(0.0, 0.0, 0.0, -9.0);
  vec3 p = a + r * t; float e = clamp(.35 / rad, .0012, .008);
  vec3 n = vec3(0.0), c, glow; float gloss, dark = 1.0; int none = min(0, int(time));   // none is 0, but the driver cannot know, so it keeps the loops short
  for (int i = none; i < 4; i++) { vec3 g = 2.0 * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.0; n += g * map(p + g * e).x; }
  n = normalize(n);
  paint(p, n, h.y, c, glow, gloss);
  for (int i = none; i < 2; i++) { float far = i == 0 ? .05 : .13; dark -= (i == 0 ? 15.0 : 10.5) * max(0.0, far - map(p + n * far).x); }
  dark = clamp(dark, .15, 1.0); float sun = max(0.0, dot(n, l)); sun *= sun > 0.0 ? shade(p + n * .006, l) : 0.0;
  float spark = pow(max(0.0, dot(n, normalize(l - r))), mix(10.0, 70.0, gloss)) * gloss * sun;
  vec3 light = vec3(1.0, .95, .87) * 2.9 * sun + (vec3(.1, .13, .2) + vec3(.09, .1, .13) * max(0.0, -dot(n, r)) + vec3(.42, .2, .1) * max(0.0, dot(n, k))) * dark;
  return vec4(c * light + vec3(1.0, .95, .88) * spark * 1.1 + glow, 2.5 - t);
}
float beam(vec2 a, vec2 b, float w) { vec2 d = b - a, g = q - a; float s = clamp(dot(g, d) / max(dot(d, d), 1e-5), 0.0, 1.0); return exp(-dot(g - d * s, g - d * s) / (w * w)); }
void main() {
  vec3 l = M * L, k = M * K, c = vec3(0.0); float a = 0.0, z = -9.0; mat3 V = transpose(M);
  if (max(abs(q.x), abs(q.y)) < 1.25) for (int i = min(0, int(time)); i < 4; i++) {
    vec4 s = look(q + (vec2(float(i & 1), float(i >> 1)) * .5 - .25) / (rad * px), l, k);
    if (s.w > -5.0) { c += (1.0 - exp(-s.rgb * 1.15)) * .25; a += .25; z = max(z, s.w); }
  }
  c = pow(c, vec3(.88));
  ${k ? '' : `for (int i = 0; i < 4; i++) {   // engine fire
    vec3 e = vec3(-1.0, i < 2 ? .055 : -.065, (i & 1) == 0 ? .15 : -.15), h = V * e, b = V * (e - vec3(.34 + .03 * sin(time * 17.0 + float(i) * 2.0), 0.0, 0.0));
    if (max(h.z, b.z) + .02 > z) { float f = beam(h.xy, b.xy, .032), y = clamp(dot(q - h.xy, b.xy - h.xy) / max(dot(b.xy - h.xy, b.xy - h.xy), 1e-4), 0.0, 1.0); c += mix(vec3(.75, .9, 1.0), vec3(.12, .4, 1.0), smoothstep(0.0, .6, y)) * f * pow(1.0 - y, 1.6) * .9; a = max(a, f * (1.0 - y) * .5); }
  }
  for (int i = 0; i < 5; i++) {   // now and then a turret fires: three shots from the front one, and a little later two from the back
    bool aft = i > 2; float t = mod(time + (aft ? 5.2 : 9.4), 11.0) - .3 * float(aft ? i - 3 : i);
    if (t > 0.0 && t < .8) {
      vec3 g = aft ? vec3(.1, .21, 0.0) : vec3(.7, .13, 0.0), h = V * (g + vec3(t * 2.4, .0, .0)), b = V * (g + vec3(max(0.0, t * 2.4 - .2), 0.0, 0.0)), m = V * g; float gone = 1.0 - smoothstep(.45, .8, t);
      if (h.z + .05 > z) c += vec3(.35, .7, 1.0) * beam(b.xy, h.xy, .014) * gone * 1.6;
      if (m.z + .08 > z) c += vec3(.7, .9, 1.0) * exp(-160.0 * dot(q - m.xy, q - m.xy)) * smoothstep(.14, 0.0, t);
    }
  }`}
  o = vec4(gold(c, tint), a) * inside(gl_FragCoord.xy);
}`;
function nameplate(gl) {   // the name on the hull, written once into a small texture
 const cv = document.createElement('canvas'), x = cv.getContext('2d'), t = gl.createTexture(), font = '600 46px "IBM Plex Sans", Arial, sans-serif';
 cv.width = 330; cv.height = 64; x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#eef2f7'; x.fillText('Lixivi', 6, 34); x.fillStyle = '#4d9be8'; x.fillText('ATLAS', 6 + x.measureText('Lixivi').width, 34);
 x.beginPath(); x.moveTo(300, 6); x.bezierCurveTo(312, 24, 322, 32, 322, 40); x.arc(300, 40, 22, 0, Math.PI); x.bezierCurveTo(278, 32, 288, 24, 300, 6); x.fillStyle = '#f7b34b'; x.fill();
 gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
 for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
 gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);
 return t;
}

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
let late = false;   // the small models may come a moment after the rest
const kits = new WeakMap();   // planets can be drawn on two canvases: behind the Earth and, now and then, in front of it
function balls(gl, list, o) {   // returns false while a shader is still being built
 if (!kits.has(gl)) kits.set(gl, {vao: gl.createVertexArray()});
 const kit = kits.get(gl), tq = tr(Q);
 let done = true; late = false;
 const home = place([0, 0, 0], 1);
 gl.bindVertexArray(kit.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
 for (const s of list) {
  const b = s.b, sun = b.id === 'sun', reach = b.reach || 1.2, x = o.cx + s.x, y = o.cy + s.y, h = s.r * reach + 2;
  if (x + h < 0 || x - h > o.w || y + h < 0 || y - h > o.h) continue;
  const ship = b.craft != null;
  if (ship && !s.front && Math.hypot(s.x - home.x, s.y - home.y) < home.r - s.r) continue;   // behind the Earth
  const q = kit[ship ? b.id : b.kind ?? 'sun'] ||= program(gl, QUAD, ship ? MODEL(b.craft) : sun ? FLAME : BALL(b.kind));
  if (!ready(gl, q)) { if (ship) late = late || !q.bad; else done = done && q.bad; continue; }
  const u = q.u;
  gl.useProgram(q.p);
  gl.uniform2f(u.span2, o.w, o.h); gl.uniform2f(u.span, o.w, o.h); gl.uniform1f(u.px, o.px); gl.uniform4fv(u.win, o.win);
  gl.uniform2f(u.at, x, y); gl.uniform1f(u.half2, h); gl.uniform1f(u.rad, s.r); gl.uniform1f(u.tint, o.tint);
  if (sun) { gl.uniform1f(u.time, clock); gl.uniform1f(u.reach, reach); }
  else if (ship) {   // the ship points where it is going, its deck a little towards us; the truck tumbles slowly
   let X, Y; const s1 = b.th + clock * b.pace, t = clock * .11 + .6, back = unit(s.p.map(v => -v));
   if (b.craft) { const e = add(N0.map(v => v * .8), U0, -.6), f = square(V0, unit(e)); X = add(f.map(v => v * Math.cos(t)), cross(unit(e), f), Math.sin(t)); Y = square(add(unit(e), X, .35 * Math.sin(t * .6)), X); Y = add(Y.map(v => v * Math.cos(t * .37)), cross(X, Y), Math.sin(t * .37)); }
   else { X = unit(add(U0.map(v => -v * Math.sin(s1)), LEAN, Math.cos(s1))); Y = square(add(N0, back, .55), X); }
   const near = b.round && seen.find(o => o.b.id === b.round);
   kit.tag ||= nameplate(gl); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, kit.tag); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.tag, 7);
   gl.uniformMatrix3fv(u.M, false, flat(mul([X, Y, cross(X, Y)], tq)));
   gl.uniform3fv(u.L, app(Q, unit(add(SUN, s.p, -1)))); gl.uniform3fv(u.K, app(Q, near ? unit(add(near.p, s.p, -1)) : back)); gl.uniform1f(u.time, clock);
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
return {D1, smooth, mul, tr, tidy, between, camera, place, init, sky, step: dt => { clock += dt; }, now: () => clock, late: () => late, bodies: () => seen,
 light: () => app(Q, S0), infront: (g, o) => balls(g, seen.filter(s => s.front), o)};
})();
