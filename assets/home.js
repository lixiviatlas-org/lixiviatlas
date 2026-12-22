/* LixiviATLAS home page: the globe, the site panel and the sections below it.
   Loads atlas.json (release details), assets/data/sites.json and assets/data/regulators.json (both made
   by scripts/build_site_data.py)
   and assets/vendor/countries-110m.json (Natural Earth country outlines). Once people zoom in it also
   loads assets/vendor/countries-50m.json (finer outlines) and assets/tiles/ (sharper Earth images,
   cut by scripts/make_tiles.py). */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = v => v == null ? '' : (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : (+v.toPrecision(3)).toLocaleString('en-US', {maximumFractionDigits: 6}));
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const nw = n => WORDS[n] || n.toLocaleString('en-US');
const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const short = n => String(n).replace(/\s*\(.*\)$/, '');
const inPreview = !!window.claude;   // claude.ai previews block downloads, so only the copy buttons show there

// The globe looks the same in both themes. The amber ramp runs dim to bright and was validated
// as an ordinal scale against both land colours (lightest-on-land contrast above 2:1).
const RAMP = ['#d9822a', '#f7b34b', '#ffe7a3'];
const G = {ocean: '#103459', land: '#2a4561', landData: '#36597d', border: 'rgba(255,255,255,.17)', grat: 'rgba(255,255,255,.07)', rim: 'rgba(150,200,255,.5)', none: '#c9d6e3', edge: '#071526'};
// Was fresh waste still going in when the leachate was sampled? Years since opening cannot say, so the map leads with this.
const STATE = {receiving: [RAMP[2], 'Still taking waste'], both: [RAMP[1], 'Part closed, or sampled before and after closing'], closed: [RAMP[0], 'Closed']};
const P = {ph: ['pH', '', true], cod: ['COD', 'mg/L as O₂'], bod5: ['BOD5', 'mg/L as O₂'], nh3n: ['Ammonia nitrogen', 'mg/L as N'], cl: ['Chloride', 'mg/L'], ec: ['Conductivity', 'µS/cm'], alk: ['Total alkalinity', 'mg/L as CaCO₃']};
const BY = [['state', 'Still taking waste?'], ['cod', 'COD'], ['bod5', 'BOD5'], ['nh3n', 'Ammonia nitrogen'], ['cl', 'Chloride'], ['ph', 'pH']];
const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];
// Regulator landfills list every parameter they have in the panel; papers list the headline ones in P
const RP = {ph: 'pH', cod: 'COD', bod5: 'BOD5', toc: 'TOC', nh3n: 'Ammonia nitrogen', tkn: 'TKN', noxn: 'Nitrate plus nitrite', cl: 'Chloride', so4: 'Sulfate', alk: 'Alkalinity', ec: 'Conductivity', tds: 'TDS', tss: 'TSS', na: 'Sodium', k: 'Potassium', ca: 'Calcium', mg: 'Magnesium', fe: 'Iron', mn: 'Manganese', b: 'Boron', as: 'Arsenic', cd: 'Cadmium', cr: 'Chromium', cu: 'Copper', hg: 'Mercury', ni: 'Nickel', pb: 'Lead', zn: 'Zinc', mecoprop: 'Mecoprop'};
const PREC = {withheld: 'withheld by the source', paper: 'from the paper', locality: 'approximate (town or city)', area: 'approximate (district or region)'};
const TABLES = [['sources', 'Papers and reports, with DOI and citation'], ['sites', 'Landfills and dumpsites, with ISO codes and map positions'], ['samples', 'Sampling events, dates, and years since the first and last waste'], ['measurements', 'Every reported value, as printed and standardized'], ['parameters', 'Every parameter, with the one unit it is kept in'], ['screening_log', 'Every paper screened, with the decision and the reason']];
const RTABLES = [['regulators/landfills.csv', 'Regulator landfills, with waste, dates and position', () => RG.length.toLocaleString('en-US')], ['regulators/status.csv', 'Opening and closing dates looked up by hand'], ['regulators/summary.csv', 'Percentiles for each landfill and parameter'], ['regulators/points.csv', 'Every sampling point looked at, kept or not, and why', () => REG.points.seen.toLocaleString('en-US')], ['regulators/results_british_columbia.csv.gz', 'Every BC result used', () => REG.programs.BC.results.toLocaleString('en-US')], ['regulators/results_england.csv.gz', 'Every English result used', () => REG.programs.EA.results.toLocaleString('en-US')], ['regulators/results_canada_federal.csv.gz', 'Every federal Canadian result used', () => REG.programs.ECCC.results.toLocaleString('en-US')]];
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
// outlines and dots drawn by d3 on the canvas above it.
const FS = `#version 300 es
precision highp float;
uniform sampler2D tex, det;
uniform vec2 ctr;
uniform vec4 box;
uniform float rad, hgt, lam, phi, gain, useDet, tint;
out vec4 o;
const float PI = 3.141592653589793;
void main() {
  vec2 s = (vec2(gl_FragCoord.x, hgt - gl_FragCoord.y) - ctr) / rad;
  s.y = -s.y;
  float r2 = dot(s, s);
  float z = sqrt(max(0.0, 1.0 - r2));
  float l1 = atan(s.x, z), p1 = asin(clamp(s.y, -1.0, 1.0)), cp = cos(p1);
  float x = cos(l1) * cp, y = sin(l1) * cp, zz = sin(p1), cd = cos(phi), sd = sin(phi);
  float lon = atan(y, x * cd + zz * sd) - lam;
  float lat = asin(clamp(zz * cd - x * sd, -1.0, 1.0));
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
  float d = dot(vec3(s, z), normalize(vec3(-0.45, 0.55, 0.7)));
  c *= gain * mix(0.5, 1.05, smoothstep(-0.3, 0.9, d));
  float a = 1.0 - smoothstep(1.0 - 1.5 / rad, 1.0, sqrt(r2));
  o = vec4(c * a, a);
}`;

