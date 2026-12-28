/* LixiviATLAS, the compare page. lang.js has to load first. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// key: label, unit shown, a word on how it is meant
const P = {cod: ['COD', 'mg/L'], bod5: ['BOD5', 'mg/L'], ratio: ['BOD5/COD', 'calculated from your two values'], nh3n: ['Ammonia nitrogen', 'mg/L as N'], tkn: ['TKN', 'mg/L as N'], cl: ['Chloride', 'mg/L'], ec: ['Conductivity', 'µS/cm at 25 °C'], ph: ['pH', ''], alk: ['Alkalinity', 'mg/L as CaCO₃'], so4: ['Sulfate', 'mg/L'], tss: ['Total suspended solids', 'mg/L'], tds: ['Total dissolved solids', 'mg/L'], toc: ['Total organic carbon', 'mg/L'], p: ['Phosphorus, total', 'mg/L'], na: ['Sodium', 'mg/L'], k: ['Potassium', 'mg/L'], ca: ['Calcium', 'mg/L'], mg: ['Magnesium', 'mg/L'], fe: ['Iron', 'mg/L'], mn: ['Manganese', 'mg/L'], b: ['Boron', 'µg/L'], as: ['Arsenic', 'µg/L'], cd: ['Cadmium', 'µg/L'], cr: ['Chromium', 'µg/L'], cu: ['Copper', 'µg/L'], hg: ['Mercury', 'µg/L'], ni: ['Nickel', 'µg/L'], pb: ['Lead', 'µg/L'], zn: ['Zinc', 'µg/L'], benzene: ['Benzene', 'µg/L'], toluene: ['Toluene', 'µg/L'], ethylbenzene: ['Ethylbenzene', 'µg/L'], xylmp: ['m+p-Xylene', 'µg/L'], pfos: ['PFOS', 'ng/L'], pfoa: ['PFOA', 'ng/L'], pfhxa: ['PFHxA', 'ng/L'], pfbs: ['PFBS', 'ng/L'], ftca53: ['5:3 FTCA', 'ng/L']};
for (const k in P) P[k] = [tr(P[k][0]), unitTxt(P[k][1])];   // in this page's language
let CN = {}, TWO = null, FROM = '';
const inG = (l, g) => !g || (g === 'paper' ? l.src === 'paper' : g === 'gov' ? l.src !== 'paper' : g === 'BC' ? l.src === 'BC' : g.startsWith('k:') ? (CN[l.country] || {}).continent === g.slice(2) : l.country === g);
let L = [], VER = '', MINE = {}, EX = false;
const keep = {get: () => { try { return JSON.parse(localStorage.getItem('lixiviatlas.mine') || '{}'); } catch (e) { return {}; } }, set: v => { try { localStorage.setItem('lixiviatlas.mine', JSON.stringify(v)); } catch (e) { /* not kept */ } }};
const house = w => /municipal|household/i.test(w || '');

function pool(p) {   // [median, below its detection limit?] for every landfill in the chosen set
 const g = $('#grp').value, w = $('#wst').value, st = $('#sts').value;
 return L.filter(l => inG(l, g) && (!w || house(l.waste)) && (!st || l.state === st) && l.v[p]).map(l => ({l, x: l.v[p][0], below: l.v[p][1]}));
}
function stand(p, x) {   // share of landfills clearly below x; ones that cannot be told apart are left out
 let lower = 0, n = 0, same = 0;
 for (const d of pool(p)) { if (d.below) { if (d.x <= x) { lower++; n++; } } else { n++; if (d.x < x) lower++; else if (d.x === x) same++; } }
 return n ? {n, pct: 100 * (lower + same / 2) / n, all: lower === n || lower + same === 0} : null;
}
const quant = (a, q) => { const i = q * (a.length - 1), k = Math.floor(i); return a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (i - k); };
const mineOf = p => p === 'ratio' ? (MINE.cod > 0 && MINE.bod5 >= 0 ? MINE.bod5 / MINE.cod : null) : MINE[p] ?? null;

