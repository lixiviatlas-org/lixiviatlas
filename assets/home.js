/* LixiviATLAS home page: the globe, the site panel and the sections below it.
   Loads atlas.json (release details), assets/data/sites.json and assets/data/regulators.json (both made
   by scripts/build_site_data.py), with the language helpers (tr, nf, fmt and others) from lang.js, which has to load first,
   and assets/vendor/countries-110m.json (Natural Earth country outlines). Once people zoom in it also
   loads assets/vendor/countries-50m.json (finer outlines) and assets/tiles/ (sharper Earth images,
   fetched by scripts/get_tiles.py, the closest ones from NASA), and once they swing round to the night side, assets/vendor/places-10m.json
   (city lights). The sky, the Sun and the planets are drawn by space.js, which has to load first. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const nw = n => (LANG === 'en' && WORDS[n]) || nf(n);
const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const short = n => String(n).replace(/\s*\(.*\)$/, '');
const inPreview = !!window.claude;   // claude.ai previews block downloads, so only the copy buttons show there

// The globe looks the same in both themes. Concentrations fall into five fixed classes, pale yellow to dark red,
// with the limits in the unit of P: on dots this small nobody can read a sliding scale, and one odd value stretches it.
// pH turns round neutral instead: orange is acidic, near white is 7 to 7.5, teal is alkaline.
// Neighbouring classes stay apart for the common kinds of colour blindness, and the white ring (G.lit) keeps the dark
// ones off the land and the sea.
const STRENGTH = ['#fff3b0', '#fdc04e', '#f57f33', '#dc2f2a', '#8a0f45'];
const ACIDITY = ['#d9541e', '#f7ad66', '#f4f1e6', '#79cbc3', '#1c8f8c'];
const CLASSES = {cod: [500, 2000, 5000, 10000], bod5: [50, 200, 1000, 5000], nh3n: [50, 200, 500, 1000], cl: [250, 1000, 2000, 4000], ph: [6.5, 7, 7.5, 8]};
const G = {ocean: '#103459', land: '#2a4561', landData: '#36597d', border: 'rgba(255,255,255,.17)', grat: 'rgba(255,255,255,.07)', rim: 'rgba(150,200,255,.5)', none: 'rgba(172,188,208,.62)', edge: '#071526', lit: 'rgba(255,255,255,.85)'};
// Active means waste was still going in when the leachate was sampled. Years since opening cannot say that, so the map leads with it.
const STATE = {active: ['#f7b34b', 'Active'], mixed: ['#f4efe2', 'Mixed'], inactive: ['#3fc7b4', 'Inactive']};
const STATUS = {active: 'Active when sampled', mixed: 'Mixed: active and inactive parts or dates', inactive: 'Inactive when sampled'};
const P = {ph: ['pH', '', true], cod: ['COD', 'mg/L as O₂'], bod5: ['BOD5', 'mg/L as O₂'], nh3n: ['Ammonia nitrogen', 'mg/L as N'], cl: ['Chloride', 'mg/L'], ec: ['Conductivity', 'µS/cm'], alk: ['Total alkalinity', 'mg/L as CaCO₃'], pfos: ['PFOS', 'ng/L'], pfoa: ['PFOA', 'ng/L']};
const BY = [['state', 'Active or inactive'], ['cod', 'COD'], ['bod5', 'BOD5'], ['nh3n', 'Ammonia nitrogen'], ['cl', 'Chloride'], ['ph', 'pH']];
const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];
// Government monitoring landfills list every parameter they have in the panel; papers list the headline ones in P
const RP = {ph: 'pH', cod: 'COD', bod5: 'BOD5', toc: 'TOC', nh3n: 'Ammonia nitrogen', tkn: 'TKN', noxn: 'Nitrate plus nitrite', cl: 'Chloride', so4: 'Sulfate', alk: 'Alkalinity', ec: 'Conductivity', tds: 'TDS', tss: 'TSS', na: 'Sodium', k: 'Potassium', ca: 'Calcium', mg: 'Magnesium', fe: 'Iron', mn: 'Manganese', b: 'Boron', as: 'Arsenic', cd: 'Cadmium', cr: 'Chromium', cu: 'Copper', hg: 'Mercury', ni: 'Nickel', pb: 'Lead', zn: 'Zinc', mecoprop: 'Mecoprop', pfos: 'PFOS', pfoa: 'PFOA', pfhxa: 'PFHxA', pfbs: 'PFBS', ftca53: '5:3 FTCA'};
const PREC = {withheld: 'withheld by the source', paper: 'from the paper', locality: 'approximate (town or city)', area: 'approximate (district or region)'};
const TABLES = [['sources', 'Papers and reports, with DOI and citation'], ['sites', 'Landfills and dumpsites, with ISO codes and map positions'], ['samples', 'Sampling events, dates, and years since the first and last waste'], ['measurements', 'Values, as reported and standardized'], ['parameters', 'Parameters, with their standard units'], ['screening_log', 'Screened papers, with the decision and reason']];
const RTABLES = [['regulators/landfills.csv', 'Landfills in government monitoring, with waste, dates and position', () => RG.length.toLocaleString(LOC)], ['regulators/status.csv', 'Waste dates and operating status, determined manually'], ['regulators/summary.csv', 'Percentiles for each landfill and parameter'], ['regulators/points.csv', 'Sampling points examined, included or excluded, with the reason', () => REG.points.seen.toLocaleString(LOC)], ['regulators/results_british_columbia.csv.gz', 'Results from British Columbia', () => REG.programs.BC.results.toLocaleString(LOC)], ['regulators/results_england.csv.gz', 'Results from England', () => REG.programs.EA.results.toLocaleString(LOC)], ['regulators/results_canada_federal.csv.gz', 'Results from the Canadian federal program', () => REG.programs.ECCC.results.toLocaleString(LOC)]];
// the words above in this page's language
for (const k in P) P[k] = [tr(P[k][0]), unitTxt(P[k][1]), P[k][2]];
for (const o of [STATUS, RP, PREC]) for (const k in o) o[k] = tr(o[k]);
for (const k in STATE) STATE[k][1] = tr(STATE[k][1]);
for (const a of [...BY, ...TABLES, ...RTABLES]) a[1] = tr(a[1]);
const HOME = [-35, -12, 0];
// The globe's look: NASA Blue Marble Next Generation (public domain, resized copies in assets/img), a touch
// darker than the original so the dots stand out. The second one is hidden: see the drop in start().
const LOOKS = {
 marble: {band: '#02040a', rgb: '2,4,10', glass: 'rgba(6,10,20,.84)', stars: true, img: 'marble', gain: .8, halo: '110,170,255', borders: 'rgba(255,255,255,.24)', dataLine: 'rgba(255,231,163,.65)', approx: 'rgba(255,255,255,.8)'},
 augmented: {band: '#060504', rgb: '6,5,4', glass: 'rgba(14,11,7,.88)', stars: false, grid: true, img: 'marble', gain: 1.0, tint: 1, halo: '247,179,75', borders: 'rgba(247,179,75,.42)', dataLine: 'rgba(255,224,150,.9)', approx: 'rgba(255,231,163,.9)', grat: 'rgba(201,138,43,.2)', rim: 'rgba(247,179,75,.6)', edge: '#060504'}
};
const VS = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
// Each pixel of the disc runs d3's orthographic and rotation inverses, so the image lines up with the
// outlines and dots drawn by d3 on the canvas above it. `away` is 0 in the opening view, where the light is
// kept even by a lamp that follows the camera, so every landfill reads well, and 1 once the camera has swung round or
// moved out: then the Sun is the only light, and night is night.
const FS = `#version 300 es
precision highp float;
uniform sampler2D tex, det;
uniform vec2 ctr, frame;
uniform vec3 sun, halo;
uniform vec4 box;
uniform mat3 turn;
uniform float rad, gain, useDet, tint, away, soft;
out vec4 o;
const float PI = 3.141592653589793;
void main() {
  vec2 s = (gl_FragCoord.xy - ctr) / rad;
  float r = length(s);
  vec3 n = vec3(r > 1.0 ? s / r : s, sqrt(max(0.0, 1.0 - r * r))), e = n * turn;
  float lon = atan(e.y, e.x), lat = asin(clamp(e.z, -1.0, 1.0));
  float u = fract((lon + PI) / (2.0 * PI)), v = (0.5 * PI - lat) / PI, u2 = fract(u + 0.5);
  vec2 gx = vec2(dFdx(u), dFdx(v)), gy = vec2(dFdy(u), dFdy(v));
  vec2 gx2 = vec2(dFdx(u2), dFdx(v)), gy2 = vec2(dFdy(u2), dFdy(v));
  if (abs(gx.x) + abs(gy.x) > abs(gx2.x) + abs(gy2.x)) { gx = gx2; gy = gy2; }
  vec3 c = textureGrad(tex, vec2(u, v), gx, gy).rgb;
  vec2 ud = vec2(mod(lon - box.x, 2.0 * PI) / box.z, 1.0 - (lat - box.y) / box.w);
  vec3 hi = textureGrad(det, ud, dFdx(ud), dFdy(ud)).rgb;
  float inside = useDet * step(0.0, ud.x) * step(ud.x, 1.0) * step(0.0, ud.y) * step(ud.y, 1.0);
  float fade = smoothstep(0.0, 0.04, ud.x) * smoothstep(0.0, 0.04, 1.0 - ud.x) * smoothstep(0.0, 0.04, ud.y) * smoothstep(0.0, 0.04, 1.0 - ud.y);
  c = mix(c, hi, inside * fade);
  float lu = dot(c, vec3(0.299, 0.587, 0.114)), water = smoothstep(0.04, 0.18, c.b - c.r);
  vec3 duo = mix(vec3(0.02, 0.016, 0.01), vec3(0.97, 0.68, 0.28), smoothstep(0.0, 0.78, pow(lu, 0.75))) * (1.0 - 0.86 * water);
  c = mix(c, duo, tint);
  float lamp = dot(n, normalize(vec3(-0.45, 0.55, 0.7))), d = dot(n, sun), side = min(1.0, mix(1.0, 1.35 * smoothstep(-0.45, 0.5, d), away));
  c *= gain * mix(mix(0.5, 1.05, smoothstep(-0.3, 0.9, lamp)), mix(0.13, 1.1, smoothstep(-0.14, 0.6, d)), away);
  c *= mix(vec3(1.0), vec3(0.7, 0.85, 1.3), away * (1.0 - tint) * smoothstep(0.15, -0.2, d));
  c += vec3(1.0, 0.85, 0.62) * pow(max(0.0, reflect(-sun, n).z), 50.0) * water * away * 0.45;   // the Sun glints on the sea
  c = mix(c, halo, 0.32 * clamp((r - 0.8) / 0.2, 0.0, 1.0) * side);   // the hazy limb of the atmosphere, and its glow outside
  float glow = 0.42 * clamp((1.17 - r) / 0.22, 0.0, 1.0) * side, a = 1.0 - smoothstep(1.0 - 1.5 / rad, 1.0, r);
  vec2 m = min(gl_FragCoord.xy, frame - gl_FragCoord.xy);
  o = mix(vec4(halo, 1.0) * glow, vec4(c, 1.0), a) * (soft > 0.0 ? smoothstep(0.0, soft, min(m.x, m.y)) : 1.0);
}`;
// City lights, one point for each place, only where it is night
const LV = `#version 300 es
in vec3 p;
uniform mat3 turn;
uniform vec3 sun;
uniform vec2 ctr, frame;
uniform float rad, size;
out float glow;
void main() {
  float lon = radians(p.x / 100.0), lat = radians(p.y / 100.0), m = clamp((p.z - 30.0) / 45.0, 0.0, 1.0);
  vec3 v = turn * vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));
  glow = smoothstep(0.08, -0.2, dot(v, sun)) * smoothstep(0.0, 0.2, v.z) * (0.25 + 0.75 * m);
  gl_Position = vec4((ctr + v.xy * rad) / frame * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = size * (1.8 + 7.0 * m * m);
}`;
const LF = `#version 300 es
precision highp float;
in float glow;
uniform vec2 frame;
uniform float soft, show;
out vec4 o;
void main() {
  vec2 m = min(gl_FragCoord.xy, frame - gl_FragCoord.xy), q = gl_PointCoord * 2.0 - 1.0;
  o = vec4(vec3(1.0, 0.76, 0.42) * exp(-dot(q, q) * 4.0) * glow * show * (soft > 0.0 ? smoothstep(0.0, soft, min(m.x, m.y)) : 1.0), 0.0);
}`;

let D = null, REG = null, CFG = {}, S = [], RG = [], BYID = {}, showS = true, showR = true, CTY = {}, land = null, dataLand = null, borders = null, proj = null, grat = null;
let bcv = document.createElement('canvas'), bctx = bcv.getContext('2d'), bpath = null, fine = null, fineAsk = false;
let W = 1, H = 1, R0 = 100, dpr = 1, zoom = 1, rot = HOME.slice();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The sky stays put and the camera moves. Q turns the sky into the view and V turns the Earth into the view. A plain
// drag turns only the Earth; holding Shift (or the right button) turns both, so the camera seems to swing around. `earth` is
// where the Earth stands on the stage, `far` is how far the camera is from it and `want` is the zoom it glides to.
const ONE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], RAD = Math.PI / 180;
let Q = ONE, V = ONE, far = Space.D1, want = 0, earth = {x: 0, y: 0, r: 100};
let look = 'marble', gl = null, glTex = null, texKey = '', PE = null, PL = null, lights = null;
let detTex = null, det = null, detBusy = false, detTimer = 0, maxTex = 4096, maxZ = 8;
const TS = {}, tiles = new Map();
const loading = {};
let spin = !reduce, sel = null, hov = null, by = 'state', fly = null, vel = null, drag = false, swing = false, lastInput = 0, dirty = true, onScreen = true, screen = [];
const cv = $('#globe'), ctx = cv.getContext('2d'), gcv = $('#globegl'), scv = $('#stars'), sctx = scv.getContext('2d'), kv = $('#sky');
const clampLat = (v, m = 75) => Math.max(-m, Math.min(m, v));
const input = () => { lastInput = performance.now(); };
const all = () => S.concat(RG);
const drawn = () => (showR ? RG : []).concat(showS ? S : []).filter(s => s.lat != null);   // government monitoring first, so papers sit on top
const byId = id => BYID[String(id).toUpperCase()];
function yearsTxt(x) {
 const a = nf(x.min), b = nf(x.max), one = x.max <= 1;
 if (x.max < 1) return tr('less than 1 year');
 if (x.min === x.max) return x.gt ? (one ? tr('over {a} year', {a}) : tr('over {a} years', {a})) : one ? tr('{a} year', {a}) : tr('{a} years', {a});
 return x.min < 1 ? tr('under 1 to {b} years', {b}) : tr('{a} to {b} years', {a, b});
}
const before = x => tr('{t} before sampling', {t: yearsTxt(x)});
const firstTxt = s => s.first_waste ? before(s.first_waste) : tr('not reported');
const lastTxt = s => s.state === 'active' ? tr('receiving waste when sampled') : s.state === 'mixed' ? (s.last_waste ? tr('{t} before the inactive samples; receiving waste for the others', {t: yearsTxt(s.last_waste)}) : tr('receiving waste for some samples and not for others')) : s.state === 'inactive' ? (s.last_waste ? before(s.last_waste) : tr('before sampling, date not reported')) : tr('not stated');

// ---------- colour ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const classOf = (p, v) => CLASSES[p].filter(x => v >= x).length;   // a value on a limit goes in the class above it
const paint = p => p === 'ph' ? ACIDITY : STRENGTH;
function colourOf(s) {
 if (by === 'state') return STATE[s.state] ? STATE[s.state][0] : null;
 const k = s.key[by];
 return !k || k.flagged_only || k.med == null ? null : paint(by)[classOf(by, k.med)];
}
function setBy(v) { by = v; legend(); chipDots(); dirty = true; }
function legend() {
 const L = $('#glegend'), set = drawn();
 if (by === 'state') {
  const used = new Set(set.map(s => STATE[s.state] ? s.state : 'none'));
  L.innerHTML = Object.entries(STATE).filter(([k]) => used.has(k)).map(([, [c, t]]) => `<span><i class="sw" style="background:${c}"></i>${esc(t)}</span>`).join('')
   + (used.has('none') ? `<span><i class="sw none"></i>${tr('Not stated')}</span>` : '') + `<span class="note">${tr('Status at the time of sampling. Active: receiving waste.')}</span>`;
  return;
 }
 const [lab, unit] = P[by], c = CLASSES[by].map(fmt), missing = set.filter(s => !colourOf(s)).length;
 const names = [tr('Under {a}', {a: c[0]}), ...c.slice(1).map((x, i) => tr('{a} to {b}', {a: c[i], b: x})), tr('{a} and up', {a: c[c.length - 1]})];
 L.innerHTML = names.map((t, i) => `<span><i class="sw" style="background:${paint(by)[i]}"></i>${esc(t)}</span>`).join('')
  + `<span class="note">${tr('{p}: median of each landfill, excluding flagged values ({n} landfills).', {p: esc(lab + (unit ? ', ' + unit : '')), n: nf(set.length - missing)})}</span>`
  + (missing ? `<span><i class="sw none"></i>${tr('Not reported, or only flagged values ({n})', {n: nf(missing)})}</span>` : '');
}

// ---------- the camera ----------
const turned = ([l, p]) => {   // d3's rotation as a matrix; its rows point right, up and towards the reader
 const a = Math.sin(l * RAD), b = Math.cos(l * RAD), c = Math.sin(p * RAD), d = Math.cos(p * RAD);
 return [[a, b, 0], [b * c, -a * c, d], [b * d, -a * d, -c]];
};
function aim() {   // work out what stands where, before anything is drawn
 far = Space.D1 / Math.min(1, zoom);
 V = turned(rot); Space.camera(Q, far, R0 * Space.D1);
 const e = Space.place([0, 0, 0], 1);   // up close the Earth holds the middle; far out the Sun drifts there instead
 earth = far < 60 ? {x: W / 2, y: H / 2, r: R0 * zoom} : {x: W / 2 + e.x, y: H / 2 + e.y, r: e.r};
 earth.cut = earth.r * 1.17 > Math.min(W, H) / 2;   // does it run past the frame?
 earth.ink = Space.smooth(.25, .5, earth.r / R0);   // outlines and dots fade as it gets small
 night = !skyOn ? 0 : Math.max(Space.smooth(.3, 1.1, Math.acos(clampLat((Q[0][0] + Q[1][1] + Q[2][2] - 1) / 2, 1))), Space.smooth(4.4, 8, far));
 const out = zoom < .6, hint = out ? tr('Not to scale') : HINT;
 if ($('#ghint').textContent !== hint) { $('#ghint').textContent = hint; $('#ghint').classList.toggle('out', out); }
}
function orbit(dx, dy) {   // swing the camera by some degrees: the sky turns together with the Earth, north stays up
 const was = turned(rot);
 rot[0] += dx; rot[1] = clampLat(rot[1] - dy, 88);
 if (skyOn) Q = Space.tidy(Space.mul(Space.mul(turned(rot), Space.tr(was)), Q));
}
function drawSky() {
 const a = $('.atlas').getBoundingClientRect(), g = cv.getBoundingClientRect(), wide = innerWidth >= 900, L = LOOKS[look];
 const w = a.width, x = g.left - a.left, y = g.top - a.top, h = Math.ceil(wide ? a.height : Math.min(a.height, y + H + 90)), px = Math.min(skyPx, window.devicePixelRatio || 1);
 const key = [w, h, x, y, px, look, glow.toFixed(3), far, Space.now(), R0].join();
 if (key === skyKey && Q === skyQ && !skyAgain) return;
 skyKey = key; skyQ = Q;
 if (kv.style.height !== h + 'px') kv.style.height = h + 'px';
 const keep = ['.intro', '.panel', '.gbar'].map(s => $(s).getBoundingClientRect()).filter(q => q.width).map(q => [q.left - a.left - 10, q.top - a.top - 10, q.right - a.left + 10, q.bottom - a.top + 10]);
 const r = Space.sky(kv, {w, h, px, keep, glow, tint: L.tint || 0, band: L.rgb.split(',').map(v => v / 255), cx: x + W / 2, cy: y + H / 2, win: wide ? [x, -99, w + 99, h + 99] : [-99, y, w + 99, y + H]});
 skyAgain = r === 'wait' || Space.late();
 if (r === null) { skyOn = false; kv.hidden = true; Q = ONE; zoom = Math.max(1, zoom); stars(); dirty = true; }
 else if (r !== 'wait') kv.classList.add('on');
}

// ---------- looks: stars, imagery ----------
let skyOn = false, skyKey = '', skyQ = null, skyAgain = false, skyPx = 1.5, pace = .016, glow = 0, night = 0;
const HINT = $('#ghint').textContent;
function stars() {   // the still backdrop: gold lines for the hidden look, and plain stars where space.js cannot draw
 const L = LOOKS[look], box = $('.atlas').getBoundingClientRect(), w = Math.ceil(box.width), h = Math.ceil(box.height), d = Math.min(2, window.devicePixelRatio || 1);
 scv.width = Math.max(1, w * d); scv.height = Math.max(1, h * d);
 sctx.setTransform(d, 0, 0, d, 0, 0); sctx.clearRect(0, 0, w, h);
 if (L.grid) {   // a faint triangle grid in gold, like a heads-up display
  const st = 34, hh = st * Math.sqrt(3) / 2, span = w + h;
  sctx.strokeStyle = 'rgba(201,138,43,.08)'; sctx.lineWidth = 1; sctx.beginPath();
  for (let y = 0; y <= h; y += hh) { sctx.moveTo(0, y); sctx.lineTo(w, y); }
  for (let x = -span; x <= span; x += st) { sctx.moveTo(x, 0); sctx.lineTo(x + h / Math.sqrt(3), h); sctx.moveTo(x, 0); sctx.lineTo(x - h / Math.sqrt(3), h); }
  sctx.stroke();
  return;
 }
 if (!L.stars || skyOn) return;
 let seed = 1234567;
 const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
 const band = sctx.createLinearGradient(0, h, w, 0);   // a faint Milky Way across the corner
 band.addColorStop(0, 'rgba(140,155,210,0)'); band.addColorStop(.45, 'rgba(140,155,210,.07)'); band.addColorStop(.55, 'rgba(160,150,200,.08)'); band.addColorStop(1, 'rgba(140,155,210,0)');
 sctx.fillStyle = band; sctx.fillRect(0, 0, w, h);
 const n = Math.round(w * h / 1700);
 const keep = [...document.querySelectorAll('.intro, .panel, .gbar')].map(el => el.getBoundingClientRect()).filter(q => q.width).map(q => [q.left - box.left - 10, q.top - box.top - 10, q.right - box.left + 10, q.bottom - box.top + 10]);
 for (let i = 0; i < n; i++) {
  const x = rnd() * w, y = rnd() * h, m = rnd(), a = .3 + rnd() * .7, t = rnd();
  if (keep.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) continue;
  const r = m > .985 ? 1.2 + rnd() * .7 : m > .9 ? .75 + rnd() * .4 : .3 + rnd() * .35;
  sctx.fillStyle = t > .9 ? `rgba(190,210,255,${a})` : t > .83 ? `rgba(255,226,186,${a})` : `rgba(255,255,255,${a})`;
  sctx.beginPath(); sctx.arc(x, y, r, 0, 2 * Math.PI); sctx.fill();
 }
}
function glInit() {
 gl = gcv.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false});
 if (!gl) return;
 const make = (vs, fs) => {
  const q = gl.createProgram(), u = {};
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(q, o); }
  gl.linkProgram(q);
  if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(q));
  for (let i = gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(q, i).name; u[n] = gl.getUniformLocation(q, n); }
  return {q, u};
 };
 PE = make(VS, FS); PL = make(LV, LF);
 gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
 const at = gl.getAttribLocation(PE.q, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
 gl.useProgram(PE.q); gl.uniform1i(PE.u.tex, 0); gl.uniform1i(PE.u.det, 1);
 maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
 gl.activeTexture(gl.TEXTURE1); detTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, detTex);
 for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
 gl.activeTexture(gl.TEXTURE0);
 glTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, glTex);
 gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
 const an = gl.getExtension('EXT_texture_filter_anisotropic');
 if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 gcv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; texKey = ''; det = null; gcv.hidden = true; dirty = true; });
}
async function loadTex(img, res) {
 const key = img + '-' + res;
 if (!gl || texKey === key || loading[key]) return;
 loading[key] = true;
 try {
  const r = await fetch(`${ROOT}assets/img/earth-${key}.jpg`);
  if (!r.ok) throw new Error(r.status);
  const bmp = await createImageBitmap(await r.blob());
  if (!gl || LOOKS[look].img !== img || (res === '2k' && texKey === img + '-4k')) return;
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bmp);
  gl.generateMipmap(gl.TEXTURE_2D);
  if (bmp.close) bmp.close();
  texKey = key; dirty = true; laterDetail();
 } catch (e) { /* the flat globe stands in */ }
 finally { loading[key] = false; }
}
function sharpen() {   // the larger image only when the globe is big enough on screen to use it
 const L = LOOKS[look];
 if (L.img && gl && texKey === L.img + '-2k' && R0 * zoom * Math.min(2, dpr) * 2 * Math.PI > 2048 * 1.6 && (innerWidth >= 900 || zoom > 2)) loadTex(L.img, '4k');
}
// Sharper tiles for the part of the globe in view, once the globe image runs out of pixels.
// scripts/get_tiles.py fetches them: assets/tiles/<look>/<width>/<x>-<y>.jpg, one folder per level, listed coarsest
// first in tiles.json. The sharpest levels have a url there: they come from NASA when someone zooms in that far, and
// the page goes back to its own levels for a minute when NASA does not answer.
function tileset(img) {
 if (!(img in TS)) TS[img] = fetch(`${ROOT}assets/tiles/${img}/tiles.json`).then(r => r.ok ? r.json() : null).then(t => t && t.levels && t.levels.length ? t : null).catch(() => null);
 return TS[img];
}
let awayTill = 0;   // no requests to NASA before this time
const levels = ts => performance.now() < awayTill ? ts.levels.filter(l => !l.url) : ts.levels;
function tile(img, lv, x, y) {   // the compressed tile, kept for reuse (most recent last); decoded only while a patch is built
 const k = `${img}/${lv.w}/${x}-${y}`;
 let p = tiles.get(k);
 if (p) tiles.delete(k);
 else {
  if (tiles.size >= 500) tiles.delete(tiles.keys().next().value);
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
  p = fetch(lv.url ? lv.url.replace('{x}', x).replace('{y}', y) : `${ROOT}assets/tiles/${k}.jpg`, {signal: stop.signal, ...(lv.url && {credentials: 'omit', referrerPolicy: 'no-referrer'})})
   .then(r => r.ok ? r.blob() : null).catch(() => null).then(b => { clearTimeout(t); if (!b) tiles.delete(k); return b; });
 }
 tiles.set(k, p);
 return p;
}
const finest = ts => ts.levels[ts.levels.length - 1];
const texW = () => texKey.endsWith('4k') ? 4096 : 2048;
function zoomLimit(ts) {   // let people zoom until just before the sharpest tiles run out of detail
 maxZ = ts ? Math.max(8, Math.min(40, 1.2 * finest(ts).w / (2 * Math.PI * R0 * Math.min(2, dpr)))) : 8;
}
function viewBox() {
 const c = -rot[0], pts = [];
 for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) {
  const q = proj.invert([W * i / 14, H * j / 14]);
  if (q && isFinite(q[0]) && isFinite(q[1])) pts.push(q);
 }
 if (pts.length < 4) return null;
 const dl = pts.map(q => ((q[0] - c) % 360 + 540) % 360 - 180), la = pts.map(q => q[1]);
 let lon0 = c + Math.min(...dl), lon1 = c + Math.max(...dl), lat0 = Math.min(...la), lat1 = Math.max(...la);
 const mx = (lon1 - lon0) * .08 + .3, my = (lat1 - lat0) * .08 + .3;
 lon0 -= mx; lon1 += mx; lat0 = Math.max(-90, lat0 - my); lat1 = Math.min(90, lat1 + my);
 return lon1 - lon0 > 170 ? null : {lon0, lon1, lat0, lat1};
}
function needDetail() {
 const L = LOOKS[look];
 if (!L.img || !gl || !detTex || !texKey.startsWith(L.img + '-')) return false;
 return 2 * Math.PI * R0 * zoom * Math.min(2, dpr) > texW() * 1.15;
}
function laterDetail(ms = 250) { clearTimeout(detTimer); detTimer = setTimeout(buildDetail, ms); }
async function buildDetail() {
 if (!needDetail()) { if (det) { det = null; dirty = true; } return; }
 if (fly || drag || vel || detBusy) { laterDetail(); return; }
 detBusy = true;
 let more = false;
 try {
  const img = LOOKS[look].img, ts = await tileset(img);
  if (!ts || img !== LOOKS[look].img || finest(ts).w < texW() * 1.05) return;
  const b = viewBox();
  if (!b) { if (det) { det = null; dirty = true; } return; }
  const need = 2 * Math.PI * R0 * zoom * Math.min(2, dpr) / 360;   // screen pixels per degree
  const usable = levels(ts), own = ts.levels.filter(l => !l.url), over = det && det.img === img && b.lon0 < det.lon1 && b.lon1 > det.lon0 && b.lat0 < det.lat1 && b.lat1 > det.lat0;
  const count = l => (Math.ceil((b.lon1 - b.lon0) * l.cols / 360) + 1) * (Math.ceil((b.lat1 - b.lat0) * l.cols / 360) + 1);
  let i = usable.findIndex(l => l.w / 360 >= need * .9);   // the lightest level that is sharp enough
  if (i < 0) i = usable.length - 1;
  while (i > 0 && count(usable[i]) > 150) i--;
  let lv = usable[i];
  if (lv.url && !over && own.length) { lv = own[own.length - 1]; more = true; }   // our own tiles at once, the finer ones right after
  const cap = Math.min(maxTex, innerWidth < 900 ? 2048 : 4096);
  const ppd = Math.min(lv.w / 360, cap / (b.lon1 - b.lon0), cap / (b.lat1 - b.lat0));   // pixels per degree in the patch
  if (det && det.img === img && b.lon0 >= det.lon0 && b.lon1 <= det.lon1 && b.lat0 >= det.lat0 && b.lat1 <= det.lat1 && det.ppd >= ppd * .9) return;
  const deg = 360 / lv.cols, jobs = [];
  for (let x = Math.floor((b.lon0 + 180) / deg); x <= Math.floor((b.lon1 + 180) / deg); x++)
   for (let y = Math.max(0, Math.floor((90 - b.lat1) / deg)); y <= Math.min(lv.rows - 1, Math.floor((90 - b.lat0) / deg)); y++) jobs.push([x, y]);
  const pad = document.createElement('canvas'), g = pad.getContext('2d');
  pad.width = Math.max(2, Math.round((b.lon1 - b.lon0) * ppd)); pad.height = Math.max(2, Math.round((b.lat1 - b.lat0) * ppd));
  const got = await Promise.all(jobs.map(async ([x, y]) => {
   const blob = await tile(img, lv, ((x % lv.cols) + lv.cols) % lv.cols, y);
   if (!blob) return false;
   const bmp = await createImageBitmap(blob);
   g.drawImage(bmp, (x * deg - 180 - b.lon0) * ppd, (b.lat1 - (90 - y * deg)) * ppd, deg * ppd + 1, deg * ppd + 1);
   if (bmp.close) bmp.close();
   return true;
  }));
  if (got.includes(false) && lv.url) { awayTill = performance.now() + 60000; more = true; }
  if (got.includes(false) || !gl || img !== LOOKS[look].img) return;   // a hole would show as black, so keep the globe image
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, detTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pad);
  gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  det = Object.assign({img, ppd, lw: lv.w}, b); dirty = true;
 } catch (e) { /* the globe image stands in */ }
 finally { detBusy = false; if (more) laterDetail(20); }
}
function loadLights() {   // fetched the first time the night side comes into view
 lights = {n: 0};
 getJSON('assets/vendor/places-10m.json').then(j => {
  const v = gl.createVertexArray(), at = gl.getAttribLocation(PL.q, 'p');
  gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(j.places), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.SHORT, false, 0, 0); gl.bindVertexArray(null);
  lights = {n: j.places.length / 3, v}; dirty = true;
 }).catch(() => { /* the night side stays dark */ });
}
function drawGL() {
 const w = gcv.width, h = gcv.height, k = w / W, L = LOOKS[look], sun = Space.light(), turn = [0, 1, 2].flatMap(j => V.map(r => r[j]));
 gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
 const set = ({q, u}) => {
  gl.useProgram(q); gl.uniform2f(u.ctr, earth.x * k, h - earth.y * k); gl.uniform2f(u.frame, w, h); gl.uniform1f(u.rad, earth.r * k);
  gl.uniformMatrix3fv(u.turn, false, turn); gl.uniform3fv(u.sun, sun); gl.uniform1f(u.soft, earth.cut ? 26 * k : 0);
 };
 const u = PE.u, on = det && det.img === L.img;
 set(PE); gl.bindTexture(gl.TEXTURE_2D, glTex);
 gl.uniform1f(u.gain, L.gain || 1); gl.uniform1f(u.tint, L.tint || 0); gl.uniform1f(u.away, night); gl.uniform3fv(u.halo, L.halo.split(',').map(v => v / 255));
 gl.uniform1f(u.useDet, on ? 1 : 0); gl.uniform4f(u.box, on ? det.lon0 * RAD : 0, on ? det.lat0 * RAD : 0, on ? (det.lon1 - det.lon0) * RAD : 1, on ? (det.lat1 - det.lat0) * RAD : 1);
 gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 if (night > .02 && !lights) loadLights();
 if (night > .02 && lights.n) {
  set(PL); gl.uniform1f(PL.u.show, night * Math.min(1, .2 + earth.r / R0)); gl.uniform1f(PL.u.size, k * Math.max(.3, Math.min(2.6, (earth.r / R0) ** .5)));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(lights.v); gl.drawArrays(gl.POINTS, 0, lights.n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
 }
 if (skyOn && !Space.infront(gl, {w: W, h: H, cx: W / 2, cy: H / 2, px: k, win: [60, 60, W - 60, H - 60], tint: L.tint || 0})) soon = true;
}
function setLook(k) {
 look = k;
 const L = LOOKS[k], a = $('.atlas');
 a.style.setProperty('--band', L.band); a.style.setProperty('--glass', L.glass); a.dataset.look = k;
 $('#augx').hidden = k !== 'augmented';
 stars(); skyKey = '';
 det = null;
 if (L.img && gl) { if (!texKey.startsWith(L.img + '-')) texKey = ''; loadTex(L.img, '2k').then(sharpen); tileset(L.img).then(ts => { if (LOOKS[look].img === L.img) zoomLimit(ts); }); }
 else maxZ = 8;
 if (zoom > maxZ) setZoom(maxZ);
 dirty = true;
}

// ---------- drawing ----------
function outlines(t, split = false) {
 const n3 = new Set(D.countries.map(c => c.iso_n3)), fc = topojson.feature(t, t.objects.countries);
 const o = {land: topojson.feature(t, t.objects.land), dataLand: {type: 'FeatureCollection', features: fc.features.filter(f => f.id ? n3.has(f.id) : f.properties.name === 'Kosovo' && D.countries.some(c => c.code === 'XK'))}, borders: topojson.mesh(t, t.objects.countries, (a, b) => a !== b)};
 if (!split) return o;
 // the finer outlines come in pieces with their bounds, so a zoomed-in view draws only the pieces it shows
 const parts = g => g.type === 'FeatureCollection' ? g.features.flatMap(f => parts(f.geometry)) : g.type === 'GeometryCollection' ? g.geometries.flatMap(parts)
  : g.type === 'MultiPolygon' ? g.coordinates.map(c => ({type: 'Polygon', coordinates: c})) : g.type === 'MultiLineString' ? g.coordinates.map(c => ({type: 'LineString', coordinates: c})) : [g];
 for (const k of ['land', 'dataLand', 'borders']) o[k] = parts(o[k]).map(g => ({g, b: d3.geoBounds(g)}));
 return o;
}
function meets([[a0, b0], [a1, b1]], v) {   // do a piece's bounds touch the view?
 if (b0 > v.lat1 || b1 < v.lat0) return false;
 if (a1 < a0) a1 += 360;   // the piece crosses the 180th meridian
 return [-360, 0, 360].some(k => a0 + k <= v.lon1 && a1 + k >= v.lon0);
}
function trace(P, x, vb) {
 if (!Array.isArray(x)) P(x);
 else for (const q of x) if (!vb || meets(q.b, vb)) P(q.g);
}
function loadFine() {   // Natural Earth 1:50m outlines, fetched the first time someone zooms in
 fineAsk = true;
 getJSON('assets/vendor/countries-50m.json').then(t => { fine = outlines(t, true); dirty = true; }).catch(() => { /* the 1:110m outlines stay */ });
}
function size() {
 const r = $('#stage').getBoundingClientRect();
 W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(5e6 / (W * H)));   // at most 5 million pixels, so a very large screen stays quick
 cv.width = gcv.width = bcv.width = Math.round(W * dpr); cv.height = gcv.height = bcv.height = Math.round(H * dpr);
 R0 = Math.max(80, Math.min(W, H) / 2 - 20);
 dirty = true;
 if (LOOKS[look].img && TS[LOOKS[look].img]) TS[LOOKS[look].img].then(zoomLimit);
 laterDetail();
}
function ring(x, y, r, c, w) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
function dot({x, y, s}) {
 const c = colourOf(s);
 ctx.beginPath(); ctx.arc(x, y, s.reg ? s.r * Math.min(1.7, .82 + zoom * .11) : s.r, 0, 2 * Math.PI);
 if (s.reg) {   // small and flat: there are many of them
  ctx.fillStyle = c || 'rgba(172,188,208,.35)'; ctx.fill(); ctx.lineWidth = .8; ctx.strokeStyle = c ? G.lit : LOOKS[look].edge || G.edge; ctx.stroke();
  return;
 }
 if (c) { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 4; ctx.fillStyle = c; ctx.fill(); ctx.restore(); ctx.lineWidth = 1.2; ctx.strokeStyle = G.lit; ctx.stroke(); }
 else { ctx.fillStyle = 'rgba(7,21,38,.35)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = G.none; ctx.stroke(); }   // nothing to show: a quiet ring
}
function base(L, img, quick) {   // everything under the dots, redrawn only when the view changes
 const b = bctx, P = bpath, {x: cx, y: cy, r, ink} = earth;
 if (zoom >= 2.5 && !fineAsk) loadFine();
 // finer outlines once zoomed in; the flat look fills whole continents, so it keeps the coarse ones while moving
 const O = fine && zoom >= 2.5 && (img || !quick) ? fine : {land, dataLand, borders}, vb = O === fine ? viewBox() : null;
 b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H);
 if (img) drawGL();
 if (gcv.hidden === img) gcv.hidden = !img;
 if (img) {   // the image, its light and its haze come from drawGL
  b.globalAlpha = ink;
  if (ink) {
   if (L.grat) { b.beginPath(); P(grat); b.strokeStyle = L.grat; b.lineWidth = .8; b.stroke(); }
   b.beginPath(); trace(P, O.borders, vb); b.strokeStyle = L.borders; b.lineWidth = .6; b.stroke();
   b.beginPath(); trace(P, O.dataLand, vb); b.strokeStyle = L.dataLine; b.lineWidth = 1.2; b.stroke();
  }
 } else {
  const halo = b.createRadialGradient(cx, cy, r * .95, cx, cy, r * 1.17);
  halo.addColorStop(0, `rgba(${L.halo},.42)`); halo.addColorStop(1, `rgba(${L.halo},0)`);
  b.fillStyle = halo; b.beginPath(); b.arc(cx, cy, r * 1.17, 0, 2 * Math.PI); b.arc(cx, cy, r, 0, 2 * Math.PI); b.fill('evenodd');
  b.beginPath(); P({type: 'Sphere'}); b.fillStyle = G.ocean; b.fill();
  b.beginPath(); P(grat); b.strokeStyle = G.grat; b.lineWidth = 1; b.stroke();
  b.beginPath(); trace(P, O.land, vb); b.fillStyle = G.land; b.fill();
  b.beginPath(); trace(P, O.dataLand, vb); b.fillStyle = G.landData; b.fill();
  b.beginPath(); trace(P, O.borders, vb); b.strokeStyle = G.border; b.lineWidth = .6; b.stroke();
  const shade = b.createRadialGradient(cx - r * .42, cy - r * .45, r * .05, cx, cy, r * 1.02);
  shade.addColorStop(0, 'rgba(255,255,255,.10)'); shade.addColorStop(.55, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,4,16,.38)');
  b.beginPath(); P({type: 'Sphere'}); b.fillStyle = shade; b.fill();
 }
 b.globalAlpha = 1 - .75 * night;
 b.beginPath(); b.arc(cx, cy, r, 0, 2 * Math.PI); b.strokeStyle = L.rim || G.rim; b.lineWidth = 1.2; b.stroke();
 b.globalAlpha = 1;
 if (earth.cut) {   // it runs past the frame: let the edges melt into the sky
  const e = 26;
  b.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1, x, y, w, h] of [[0, 0, e, 0, 0, 0, e, H], [W, 0, W - e, 0, W - e, 0, e, H], [0, 0, 0, e, 0, 0, W, e], [0, H, 0, H - e, 0, H - e, W, e]]) {
   const g = b.createLinearGradient(x0, y0, x1, y1);
   g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
   b.fillStyle = g; b.fillRect(x, y, w, h);
  }
  b.globalCompositeOperation = 'source-over';
 }
}
function names() {   // names beside the planets once the camera is far out
 const show = Space.smooth(14, 45, far), put = [];
 if (!show) return;
 const list = Space.bodies().filter(s => !s.b.egg).map(s => ({t: tr(s.b.id === 'mercury' && LANG !== 'en' ? 'Mercury (planet)' : s.b.name), x: W / 2 + s.x, y: H / 2 + s.y, r: s.r, w: s.r * (s.b.id === 'saturn' ? 2.2 : 1), z: s.z})).concat({t: tr('Earth'), x: earth.x, y: earth.y, r: earth.r, w: earth.r, z: far});
 ctx.save(); ctx.font = `13px ${getComputedStyle(cv).fontFamily}`; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5; ctx.fillStyle = `rgba(222,232,248,${.9 * show})`;
 for (const s of list.sort((a, b) => b.r - a.r)) {
  if (s.x < 0 || s.x > W || s.y < 0 || s.y > H || list.some(o => o.z < s.z && Math.hypot(o.x - s.x, o.y - s.y) < o.r)) continue;   // off the stage, or hidden behind something
  const w = ctx.measureText(s.t).width, free = x => x > 4 && x + w < W - 4 && !put.some(q => q[0] < x + w && q[2] > x && Math.abs(q[1] - s.y) < 16) && !list.some(o => o !== s && Math.hypot(o.x - Math.max(x, Math.min(x + w, o.x)), o.y - s.y) < o.r + 7);
  const x = [s.x + s.w + 7, s.x - s.w - 7 - w].find(free);   // to the right if there is room, else to the left, else not at all
  if (x != null) { put.push([x, s.y, x + w]); ctx.fillText(s.t, x, s.y); }
 }
 ctx.restore();
}
function draw(now, full = true, quick = false) {
 const L = LOOKS[look], img = !!(L.img && gl && texKey.startsWith(L.img + '-')), ink = earth.ink, front = img ? Space.bodies().filter(s => s.front) : [];
 proj.translate([earth.x, earth.y]).scale(earth.r).rotate(rot);
 if (full) base(L, img, quick);
 ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(bcv, 0, 0);
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 screen = [];
 const c0 = [-rot[0], -rot[1]];
 for (const s of ink > .05 ? drawn() : []) {
  if (d3.geoDistance([s.lon, s.lat], c0) > Math.PI / 2 - .02) continue;
  const [x, y] = proj([s.lon, s.lat]);
  if (!front.some(f => Math.hypot(x - W / 2 - f.x, y - H / 2 - f.y) < f.r)) screen.push({x, y, s});
 }
 const rank = p => p.s === sel ? 2 : p.s === hov ? 1 : colourOf(p.s) ? 0 : -1;   // landfills with nothing to show lie under the others
 screen.sort((a, b) => rank(a) - rank(b));
 ctx.globalAlpha = ink;
 for (const p of screen) dot(p);
 if (zoom >= 3) {   // close in, a dashed ring marks positions placed by town or district, not by the paper
  ctx.save(); ctx.setLineDash([3, 3]);
  for (const p of screen) if (p.s.coord !== 'paper' && !p.s.reg) ring(p.x, p.y, p.s.r + 6, colourOf(p.s) ? L.approx : G.none, colourOf(p.s) ? 1.2 : .8);
  ctx.restore();
 }
 const ps = sel && screen.find(p => p.s === sel);
 if (ps) {
  ring(ps.x, ps.y, ps.s.r + 4.5, '#ffffff', 2);
  if (!reduce) { const k = (now % 1800) / 1800; ctx.globalAlpha = ink * (1 - k); ring(ps.x, ps.y, ps.s.r + 5 + k * 16, '#ffffff', 1.5); ctx.globalAlpha = ink; }
 }
 const ph = hov && hov !== sel && screen.find(p => p.s === hov);
 if (ph) ring(ph.x, ph.y, ph.s.r + 4, 'rgba(255,255,255,.85)', 1.5);
 ctx.globalAlpha = 1;
 if (front.length) {   // a planet passing in front is drawn below this canvas, so cut it free
  ctx.globalCompositeOperation = 'destination-out';
  for (const f of front) { ctx.beginPath(); ctx.arc(W / 2 + f.x, H / 2 + f.y, f.r, 0, 2 * Math.PI); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
 }
 if (skyOn) names();
}
let prev = 0, settle = false, soon = false;
function frame(now) {
 requestAnimationFrame(frame);
 const dt = prev ? Math.min(.05, (now - prev) / 1000) : 0;
 prev = now;
 if (!onScreen) return;
 let moving = false;
 if (fly) {
  const k = Math.min(1, (now - fly.t0) / fly.ms), e = k < .5 ? 2 * k * k : 1 - ((2 - 2 * k) ** 2) / 2;
  rot[0] = fly.r0 + fly.dl * e; rot[1] = fly.p0 + fly.dp * e; zoom = fly.z0 * (fly.z1 / fly.z0) ** e;
  if (fly.q !== ONE && fly.day) Q = k < 1 ? Space.between(fly.q, ONE, e) : ONE;
  if (k >= 1) { fly = null; sharpen(); laterDetail(); }
  moving = true;
 } else if (vel && !drag) {
  if (vel.swing) orbit(vel[0] * dt, vel[1] * dt);
  else { rot[0] += vel[0] * dt; rot[1] = clampLat(rot[1] + vel[1] * dt, Math.max(75, Math.abs(rot[1]))); }
  const f = Math.exp(-dt * 3.5); vel[0] *= f; vel[1] *= f;
  if (Math.hypot(vel[0], vel[1]) < 1.5) { vel = null; laterDetail(); }
  moving = true;
 } else if (spin && !sel && !drag && !hov && zoom < 1.6 && now - lastInput > 3000) {
  rot[0] += 4.5 * dt; moving = true;
 }
 if (want) {   // the wheel, the keys and the buttons set a target, and the camera glides there
  const gap = Math.log(want / zoom);
  if (Math.abs(gap) < .004) { zoom = want; want = 0; sharpen(); laterDetail(350); }
  else zoom *= Math.exp(gap * (1 - Math.exp(-dt * 7)));
  moving = true;
 }
 if (skyOn) {
  if (spin && zoom < 1.6 && (Q !== ONE || zoom < .97)) { Space.step(dt); moving = true; }   // the planets move, unless paused
  const to = Math.max(.6 * night, Space.smooth(.9, .2, zoom));   // the nebula stays faint in the opening view and warms up a little beyond it
  if (Math.abs(to - glow) > .004) { glow += (to - glow) * (reduce ? 1 : 1 - Math.exp(-dt * 2)); moving = true; }
 }
 if (Math.abs(rot[0]) > 3600) rot[0] %= 360;
 if (moving || dirty) {   // while the globe moves, the flat look draws quick outlines, then settles on the fine ones
  const quick = moving || drag;
  dirty = soon = false;
  aim(); if (skyOn) drawSky();
  draw(now, true, quick);
  if (soon) dirty = true;
  if (quick) settle = true;
  if (skyOn && skyKey && dt) {   // a slow graphics card gets a coarser sky before it gets a jerky one
   pace += (dt - pace) * .06;
   if (pace > .034 && skyPx > .8) { skyPx *= .8; pace = .016; }
  }
 } else {
  if (skyAgain) drawSky();
  if (settle && !drag) { draw(now, true, false); settle = false; }
  else if (sel && !reduce) draw(now, false);   // only the pulse moves
 }
}
function flyTo(lon, lat, z, day) {   // `day` also brings the camera round to the lit side
 const to0 = -lon, to1 = clampLat(-lat, day ? 75 : 88), dl = ((to0 - rot[0]) % 360 + 540) % 360 - 180, z1 = z == null ? zoom : keepZ(z);
 vel = null; want = 0;
 if (reduce) { rot[0] += dl; rot[1] = to1; zoom = z1; if (day) Q = ONE; fly = null; dirty = true; return; }
 fly = {t0: performance.now(), ms: Math.max(1000, 420 * Math.abs(Math.log(z1 / zoom))), r0: rot[0], dl, p0: rot[1], dp: to1 - rot[1], z0: zoom, z1, q: Q, day};
}
// How far in and out the camera goes: out until every orbit fits, or no further than the whole globe without space.js
const keepZ = z => Math.max(skyOn ? Space.D1 / 620 : 1, Math.min(maxZ, z));
function setZoom(z) { zoom = keepZ(z); fly = null; want = 0; dirty = true; sharpen(); laterDetail(350); }
function glide(z) { if (reduce) setZoom(z); else { want = keepZ(z); fly = null; } }
function step(up) {   // the zoom buttons: small steps near the globe with a stop at the whole globe, long strides far out
 const z = want || zoom;
 glide(up ? z < .99 ? Math.min(1, z * 2.6) : z * 1.7 : z > 1.01 ? Math.max(1, z / 1.7) : z / (z > .6 ? 1.9 : 2.6)); input();
}

// ---------- pointer, wheel and keys ----------
const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const hits = (px, py) => screen.map(p => [Math.hypot(p.x - px, p.y - py), p]).filter(([d, p]) => d <= p.s.r + (p.s.reg ? 4 : 7)).sort((a, b) => a[0] - b[0]).map(([, p]) => p.s);
function metric(s) {
 if (by === 'state') {
  const st = s.state === 'active' ? tr('active when sampled') : s.state === 'mixed' ? tr('mixed, active and inactive') : s.state === 'inactive' ? tr('inactive when sampled') : tr('status not stated');
  return s.first_waste ? tr('{st}, first waste {t} earlier', {st, t: yearsTxt(s.first_waste)}) : st;
 }
 const k = s.key[by];
 return k ? `${P[by][0]} ${fmt(k.med)}${P[by][1] ? ' ' + P[by][1] : ''}${k.flagged_only ? ' ' + tr('(flagged)') : ''}` : tr('{p} not reported', {p: P[by][0]});
}
function hover(e) {
 const [px, py] = local(e), h = hits(px, py)[0] || null, tip = $('#gtip');
 if (h !== hov) { hov = h; dirty = true; }
 cv.style.cursor = e.shiftKey ? 'move' : h ? 'pointer' : '';
 if (!h) { tip.hidden = true; return; }
 const p = screen.find(q => q.s === h);
 tip.innerHTML = `<b>${esc(h.name)}</b><br>${esc(CTY[h.country].name)} · ${esc(metric(h))}`;
 tip.hidden = false;
 const tw = tip.offsetWidth, th = tip.offsetHeight;
 let x = p.x + h.r + 10;
 if (x + tw > W - 6) x = p.x - h.r - 10 - tw;
 tip.style.left = Math.max(6, x) + 'px';
 tip.style.top = Math.max(6, Math.min(H - th - 6, p.y - th / 2)) + 'px';
}
let sayTimer = 0;
function say(t) {
 const el = $('#gsay');
 clearTimeout(sayTimer);
 if (!t) { el.hidden = true; return; }
 el.textContent = t; el.hidden = false;
 sayTimer = setTimeout(() => { el.hidden = true; }, 1600);
}
const ptrs = new Map();
let moved = 0, last = null, pinch = null, held = false, heldTo = -1e4;   // held: the right button is down
function bindGlobe() {
 const slew = () => Math.max(57.2958 / R0, .28) / Math.max(1, zoom);   // degrees of swing for each pixel
 cv.addEventListener('pointerdown', e => {
  const mouse = e.pointerType === 'mouse', right = mouse && (e.button === 2 || (e.button === 0 && e.ctrlKey));   // Ctrl and click is a right click on a Mac
  // Shift and drag is the way that works everywhere: some browsers keep a right drag for gestures of their own, and a page cannot stop them
  if (mouse && e.button !== 0 && !right) return;
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  input(); fly = null; vel = null; say(''); $('#gtip').hidden = true;
  if (ptrs.size === 1) { drag = true; held = right; swing = right || e.shiftKey; if (swing) cv.style.cursor = 'move'; moved = 0; last = [e.clientX, e.clientY, performance.now()]; }
  else if (ptrs.size === 2) { drag = swing = false; const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: zoom, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2}; }
 });
 cv.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) {   // two fingers: apart to zoom, together to swing around
   const [a, b] = [...ptrs.values()], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, k = slew();
   setZoom(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d); orbit((x - pinch.x) * k, (y - pinch.y) * k);
   pinch.x = x; pinch.y = y; input(); return;
  }
  if (drag && e.pointerType === 'mouse' && !e.buttons) up(e);   // the browser kept the release to itself: let go here too
  if (drag) {
   swing ||= e.shiftKey;
   const now = performance.now(), dx = e.clientX - last[0], dy = e.clientY - last[1], k = swing ? slew() : 57.2958 / (R0 * zoom);
   moved += Math.abs(dx) + Math.abs(dy);
   if (moved > 4) {
    const dt = Math.max(8, now - last[2]) / 1000, top = swing ? 110 : 300, lim = v => Math.max(-top, Math.min(top, v));
    if (swing) { orbit(dx * k, dy * k); vel = [lim(dx * k / dt), lim(dy * k / dt)]; vel.swing = true; }
    else { rot[0] += dx * k; rot[1] = clampLat(rot[1] - dy * k, Math.max(75, Math.abs(rot[1]))); vel = [lim(dx * k / dt), lim(-dy * k / dt)]; }
    dirty = true; $('#gtip').hidden = true;
   }
   last = [e.clientX, e.clientY, now]; input(); return;
  }
  hover(e);
 });
 const up = e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (!drag) return;
  if (held) heldTo = performance.now();
  const swung = swing;
  drag = swing = false; cv.style.cursor = ''; input();
  if (moved <= 4) { vel = null; if (swung) say(skyOn ? tr('Hold Shift and drag to swing around') : ''); else tap(e); } else if (reduce || performance.now() - last[2] > 90) vel = null;
  laterDetail();
 };
 cv.addEventListener('pointerup', up);
 cv.addEventListener('mousedown', e => { if (e.shiftKey) e.preventDefault(); });   // or Shift would select the text beside the globe
 cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; drag = swing = false; vel = null; });
 cv.addEventListener('pointerleave', () => { if (!drag && hov) { hov = null; dirty = true; } $('#gtip').hidden = true; });
 // no browser menu on the globe, nor where a right drag happens to end (Windows opens it on release)
 document.addEventListener('contextmenu', e => { if (e.target === cv || (drag && held) || performance.now() - heldTo < 250) e.preventDefault(); }, true);
 cv.addEventListener('wheel', e => {
  if (!(e.ctrlKey || e.metaKey || drag)) { say(tr('Hold Ctrl (or ⌘) and scroll to zoom')); return; }
  const z = want || zoom;
  e.preventDefault(); glide(z * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 30 : 1) * (z < 1 ? .004 : .0025))); input();
 }, {passive: false});
 cv.addEventListener('keydown', e => {
  const st = 10 / zoom, way = {ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key], z = want || zoom;
  if (way) { if (e.shiftKey) { const k = 10 / Math.max(1, zoom); orbit(way[0] * k, way[1] * k); } else { rot[0] += way[0] * st; rot[1] = clampLat(rot[1] - way[1] * st, Math.max(75, Math.abs(rot[1]))); } }
  else if (e.key === '+' || e.key === '=') glide(z * 1.4);
  else if (e.key === '-' || e.key === '_') glide(z / 1.4);
  else if (e.key === 'Escape') pick(null);
  else return;
  e.preventDefault(); fly = null; vel = null; input(); dirty = true; laterDetail(400);
 });
 $('#zin').addEventListener('click', () => step(true));
 $('#zout').addEventListener('click', () => step(false));
 $('#home').addEventListener('click', () => { pick(null); flyTo(-HOME[0], -HOME[1], 1, true); input(); });
 $('#spin').addEventListener('click', () => { spin = !spin; spinIcon(); input(); });
}
function spinIcon() {
 const i = $('#spinico'), b = $('#spin'), t = spin ? tr('Pause turning') : tr('Start turning');
 i.setAttribute('d', spin ? 'M5 3v12M13 3v12' : 'M5 3l10 6-10 6z');
 i.setAttribute('fill', spin ? 'none' : 'currentColor');
 b.setAttribute('aria-label', t); b.title = t;
}
function tap(e) {
 const [px, py] = local(e), h = hits(px, py);
 if (h.length === 1) pick(h[0], {from: 'globe'});
 else if (h.length > 1) chooser(h);
}