let D = null, REG = null, CFG = {}, S = [], RG = [], BYID = {}, showS = true, showR = true, CTY = {}, land = null, dataLand = null, borders = null, proj = null, grat = null;
let bcv = document.createElement('canvas'), bctx = bcv.getContext('2d'), bpath = null, fine = null, fineAsk = false;
let W = 1, H = 1, R0 = 100, dpr = 1, zoom = 1, rot = HOME.slice();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let look = 'marble', gl = null, glProg = null, glTex = null, texKey = '', U = {};
let detTex = null, det = null, detBusy = false, detTimer = 0, maxTex = 4096, maxZ = 8;
const TS = {}, tiles = new Map();
const loading = {};
let spin = !reduce, sel = null, hov = null, by = 'state', dom = null, fly = null, vel = null, drag = false, lastInput = 0, dirty = true, onScreen = true, screen = [];
const cv = $('#globe'), ctx = cv.getContext('2d'), gcv = $('#globegl'), scv = $('#stars'), sctx = scv.getContext('2d');
const clampLat = v => Math.max(-75, Math.min(75, v));
const input = () => { lastInput = performance.now(); };
const all = () => S.concat(RG);
const drawn = () => (showR ? RG : []).concat(showS ? S : []).filter(s => s.lat != null);   // regulators first, so papers sit on top
const byId = id => BYID[String(id).toUpperCase()];
const yearsTxt = x => (x.min === x.max ? (x.gt ? 'over ' : '') + (x.max < 1 ? 'less than 1' : x.min) : `${x.min < 1 ? 'under 1' : x.min} to ${x.max}`) + (x.max <= 1 ? ' year' : ' years');
const firstTxt = s => s.first_waste ? yearsTxt(s.first_waste) + ' before sampling' : 'not reported';
const lastTxt = s => s.state === 'receiving' ? 'still coming in when sampled' : s.state === 'both' ? (s.last_waste ? yearsTxt(s.last_waste) + ' before the closed samples; still coming in for the others' : 'some samples come from closed parts, others from parts still taking waste') : s.state === 'closed' ? (s.last_waste ? yearsTxt(s.last_waste) + ' before sampling' : 'before sampling, date not reported') : 'not stated';

// ---------- colour ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const RGB = RAMP.map(hex);
function rampAt(t) {
 t = Math.max(0, Math.min(1, t));
 const x = t * 2, i = Math.min(1, Math.floor(x)), f = x - i, a = RGB[i], b = RGB[i + 1];
 return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',') + ')';
}
function colourOf(s) {
 if (by === 'state') return STATE[s.state] ? STATE[s.state][0] : null;
 const k = s.key[by];
 if (!k || k.flagged_only || !dom || (dom.log && k.med <= 0)) return null;
 const x = dom.log ? Math.log10(k.med) : k.med;
 return rampAt(dom.hi > dom.lo ? (x - dom.lo) / (dom.hi - dom.lo) : .5);
}
function setBy(v) {
 by = v;
 if (v !== 'state') {
  const lin = !!P[v][2], vals = all().map(s => s.key[v] && !s.key[v].flagged_only ? s.key[v].med : null).filter(x => x != null && (lin || x > 0));
  const t = lin ? vals : vals.map(Math.log10);
  dom = {lo: Math.min(...t), hi: Math.max(...t), log: !lin, n: vals.length};
 }
 legend(); chipDots(); dirty = true;
}
function legend() {
 const L = $('#glegend'), set = drawn();
 if (by === 'state') {
  const used = new Set(set.map(s => STATE[s.state] ? s.state : 'none'));
  L.innerHTML = Object.entries(STATE).filter(([k]) => used.has(k)).map(([, [c, t]]) => `<span><i class="sw" style="background:${c}"></i>${esc(t)}</span>`).join('')
   + (used.has('none') ? '<span><i class="sw none"></i>Not stated</span>' : '');
  return;
 }
 const [lab, unit, lin] = P[by], lo = dom.log ? 10 ** dom.lo : dom.lo, hi = dom.log ? 10 ** dom.hi : dom.hi, missing = set.filter(s => !s.key[by] || s.key[by].flagged_only).length;
 L.innerHTML = `<div class="ramp"><span>${esc(fmt(lo))}</span><i aria-hidden="true"></i><span>${esc(fmt(hi))}</span></div>`
  + `<span class="note">${esc(lab)}${unit ? ', ' + esc(unit) : ''}${lin ? '' : ', log scale'}: each landfill's median, flagged values left out (${dom.n} landfills).</span>`
  + (missing ? `<span><i class="sw none"></i>Not reported, or only flagged values (${missing})</span>` : '');
}