function strip(p) {
 const svg = $('#s-' + p), all = pool(p), lin = p === 'ph', me = mineOf(p), tv = TWO && TWO.v[p], two = tv && !tv[1] && (lin || tv[0] > 0) ? tv[0] : null, W = svg.clientWidth || 600, H = 58, y0 = 20, y1 = 40;
 const v = all.map(d => d.x).filter(x => lin || x > 0).sort((a, b) => a - b);
 if (v.length < 3) { svg.innerHTML = `<text x="0" y="34">${v.length ? trn(v.length, 'Only {n} landfill in this group', 'Only {n} landfills in this group') : tr('Not reported in this group')}</text>`; return; }
 const f = lin ? x => x : Math.log10, marks = [me != null && (lin || me > 0) ? me : v[0], two ?? v[0]], ends = [Math.min(v[0], ...marks), Math.max(v[v.length - 1], ...marks)];
 let a = f(ends[0]), b = f(ends[1]); const pad = (b - a) * .03 || .5; a -= pad; b += pad;
 const X = x => 4 + (f(x) - a) / (b - a) * (W - 8), q1 = quant(v, .25), q3 = quant(v, .75), md = quant(v, .5);
 let h = `<path d="M4 ${y1 + .5}H${W - 4}" stroke="var(--rule)"/><rect x="${X(q1).toFixed(1)}" y="${y0}" width="${Math.max(1, X(q3) - X(q1)).toFixed(1)}" height="${y1 - y0}" fill="var(--link)" fill-opacity=".14"/>`;
 h += `<path d="${all.filter(d => lin || d.x > 0).map(d => `M${X(d.x).toFixed(1)} ${y0}V${y1}`).join('')}" stroke="var(--link)" stroke-opacity="${v.length > 80 ? .32 : .5}" stroke-width="1.5"/><path d="M${X(md).toFixed(1)} ${y0 - 3}V${y1 + 3}" stroke="var(--link)" stroke-width="2.5"/>`;
 const lab = [[ends[0], 'start', 4], [ends[1], 'end', W - 4]].map(([x, an, at]) => `<text x="${at}" y="${H - 2}" text-anchor="${an}">${esc(fmt(x))}</text>`), mx = X(md);
 if (mx > 70 && mx < W - 70) lab.push(`<text x="${mx.toFixed(1)}" y="${H - 2}" text-anchor="middle">${tr('median')} ${esc(fmt(md))}</text>`);
 h += lab.join('');
 if (me != null && (lin || me > 0)) { const x = X(me), an = x < 60 ? 'start' : x > W - 60 ? 'end' : 'middle'; h += `<path d="M${x} ${y1}V${y0 - 2}" stroke="var(--warn)" stroke-width="2"/><path d="M${x} ${y0}l-6.5 -9h13z" fill="var(--warn)" stroke="var(--bg)" stroke-width="1"/><text class="you" x="${x + (an === 'start' ? 10 : an === 'end' ? -10 : 0)}" y="${an === 'middle' ? 8 : 12}" text-anchor="${an}">${esc(fmt(me))}</text>`; }
 if (two != null) { const x = X(two); h += `<path d="M${x} ${y1 - 16}l6 6-6 6-6-6z" fill="var(--ink)" stroke="var(--bg)" stroke-width="1.5"/>`; }
 svg.innerHTML = h;
 svg.setAttribute('aria-label', tr('{p}: {n} landfills from {a} to {b}, median {m}', {p: P[p][0], n: nf(v.length), a: fmt(v[0]), b: fmt(v[v.length - 1]), m: fmt(md)}));
}
const side = s => { const up = s.pct >= 50, far = up ? s.pct : 100 - s.pct; const n = Math.min(99, Math.round(far)); return [s.all ? (up ? tr('Higher than all') : tr('Lower than all')) : up ? tr('Higher than {n}%', {n}) : tr('Lower than {n}%', {n}), far]; };
function show() {
 const said = [];
 for (const p of Object.keys(P)) {
  strip(p);
  const me = mineOf(p), s = me == null ? null : stand(p, me), out = $('#p-' + p), tv = TWO && TWO.v[p], sec = TWO ? `<span class="sec">${tr('Second landfill:')} ${tv ? (tv[1] ? '&lt;' : '') + esc(fmt(tv[0])) : tr('no value')}</span>` : '';
  if (!s || s.n < 3) { out.innerHTML = `<span>${trn(pool(p).length, '{n} landfill', '{n} landfills')}</span>${sec}`; continue; }
  const [t, far] = side(s); said.push([far, P[p][0], s.pct >= 50, p, s]);
  out.innerHTML = `<b>${esc(t)}</b><span>${s.all ? trn(s.n, '{n} landfill', '{n} landfills') : tr('of {n} landfills', {n: nf(s.n)})}</span>${sec}`;
 }
 const nm = L.length ? pool('nh3n').length : 0;
 said.sort((a, b) => b[0] - a[0]);
 const top = said.filter(x => x[0] >= 75 && x[3] !== 'ph').slice(0, 2).map(x => {
  const v = {p: x[1].replace(/^([A-Z])(?=[a-z])/, c => c.toLowerCase()), n: x[4].all ? nf(x[4].n) : Math.min(99, Math.round(x[0]))};
  return x[4].all ? (x[2] ? tr('{p} is higher than at all {n} landfills', v) : tr('{p} is lower than at all {n} landfills', v)) : x[2] ? tr('{p} is higher than at {n}% of landfills', v) : tr('{p} is lower than at {n}% of landfills', v);
 });
 $('#verdict').textContent = !said.length ? tr('Enter a value to compare it with the landfills in the atlas.') : !top.length ? tr('Apart from pH, which is not assessed here, all entered values are within the interquartile range of the landfills.') : tr('Largest differences: {x}.', {x: top.join('; ')});
 $('#vnote').textContent = FROM ? tr('First column: typical values at {x}, from the atlas.', {x: FROM}) : EX ? tr('Example: typical values at the Vancouver Landfill, from the open records of British Columbia. Enter your own results to replace them.') : tr('For example, ammonia nitrogen is compared with {n} landfills in the selected group.', {n: nf(nm)});
}
function rows() {
 $('#rows').innerHTML = Object.entries(P).map(([p, [n, u]]) => `<div class="row"><label for="i-${p}">${esc(n)}<span>${esc(u)}</span></label>${p === 'ratio' ? '<span class="small mute" id="i-ratio"></span>' : `<input id="i-${p}" data-p="${p}" inputmode="decimal" autocomplete="off" placeholder="${esc(tr('your value'))}">`}<div class="sv"><svg class="strip" id="s-${p}" role="img"></svg></div><div class="pct" id="p-${p}"></div></div>`).join('');
}
function fill() { for (const i of document.querySelectorAll('#rows input')) i.value = dec(MINE[i.dataset.p] ?? ''); ratio(); }
function ratio() { const r = mineOf('ratio'); $('#i-ratio').textContent = r == null ? '' : fmt(r); }
function comparison() {
 const g = $('#grp').selectedOptions[0].textContent + ($('#wst').value ? ', ' + tr('received household waste') : '') + ($('#sts').value ? ', ' + tr($('#sts').value) : '');
 return `${tr('Leachate comparison, LixiviATLAS {v} ({g})', {v: VER, g})}\n${['Parameter', 'Unit', 'Mine', 'Percentile', 'Landfills', 'Median landfill'].map(x => tr(x)).join('\t')}${TWO ? '\t' + TWO.name : ''}\n` + Object.keys(P).filter(p => mineOf(p) != null).map(p => { const s = stand(p, mineOf(p)), v = pool(p).map(d => d.x).sort((a, b) => a - b); return [P[p][0], p === 'ratio' ? '' : P[p][1], fmt(mineOf(p)), s ? Math.round(s.pct) : '', s ? s.n : 0, v.length ? fmt(quant(v, .5)) : '', ...(TWO ? [TWO.v[p] ? (TWO.v[p][1] ? '<' : '') + fmt(TWO.v[p][0]) : ''] : [])].join('\t'); }).join('\n');
}
function boot([reg, sites, cfg]) {
 VER = 'v' + reg.version; $('#ver').textContent = VER; $('#tag').textContent = tr('Prototype {v}', {v: VER});
 L = reg.landfills.map(f => ({id: f.id, name: f.name, src: f.program, country: f.country, waste: f.waste, state: f.state, v: Object.fromEntries(Object.entries(f.v).map(([k, a]) => [k, [a[4], !!a[7]]]))}));
 L = L.concat(sites.sites.filter(s => !s.tier_c).map(s => ({id: s.id, name: s.name, src: 'paper', country: s.country, waste: s.waste, state: s.state, v: Object.fromEntries(Object.entries(s.key).filter(([, k]) => !k.flagged_only).map(([k, x]) => [k, [x.med, false]]))})));
 for (const l of L) if (l.v.cod && l.v.bod5 && !l.v.cod[1] && !l.v.bod5[1] && l.v.cod[0] > 0) l.v.ratio = [l.v.bod5[0] / l.v.cod[0], false];
 for (const c of sites.countries) { c.name = countryTxt(c); CN[c.code] = c; }
 const nIn = g => L.filter(l => inG(l, g)).length, opt = ([v, n]) => `<option value="${esc(v)}">${esc(n)} (${nf(nIn(v))})</option>`, grp = (n, a) => `<optgroup label="${n}">${a.map(opt).join('')}</optgroup>`;
 $('#grp').innerHTML = opt(['', tr('All landfills')]) + grp(tr('Origin of the data'), [['paper', tr('From papers')], ['gov', tr('From government monitoring')], ['BC', tr('British Columbia monitoring')]])
  + grp(tr('Continent'), [...new Set(sites.countries.map(c => c.continent))].map(k => ['k:' + k, tr(k)]).sort((a, b) => byName(a[1], b[1])))
  + grp(tr('Country, five landfills or more'), sites.countries.filter(c => nIn(c.code) > 4).sort((a, b) => byName(a.name, b.name)).map(c => [c.code, c.name]));
 const NAME = {}; for (const l of L) if (Object.keys(P).some(p => p !== 'ratio' && l.v[p] && !l.v[p][1])) { let n = `${l.name}, ${(CN[l.country] || {}).name || l.country}`; if (NAME[n]) n += ` (${l.id})`; NAME[n] = l; l.full = n; }
 $('#lfs').innerHTML = Object.keys(NAME).sort(byName).map(n => `<option value="${esc(n)}"></option>`).join('');
 const from = l => { EX = false; FROM = l.full; MINE = {}; for (const p of Object.keys(P)) if (p !== 'ratio' && l.v[p] && !l.v[p][1]) MINE[p] = l.v[p][0]; fill(); show(); };
 const second = l => { TWO = l; $('#k2').hidden = !l; $('#k2n').textContent = l ? l.full : ''; show(); };
 $('#pick').addEventListener('input', e => { const l = NAME[e.target.value]; if (l) from(l); });
 $('#two').addEventListener('input', e => { const l = NAME[e.target.value]; if (l || !e.target.value) second(l || null); });
 const un = L.filter(l => !house(l.waste)).length;
 $('#wnote').textContent = tr('{u} of the {n} landfills received other waste or have no recorded waste type, and the waste filter excludes them. Active landfills usually have stronger leachate than inactive landfills that opened at a similar time, so the status filter should also be set: {a} were active when sampled, {i} were inactive, and the remainder were mixed or not stated.', {u: nf(un), n: nf(L.length), a: nf(L.filter(l => l.state === 'active').length), i: nf(L.filter(l => l.state === 'inactive').length)});
 $('#src').textContent = tr('Government monitoring data:') + ' ' + Object.values(reg.programs).map(p => `${tr(p.owner)}, ${tr(p.name)} (${tr(p.licence)})`).join('; ') + '.';
 rows();
 MINE = keep.get();
 if (!Object.keys(MINE).length) { const ex = L.find(l => l.id === 'BC-vancouver-landfill'); if (ex) { EX = true; for (const p of ['cod', 'bod5', 'nh3n', 'cl', 'ec', 'ph', 'alk', 'so4', 'fe', 'zn']) if (ex.v[p] && !ex.v[p][1]) MINE[p] = ex.v[p][0]; } }
 const want = decodeURIComponent((/^#site=(.+)$/.exec(location.hash) || [])[1] || ''), wl = want && L.find(l => l.id === want && l.full);
 if (wl) { $('#pick').value = wl.full; from(wl); } else { fill(); show(); }
 $('#rows').addEventListener('input', e => {
  const i = e.target, t = parseNum(i.value), x = Number(t), ok = t === '' || (Number.isFinite(x) && x >= 0);
  if (EX) { EX = false; MINE = {}; for (const o of document.querySelectorAll('#rows input')) if (o !== i) o.value = ''; }
  i.classList.toggle('bad', !ok);
  if (t === '' || !ok) delete MINE[i.dataset.p]; else MINE[i.dataset.p] = x;
  FROM = ''; $('#pick').value = ''; keep.set(MINE); ratio(); show();
 });
 for (const s of ['#grp', '#wst', '#sts']) $(s).addEventListener('change', show);
 $('#clear').addEventListener('click', () => { MINE = {}; EX = false; FROM = ''; $('#pick').value = ''; keep.set({}); fill(); show(); });
 $('#copy').addEventListener('click', async () => {
  const t = comparison(), b = $('#cbox');
  try { await navigator.clipboard.writeText(t); $('#cnote').textContent = tr('Copied. Paste it into a spreadsheet.'); b.hidden = true; }
  catch (e) { b.value = t; b.hidden = false; b.focus(); b.select(); $('#cnote').textContent = tr('Copying is blocked here; copy it from the box.'); }
 });
 let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; show(); } });
}
const get = u => fetch(ROOT + u, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(u + ' answered ' + r.status); return r.json(); });
Promise.all([get('assets/data/regulators.json'), get('assets/data/sites.json'), get('atlas.json').catch(() => ({}))]).then(boot).catch(e => { $('#verdict').textContent = tr('The data could not load ({e}).', {e: e.message}); });
}