// ---------- side panel ----------
function chip(s) {
 const c = colourOf(s);
 return `<button type="button" class="chip" data-id="${esc(s.id)}"><i class="sw${c ? '' : ' none'}" style="${c ? 'background:' + c : ''}"></i>${esc(short(s.name))}</button>`;
}
function chipDots() {
 for (const b of document.querySelectorAll('.chip[data-id]')) {
  const c = colourOf(byId(b.dataset.id)), i = b.querySelector('i');
  i.className = 'sw' + (c ? '' : ' none'); i.style.background = c || '';
 }
}
function panelHome() {
 const groups = {};
 for (const s of S) { const c = CTY[s.country]; ((groups[c.continent] ||= {})[c.name] ||= []).push(s); }
 let h = `<h2 class="ph" tabindex="-1">${tr('Select a landfill')}</h2><p class="pp">${tr('Select a dot on the globe, search, or choose from the lists below.')}</p><input class="find" id="find" type="search" placeholder="${esc(tr('Search by name, place or country'))}" aria-label="${esc(tr('Search landfills'))}" autocomplete="off"><div id="found" hidden></div><div id="lists">`;
 if (REG) for (const [k, x] of Object.entries(REG.programs)) {
  const L = RG.filter(r => r.program === k);
  h += `<details class="rgl"><summary>${esc(x.region === 'location withheld by the program' ? tr('Canada, federal program') : tr(x.region))} <span>${trn(L.length, '{n} landfill', '{n} landfills')}, ${esc(tr(x.owner.replace(/^Province of British Columbia, /, '')))}</span></summary><div>${L.map(chip).join('')}</div></details>`;
 }
 h += `<details class="rgl"${innerWidth < 900 ? '' : ' open'}><summary>${tr('Papers and reports')} <span>${tr('{n} landfills in {c} countries and territories', {n: nf(S.length), c: new Set(S.map(s => s.country)).size})}</span></summary>`;
 for (const cont of CONTINENTS) if (groups[cont]) for (const name of Object.keys(groups[cont]).sort(byName)) h += `<div class="grp"><p>${esc(name)}</p>${groups[cont][name].map(chip).join('')}</div>`;
 $('#panel').innerHTML = h + '</details></div>'; $('#panel').scrollTop = 0;
}
const plain = t => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function find(q) {
 const w = plain(q).split(/\s+/).filter(Boolean), on = w.length > 0;
 $('#lists').hidden = on; $('#found').hidden = !on;
 if (!on) return;
 const hit = all().filter(s => { const t = plain(`${s.name} ${s.region} ${CTY[s.country].name} ${CTY[s.country].en} ${s.id}`); return w.every(x => t.includes(x)); });
 $('#found').innerHTML = `<p class="pp">${hit.length ? trn(hit.length, '{n} landfill', '{n} landfills') + (hit.length > 60 ? tr(', first 60 shown') : '') : tr('No matching landfill found.')}</p>${hit.slice(0, 60).map(chip).join('')}`;
}
function panelReg(s) {
 const x = REG.programs[s.program], num = (v, b) => (b ? '<' : '') + fmt(v);
 const rows = Object.keys(RP).filter(p => s.v[p]).map(p => { const [n, nb, , q1, md, q3, , below] = s.v[p]; return `<tr><th scope="row">${esc(RP[p])}</th><td class="num">${esc(num(md, below))}</td><td class="num">${n > 2 && !below ? esc(tr('{a} to {b}', {a: fmt(q1), b: fmt(q3)})) : ''}</td><td class="num">${n}${nb ? `<span class="u"> (${tr('{n} below', {n: nf(nb)})})</span>` : ''}</td><td class="u">${esc(p === 'ph' ? '' : REG.params[p][1].replace('uS', 'µS').replace('ug', 'µg'))}</td></tr>`; }).join('');
 $('#panel').innerHTML = `<div class="sd">
  <button class="back" type="button" data-act="all">${tr('All landfills')}</button>
  <h2 tabindex="-1">${esc(s.name)}</h2>
  <p class="where">${esc(s.region)} · ${tr('government monitoring')}</p>
  <dl class="facts">
   <dt>${tr('Waste received')}</dt><dd>${esc(cap(trList(s.waste)))}</dd>
   <dt>${tr('Status')}</dt><dd>${esc(STATUS[s.state] || tr('Not recorded'))}</dd>
   <dt>${tr('First waste')}</dt><dd>${esc(s.opened ? `${s.opened}, ${before(s.first_waste)}` : tr('Not recorded'))}</dd>
   <dt>${tr('Last waste')}</dt><dd>${esc(s.state === 'active' ? tr('Receiving waste when sampled') + (s.closed ? tr('; ended {y}', {y: s.closed}) : '') : s.state === 'mixed' ? tr('{y} for an older part; another licence is on file for the site, and more recent waste may contribute to the leachate', {y: s.closed}) : s.state === 'inactive' ? `${s.closed}, ${before(s.last_waste)}` : tr('Not recorded'))}</dd>
   <dt>${tr('Sampled')}</dt><dd>${esc(s.first === s.last ? s.first : tr('{a} to {b}', {a: s.first, b: s.last}))}</dd>
   <dt>${tr('Data')}</dt><dd>${trn(s.values, '{n} result', '{n} results')}, ${trn(s.samples, '{n} day', '{n} days')}, ${trn(s.points, '{n} raw leachate point', '{n} raw leachate points')}</dd>
  </dl>
  ${rows ? `<table class="vt"><caption>${tr('Raw leachate, all recorded results')}</caption><thead><tr><th>${tr('Parameter')}</th><th class="num">${tr('Median')}</th><th class="num">${tr('25th to 75th')}</th><th class="num">n</th><th>${tr('Unit')}</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="pp">${tr('This landfill was sampled for trace organics only; see the explorer.')}</p>`}
  <a class="go" href="explore.html#reg-${esc(s.id.toLowerCase())}">${tr('View all parameters')}</a> <a class="go" href="compare.html#site=${esc(s.id)}">${tr('Compare')}</a>
  <p class="srcl">${tr('Source:')} <a href="${esc(x.url)}">${esc(tr(x.name))}</a>, ${esc(tr(x.owner))}. ${esc(tr(x.licence))}.</p>
  <p class="fine">${tr('Laboratory results as reported to the regulator. LixiviATLAS applies unit and range checks only. A median below the detection limit is shown as less than that limit.')}${s.lat == null ? ' ' + tr('The program withholds the location.') : ''}</p>
 </div>`;
 $('#panel').scrollTop = 0;
}
function panelSite(s) {
 const c = CTY[s.country];
 const op = s.opened && s.closed ? tr('{a} to {b}', {a: s.opened, b: s.closed}) : s.opened ? tr('since {y}', {y: s.opened}) : s.closed ? tr('until {y}', {y: s.closed}) : tr('not reported');
 const dates = !s.first ? tr('not reported') : s.first === s.last ? s.first : tr('{a} to {b}', {a: s.first, b: s.last});
 const rows = Object.keys(P).filter(p => s.key[p]).map(p => {
  const k = s.key[p], [lab, unit] = P[p];
  const note = k.flagged_only ? ` <span class="fl" title="${esc(tr('Every value for this parameter failed a plausibility check'))}">${tr('flagged')}</span>` : k.left_out ? ` <span class="fl" title="${esc(tr('Values that failed a plausibility check are excluded from the typical value'))}">${tr('{n} flagged, excluded', {n: nf(k.left_out)})}</span>` : '';
  return `<tr><th scope="row">${esc(lab)}${note}</th><td class="num">${esc(fmt(k.med))}</td><td class="num">${k.lo !== k.hi ? esc(tr('{a} to {b}', {a: fmt(k.lo), b: fmt(k.hi)})) : ''}</td><td class="u">${esc(unit)}</td></tr>`;
 }).join('');
 const srcs = s.sources.map(id => D.sources[id]).filter(Boolean).map(x => `<a href="${esc(x.doi ? 'https://doi.org/' + x.doi : x.url)}">${esc(x.short)}</a>`).join('; ');
 $('#panel').innerHTML = `<div class="sd">
  <button class="back" type="button" data-act="all">${tr('All landfills')}</button>
  <h2 tabindex="-1">${esc(s.name)}</h2>
  <p class="where">${esc([s.region, c.name].filter(Boolean).join(', '))} · ${esc(s.id)}</p>
  <dl class="facts">
   <dt>${tr('Type')}</dt><dd>${esc(cap(tr(s.type)))}</dd>
   <dt>${tr('Status')}</dt><dd>${esc(STATUS[s.state] || tr('Not stated'))}</dd>
   <dt>${tr('Operated')}</dt><dd>${esc(cap(op))}</dd>
   <dt>${tr('First waste')}</dt><dd>${esc(cap(firstTxt(s)))}</dd>
   <dt>${tr('Last waste')}</dt><dd>${esc(cap(lastTxt(s)))}</dd>
   <dt>${tr('Sampled')}</dt><dd>${esc(dates)}</dd>
${s.operation ? `   <dt>${tr('Leachate handling')}</dt><dd>${esc(tr(s.operation))}</dd>\n` : ''}${s.tier_c ? `   <dt>${tr('Tier C')}</dt><dd>${tr('Not raw leachate (for example groundwater affected by leachate), or insufficient information about the sample. Shown here, but excluded from the medians and the compare page.')}</dd>\n` : ''}   <dt>${tr('Data')}</dt><dd>${trn(s.samples, '{n} sample', '{n} samples')}, ${trn(s.values, '{n} value', '{n} values')}${s.flagged ? `, <span class="fl">${tr('{n} flagged', {n: nf(s.flagged)})}</span>` : ''}</dd>
  </dl>
  ${rows ? `<table class="vt"><caption>${s.samples > 1 ? tr('Typical values across {n} samples', {n: nf(s.samples)}) : tr('Typical values')}</caption><thead><tr><th>${tr('Parameter')}</th><th class="num">${tr('Typical')}</th><th class="num">${tr('Reported range')}</th><th>${tr('Unit')}</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="pp">${tr('None of the headline parameters is reported for this site.')}</p>`}
  <p class="srcl">${tr('Source:')} ${srcs}</p>
  <a class="go" href="explore.html#${esc(s.id.toLowerCase())}">${tr('See all {n} values and source tables', {n: nf(s.values)})}</a>${s.tier_c || !Object.values(s.key).some(k => !k.flagged_only) ? '' : ` <a class="go" href="compare.html#site=${esc(s.id)}">${tr('Compare')}</a>`}
  <p class="fine">${tr('The typical value is the median of the central values reported for the samples (median, mean or single value). Flagged values are excluded unless all values are flagged. The range covers the lowest to the highest value used.')} ${tr('Map position: {x}.', {x: esc(s.coord === 'area' && !s.region ? tr('not known, the source gives only the country') : PREC[s.coord] || tr('approximate'))})}</p>
 </div>`;
 $('#panel').scrollTop = 0;
}
function chooser(list) {
 sel = null; hov = null; $('#gtip').hidden = true;
 $('#agrid').classList.add('picked');
 const lon = list.reduce((a, s) => a + s.lon, 0) / list.length, lat = list.reduce((a, s) => a + s.lat, 0) / list.length;
 flyTo(lon, lat, Math.max(zoom * 2, list.length > 8 ? 6 : 3.5), true);
 $('#panel').innerHTML = `<button class="back" type="button" data-act="all">${tr('All landfills')}</button><h2 class="ph" tabindex="-1" style="margin-top:4px">${tr('{n} landfills here', {n: cap(nw(list.length))})}</h2><p class="pp">${tr('These landfills are close together at this zoom level. Select one, or zoom in.')}</p>${list.map(chip).join('')}`;
 $('#panel').scrollTop = 0;
 if (innerWidth < 900) $('#panel').scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'});
 setHash('');
 dirty = true;
}
function setHash(h) {
 const cur = location.hash.slice(1);
 try {
  if (h) { if (cur !== h) location.replace('#' + h); }
  else if (byId(cur)) location.replace('#');
 } catch (e) { /* some frames refuse; the selection still works */ }
}
function pick(s, {from = ''} = {}) {
 sel = s || null; hov = null; $('#gtip').hidden = true; dirty = true;
 if (!sel) { const was = $('#agrid').classList.contains('picked'); $('#agrid').classList.remove('picked'); panelHome(); setHash(''); if (was && innerWidth >= 900) $('#panel').scrollIntoView({block: 'nearest'}); if (zoom > 1.01) flyTo(-rot[0], -rot[1], 1); return; }
 $('#agrid').classList.add('picked');
 if (sel.lat != null) flyTo(sel.lon, sel.lat, Math.max(zoom, sel.reg ? (sel.country === 'GB' ? 6 : 3) : 1.5), true);
 (sel.reg ? panelReg : panelSite)(sel); setHash(sel.id.toLowerCase());
 if (innerWidth >= 900 && $('.atlas').getBoundingClientRect().top < 0) $('.atlas').scrollIntoView({block: 'start'});   // the panel is now at the top of the band
 if (from === 'globe' && innerWidth < 900) $('#panel').scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'});
 else if (from !== 'globe' && from !== 'hash') { const h2 = $('#panel h2'); if (h2) h2.focus({preventScroll: true}); }
}
function fromHash() {
 const s = byId(location.hash.slice(1));
 if (s && s !== sel) pick(s, {from: 'hash'});
}