// ---------- looks: stars, imagery ----------
function stars() {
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
 if (!L.stars) return;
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
 const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
 glProg = gl.createProgram();
 gl.attachShader(glProg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(glProg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(glProg);
 if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(glProg));
 gl.useProgram(glProg);
 const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
 gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
 const at = gl.getAttribLocation(glProg, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
 for (const k of ['ctr', 'rad', 'hgt', 'lam', 'phi', 'gain', 'box', 'useDet', 'tint']) U[k] = gl.getUniformLocation(glProg, k);
 gl.uniform1i(gl.getUniformLocation(glProg, 'tex'), 0); gl.uniform1i(gl.getUniformLocation(glProg, 'det'), 1);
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
  const r = await fetch(`assets/img/earth-${key}.jpg`);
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
// scripts/make_tiles.py cuts them: assets/tiles/<look>/<width>/<x>-<y>.jpg, one folder per level,
// listed coarsest first in tiles.json. A bigger source image means more levels, same code.
function tileset(img) {
 if (!(img in TS)) TS[img] = fetch(`assets/tiles/${img}/tiles.json`).then(r => r.ok ? r.json() : null).then(t => t && t.levels && t.levels.length ? t : null).catch(() => null);
 return TS[img];
}
function tile(img, w, x, y) {   // the compressed tile, kept for reuse (most recent last); decoded only while a patch is built
 const k = `${img}/${w}/${x}-${y}`;
 let p = tiles.get(k);
 if (p) tiles.delete(k);
 else {
  if (tiles.size >= 160) tiles.delete(tiles.keys().next().value);
  p = fetch(`assets/tiles/${k}.jpg`).then(r => r.ok ? r.blob() : null).catch(() => null);
 }
 tiles.set(k, p);
 return p;
}
const finest = ts => ts.levels[ts.levels.length - 1];
const texW = () => texKey.endsWith('4k') ? 4096 : 2048;
function zoomLimit(ts) {   // let people zoom until the sharpest tiles run out of detail
 maxZ = ts ? Math.max(8, Math.min(40, 2.5 * finest(ts).w / (2 * Math.PI * R0 * Math.min(2, dpr)))) : 8;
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
 try {
  const img = LOOKS[look].img, ts = await tileset(img);
  if (!ts || img !== LOOKS[look].img || finest(ts).w < texW() * 1.05) return;
  const b = viewBox();
  if (!b) { if (det) { det = null; dirty = true; } return; }
  const need = 2 * Math.PI * R0 * zoom * Math.min(2, dpr) / 360;   // screen pixels per degree
  const lv = ts.levels.find(l => l.w / 360 >= need * .9) || finest(ts);   // the lightest level that is sharp enough
  const cap = Math.min(maxTex, innerWidth < 900 ? 2048 : 4096);
  const ppd = Math.min(lv.w / 360, cap / (b.lon1 - b.lon0), cap / (b.lat1 - b.lat0));   // pixels per degree in the patch
  if (det && det.img === img && b.lon0 >= det.lon0 && b.lon1 <= det.lon1 && b.lat0 >= det.lat0 && b.lat1 <= det.lat1 && det.ppd >= ppd * .9) return;
  const deg = 360 / lv.cols, jobs = [];
  for (let x = Math.floor((b.lon0 + 180) / deg); x <= Math.floor((b.lon1 + 180) / deg); x++)
   for (let y = Math.max(0, Math.floor((90 - b.lat1) / deg)); y <= Math.min(lv.rows - 1, Math.floor((90 - b.lat0) / deg)); y++) jobs.push([x, y]);
  if (jobs.length > 80) return;
  const pad = document.createElement('canvas'), g = pad.getContext('2d');
  pad.width = Math.max(2, Math.round((b.lon1 - b.lon0) * ppd)); pad.height = Math.max(2, Math.round((b.lat1 - b.lat0) * ppd));
  const got = await Promise.all(jobs.map(async ([x, y]) => {
   const blob = await tile(img, lv.w, ((x % lv.cols) + lv.cols) % lv.cols, y);
   if (!blob) return false;
   const bmp = await createImageBitmap(blob);
   g.drawImage(bmp, (x * deg - 180 - b.lon0) * ppd, (b.lat1 - (90 - y * deg)) * ppd, deg * ppd + 1, deg * ppd + 1);
   if (bmp.close) bmp.close();
   return true;
  }));
  if (got.includes(false) || !gl || img !== LOOKS[look].img) return;   // a hole would show as black, so keep the globe image
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, detTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pad);
  gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  det = Object.assign({img, ppd, lw: lv.w}, b); dirty = true;
 } catch (e) { /* the globe image stands in */ }
 finally { detBusy = false; }
}
function drawGL() {
 const w = gcv.width, h = gcv.height, k = w / W;
 gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
 gl.useProgram(glProg); gl.bindTexture(gl.TEXTURE_2D, glTex);
 gl.uniform2f(U.ctr, w / 2, h / 2); gl.uniform1f(U.rad, R0 * zoom * k); gl.uniform1f(U.hgt, h);
 gl.uniform1f(U.lam, rot[0] * Math.PI / 180); gl.uniform1f(U.phi, rot[1] * Math.PI / 180); gl.uniform1f(U.gain, LOOKS[look].gain || 1);
 const on = det && det.img === LOOKS[look].img, R = Math.PI / 180;
 gl.uniform1f(U.useDet, on ? 1 : 0); gl.uniform1f(U.tint, LOOKS[look].tint || 0);
 gl.uniform4f(U.box, on ? det.lon0 * R : 0, on ? det.lat0 * R : 0, on ? (det.lon1 - det.lon0) * R : 1, on ? (det.lat1 - det.lat0) * R : 1);
 gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function setLook(k) {
 look = k;
 const L = LOOKS[k], a = $('.atlas');
 a.style.setProperty('--band', L.band); a.style.setProperty('--glass', L.glass); a.dataset.look = k;
 $('#augx').hidden = k !== 'augmented';
 stars();
 det = null;
 if (L.img && gl) { if (!texKey.startsWith(L.img + '-')) texKey = ''; loadTex(L.img, '2k').then(sharpen); tileset(L.img).then(ts => { if (LOOKS[look].img === L.img) zoomLimit(ts); }); }
 else maxZ = 8;
 if (zoom > maxZ) setZoom(maxZ);
 dirty = true;
}

// ---------- drawing ----------
function outlines(t, split = false) {
 const n3 = new Set(D.countries.map(c => c.iso_n3)), fc = topojson.feature(t, t.objects.countries);
 const o = {land: topojson.feature(t, t.objects.land), dataLand: {type: 'FeatureCollection', features: fc.features.filter(f => n3.has(f.id))}, borders: topojson.mesh(t, t.objects.countries, (a, b) => a !== b)};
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
 W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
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
  ctx.fillStyle = c || 'rgba(201,214,227,.5)'; ctx.fill(); ctx.lineWidth = .8; ctx.strokeStyle = LOOKS[look].edge || G.edge; ctx.stroke();
  return;
 }
 if (c) { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.fillStyle = c; ctx.fill(); ctx.restore(); ctx.lineWidth = 1.5; ctx.strokeStyle = LOOKS[look].edge || G.edge; ctx.stroke(); }
 else { ctx.fillStyle = 'rgba(7,21,38,.6)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = G.none; ctx.stroke(); }
}
function base(L, img, quick) {   // everything under the dots, redrawn only when the view changes
 const b = bctx, P = bpath, r = R0 * zoom, cx = W / 2, cy = H / 2;
 if (zoom >= 2.5 && !fineAsk) loadFine();
 // finer outlines once zoomed in; the flat look fills whole continents, so it keeps the coarse ones while moving
 const O = fine && zoom >= 2.5 && (img || !quick) ? fine : {land, dataLand, borders}, vb = O === fine ? viewBox() : null;
 b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H);
 if (img) drawGL();
 if (gcv.hidden === img) gcv.hidden = !img;
 const halo = b.createRadialGradient(cx, cy, r * .95, cx, cy, r * 1.17);
 halo.addColorStop(0, `rgba(${L.halo},.42)`); halo.addColorStop(1, `rgba(${L.halo},0)`);
 b.fillStyle = halo; b.beginPath(); b.arc(cx, cy, r * 1.17, 0, 2 * Math.PI); b.arc(cx, cy, r, 0, 2 * Math.PI); b.fill('evenodd');
 if (img) {
  if (L.grat) { b.beginPath(); P(grat); b.strokeStyle = L.grat; b.lineWidth = .8; b.stroke(); }
  b.beginPath(); trace(P, O.borders, vb); b.strokeStyle = L.borders; b.lineWidth = .6; b.stroke();
  b.beginPath(); trace(P, O.dataLand, vb); b.strokeStyle = L.dataLine; b.lineWidth = 1.2; b.stroke();
  const air = b.createRadialGradient(cx, cy, r * .8, cx, cy, r);   // the hazy limb of the atmosphere
  air.addColorStop(0, `rgba(${L.halo},0)`); air.addColorStop(1, `rgba(${L.halo},.32)`);
  b.beginPath(); P({type: 'Sphere'}); b.fillStyle = air; b.fill();
 } else {
  b.beginPath(); P({type: 'Sphere'}); b.fillStyle = G.ocean; b.fill();
  b.beginPath(); P(grat); b.strokeStyle = G.grat; b.lineWidth = 1; b.stroke();
  b.beginPath(); trace(P, O.land, vb); b.fillStyle = G.land; b.fill();
  b.beginPath(); trace(P, O.dataLand, vb); b.fillStyle = G.landData; b.fill();
  b.beginPath(); trace(P, O.borders, vb); b.strokeStyle = G.border; b.lineWidth = .6; b.stroke();
  const shade = b.createRadialGradient(cx - r * .42, cy - r * .45, r * .05, cx, cy, r * 1.02);
  shade.addColorStop(0, 'rgba(255,255,255,.10)'); shade.addColorStop(.55, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,4,16,.38)');
  b.beginPath(); P({type: 'Sphere'}); b.fillStyle = shade; b.fill();
 }
 b.beginPath(); P({type: 'Sphere'}); b.strokeStyle = L.rim || G.rim; b.lineWidth = 1.2; b.stroke();
 if (r * 1.17 > Math.min(W, H) / 2) {   // zoomed past the frame: soften the edges into the band
  const e = 26;
  for (const [x0, y0, x1, y1, x, y, w, h] of [[0, 0, e, 0, 0, 0, e, H], [W, 0, W - e, 0, W - e, 0, e, H], [0, 0, 0, e, 0, 0, W, e], [0, H, 0, H - e, 0, H - e, W, e]]) {
   const g = b.createLinearGradient(x0, y0, x1, y1);
   g.addColorStop(0, `rgba(${L.rgb},1)`); g.addColorStop(1, `rgba(${L.rgb},0)`);
   b.fillStyle = g; b.fillRect(x, y, w, h);
  }
 }
}
function draw(now, full = true, quick = false) {
 const L = LOOKS[look], img = !!(L.img && gl && texKey.startsWith(L.img + '-'));
 proj.translate([W / 2, H / 2]).scale(R0 * zoom).rotate(rot);
 if (full) base(L, img, quick);
 ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(bcv, 0, 0);
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 screen = [];
 const c0 = [-rot[0], -rot[1]];
 for (const s of drawn()) {
  if (d3.geoDistance([s.lon, s.lat], c0) > Math.PI / 2 - .02) continue;
  const [x, y] = proj([s.lon, s.lat]);
  screen.push({x, y, s});
 }
 const rank = p => p.s === sel ? 2 : p.s === hov ? 1 : 0;
 screen.sort((a, b) => rank(a) - rank(b));
 for (const p of screen) dot(p);
 if (zoom >= 3) {   // close in, a dashed ring marks positions placed by town or district, not by the paper
  ctx.save(); ctx.setLineDash([3, 3]);
  for (const p of screen) if (p.s.coord !== 'paper' && !p.s.reg) ring(p.x, p.y, p.s.r + 6, L.approx, 1.2);
  ctx.restore();
 }
 const ps = sel && screen.find(p => p.s === sel);
 if (ps) {
  ring(ps.x, ps.y, ps.s.r + 4.5, '#ffffff', 2);
  if (!reduce) { const k = (now % 1800) / 1800; ctx.globalAlpha = 1 - k; ring(ps.x, ps.y, ps.s.r + 5 + k * 16, '#ffffff', 1.5); ctx.globalAlpha = 1; }
 }
 const ph = hov && hov !== sel && screen.find(p => p.s === hov);
 if (ph) ring(ph.x, ph.y, ph.s.r + 4, 'rgba(255,255,255,.85)', 1.5);
}
let prev = 0, settle = false;
function frame(now) {
 requestAnimationFrame(frame);
 const dt = prev ? Math.min(.05, (now - prev) / 1000) : 0;
 prev = now;
 if (!onScreen) return;
 let moving = false;
 if (fly) {
  const k = Math.min(1, (now - fly.t0) / fly.ms), e = k < .5 ? 2 * k * k : 1 - ((2 - 2 * k) ** 2) / 2;
  rot[0] = fly.r0 + fly.dl * e; rot[1] = fly.p0 + fly.dp * e; zoom = fly.z0 + (fly.z1 - fly.z0) * e;
  if (k >= 1) { fly = null; sharpen(); laterDetail(); }
  moving = true;
 } else if (vel && !drag) {
  rot[0] += vel[0] * dt; rot[1] = clampLat(rot[1] + vel[1] * dt);
  const f = Math.exp(-dt * 3.5); vel[0] *= f; vel[1] *= f;
  if (Math.hypot(vel[0], vel[1]) < 1.5) { vel = null; laterDetail(); }
  moving = true;
 } else if (spin && !sel && !drag && !hov && zoom < 1.6 && now - lastInput > 3000) {
  rot[0] += 4.5 * dt; moving = true;
 }
 if (Math.abs(rot[0]) > 3600) rot[0] %= 360;
 if (moving || dirty) {   // while the globe moves, the flat look draws quick outlines, then settles on the fine ones
  const quick = moving || drag;
  draw(now, true, quick); dirty = false;
  if (quick) settle = true;
 } else if (settle && !drag) { draw(now, true, false); settle = false; }
 else if (sel && !reduce) draw(now, false);   // only the pulse moves
}
function flyTo(lon, lat, z) {
 const to0 = -lon, to1 = clampLat(-lat), dl = ((to0 - rot[0]) % 360 + 540) % 360 - 180;
 const z1 = z == null ? zoom : Math.max(1, Math.min(maxZ, z));
 vel = null;
 if (reduce) { rot[0] += dl; rot[1] = to1; zoom = z1; fly = null; dirty = true; return; }
 fly = {t0: performance.now(), ms: 1000, r0: rot[0], dl, p0: rot[1], dp: to1 - rot[1], z0: zoom, z1};
}
function setZoom(z) { zoom = Math.max(1, Math.min(maxZ, z)); fly = null; dirty = true; sharpen(); laterDetail(350); }

// ---------- pointer, wheel and keys ----------
const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const hits = (px, py) => screen.map(p => [Math.hypot(p.x - px, p.y - py), p]).filter(([d, p]) => d <= p.s.r + (p.s.reg ? 4 : 7)).sort((a, b) => a[0] - b[0]).map(([, p]) => p.s);
function metric(s) {
 if (by === 'state') return (STATE[s.state] ? {receiving: 'still taking waste when sampled', both: 'open and closed', closed: 'closed when sampled'}[s.state] : 'not stated if still open') + (s.first_waste ? `, first waste ${yearsTxt(s.first_waste)} earlier` : '');
 const k = s.key[by];
 return k ? `${P[by][0]} ${fmt(k.med)}${P[by][1] ? ' ' + P[by][1] : ''}${k.flagged_only ? ' (flagged)' : ''}` : P[by][0] + ' not reported';
}
function hover(e) {
 const [px, py] = local(e), h = hits(px, py)[0] || null, tip = $('#gtip');
 if (h !== hov) { hov = h; dirty = true; cv.style.cursor = h ? 'pointer' : ''; }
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
let moved = 0, last = null, pinch = null;
function bindGlobe() {
 cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  input(); fly = null; vel = null; say('');
  if (ptrs.size === 1) { drag = true; moved = 0; last = [e.clientX, e.clientY, performance.now()]; }
  else if (ptrs.size === 2) { drag = false; const [a, b] = [...ptrs.values()]; pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, zoom]; }
 });
 cv.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch[1] * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch[0]); input(); return; }
  if (drag) {
   const now = performance.now(), dx = e.clientX - last[0], dy = e.clientY - last[1], k = 57.2958 / (R0 * zoom);
   moved += Math.abs(dx) + Math.abs(dy);
   if (moved > 4) {
    rot[0] += dx * k; rot[1] = clampLat(rot[1] - dy * k);
    const dt = Math.max(8, now - last[2]) / 1000, lim = v => Math.max(-300, Math.min(300, v));
    vel = [lim(dx * k / dt), lim(-dy * k / dt)];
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
  drag = false; input();
  if (moved <= 4) { vel = null; tap(e); } else if (performance.now() - last[2] > 90) vel = null;
  laterDetail();
 };
 cv.addEventListener('pointerup', up);
 cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; drag = false; vel = null; });
 cv.addEventListener('pointerleave', () => { if (!drag && hov) { hov = null; dirty = true; } $('#gtip').hidden = true; });
 cv.addEventListener('wheel', e => {
  if (!(e.ctrlKey || e.metaKey)) { say('Hold Ctrl (or ⌘) and scroll to zoom'); return; }
  e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * .0025)); input();
 }, {passive: false});
 cv.addEventListener('keydown', e => {
  const st = 10 / zoom;
  if (e.key === 'ArrowLeft') rot[0] += st;
  else if (e.key === 'ArrowRight') rot[0] -= st;
  else if (e.key === 'ArrowUp') rot[1] = clampLat(rot[1] - st);
  else if (e.key === 'ArrowDown') rot[1] = clampLat(rot[1] + st);
  else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.4);
  else if (e.key === '-' || e.key === '_') setZoom(zoom / 1.4);
  else if (e.key === 'Escape') pick(null);
  else return;
  e.preventDefault(); fly = null; vel = null; input(); dirty = true; laterDetail(400);
 });
 $('#zin').addEventListener('click', () => { flyTo(-rot[0], -rot[1], zoom * 1.7); input(); });
 $('#zout').addEventListener('click', () => { flyTo(-rot[0], -rot[1], zoom / 1.7); input(); });
 $('#home').addEventListener('click', () => { pick(null); flyTo(-HOME[0], -HOME[1], 1); input(); });
 $('#spin').addEventListener('click', () => { spin = !spin; spinIcon(); input(); });
}
function spinIcon() {
 const i = $('#spinico'), b = $('#spin'), t = spin ? 'Pause turning' : 'Start turning';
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
 let h = '<h2 class="ph" tabindex="-1">Pick a landfill</h2><p class="pp">Click a dot on the globe, search, or choose below.</p><input class="find" id="find" type="search" placeholder="Search by name, place or country" aria-label="Search landfills" autocomplete="off"><div id="found" hidden></div><div id="lists">';
 if (REG) for (const [k, x] of Object.entries(REG.programs)) {
  const L = RG.filter(r => r.program === k);
  h += `<details class="rgl"><summary>${esc(x.region === 'location withheld by the program' ? 'Canada, federal program' : x.region)} <span>${L.length} landfills, ${esc(x.owner.replace(/^Province of British Columbia, /, ''))}</span></summary><div>${L.map(chip).join('')}</div></details>`;
 }
 h += `<details class="rgl"${innerWidth < 900 ? '' : ' open'}><summary>Published papers <span>${S.length} landfills in ${new Set(S.map(s => s.country)).size} countries</span></summary>`;
 for (const cont of CONTINENTS) if (groups[cont]) for (const name of Object.keys(groups[cont]).sort()) h += `<div class="grp"><p>${esc(name)}</p>${groups[cont][name].map(chip).join('')}</div>`;
 $('#panel').innerHTML = h + '</details></div>'; $('#panel').scrollTop = 0;
}
const plain = t => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function find(q) {
 const w = plain(q).split(/\s+/).filter(Boolean), on = w.length > 0;
 $('#lists').hidden = on; $('#found').hidden = !on;
 if (!on) return;
 const hit = all().filter(s => { const t = plain(`${s.name} ${s.region} ${CTY[s.country].name} ${s.id}`); return w.every(x => t.includes(x)); });
 $('#found').innerHTML = `<p class="pp">${hit.length ? `${hit.length} landfill${hit.length === 1 ? '' : 's'}${hit.length > 60 ? ', first 60 shown' : ''}` : 'No landfill in the atlas matches that.'}</p>${hit.slice(0, 60).map(chip).join('')}`;
}
function panelReg(s) {
 const x = REG.programs[s.program], num = (v, b) => (b ? '<' : '') + fmt(v);
 const rows = Object.keys(RP).filter(p => s.v[p]).map(p => { const [n, nb, , q1, md, q3, , below] = s.v[p]; return `<tr><th scope="row">${esc(RP[p])}</th><td class="num">${esc(num(md, below))}</td><td class="num">${n > 2 && !below ? esc(fmt(q1) + ' to ' + fmt(q3)) : ''}</td><td class="num">${n}${nb ? `<span class="u"> (${nb} below)</span>` : ''}</td><td class="u">${esc(p === 'ph' ? '' : REG.params[p][1].replace('uS', 'µS').replace('ug', 'µg'))}</td></tr>`; }).join('');
 $('#panel').innerHTML = `<div class="sd">
  <button class="back" type="button" data-act="all">All landfills</button>
  <h2 tabindex="-1">${esc(s.name)}</h2>
  <p class="where">${esc(s.region)} · regulator's record</p>
  <dl class="facts">
   <dt>Waste taken</dt><dd>${esc(cap(s.waste))}</dd>
   <dt>First waste</dt><dd>${s.opened ? esc(`${s.opened}, ${yearsTxt(s.first_waste)} before sampling`) : 'Not in the records'}</dd>
   <dt>Last waste</dt><dd>${esc(s.state === 'receiving' ? 'Still coming in when sampled' + (s.closed ? `; closed ${s.closed}` : '') : s.state === 'both' ? `${s.closed} for an older part; another licence is on file for the place, so newer waste may feed the leachate` : s.state === 'closed' ? `${s.closed}, ${yearsTxt(s.last_waste)} before sampling` : 'Not in the records')}</dd>
   <dt>Sampled</dt><dd>${esc(s.first === s.last ? s.first : s.first + ' to ' + s.last)}</dd>
   <dt>Data</dt><dd>${s.values.toLocaleString('en-US')} results, ${s.samples} day${s.samples === 1 ? '' : 's'}, ${s.points} raw leachate point${s.points === 1 ? '' : 's'}</dd>
  </dl>
  ${rows ? `<table class="vt"><caption>Raw leachate, every result on record</caption><thead><tr><th>Parameter</th><th class="num">Median</th><th class="num">Middle half</th><th class="num">n</th><th>Unit</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="pp">This landfill was sampled for trace organics only; see the explorer.</p>'}
  <a class="go" href="explore.html#reg-${esc(s.id.toLowerCase())}">See every parameter</a>
  <p class="srcl">Source: <a href="${esc(x.url)}">${esc(x.name)}</a>, ${esc(x.owner)}. ${esc(x.licence)}.</p>
  <p class="fine">Laboratory results as reported to the regulator, not checked by LixiviATLAS beyond unit and range rules. A median under the detection limit shows as less than that limit.${s.lat == null ? ' The program withholds the location.' : ''}</p>
 </div>`;
 $('#panel').scrollTop = 0;
}
function panelSite(s) {
 const c = CTY[s.country];
 const op = s.opened && s.closed ? `${s.opened} to ${s.closed}` : s.opened ? `opened ${s.opened}` : s.closed ? `closed ${s.closed}` : 'not reported';
 const dates = !s.first ? 'not reported' : s.first === s.last ? s.first : `${s.first} to ${s.last}`;
 const rows = Object.keys(P).filter(p => s.key[p]).map(p => {
  const k = s.key[p], [lab, unit] = P[p];
  const note = k.flagged_only ? ' <span class="fl" title="Every value for this parameter failed a plausibility check">flagged</span>' : k.left_out ? ` <span class="fl" title="Values that failed a plausibility check are left out of the typical value">${k.left_out} flagged left out</span>` : '';
  return `<tr><th scope="row">${esc(lab)}${note}</th><td class="num">${esc(fmt(k.med))}</td><td class="num">${k.lo !== k.hi ? esc(fmt(k.lo) + ' to ' + fmt(k.hi)) : ''}</td><td class="u">${esc(unit)}</td></tr>`;
 }).join('');
 const srcs = s.sources.map(id => D.sources[id]).filter(Boolean).map(x => `<a href="${esc(x.doi ? 'https://doi.org/' + x.doi : x.url)}">${esc(x.short)}</a>`).join('; ');
 $('#panel').innerHTML = `<div class="sd">
  <button class="back" type="button" data-act="all">All landfills</button>
  <h2 tabindex="-1">${esc(s.name)}</h2>
  <p class="where">${esc(s.region)}, ${esc(c.name)} · ${esc(s.id)}</p>
  <dl class="facts">
   <dt>Type</dt><dd>${esc(cap(s.type))}, ${esc(s.status === 'not stated' ? 'status not stated' : s.status)}</dd>
   <dt>Operated</dt><dd>${esc(op)}</dd>
   <dt>First waste</dt><dd>${esc(cap(firstTxt(s)))}</dd>
   <dt>Last waste</dt><dd>${esc(cap(lastTxt(s)))}</dd>
   <dt>Sampled</dt><dd>${esc(dates)}</dd>
   <dt>Leachate handling</dt><dd>${esc(s.operation)}</dd>
   <dt>Data</dt><dd>${s.samples} sample${s.samples === 1 ? '' : 's'}, ${s.values} values${s.flagged ? `, <span class="fl">${s.flagged} flagged</span>` : ''}</dd>
  </dl>
  ${rows ? `<table class="vt"><caption>Typical values${s.samples > 1 ? ' across ' + s.samples + ' samples' : ''}</caption><thead><tr><th>Parameter</th><th class="num">Typical</th><th class="num">Reported range</th><th>Unit</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="pp">None of the headline parameters is reported for this site.</p>'}
  <p class="srcl">Source: ${srcs}</p>
  <a class="go" href="explore.html#${esc(s.id.toLowerCase())}">See all ${s.values} values with their tables</a>
  <p class="fine">Typical is the median of the samples' central values (the median, mean or single value each reports), leaving out values flagged by the checks unless every value is flagged; the range runs from the lowest to the highest value used. Map position ${esc(PREC[s.coord] || 'approximate')}.</p>
 </div>`;
 $('#panel').scrollTop = 0;
}
function chooser(list) {
 sel = null; hov = null; $('#gtip').hidden = true;
 $('#agrid').classList.add('picked');
 const lon = list.reduce((a, s) => a + s.lon, 0) / list.length, lat = list.reduce((a, s) => a + s.lat, 0) / list.length;
 flyTo(lon, lat, Math.max(zoom * 2, list.length > 8 ? 6 : 3.5));
 $('#panel').innerHTML = `<button class="back" type="button" data-act="all">All landfills</button><h2 class="ph" tabindex="-1" style="margin-top:4px">${cap(nw(list.length))} landfills here</h2><p class="pp">They sit close together at this zoom. Pick one, or zoom in.</p>${list.map(chip).join('')}`;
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
 if (!sel) { $('#agrid').classList.remove('picked'); panelHome(); setHash(''); if (zoom > 1.01) flyTo(-rot[0], -rot[1], 1); return; }
 $('#agrid').classList.add('picked');
 if (sel.lat != null) flyTo(sel.lon, sel.lat, Math.max(zoom, sel.reg ? (sel.country === 'GB' ? 6 : 3) : 1.5));
 (sel.reg ? panelReg : panelSite)(sel); setHash(sel.id.toLowerCase());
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
 try { await navigator.clipboard.writeText(text); note.textContent = label + ' copied to the clipboard.'; box.hidden = true; }
 catch (e) { box.value = text; box.hidden = false; box.focus(); box.select(); note.textContent = 'Copying was blocked here, so the text is in the box below the tables: select it all and copy it.'; }
}
function sections() {
 const v = 'v' + CFG.version, proto = CFG.stage === 'prototype';
 const nR = RG.length, res = RG.reduce((a, r) => a + r.values, 0), th = n => n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US');
 $('#k-site').textContent = D.counts.sites + nR; $('#k-cty').textContent = D.countries.length;
 $('#nS').textContent = D.counts.sites; $('#nR').textContent = nR;
 $('#k-src').textContent = D.counts.sources; $('#k-val').textContent = th(D.counts.measurements + res);
 $('#proto').textContent = proto ? `Prototype ${v} · ${D.counts.sites} landfills from ${D.counts.sources} papers${nR ? ` and ${nR} from three regulators` : ''} · values from papers not yet verified · not for citation` : `${v} · released ${CFG.released}`;
 $('#tag').textContent = (proto ? 'Prototype ' : '') + v;
 $('#fver').textContent = `${v} · ${CFG.released}`;
 $('#fstage').textContent = proto ? 'prototype: values not yet verified, please do not cite' : 'cite the version you use';
 $('#flic').textContent = CFG.license_data;
 // coverage
 const cnt = r => r.sites + (r.regs || 0), rows = D.countries.slice().sort((a, b) => cnt(b) - cnt(a) || a.name.localeCompare(b.name)), max = Math.max(...rows.map(cnt));
 const TOP = 10;
 $('#bars').innerHTML = rows.map((r, i) => `<div class="bar"${i >= TOP ? ' hidden' : ''}><span>${esc(r.name)}<span class="c">${esc(r.continent)}</span></span><span class="t" aria-hidden="true"><i style="width:${(100 * cnt(r) / max).toFixed(1)}%"></i></span><span class="n">${cnt(r)} landfill${cnt(r) === 1 ? '' : 's'} · ${(r.values + (r.results || 0)).toLocaleString('en-US')} results</span></div>`).join('');
 $('#morebars').hidden = rows.length <= TOP; $('#morebars').textContent = `Show all ${rows.length} countries`;
 $('#morebars').addEventListener('click', e => { for (const b of document.querySelectorAll('#bars .bar')) b.hidden = false; e.target.hidden = true; });
 const have = new Set(D.countries.map(c => c.continent)), miss = CONTINENTS.filter(c => !have.has(c));
 const list = miss.length < 2 ? miss.join('') : miss.slice(0, -1).join(', ') + ' or ' + miss[miss.length - 1];
 $('#covh').textContent = `${cap(nw(D.countries.length))} countries so far` + (miss.length ? `, none yet in ${list}` : ', on every inhabited continent');
 $('#covp').textContent = `Landfills by country, from ${D.counts.sources} papers${nR ? ` and the open records of regulators in British Columbia, Canada and England` : ''}. The gaps show where the next searches go.`;
 // data and citation
 $('#dlrows').innerHTML = TABLES.map(([t, what]) => `<tr><td><code>${t}.csv</code></td><td class="num">${(D.counts[t] ?? 0).toLocaleString('en-US')}</td><td class="hold">${esc(what)}</td><td class="act">${inPreview ? '' : `<a class="btn" href="data/${t}.csv" download>Download</a>`}<button class="btn" type="button" data-copy="data/${t}.csv">Copy</button></td></tr>`).join('');
 if (REG) $('#dlrows').insertAdjacentHTML('beforeend', RTABLES.map(([f, what, n]) => `<tr><td><code>${esc(f.replace('regulators/', ''))}</code></td><td class="num">${n ? esc(n()) : ''}</td><td class="hold">${esc(what)}</td><td class="act">${inPreview ? (f.endsWith('.gz') ? '<span class="small mute">in the repository</span>' : '') : `<a class="btn" href="data/${f}" download>Download</a>`}${f.endsWith('.gz') ? '' : `<button class="btn" type="button" data-copy="data/${f}">Copy</button>`}</td></tr>`).join(''));
 if (inPreview) $('#dlnote').textContent = 'Downloads are off in this preview, so copy a table instead. On the published site each table downloads directly.';
 $('#lic').innerHTML = `Data under <a href="https://creativecommons.org/licenses/by/4.0/">${esc(CFG.license_data)}</a>${proto ? ' (proposed for the first release)' : ''}, code under ${esc(CFG.license_code)}. Papers are linked by DOI and never hosted here.`;
 const year = String(CFG.released || D.generated).slice(0, 4), where = CFG.zenodo_doi ? 'https://doi.org/' + CFG.zenodo_doi : CFG.site_url || CFG.repo_url || '';
 const cite = `${CFG.lead} and contributors (${year}). ${CFG.name}: an open database of landfill leachate quality, version ${CFG.version} [Data set].${where ? ' ' + where : ''}`;
 $('#cite').textContent = cite;
 $('#citenote').textContent = proto ? 'Prototype values are a single, unverified extraction. Please wait for the first verified release, which will carry a DOI, before citing.' : 'Cite the version you used; each release has its own DOI.';
 $('#copycite').addEventListener('click', () => copyText(cite, 'Citation', $('#citenote')));
 $('#dlrows').addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  try { const r = await fetch(b.dataset.copy); if (!r.ok) throw new Error(r.status); await copyText(await r.text(), b.dataset.copy.replace('data/', ''), $('#dlnote')); }
  catch (err) { $('#dlnote').textContent = 'Could not read ' + b.dataset.copy + ' here.'; }
 });
 // contribute and team
 $('#contrib').innerHTML = CFG.repo_url ? `<a class="btn" href="${esc(CFG.repo_url)}/issues/new/choose">Send a study or report an error on GitHub</a>` : 'Submissions open on GitHub when the repository goes public.';
 $('#team').innerHTML = `Led by ${esc(CFG.lead)}${CFG.lead_post ? ', ' + esc(CFG.lead_post) : ''}, ${esc(CFG.lead_affiliation)}${CFG.lead_orcid ? ` (<a href="https://orcid.org/${esc(CFG.lead_orcid)}">ORCID ${esc(CFG.lead_orcid)}</a>)` : ''}. Collaborators welcome.`;
 if (CFG.plan_url) { $('#plan').innerHTML = `<a href="${esc(CFG.plan_url)}">Project plan</a> (private to the project team)`; $('#plan').hidden = false; }
}