// ---------- sections below the globe ----------
async function copyText(text, label, note) {
 const box = $('#copybox');
 try { await navigator.clipboard.writeText(text); note.textContent = tr('{x} copied to the clipboard.', {x: label}); box.hidden = true; }
 catch (e) { box.value = text; box.hidden = false; box.focus(); box.select(); note.textContent = tr('Copying was blocked here, so the text is in the box below the tables: select it all and copy it.'); }
}
// The mean and the median landfill, in the order that treatment plant decision makers ranked what matters when they
// accept leachate (D'Aoust et al. 2026, https://engrxiv.org/preprint/view/9033, Table 2). The numbers come worked out
// from scripts/build_site_data.py: [landfills, how many below detection, mean, median, is the median below detection].
const RANKED = [
 ['Metals', 'µg/L', [['zn', 'Zinc'], ['cu', 'Copper'], ['ni', 'Nickel'], ['hg', 'Mercury'], ['cd', 'Cadmium'], ['as', 'Arsenic']]],
 ['Nitrogen', 'mg/L as N', [['tkn', 'Total Kjeldahl nitrogen'], ['nh3n', 'Ammonia nitrogen']]],
 ['Organic strength', 'mg/L as O₂', [['bod5', 'BOD5'], ['cod', 'COD']]],
 ['PFAS', 'ng/L', [['pfos', 'PFOS'], ['pfoa', 'PFOA'], ['pfhxa', 'PFHxA'], ['pfbs', 'PFBS'], ['ftca53', '5:3 FTCA']]],
 ['Volatile organics', 'µg/L', [['toluene', 'Toluene'], ['ethylbenzene', 'Ethylbenzene'], ['xylmp', 'm+p-Xylene'], ['benzene', 'Benzene'], ['dcb14', '1,4-Dichlorobenzene'], ['dioxane14', '1,4-Dioxane']]],
 ['Hydrogen sulfide', 'mg/L', [['s2', 'Sulfide']], .001],
 ['pH', 'scale of 0 to 14', [['ph', 'pH']], 1, 14]
];
function synopsis(side) {
 const T = D.typical || {}, FEW = 3;
 $('#syn').innerHTML = RANKED.map(([name, unit, ps, k = 1, top]) => {   // the names go through tr below
  // one scale for the group, the same for every choice of landfills, so that switching shows a real change
  const max = top || Math.max(...ps.flatMap(([p]) => ['all', 'active', 'inactive'].flatMap(s => T[p] && T[p][s] && T[p][s][0] >= FEW ? T[p][s].slice(2, 4) : [0]))) * k;
  const bar = (cls, word, v, below) => `<span><i class="${cls}" style="width:max(3px,calc((100% - 5em)*${(v * k / max).toFixed(4)}))"></i><span class="vh">${word} </span>${below ? '&lt;' : ''}${esc(fmt(v * k))}</span>`;
  return `<section><h3>${esc(tr(name))} <span>${esc(unitTxt(unit))}</span></h3>${ps.map(([p, label]) => {
   const t = T[p] && T[p][side], n = t ? t[0] : 0;
   return `<div class="r"><span>${esc(tr(label))}<small>${n ? trn(n, '{n} landfill', '{n} landfills') : tr('no data')}</small></span><div class="p">${n >= FEW ? bar('md', tr('median'), t[3], t[4]) + bar('mn', tr('mean'), t[2]) : `<span class="o">${n ? tr('Insufficient data for a mean') : tr('Not reported in this group')}</span>`}</div></div>`;
  }).join('')}</section>`;
 }).join('');
}
function sections() {
 const v = 'v' + CFG.version, proto = CFG.stage === 'prototype';
 const nR = RG.length, res = RG.reduce((a, r) => a + r.values, 0), th = thousands;
 $('#k-site').textContent = nf(D.counts.sites + nR); $('#k-cty').textContent = D.countries.length;
 $('#nS').textContent = D.counts.sites; $('#nR').textContent = nR;
 $('#k-src').textContent = D.counts.sources; $('#k-val').textContent = th(D.counts.measurements + res);
 const num = nf, ofP = D.counts.measurements, chk = D.counts.checked || 0;
 $('#streams').insertAdjacentHTML('beforeend', `<tbody><tr><th scope="row">${tr('Papers')}</th><td>${tr('{a} landfills, {b} results', {a: nf(D.counts.sites), b: th(ofP)})}</td><td class="no">${chk ? tr('{n} verified', {n: num(chk)}) : tr('Not yet verified')}</td></tr>${nR ? `<tr><th scope="row">${tr('Government')}</th><td>${tr('{a} landfills, {b} results', {a: nf(nR), b: th(res)})}</td><td>${tr('As issued by agencies')}</td></tr>` : ''}</tbody>`);
 $('#proto').textContent = proto ? tr('Prototype {v}, not for citation', {v}) : tr('{v}, released {d}', {v, d: CFG.released});
 $('#qres').addEventListener('click', e => { const d = $('#resdef'); d.hidden = !d.hidden; e.currentTarget.setAttribute('aria-expanded', !d.hidden); });
 $('#rel').innerHTML = [[tr('Version'), v], [tr('Released'), CFG.released], [tr('Results from papers'), num(ofP)], [tr('Verified by a second person'), num(chk)], [tr('Government results'), num(res)], ['DOI', CFG.zenodo_doi || tr('With the first verified release')]].map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
 $('#tag').textContent = proto ? tr('Prototype {v}', {v}) : v;
 $('#fver').textContent = `${v} · ${CFG.released}`;
 $('#fstage').textContent = proto ? tr('prototype: values not yet verified, please do not cite') : tr('cite the version you use');
 $('#flic').textContent = CFG.license_data;
 synopsis('all');
 $('#synseg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of e.currentTarget.children) x.setAttribute('aria-pressed', x === b); synopsis(b.dataset.s); });
 // coverage
 const cnt = r => r.sites + (r.regs || 0), rows = D.countries.slice().sort((a, b) => cnt(b) - cnt(a) || byName(a.name, b.name)), max = Math.max(...rows.map(cnt));
 const TOP = 10;
 $('#bars').innerHTML = rows.map((r, i) => `<div class="bar"${i >= TOP ? ' hidden' : ''}><span>${esc(r.name)}<span class="c">${esc(tr(r.continent))}</span></span><span class="t" aria-hidden="true"><i style="width:${(100 * cnt(r) / max).toFixed(1)}%"></i></span><span class="n">${trn(cnt(r), '{n} landfill', '{n} landfills')} · ${trn(r.values + (r.results || 0), '{n} result', '{n} results')}</span></div>`).join('');
 const cont = {};
 for (const r of D.countries) { const c = cont[r.continent] ||= [0, 0, 0]; c[0] += r.sites; c[1] += r.regs || 0; c[2]++; }
 const crows = CONTINENTS.map(c => [c, ...(cont[c] || [0, 0, 0])]).sort((a, b) => b[1] + b[2] - a[1] - a[2]), cmax = Math.max(...crows.map(r => r[1] + r[2]));
 $('#conts').innerHTML = crows.map(([c, a, b, k]) => `<div class="bar"><span>${esc(tr(c))}<span class="c">${trn(k, '{n} country', '{n} countries or territories')}</span></span><span class="t2" aria-hidden="true">${a ? `<i class="md" style="width:${(98 * a / cmax).toFixed(1)}%"></i>` : ''}${b ? `<i class="mn" style="width:${(98 * b / cmax).toFixed(1)}%"></i>` : ''}</span><span class="n">${trn(a + b, '{n} landfill', '{n} landfills')}${b ? tr(', {n} from government', {n: nf(b)}) : ''}</span></div>`).join('');
 $('#morebars').hidden = rows.length <= TOP; $('#morebars').textContent = tr('Show all {n} countries', {n: rows.length});
 $('#morebars').addEventListener('click', e => { for (const b of document.querySelectorAll('#bars .bar')) b.hidden = false; e.target.hidden = true; });
 const have = new Set(D.countries.map(c => c.continent)), miss = CONTINENTS.filter(c => !have.has(c));
 const nC = D.countries.length;
 $('#covh').textContent = miss.length ? tr('Data coverage: {n} countries and territories, none in {list}', {n: nC, list: listed(miss.map(c => tr(c)))}) : tr('Data coverage: {n} countries and territories on all inhabited continents', {n: nC});
 $('#covp').textContent = (nR ? tr('Landfills from {n} papers and reports and the open government monitoring records of British Columbia, Canada and England.', {n: D.counts.sources}) : tr('Landfills from {n} papers and reports.', {n: D.counts.sources})) + ' ' + tr('Countries with few or no landfills are priorities for further searches.');
 // data and citation
 $('#dlrows').innerHTML = TABLES.map(([t, what]) => `<tr><td><code>${t}.csv</code></td><td class="num">${(D.counts[t] ?? 0).toLocaleString(LOC)}</td><td class="hold">${esc(what)}</td><td class="act">${inPreview ? '' : `<a class="btn" href="${ROOT}data/${t}.csv" download>${tr('Download')}</a>`}<button class="btn" type="button" data-copy="data/${t}.csv">${tr('Copy')}</button></td></tr>`).join('');
 if (REG) $('#dlrows').insertAdjacentHTML('beforeend', RTABLES.map(([f, what, n]) => `<tr><td><code>${esc(f.replace('regulators/', '')).replace(/_/g, '_<wbr>')}</code></td><td class="num">${n ? esc(n()) : ''}</td><td class="hold">${esc(what)}</td><td class="act">${inPreview ? (f.endsWith('.gz') ? `<span class="small mute">${tr('in the repository')}</span>` : '') : `<a class="btn" href="${ROOT}data/${f}" download>${tr('Download')}</a>`}${f.endsWith('.gz') ? '' : `<button class="btn" type="button" data-copy="data/${f}">${tr('Copy')}</button>`}</td></tr>`).join(''));
 if (inPreview) $('#dlnote').textContent = tr('Downloads are off in this preview, so copy a table instead. On the published site each table downloads directly.');
 const LIC = {a: `<a href="https://creativecommons.org/licenses/by/4.0/">${esc(CFG.license_data)}</a>`, b: esc(CFG.license_code)};
 $('#lic').innerHTML = (proto ? tr('Data under {a} (proposed for the first release), code under {b}.', LIC) : tr('Data under {a}, code under {b}.', LIC)) + ' ' + tr('Papers are linked by DOI and are not hosted here.');
 const year = String(CFG.released || D.generated).slice(0, 4), where = CFG.zenodo_doi ? 'https://doi.org/' + CFG.zenodo_doi : CFG.site_url || CFG.repo_url || '';
 const cite = `${CFG.lead} and contributors (${year}). ${CFG.name}: an open atlas of landfill leachate quality, version ${CFG.version} [Data set].${where ? ' ' + where : ''}`;
 $('#cite').textContent = cite;
 $('#citenote').textContent = proto ? tr('Prototype values are from a single, unverified extraction. Please cite the first verified release, which will have a DOI, once it is available.') : tr('Cite the version you used; each release has its own DOI.');
 $('#copycite').addEventListener('click', () => copyText(cite, tr('Citation'), $('#citenote')));
 $('#dlrows').addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  try { const r = await fetch(ROOT + b.dataset.copy); if (!r.ok) throw new Error(r.status); await copyText(await r.text(), b.dataset.copy.replace('data/', ''), $('#dlnote')); }
  catch (err) { $('#dlnote').textContent = tr('Could not read {x} here.', {x: b.dataset.copy}); }
 });
 // contribute and team
 $('#contrib').innerHTML = CFG.repo_url ? `<a class="btn" href="${esc(CFG.repo_url)}/issues/new/choose">${tr('Submit a study or report an error on GitHub')}</a>` : tr('Submissions open on GitHub when the repository goes public.');
 $('#team').innerHTML = tr('Led by {x}. Collaborators welcome.', {x: `${esc(CFG.lead)}${CFG.lead_post ? ', ' + esc(CFG.lead_post) : ''}, ${esc(CFG.lead_affiliation)}${CFG.lead_orcid ? ` (<a href="https://orcid.org/${esc(CFG.lead_orcid)}">ORCID ${esc(CFG.lead_orcid)}</a>)` : ''}`});
 if (CFG.plan_url) { $('#plan').innerHTML = `<a href="${esc(CFG.plan_url)}">${tr('Project plan')}</a> ${tr('(private to the project team)')}`; $('#plan').hidden = false; }
}