// ---------- start ----------
function start(topo) {
 for (const c of D.countries) CTY[c.code] = c;
 S = D.sites.map(s => Object.assign({}, s, {r: Math.max(4.5, Math.min(10, 3.8 + Math.sqrt(s.values) * .36))}));
 if (REG) RG = REG.landfills.map(f => {
  const span = y => y == null ? null : {min: y, max: y, gt: false};
  return Object.assign({}, f, {reg: true, region: f.program === 'EA' ? 'England, agency area ' + f.place : f.place, values: f.results, samples: f.days, coord: 'paper', r: 2.5 + Math.min(1.5, Math.log10(f.results) * .3),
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
 size();
 setLook('marble');
 try { localStorage.removeItem('lixiviatlas.look'); } catch (e) { /* the look menu is gone, and so is its saved choice */ }
 // Three quick clicks on the drop in the logo switch the hidden look on or off; Esc or the button leaves it.
 // It is never remembered, so a reload always brings back the plain globe.
 const drop = $('.brand img'), swap = () => { setLook(look === 'augmented' ? 'marble' : 'augmented'); if (look === 'augmented') say('Augmented mode on'); input(); };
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
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' answered ' + r.status); return r.json(); });
Promise.all([getJSON('atlas.json').catch(() => ({})), getJSON('assets/data/sites.json'), getJSON('assets/vendor/countries-110m.json'), getJSON('assets/data/regulators.json').catch(() => null)])
 .then(([cfg, data, topo, reg]) => {
  REG = reg;
  CFG = Object.assign({name: 'LixiviATLAS', version: data.version, released: data.generated, stage: 'prototype', license_data: 'CC BY 4.0', license_code: 'MIT', lead: "Patrick D'Aoust", lead_affiliation: 'Polytechnique Montréal'}, cfg);
  D = data;
  try { start(topo); } catch (e) { $('#gload').textContent = 'The globe could not start here (' + e.message + '). The site list still works.'; }
 })
 .catch(e => { $('#gload').textContent = 'The data could not load (' + e.message + ').'; });
}