// ---------- start ----------
function start(topo) {
 for (const c of D.countries) { c.en = c.name; c.name = countryTxt(c); CTY[c.code] = c; }
 S = D.sites.map(s => Object.assign({}, s, {r: Math.max(4.5, Math.min(10, 3.8 + Math.sqrt(s.values) * .36))}));
 if (REG) RG = REG.landfills.map(f => {
  const span = y => y == null ? null : {min: y, max: y, gt: false};
  return Object.assign({}, f, {reg: true, region: f.program === 'EA' ? tr('England, agency area {x}', {x: f.place}) : tr(f.place), values: f.results, samples: f.days, coord: 'paper', r: 2.5 + Math.min(1.5, Math.log10(f.results) * .3),
   first_waste: span(f.fy), last_waste: span(f.ly),
   key: Object.fromEntries(Object.entries(f.v).filter(([, x]) => !x[7]).map(([p, x]) => [p, {med: x[4], lo: x[3], hi: x[5], n: x[0]}]))});
 });
 for (const s of all()) BYID[s.id.toUpperCase()] = s;
 sections();
 $('#colorby').innerHTML = BY.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
 $('#colorby').addEventListener('change', e => setBy(e.target.value));
 $('#panel').addEventListener('click', e => {
  const b = e.target.closest('[data-id],[data-act]');
  if (!b) return;
  if (b.dataset.act === 'all') pick(null); else pick(byId(b.dataset.id));
 });
 $('#panel').addEventListener('input', e => { if (e.target.id === 'find') find(e.target.value); });
 for (const [id, set] of [['#layS', v => { showS = v; }], ['#layR', v => { showR = v; }]]) { const b = $(id); if (b) b.addEventListener('change', () => { set(b.checked); hov = null; legend(); dirty = true; }); }
 if (!REG) $('.lay').hidden = true;
 setBy('state'); panelHome(); spinIcon();
 addEventListener('claude:export', e => e.detail.setRows('#panel', all().map(s => ({Site: s.name, ID: s.id, Country: CTY[s.country].name, 'First waste': firstTxt(s), 'Last waste': lastTxt(s), Samples: s.samples, Values: s.values, 'COD typical (mg/L)': s.key.cod ? fmt(s.key.cod.med) : '', 'Ammonia N typical (mg/L)': s.key.nh3n ? fmt(s.key.nh3n.med) : '', Source: s.reg ? REG.programs[s.program].name : s.sources.map(id => (D.sources[id] || {}).short).join('; ')}))));
 if (!window.d3 || !window.topojson) throw new Error('map libraries did not load');
 ({land, dataLand, borders} = outlines(topo));
 proj = d3.geoOrthographic().clipAngle(90).precision(.4); bpath = d3.geoPath(proj, bctx); grat = d3.geoGraticule10();
 try { glInit(); } catch (e) { gl = null; }
 try { skyOn = !!gl && Space.init(kv); } catch (e) { skyOn = false; }
 kv.hidden = !skyOn;
 kv.addEventListener('webglcontextlost', () => { dirty = true; skyKey = ''; });
 size();
 setLook('marble');
 try { localStorage.removeItem('lixiviatlas.look'); } catch (e) { /* the look menu is gone, and so is its saved choice */ }
 // Three quick clicks on the drop in the logo switch the hidden look on or off; Esc or the button leaves it.
 // It is never remembered, so a reload always brings back the plain globe.
 const drop = $('.brand img'), swap = () => { setLook(look === 'augmented' ? 'marble' : 'augmented'); if (look === 'augmented') say(tr('Augmented mode on')); input(); };
 let clicks = [];
 $('.brand').addEventListener('click', e => {
  if (e.target !== drop || e.ctrlKey || e.metaKey || e.shiftKey) return;   // the name beside it is still a normal link
  e.preventDefault(); scrollTo(0, 0);
  const t = performance.now(); clicks = clicks.filter(c => t - c < 1200).concat(t);
  if (clicks.length > 2) { clicks = []; swap(); }
 });
 $('#augx').addEventListener('click', swap);
 addEventListener('keydown', e => { if (e.key === 'Escape' && look === 'augmented') swap(); });
 const so = new ResizeObserver(stars); so.observe($('.atlas'));
 const ro = new ResizeObserver(size); ro.observe($('#stage'));
 const io = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }); io.observe($('#stage'));
 bindGlobe();
 $('#gload').hidden = true;
 addEventListener('hashchange', fromHash);
 fromHash();
 requestAnimationFrame(frame);
}
const getJSON = u => fetch(ROOT + u, {cache: u.includes('vendor') ? 'default' : 'no-cache'}).then(r => { if (!r.ok) throw new Error(u + ' answered ' + r.status); return r.json(); });
Promise.all([getJSON('atlas.json').catch(() => ({})), getJSON('assets/data/sites.json'), getJSON('assets/vendor/countries-110m.json'), getJSON('assets/data/regulators.json').catch(() => null)])
 .then(([cfg, data, topo, reg]) => {
  REG = reg;
  CFG = Object.assign({name: 'LixiviATLAS', version: data.version, released: data.generated, stage: 'prototype', license_data: 'CC BY 4.0', license_code: 'MIT', lead: "Patrick D'Aoust", lead_affiliation: 'Polytechnique Montréal'}, cfg);
  D = data;
  try { start(topo); } catch (e) { $('#gload').textContent = tr('The globe could not be loaded ({e}). The site list remains available.', {e: e.message}); }
 })
 .catch(e => { $('#gload').textContent = tr('The data could not load ({e}).', {e: e.message}); });
}
