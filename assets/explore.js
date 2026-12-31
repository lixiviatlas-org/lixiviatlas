/* LixiviATLAS, the explorer: the chart, the tables and the CSV copies. lang.js has to load first. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P = {cod:['COD','mg/L as O₂'],bod5:['BOD5','mg/L as O₂'],bodcod:['BOD5/COD ratio (derived)','ratio',1],toc:['Total organic carbon','mg/L as C'],doc:['Dissolved organic carbon','mg/L as C'],vfa:['Volatile fatty acids','mg/L as acetic acid'],nh3n:['Ammonia nitrogen','mg/L as N'],no3n:['Nitrate nitrogen','mg/L as N'],tkn:['TKN','mg/L as N'],tn:['Total nitrogen (form as printed)','mg/L as N'],orgn:['Organic nitrogen','mg/L as N'],ph:['pH','pH units',1],ec:['Conductivity','µS/cm'],tds:['Total dissolved solids','mg/L'],alk:['Total alkalinity','mg/L as CaCO₃'],color:['Apparent colour','colour units'],ts:['Total solids','mg/L'],tss:['Total suspended solids','mg/L'],tfs:['Total fixed solids','mg/L'],tvs:['Total volatile solids','mg/L'],fss:['Fixed suspended solids','mg/L'],vss:['Volatile suspended solids','mg/L'],do:['Dissolved oxygen','mg/L',1],cl:['Chloride','mg/L'],so4:['Sulfate','mg/L as SO₄'],f:['Fluoride','mg/L'],s_tot:['Sulfur (total)','mg/L as S'],po4:['Phosphate (basis not stated)','mg/L'],p:['Phosphorus (form not stated)','mg/L'],na:['Sodium','mg/L'],k:['Potassium','mg/L'],ca:['Calcium','mg/L'],mg:['Magnesium','mg/L'],sio2:['Silica','mg/L as SiO₂'],fe:['Iron','mg/L'],fe2:['Iron (II)','mg/L'],mn:['Manganese','mg/L'],cu:['Copper','µg/L'],zn:['Zinc','µg/L'],cr:['Chromium','µg/L'],cr6:['Chromium (VI)','µg/L'],pb:['Lead','µg/L'],ni:['Nickel','µg/L'],cd:['Cadmium','µg/L'],hg:['Mercury','µg/L'],as:['Arsenic','µg/L'],co:['Cobalt','µg/L'],v:['Vanadium','µg/L'],ba:['Barium','µg/L'],b:['Boron','µg/L'],se:['Selenium','µg/L'],sn:['Tin','µg/L'],ag:['Silver','µg/L'],al:['Aluminium','µg/L'],li:['Lithium','µg/L'],sr:['Strontium','µg/L'],ti:['Titanium','µg/L'],mo:['Molybdenum','µg/L'],sb:['Antimony','µg/L'],s2:['Sulfide','µg/L'],phenols:['Phenols','mg/L'],oilgrease:['Hexane-extractable material','mg/L'],ecoli:['E. coli','MPN/100 mL'],tcoli:['Total coliforms',''],temp:['Temperature','°C',1],benzene:['Benzene','µg/L'],toluene:['Toluene','µg/L'],ethylbenzene:['Ethylbenzene','µg/L'],xylmp:['m+p-Xylene','µg/L'],xylo:['o-Xylene','µg/L'],xylenes:['Xylenes, total','µg/L'],styrene:['Styrene','µg/L'],cumene:['Cumene','µg/L'],tmb124:['1,2,4-Trimethylbenzene','µg/L'],tmb135:['1,3,5-Trimethylbenzene','µg/L'],naphthalene:['Naphthalene','µg/L'],clbz:['Chlorobenzene','µg/L'],dcb12:['1,2-Dichlorobenzene','µg/L'],dcb13:['1,3-Dichlorobenzene','µg/L'],dcb14:['1,4-Dichlorobenzene','µg/L'],vc:['Vinyl chloride','µg/L'],clethane:['Chloroethane','µg/L'],dca11:['1,1-Dichloroethane','µg/L'],dca12:['1,2-Dichloroethane','µg/L'],dce12c:['cis-1,2-Dichloroethene','µg/L'],dce12t:['trans-1,2-Dichloroethene','µg/L'],tca111:['1,1,1-Trichloroethane','µg/L'],tce:['Trichloroethene (TCE)','µg/L'],pce:['Tetrachloroethene (PCE)','µg/L'],dcm:['Dichloromethane','µg/L'],chcl3:['Chloroform','µg/L'],dcp12:['1,2-Dichloropropane','µg/L'],acetone:['Acetone','µg/L'],mek:['MEK (2-butanone)','µg/L'],mibk:['MIBK','µg/L'],mtbe:['MTBE','µg/L'],tba:['tert-Butyl alcohol','µg/L'],thf:['Tetrahydrofuran','µg/L'],dioxane14:['1,4-Dioxane','µg/L'],pfas_sum:['Sum of PFAS measured (the list differs by study)','ng/L'],tfa:['TFA','ng/L'],pfpra:['PFPrA','ng/L'],pfba:['PFBA','ng/L'],pfpea:['PFPeA','ng/L'],pfhxa:['PFHxA','ng/L'],pfhpa:['PFHpA','ng/L'],pfoa:['PFOA','ng/L'],pfna:['PFNA','ng/L'],pfda:['PFDA','ng/L'],pfunda:['PFUnDA','ng/L'],pfdoda:['PFDoDA','ng/L'],pftrda:['PFTrDA','ng/L'],pfteda:['PFTeDA','ng/L'],pfhxda:['PFHxDA','ng/L'],pfoda:['PFODA','ng/L'],pfprs:['PFPrS','ng/L'],pfbs:['PFBS','ng/L'],pfpes:['PFPeS','ng/L'],pfhxs:['PFHxS','ng/L'],pfhps:['PFHpS','ng/L'],pfos:['PFOS','ng/L'],pfns:['PFNS','ng/L'],pfds:['PFDS','ng/L'],pfechs:['PFECHS','ng/L'],fts42:['4:2 FTS','ng/L'],fts62:['6:2 FTS','ng/L'],fts82:['8:2 FTS','ng/L'],fts102:['10:2 FTS','ng/L'],ftca33:['3:3 FTCA','ng/L'],ftca53:['5:3 FTCA','ng/L'],ftca73:['7:3 FTCA','ng/L'],ftca62:['6:2 FTCA','ng/L'],ftca82:['8:2 FTCA','ng/L'],ftca102:['10:2 FTCA','ng/L'],ftuca62:['6:2 FTUCA','ng/L'],ftuca82:['8:2 FTUCA','ng/L'],ftuca102:['10:2 FTUCA','ng/L'],fbsa:['FBSA','ng/L'],fosa:['FOSA','ng/L'],fosaa:['FOSAA','ng/L'],mefosaa:['MeFOSAA','ng/L'],etfosaa:['EtFOSAA','ng/L'],mefbsaa:['MeFBSAA','ng/L'],mefosa:['MeFOSA','ng/L'],etfosa:['EtFOSA','ng/L'],mefose:['MeFOSE','ng/L'],etfose:['EtFOSE','ng/L'],hfpoda:['HFPO-DA, GenX','ng/L'],adona:['ADONA','ng/L'],f53b:['F-53B major component','ng/L'],dipap62:['6:2 diPAP','ng/L'],pfas6:['Sum of six PFAS (Maine)','ng/L']};
for (const k in P) P[k] = [tr(P[k][0]), unitTxt(P[k][1]), P[k][2], P[k][1] === 'pH units' ? '' : P[k][1].replace(/ as .+/, '')];   // in this page's language, and the bare unit
const VOC = new Set('benzene toluene ethylbenzene xylmp xylo xylenes styrene cumene tmb124 tmb135 naphthalene clbz dcb12 dcb13 dcb14 vc clethane dca11 dca12 dce12c dce12t tca111 tce pce dcm chcl3 dcp12 acetone mek mibk mtbe tba thf dioxane14'.split(' ')), isPfas = p => P[p][1] === 'ng/L', opt = p => `<option value="${p}">${esc(P[p][0])}</option>`,
 menu = L => L.filter(p => !isPfas(p) && !VOC.has(p)).map(opt).join('') + [[tr('Volatile organics') + ', µg/L', p => VOC.has(p)], ['PFAS, ng/L', isPfas]].map(([g, f]) => L.some(f) ? `<optgroup label="${g}">${L.filter(f).map(opt).join('')}</optgroup>` : '').join('');
const ORDER = Object.keys(P), STAT = ['median','mean','single','not stated','min','max','SD'], CENTRAL = ['median','mean','single','not stated'];
// colour follows the continent, in the fixed slot order validated for the palette (see the COLOUR note above)
// North America, the fifth slot, also gets a square marker so it never rests on colour alone
const CONT = ['Europe','Asia','South America','Africa','North America','Oceania'], CCOL = {'Europe':'var(--c-eu)','Asia':'var(--c-as)','South America':'var(--c-sa)','Africa':'var(--c-af)','North America':'var(--c-na)','Oceania':'var(--c-oc)'};
// North America is a square and Oceania a diamond, so colour never stands alone where two hues come close
const mark = (cont, x, y, attrs, z = 1) => cont === 'Oceania' ? `<path d="M${x} ${y - 7 * z}L${x + 7 * z} ${y}L${x} ${y + 7 * z}L${x - 7 * z} ${y}Z" stroke-linejoin="round" ${attrs}/>` : cont === 'North America' ? `<rect x="${x - 5 * z}" y="${y - 5 * z}" width="${10 * z}" height="${10 * z}" rx="1" ${attrs}/>` : `<circle cx="${x}" cy="${y}" r="${5.5 * z}" ${attrs}/>`;
window.EXPLORE = {P, CONT, CCOL, mark, esc};   // what views.js shares with the chart
let M = [], META = null, SITE = {}, SMP = {}, SRC = {}, CTY = {}, page = 0, OF = {};   // OF: the samples of each landfill
const short = n => String(n).replace(/\s*\(.*\)$/, '');
const hasAge = s => s.age_y != null && s.age_y !== '';
const ageTxt = s => !hasAge(s) ? tr('age not reported') : s.age_qual === '>' ? tr('over {a} years', {a: nf(s.age_y)}) : tr('{a} years', {a: nf(+(+s.age_y).toFixed(1))});
const sdesc = s => tr(s.label || s.kind) + (String(s.tier || '').startsWith('C') ? ' · ' + tr('tier C') : '');
const cname = c => (CTY[c] && CTY[c].name) || c;
const ccol = c => CCOL[CTY[c] && CTY[c].continent] || 'var(--mute)';
const srcShort = id => (SRC[id] && SRC[id].short) || id;
const srcLink = s => s.doi ? 'https://doi.org/' + s.doi : (s.url || '#');
const unitOf = (p, m) => (P[p] && P[p][1]) || unitTxt(m && m.unit_std) || '';
const isLin = p => !!(P[p] && P[p][2]);
const valTxt = m => m.censored === '<' || m.censored === '>' ? m.censored + fmt(m.dl_std) : m.censored === 'ND' ? 'ND' : fmt(m.value_std);

// values.json holds one line per sample, with the texts that repeat in lists: here each value becomes one row again.
// AT finds a value by parameter, sample and statistic at once. Looking through every row for each point froze the page.
const AT = {};
function unpack(d) {
 const out = [];
 for (const g of d.samples) {
  const one = (k, i) => Array.isArray(g[k]) ? g[k][i] : g[k], few = (k, i) => g[k] ? g[k][i] : undefined, bad = new Set(g.f || []);
  for (let i = 0; i < g.k.length; i++) {
   const [parameter, unit_std, basis] = d.kinds[g.k[i]], n = few('n', i);
   out.push({measurement_id: 'M' + String(Array.isArray(g.i) ? g.i[i] : g.i + i).padStart(5, '0'), sample_id: g.s, source_id: few('o', i) || SMP[g.s].source_id, parameter, statistic: d.stats[one('t', i)], value_reported: g.r[i], unit_reported: d.units[one('u', i)], value_std: g.v[i], unit_std, basis,
    censored: few('c', i) || '', dl_std: few('d', i) ?? null, location: d.places[one('l', i)], extraction: d.how[one('x', i)], qa: bad.has(i) ? 'flagged' : few('q', i) || 'unverified', note: n == null ? '' : d.notes[n]});
  }
 }
 for (const m of out) { const k = (AT[m.parameter] ||= new Map()), o = k.get(m.sample_id) || {}; o[m.statistic] ??= m; k.set(m.sample_id, o); }
 // the order of the table, set once: landfill, sample, parameter, statistic
 const rank = L => new Map(L.sort((a, b) => a.localeCompare(b)).map((k, i) => [k, i])), rs = rank(META.sites.map(x => x.site_id)), rm = rank(Object.keys(SMP)), rp = new Map(ORDER.map((k, i) => [k, i + 1])), rt = new Map(STAT.map((k, i) => [k, i + 1]));
 const key = new Map(out.map(m => [m, ((rs.get(SMP[m.sample_id].site_id) * 1e5 + rm.get(m.sample_id)) * 1e3 + (rp.get(m.parameter) || 0)) * 10 + (rt.get(m.statistic) || 0)]));
 return out.sort((a, b) => key.get(a) - key.get(b));
}
const cell = (sid, p) => (AT[p] && AT[p].get(sid)) || {};
function central(sid, p) { const o = cell(sid, p); for (const st of CENTRAL) if (o[st] && o[st].value_std != null) return o[st]; return null; }
const atLimit = (sid, p) => { const o = cell(sid, p); for (const st of CENTRAL) { const m = o[st]; if (m && m.censored === '<' && m.value_std == null && m.dl_std != null && m.qa !== 'flagged') return m.dl_std; } return null; };
const stat = (sid, p, st) => { const m = cell(sid, p)[st]; return m ? m.value_std : null; };
let noAge = 0;
const isLast = () => $('#clk').value === 'last', lastY = s => +(+s.last_waste_y).toFixed(1);
const lastTxt = s => s.waste_status === 'active' ? tr('active') : s.waste_status === 'inactive' ? (s.last_waste_y == null ? tr('inactive') : +s.last_waste_y < 1 ? tr('inactive under a year') : trn(lastY(s), 'inactive {n} year', 'inactive {n} years')) : '';
const whenTxt = s => isLast() ? (s.waste_status === 'active' ? tr('when active') : undated(s) ? tr('when inactive, last waste not dated') : +s.last_waste_y < 1 ? tr('within a year of the last waste') : trn(lastY(s), '{n} year after the last waste', '{n} years after the last waste')) : tr('{t} after the first waste', {t: ageTxt(s)});
const undated = s => s.waste_status === 'inactive' && s.last_waste_y == null;
const onClock = s => isLast() ? s.waste_status !== 'not stated' : hasAge(s);
function points(p) {
 const out = []; noAge = 0;
 for (const s of META.samples) {
  const site = SITE[s.site_id];
  if (!onClock(s)) { if (p === 'bodcod' ? (central(s.sample_id, 'bod5') && central(s.sample_id, 'cod')) : central(s.sample_id, p)) noAge++; continue; }
  if (p === 'bodcod') {
   const b = central(s.sample_id, 'bod5'), c = central(s.sample_id, 'cod');
   if (!b || !c) continue;
   const fl = b.qa === 'flagged' || c.qa === 'flagged';
   out.push({s, site, v: b.value_std / c.value_std, flag: fl, note: fl ? [b.note, c.note].filter(Boolean).join('; ') : '', rep: `${tr('BOD5')} ${b.value_reported} / ${tr('COD')} ${c.value_reported}`, loc: c.location, statName: tr('ratio of central values')});
   continue;
  }
  const m = central(s.sample_id, p);
  if (!m) continue;
  out.push({s, site, v: m.value_std, lo: stat(s.sample_id, p, 'min'), hi: stat(s.sample_id, p, 'max'), flag: m.qa === 'flagged', note: m.note, rep: `${m.value_reported} ${m.unit_reported === '-' ? '' : m.unit_reported}`, loc: m.location, statName: m.statistic === 'single' ? tr('single measurement') : m.statistic === 'not stated' ? tr('statistic not stated') : s.n > 1 ? tr('{s} of {n}', {s: tr(m.statistic), n: nf(s.n)}) : tr(m.statistic), u: unitTxt(m.unit_std)});
 }
 return out;
}
function niceStep(raw) { const e = 10 ** Math.floor(Math.log10(raw)), f = raw / e; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * e; }
const tl = v => dec(v >= 1e6 ? v / 1e6 + 'M' : v >= 1e3 ? v / 1e3 + 'k' : +v.toPrecision(3));

// landfills in government monitoring whose dates or status are known: one small mark each
let RL = [];
const regJson = (() => { let w; return () => w ||= fetch(ROOT + 'assets/data/regulators.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('regulators ' + r.status); return r.json(); }); })();
function regPoints(p) {
 if (!$('#rgp').checked) return [];
 return RL.map(f => {
  const pick = k => f.v[k] || null, active = f.state === 'active', a = isLast() ? (active ? 0 : f.ly) : f.fy;
  if (a == null || (isLast() && !active && f.state !== 'inactive')) return null;
  if (p === 'bodcod') { const b = pick('bod5'), c = pick('cod'); return b && c && c[4] > 0 && !c[7] ? {f, a, active, v: b[4] / c[4], below: !!b[7], n: Math.min(b[0], c[0])} : null; }
  const x = pick(p); return x ? {f, a, active, v: x[4], below: !!x[7], n: x[0]} : null;
 }).filter(d => d && d.v > 0);
}
let screen = [];
function draw() {
 if (!META) return;
 const svg = $('#chart'), fig = $('#fig'), W = fig.clientWidth, H = fig.clientHeight;
 const p = $('#par').value, lin = isLin(p) || !$('#lg').checked, show = $('#flg').checked;
 $('#lg').disabled = isLin(p);
 const all = points(p), pts = show ? all : all.filter(d => !d.flag), hidden = all.length - pts.length;
 const U = p === 'bodcod' ? '' : unitOf(p) || ((pts.find(d => d.u && d.u !== tr('not stated')) || {}).u || '');
 const last = isLast();
 svg.setAttribute('aria-label', (last ? tr('{p} against years since the last waste, {n} samples', {p: P[p][0], n: nf(pts.length)}) : tr('{p} against years since the first waste, {n} samples', {p: P[p][0], n: nf(pts.length)})));
 $('#lgt').hidden = last || !pts.some(d => d.s.age_qual === '>');
 CONT.forEach((c, i) => { const el = $('#n-c' + i); if (el) el.textContent = '(' + pts.filter(d => (CTY[d.site.country] || {}).continent === c).length + ')'; });
 const ageNote = noAge ? ' · ' + (last ? trn(noAge, '{n} sample not plotted, operating status not reported', '{n} samples not plotted, operating status not reported') : trn(noAge, '{n} sample not plotted, opening date not reported', '{n} samples not plotted, opening date not reported')) : '';
 if (!pts.some(d => lin || d.v > 0)) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="ax">${hidden ? tr('No plottable values for this parameter (all flagged)') : tr('No plottable values for this parameter')}</text>`; $('#readout').textContent = ageNote.replace(/^ · /, ''); screen = []; return; }
 if (W < 160) return;   // not laid out yet, or the page is going away
 const narrow = W < 520, mg = {l: narrow ? 50 : 72, r: narrow ? 14 : 28, t: 18, b: 50};
 const iw = W - mg.l - mg.r, ih = H - mg.t - mg.b;
 const rp = regPoints(p), yearsOf = d => last ? +d.s.last_waste_y : +d.s.age_y, isActive = d => d.s.waste_status === 'active';
 const far = Math.max(0, ...pts.filter(d => !last || !undated(d.s)).map(yearsOf), ...rp.map(d => d.a)), xmax = Math.max(10, last ? Math.ceil(far * 1.04 / 5) * 5 : Math.ceil(far * 1.06 / 10) * 10);
 if ($('#n-rg')) $('#n-rg').textContent = '(' + rp.length + ')';
 // counting from the last waste, active landfills have no years to show: they get a band of their own, one column each
 const band = last ? Math.round(iw * (narrow ? .5 : .46)) : 0, gap = last ? (narrow ? 16 : 26) : 0, bx = mg.l + band + gap;
 const nodate = last ? [...new Set(pts.filter(d => undated(d.s)).map(d => d.s.site_id))] : [], strip = nodate.length ? (narrow ? 46 : 84) : 0, bw = iw - band - gap - (strip ? strip + gap : 0);
 const X = a => bx + a / xmax * bw;
 const cols = last ? [...new Map(pts.filter(isActive).map(d => [d.s.site_id, Math.max(...OF[d.s.site_id].filter(hasAge).map(s => +s.age_y), -1)]).concat(rp.filter(d => d.active).map(d => [d.f.id, d.f.fy ?? -1]))).entries()].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).map(c => c[0]) : [];
 const colX = id => mg.l + 7 + (cols.indexOf(id) + .5) / cols.length * (band - 14);
 const sx = W - mg.r - strip, px = d => last && isActive(d) ? colX(d.s.site_id) : last && undated(d.s) ? sx + 6 + (nodate.indexOf(d.s.site_id) + .5) / nodate.length * (strip - 12) : X(yearsOf(d)), rx = d => last && d.active ? colX(d.f.id) : X(d.a);
 const vals = pts.flatMap(d => [d.v, d.lo, d.hi]).concat(rp.map(d => d.v)).filter(v => v != null && (lin || v > 0));
 let Y, ticks = [];
 if (!lin) {
  const a0 = Math.log10(Math.min(...vals)), a1 = Math.log10(Math.max(...vals)), span = Math.max(a1 - a0, 0.6);
  const y0 = a0 - span * 0.08, y1 = a1 + span * 0.08;
  Y = v => mg.t + ih - (Math.log10(v) - y0) / (y1 - y0) * ih;
  const decades = Math.ceil(y1) - Math.floor(y0), mult = decades > 4 ? [1] : [1, 2, 5];
  for (let k = Math.floor(y0); k <= Math.ceil(y1); k++) for (const f of mult) { const v = f * 10 ** k, lv = Math.log10(v); if (lv >= y0 && lv <= y1) ticks.push(+v.toPrecision(3)); }
  if (narrow && ticks.length > 5) ticks = ticks.filter((_, i) => i % 2 === 0);
 } else {
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1; lo -= pad; hi += pad;
  if (p === 'bodcod') { lo = 0; hi = Math.max(hi, 1); }
  const st = niceStep((hi - lo) / 5), t0 = Math.floor(lo / st) * st, t1 = Math.ceil(hi / st) * st;
  Y = v => mg.t + ih - (v - t0) / (t1 - t0) * ih;
  for (let t = t0; t <= t1 + st / 2; t += st) ticks.push(+t.toFixed(10));
 }
 const xstep = last ? (narrow && xmax > 15 ? 10 : 5) : (narrow || xmax > 60) ? 20 : 10;
 let g = last ? `<rect x="${mg.l}" y="${mg.t}" width="${band}" height="${ih}" fill="var(--ink)" fill-opacity=".045"/>${strip ? `<rect x="${sx}" y="${mg.t}" width="${strip}" height="${ih}" fill="var(--ink)" fill-opacity=".045"/>` : ''}` : '';
 for (const t of ticks) g += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--rule)"/><text class="ax" x="${mg.l - 8}" y="${Y(t) + 4}" text-anchor="end">${esc(lin ? fmt(t) : tl(t))}</text>`;
 let xs = xstep; while (X(xs) - X(0) < 26 && xs < xmax) xs *= 2;   // keep the year labels apart on a phone
 for (let a = 0; a <= xmax; a += xs) g += `<line x1="${X(a)}" x2="${X(a)}" y1="${mg.t + ih}" y2="${mg.t + ih + 5}" stroke="var(--mute)"/><text class="ax" x="${X(a)}" y="${mg.t + ih + 20}" text-anchor="middle">${a}</text>`;
 if (last) g += `<line x1="${mg.l}" x2="${mg.l + band}" y1="${mg.t + ih}" y2="${mg.t + ih}" stroke="var(--mute)"/><text class="ax" x="${mg.l + band / 2}" y="${mg.t + ih + 20}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${tr('Active')}</text>` + (strip ? `<line x1="${sx}" x2="${sx + strip}" y1="${mg.t + ih}" y2="${mg.t + ih}" stroke="var(--mute)"/><text class="ax" x="${sx + strip / 2}" y="${mg.t + ih + 20}" text-anchor="middle">${narrow ? tr('no date') : tr('Inactive, no date')}</text>` : '');
 g += `<line x1="${last ? bx : mg.l}" x2="${bx + bw}" y1="${mg.t + ih}" y2="${mg.t + ih}" stroke="var(--mute)"/>`;
 g += `<text class="ax" x="${bx + bw / 2}" y="${H - 8}" text-anchor="middle">${last ? (narrow ? tr('Years since last waste') : tr('Inactive: years since last waste placement')) : narrow ? tr('Years since first waste') : tr('Years since first waste placement, at sampling (oldest waste, not the average)')}</text>`;
 g += `<text class="ax" transform="translate(14 ${mg.t + ih / 2}) rotate(-90)" text-anchor="middle">${esc(P[p][0] + (U ? ' (' + U + ')' : ''))}${lin ? '' : tr(', log scale')}</text>`;
 screen = [];
 for (const d of rp) {
  const x = rx(d), y = Y(d.v), ca = d.f.country === 'CA', c = ca ? 'var(--c-na)' : 'var(--c-eu)', st = d.f.state === 'inactive' ? `fill="none" stroke="${c}" stroke-width="1.6"` : `fill="${c}" fill-opacity=".5"`;
  g += ca ? `<rect x="${(x - 3).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="6" height="6" ${st}/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" ${st}/>`;
  if (d.below) g += `<path d="M${x.toFixed(1)} ${(y + 4).toFixed(1)}v6m-2.5 -2.5l2.5 2.5l2.5 -2.5" fill="none" stroke="${c}" stroke-width="1.3"/>`;
  screen.push({x, y, r: d});
 }
 // a landfill sampled dozens of times gets smaller points, drawn first, so one long record does not hide the others
 const per = {}; for (const d of pts) per[d.site.site_id] = (per[d.site.site_id] || 0) + 1;
 const long = d => per[d.site.site_id] > 20;
 const sorted = [...pts].sort((a, b) => long(b) - long(a) || a.flag - b.flag);
 for (const d of sorted) {
  if (!lin && !(d.v > 0)) continue;   // a zero has no place on a log scale
  const x = px(d), y = Y(d.v), c = ccol(d.site.country), z = long(d) ? .52 : 1;
  if (d.lo != null && d.hi != null && (lin || d.lo > 0)) g += `<path d="M${x} ${Y(d.lo)}V${Y(d.hi)}M${x - 4} ${Y(d.lo)}H${x + 4}M${x - 4} ${Y(d.hi)}H${x + 4}" stroke="${c}" stroke-width="1.5" opacity=".8" fill="none"/>`;
  if (!last && d.s.age_qual === '>') g += `<path d="M${x + 8} ${y}H${x + 22}M${x + 18} ${y - 4}L${x + 23} ${y}L${x + 18} ${y + 4}" stroke="var(--mute)" stroke-width="1.5" fill="none"/>`;
  g += mark((CTY[d.site.country] || {}).continent, x, y, d.flag ? `fill="var(--bg)" stroke="${c}" stroke-width="${z < 1 ? 1.2 : 2}"` : `fill="${c}" stroke="var(--bg)" stroke-width="${z < 1 ? .6 : 2}"`, z);
  if (d.s.waste_status === 'inactive' && z === 1) g += `<path d="M${x - 2.8} ${y}H${x + 2.8}" stroke="${d.flag ? c : 'var(--bg)'}" stroke-width="2"/>`;
  screen.push({x, y, d});
 }
 // the middle landfill of each side: every landfill counts once; what is flagged, not raw leachate or from hazardous waste stays out
 const mid = v => { const s = v.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
 const side = active => { const by = {}; for (const d of pts) if (isActive(d) === active && !d.flag && !String(d.s.tier).startsWith('C') && !d.site.site_type.startsWith('hazardous')) (by[d.s.site_id] ||= []).push(d.v);
  // a result below detection is not drawn, but it counts at its limit, as in the government monitoring records
  if (p !== 'bodcod') for (const s of META.samples) if (s.waste_status === (active ? 'active' : 'inactive') && !String(s.tier).startsWith('C') && !SITE[s.site_id].site_type.startsWith('hazardous') && !central(s.sample_id, p)) { const v = atLimit(s.sample_id, p); if (v != null) (by[s.site_id] ||= []).push(v); }
  const v = Object.values(by).map(mid).concat(rp.filter(d => d.active === active && d.f.waste !== 'special (hazardous)').map(d => d.v)); return {n: v.length, m: v.length ? mid(v) : null}; };
 const mo = last ? side(true) : null, mc = last ? side(false) : null;
 if (last) for (const [q, x0, x1] of [[mo, mg.l, mg.l + band], [mc, bx, W - mg.r]]) if (q.n > 2 && (lin || q.m > 0)) g += `<line x1="${x0}" x2="${x1}" y1="${Y(q.m)}" y2="${Y(q.m)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><path d="M${x0 + 8} ${mg.t + 11}h18" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><text class="lab" x="${x0 + 32}" y="${mg.t + 15}">${tr('median')} ${esc(fmt(q.m))}</text>`;
 const drawn = lin ? pts : pts.filter(d => d.v > 0), zeros = pts.length - drawn.length, firm = drawn.some(d => !d.flag) ? drawn.filter(d => !d.flag) : drawn, hiP = firm.reduce((a, b) => b.v > a.v ? b : a, firm[0]), loP = firm.reduce((a, b) => b.v < a.v ? b : a, firm[0]);
 for (const d of hiP === loP ? [hiP] : [hiP, loP]) {
  const x = px(d), y = Y(d.v), right = x > W - 150 || (last && x < mg.l + band && x > mg.l + band - 200);
  if (narrow && last && y < mg.t + 32) continue;   // no room beside the median's own label
  g += `<text class="lab" x="${right ? x - 10 : x + (!last && d.s.age_qual === '>' ? 28 : 10)}" y="${y + (d === hiP ? -9 : 17)}" text-anchor="${right ? 'end' : 'start'}">${esc(short(d.site.name))}</text>`;
 }
 g += `<circle id="hl" r="9" fill="none" stroke="var(--ink)" stroke-width="1.5" visibility="hidden"/>`;
 svg.innerHTML = g;
 const sites = new Set(pts.map(d => d.s.site_id)).size, ctys = new Set(pts.map(d => d.site.country)).size, u = U ? ' ' + U : '';
 const from = tr('{s} from {l} in {c}', {s: trn(pts.length, '{n} sample', '{n} samples'), l: trn(sites, '{n} landfill', '{n} landfills'), c: trn(ctys, '{n} country', '{n} countries')}) + (rp.length ? tr(', plus {n} from government monitoring', {n: nf(rp.length)}) : '');
 const kept = (hidden ? ' · ' + trn(hidden, '{n} flagged value hidden', '{n} flagged values hidden') : '') + (zeros ? ' · ' + trn(zeros, '{n} zero not drawn on the log scale', '{n} zeros not drawn on the log scale') : '') + ageNote, one = d => `${short(d.site.name)}, ${fmt(d.v)}${u} ${whenTxt(d.s)}`;
 $('#readout').textContent = last && mo.n > 2 && mc.n > 2 ? tr('Median landfill: {a} when active ({na} landfills), {b} when inactive ({nb})', {a: fmt(mo.m) + u, na: nf(mo.n), b: fmt(mc.m) + u, nb: nf(mc.n)}) + ` · ${from}${kept}`
  : `${from} · ${tr('highest:')} ${one(hiP)} · ${tr('lowest:')} ${one(loP)}${kept}`;
}
const span4 = (a, b) => a.slice(0, 4) === b.slice(0, 4) ? a.slice(0, 4) : tr('{a} to {b}', {a: a.slice(0, 4), b: b.slice(0, 4)});   // years
function tip(e) {
 const svg = $('#chart'), r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
 let best = null, bd = 18;
 for (const s of screen) { const dd = Math.hypot(s.x - x, s.y - y); if (dd < bd) { bd = dd; best = s; } }
 const t = $('#tip'), hl = $('#hl');
 if (!best) { t.hidden = true; if (hl) hl.setAttribute('visibility', 'hidden'); return; }
 const d = best.d, p = $('#par').value;
 if (best.r) { const f = best.r.f; hl.setAttribute('cx', best.x); hl.setAttribute('cy', best.y); hl.setAttribute('visibility', 'visible'); t.innerHTML = `<b>${esc(f.name)}</b>, ${esc(program(f))}, ${tr('government monitoring')}<br>${trn(best.r.n, 'Median {v} of {n} result', 'Median {v} of {n} results', {v: `<b>${best.r.below ? '&lt;' : ''}${esc(fmt(best.r.v))} ${esc(unitOf(p))}</b>`})}<br>${esc(f.state === 'active' ? tr('Active') : f.state === 'inactive' ? tr('Inactive, last waste {y}', {y: f.closed}) : f.state === 'mixed' ? tr('Mixed: older part inactive, last waste {y}', {y: f.closed}) : tr('Status not stated'))}${f.opened ? tr(', first waste {y}', {y: esc(f.opened)}) : ''}<br>${tr('Sampled')} ${esc(span4(f.first, f.last))}<br>${tr('Waste:')} ${esc(trList(f.waste))}`; t.hidden = false; place(best, t); return; }
 hl.setAttribute('cx', best.x); hl.setAttribute('cy', best.y); hl.setAttribute('visibility', 'visible');
 t.innerHTML = `<b>${esc(d.site.name)}</b>, ${esc(cname(d.site.country))}<br>${esc(sdesc(d.s))}<br>${esc(hasAge(d.s) ? tr('First waste {t} before', {t: ageTxt(d.s)}) : tr('First waste not dated'))}${lastTxt(d.s) ? '; ' + esc(lastTxt(d.s)) : ''}<br><b>${esc(fmt(d.v))} ${esc(unitOf(p) || d.u || '')}</b> (${esc(d.statName)})${d.lo != null ? `<br>${tr('Range {a} to {b}', {a: esc(fmt(d.lo)), b: esc(fmt(d.hi))})}` : ''}<br>${tr('As reported:')} ${esc(d.rep)}<br>${esc(srcShort(d.s.source_id))}, ${esc(d.loc)}${d.flag ? `<br><span class="q">${tr('Flagged:')} ${esc(d.note)}</span>` : '<br>' + tr('Unverified')}`;
 t.hidden = false; place(best, t);
}
function place(best, t) {
 const fw = $('#fig').clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
 let lx = best.x + 14, ly = best.y - th / 2;
 if (lx + tw > fw - 4) lx = best.x - tw - 14;
 t.style.left = Math.max(4, lx) + 'px'; t.style.top = Math.max(4, Math.min(ly, $('#fig').clientHeight - th - 4)) + 'px';
}

function rows() {
 const fp = $('#fpar').value, fc = $('#fcty').value, fq = $('#fqa').value, fs = $('#fsite').value;
 return M.filter(m => (!fp || m.parameter === fp) && (!fc || SITE[SMP[m.sample_id].site_id].country === fc) && (!fs || SMP[m.sample_id].site_id === fs) && (!fq || m.qa === fq));
}
function renderRecords() {
 const R = rows(), per = window.innerWidth < 600 ? 15 : 40, pages = Math.max(1, Math.ceil(R.length / per));
 page = Math.min(page, pages - 1);
 const slice = R.slice(page * per, page * per + per);
 $('#rtab tbody').innerHTML = slice.map(m => {
  const s = SMP[m.sample_id], site = SITE[s.site_id], src = SRC[m.source_id];
  return `<tr><td data-l="${tr('Landfill')}">${esc(short(site.name))}<span class="small mute" style="display:block">${esc(sdesc(s))}</span></td><td class="num" data-l="${tr('Years since first waste')}">${hasAge(s) ? esc((s.age_qual === '>' ? '>' : '') + nf(+(+s.age_y).toFixed(1))) : `<span class="mute">${tr('not reported')}</span>`}${lastTxt(s) ? `<span class="small mute" style="display:block">${esc(lastTxt(s))}</span>` : ''}</td><td data-l="${tr('Parameter')}">${esc(P[m.parameter] ? P[m.parameter][0] : m.parameter)}</td><td data-l="${tr('Statistic')}">${esc(tr(m.statistic))}</td><td class="num" data-l="${tr('Value')}">${esc(valTxt(m))}</td><td data-l="${tr('Unit')}">${esc(m.value_std == null && m.dl_std == null ? '' : unitOf(m.parameter, m))}</td><td data-l="${tr('As reported')}">${esc(m.value_reported)} ${esc(m.unit_reported === '-' ? '' : m.unit_reported)}</td><td data-l="${tr('Source')}"><a href="${esc(srcLink(src))}">${esc(srcShort(m.source_id))}</a>, ${esc(m.location)}</td><td data-l="${tr('QA')}">${m.qa === 'flagged' ? `<span class="pill f">${tr('Flagged')}</span><span class="qn">${esc(m.note)}</span>` : `<span class="pill">${tr('Unverified')}</span>`}</td></tr>`;
 }).join('');
 $('#pinfo').textContent = R.length ? tr('Rows {a} to {b} of {n}', {a: nf(page * per + 1), b: nf(page * per + slice.length), n: nf(R.length)}) : tr('No rows match these filters');
 $('#prev').disabled = page === 0; $('#next').disabled = page >= pages - 1;
}
let spage = 0, SROWS = null;
const plain = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function renderSites() {
 SROWS ||= META.sites.map(s => { const smps = OF[s.site_id] || [], srcs = [...new Set(smps.map(x => x.source_id))]; return {s, smp: smps[0], srcs, text: plain([s.site_id, s.name, s.region, cname(s.country), (CTY[s.country] || {}).en, s.site_type, s.status, tr(s.site_type), tr(s.status), ...srcs.map(srcShort)].join(' '))}; });
 const want = plain($('#sfind').value).split(/\s+/).filter(Boolean), L = SROWS.filter(r => want.every(w => r.text.includes(w))), per = window.innerWidth <= 600 ? 6 : 20, pages = Math.max(1, Math.ceil(L.length / per));
 spage = Math.max(0, Math.min(spage, pages - 1));
 $('#sinfo').textContent = L.length ? tr('Landfills {a} to {b} of {n}', {a: nf(spage * per + 1), b: nf(Math.min(L.length, spage * per + per)), n: nf(L.length)}) : tr('No matching landfill found. Try a country or a town.');
 $('#sprev').disabled = spage === 0; $('#snext').disabled = spage >= pages - 1;
 $('#stab tbody').innerHTML = L.slice(spage * per, spage * per + per).map(({s, smp, srcs}) => {
  const op = s.opened && s.closed ? tr('{a} to {b}', {a: s.opened, b: s.closed}) : s.opened ? (s.status === 'active' ? tr('{y} to present', {y: s.opened}) : tr('opened {y}', {y: s.opened}))
   : s.closed ? tr('last waste {y}', {y: s.closed}) : hasAge(smp) ? (smp.age_qual === '>' ? tr('over {a} years', {a: nf(smp.age_y)}) : tr('{a} years at sampling', {a: nf(smp.age_y)})) : tr('not reported');
  return `<tr><td data-l="${tr('Site ID')}">${esc(s.site_id)}</td><td data-l="${tr('Name')}"><a href="index.html#${esc(s.site_id.toLowerCase())}">${esc(s.name)}</a></td><td data-l="${tr('Region')}">${esc(s.region)}, ${esc(cname(s.country))}</td><td data-l="${tr('Type')}">${esc(tr(s.site_type))}</td><td data-l="${tr('Status')}">${esc(tr(s.status))}</td><td data-l="${tr('Operated')}">${esc(op)}</td><td data-l="${tr('Leachate handling')}">${esc(tr(s.operation))}</td><td data-l="${tr('Notes')}">${esc(s.notes)}</td><td data-l="${tr('Source')}">${srcs.map(i => `<a href="${esc(srcLink(SRC[i]))}">${esc(srcShort(i))}</a>`).join('<br>')}</td></tr>`;
 }).join('');
}
function renderSources(all) {
 const L = META.sources, few = 12;
 $('#srcs').innerHTML = L.map((s, i) => all || i < few ? `<li>${esc(s.citation)}. <a href="${esc(srcLink(s))}">${s.doi ? 'doi:' + esc(s.doi) : tr('open the source')}</a></li>` : '').join('');
 $('#srcall').hidden = L.length <= few; $('#srcall').textContent = all ? tr('Show the first {n} only', {n: few}) : tr('Show all {n}', {n: nf(L.length)}); $('#srcall').setAttribute('aria-expanded', !!all);
}
const csvCell = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
const toCsv = (head, data) => [head.join(','), ...data.map(r => head.map(h => csvCell(r[h])).join(','))].join('\n');
function measCsv() {
 const head = ['measurement_id','site_id','site_name','country','sample_id','sample_kind','sample_tier','date_start','date_end','age_y','age_qual','age_basis','waste_status','last_waste_y','waste_scope','parameter','statistic','value_reported','unit_reported','censored','dl_std','value_std','unit_std','basis','source_id','doi','url','location','extraction','qa','note'];
 return toCsv(head, rows().map(m => { const s = SMP[m.sample_id], site = SITE[s.site_id], src = SRC[m.source_id]; return {...m, site_id: site.site_id, site_name: site.name, country: site.country, sample_kind: s.kind, sample_tier: s.tier, date_start: s.date_start, date_end: s.date_end, age_y: s.age_y, age_qual: s.age_qual, age_basis: s.age_basis, waste_status: s.waste_status, last_waste_y: s.last_waste_y, waste_scope: s.waste_scope, doi: src.doi, url: src.url}; }));
}
const sitesCsv = () => toCsv(Object.keys(META.sites[0]), META.sites);
const templateCsv = () => 'source_doi,location_in_source,site_name,country_iso,subdivision_iso,site_type,status,year_opened,year_closed,sample_point,cell_or_area_sampled,sample_kind,n,date_start,date_end,years_since_first_waste,age_basis,waste_status,years_since_last_waste,parameter,statistic,value_as_printed,unit_as_printed,basis,fraction,censored,detection_limit,method,extraction_method,extractor,notes\n10.xxxx/example,Table 2,Example landfill,CA,CA-ON,landfill,active,1995,,collection sump,whole landfill,composite,12,2021-01,2021-12,26,since opening,active,0,nh3n,mean,1250,mg N/L,as N,total,false,,APHA 4500-NH3,table,initials,';
async function copy(text, label, msgId = '#cpmsg', boxId = '#copybox') {
 const msg = $(msgId), box = $(boxId);
 try { await navigator.clipboard.writeText(text); msg.textContent = tr('{x} copied to the clipboard.', {x: label}); box.hidden = true; }
 catch (e) { box.value = text; box.hidden = false; box.focus(); box.select(); msg.textContent = tr('Copying was blocked here. The CSV is in the box below: select all and copy it.'); }
}

// ---------- regulators' landfills: assets/data/regulators.json for the list, data/regulators/summary.csv for the table ----------
let REG = null, GS = [], GF = {}, gpage = 0, gwait = null;
function parseCsv(t) {
 const out = []; let row = [], cell = '', q = false;
 for (let i = 0; i < t.length; i++) {
  const c = t[i];
  if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
  else if (c === '"') q = true;
  else if (c === ',') { row.push(cell); cell = ''; }
  else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = ''; }
  else if (c !== '\r') cell += c;
 }
 if (cell || row.length) { row.push(cell); out.push(row); }
 const [head, ...rest] = out;
 return rest.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const lim = t => { const below = t.startsWith('<'); return {v: parseFloat(below ? t.slice(1) : t), below}; };
const gtxt = x => (x.below ? '<' : '') + fmt(x.v);
const gkey = r => r.parameter || r.group + '|' + r.label;
const program = f => tr(f.program === 'ECCC' ? 'Canada, federal' : f.program === 'BC' ? 'British Columbia' : 'England');
function loadReg() {
 return gwait ||= Promise.all([regJson(), fetch(ROOT + 'data/regulators/summary.csv', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('summary ' + r.status); return r.text(); })]).then(([reg, csv]) => {
  REG = reg;
  for (const f of reg.landfills) GF[f.id] = f;
  GS = parseCsv(csv).filter(r => GF[r.landfill_id]).map(r => Object.assign(r, {q: ['min', 'p25', 'median', 'p75', 'max'].map(k => lim(r[k]))}));
  const P3 = Object.values(reg.programs), n = P3.reduce((a, p) => a + p.results, 0);
  $('#gintro').textContent = tr('{l} landfills and {n} raw leachate results, from {who}. Each row summarizes all results for one parameter at one landfill. These are laboratory results as reported to the regulator. LixiviATLAS classified the sampling points and standardized the units. The results have not been checked against laboratory certificates.', {l: nf(reg.landfills.length), n: nf(n), who: P3.map(p => tr(p.owner.replace('Province of British Columbia, ', 'British Columbia\'s '))).join('; ')});
  const groups = {};
  for (const r of GS) { const g = groups[r.group] ||= new Map(), k = gkey(r), o = g.get(k) || {label: r.label, n: 0}; o.n++; g.set(k, o); }
  const first = Object.keys(reg.params);
  $('#gpar').innerHTML = `<option value="">${tr('All parameters')}</option>` + Object.entries(groups).sort((a, b) => (b[0] === 'Main parameters') - (a[0] === 'Main parameters') || (b[0] === 'PFAS') - (a[0] === 'PFAS') || a[0].localeCompare(b[0])).map(([g, m]) => `<optgroup label="${esc(tr(g))}">${[...m].sort((a, b) => (first.indexOf(a[0]) + 1 || 999) - (first.indexOf(b[0]) + 1 || 999) || byName(paramTxt(a[1].label), paramTxt(b[1].label))).map(([k, o]) => `<option value="${esc(k)}">${esc(paramTxt(o.label))} (${nf(o.n)})</option>`).join('')}</optgroup>`).join('');
  $('#gsite').innerHTML = `<option value="">${tr('All landfills')}</option>` + Object.keys(reg.programs).map(k => `<optgroup label="${esc(program({program: k}))}">${reg.landfills.filter(f => f.program === k).map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</optgroup>`).join('');
  $('#gprog').innerHTML = `<option value="">${tr('All')}</option>` + Object.keys(reg.programs).map(k => `<option value="${esc(k)}">${esc(program({program: k}))}</option>`).join('');
  $('#gpar').value = 'cod';
  renderReg();
 }).catch(e => { $('#gread').textContent = tr('The monitoring summary could not load ({e}).', {e: e.message}); });
}
function grows() {
 const p = $('#gpar').value, l = $('#gsite').value, g = $('#gprog').value, w = $('#gwst').value, st = $('#gst').value;
 const R = GS.filter(r => (!p || gkey(r) === p) && (!l || r.landfill_id === l) && (!g || GF[r.landfill_id].program === g) && (!w || /household|municipal/i.test(GF[r.landfill_id].waste)) && (!st || GF[r.landfill_id].state === st));
 return p ? R.sort((a, b) => a.q[2].below - b.q[2].below || b.q[2].v - a.q[2].v) : R;
}
function renderReg() {
 const R = grows(), p = $('#gpar').value, per = window.innerWidth < 600 ? 8 : 30, pages = Math.max(1, Math.ceil(R.length / per)), lin = p === 'ph';
 gpage = Math.min(gpage, pages - 1);
 const pos = R.flatMap(r => r.q.map(x => x.v)).filter(v => v > 0 || lin), f = lin ? v => v : v => Math.log10(Math.max(v, lo)), lo = Math.min(...pos), hi = Math.max(...pos), a = f(lo), b = f(hi), w = window.innerWidth <= 600 ? 170 : 220;
 const X = v => (5 + (b > a ? (f(v) - a) / (b - a) : .5) * (w - 10)).toFixed(1), one = p && R.length > 1;
 $('#gtab').classList.toggle('one', !!p);
 $('#gscale').innerHTML = one ? `${tr('Spread')}${lin ? '' : tr(', log scale')}<span class="ends"><span>${esc(fmt(lo))}</span><span>${esc(fmt(hi))}</span></span>` : tr('Spread');
 $('#gtab tbody').innerHTML = R.slice(gpage * per, gpage * per + per).map(r => {
  const f0 = GF[r.landfill_id], [mn, q1, md, q3, mx] = r.q;
  const svg = one ? `<svg class="strip" viewBox="0 0 ${w} 20" aria-hidden="true"><line x1="${X(mn.v)}" x2="${X(mx.v)}" y1="10" y2="10"/><rect x="${X(q1.v)}" y="4" width="${Math.max(1.5, X(q3.v) - X(q1.v)).toFixed(1)}" height="12"/>${md.below ? `<circle cx="${X(md.v)}" cy="10" r="4"/>` : `<path d="M${X(md.v)} 2V18"/>`}</svg>` : '';
  return `<tr><td data-l="${tr('Landfill')}"><a href="index.html#${esc(r.landfill_id.toLowerCase())}">${esc(f0.name)}</a><span class="small mute" style="display:block">${esc(program(f0))}${f0.state === 'not stated' ? '' : ' · ' + esc(f0.state === 'active' ? tr('active') : f0.state === 'inactive' ? tr('inactive, last waste {y}', {y: f0.closed}) : tr('mixed, older part ended {y}', {y: f0.closed}))}</span></td><td data-l="${tr('Parameter')}">${esc(paramTxt(r.label))}</td><td class="num" data-l="${tr('Results')}">${esc(Number(r.n).toLocaleString(LOC))}${+r.n_below ? `<span class="small mute" style="display:block">${esc(tr('{n} below', {n: nf(r.n_below)}))}</span>` : ''}</td><td class="num" data-l="${tr('Lowest')}">${esc(gtxt(mn))}</td><td class="num" data-l="25%">${esc(gtxt(q1))}</td><td class="num" data-l="${tr('Median')}"><b>${esc(gtxt(md))}</b></td><td class="num" data-l="75%">${esc(gtxt(q3))}</td><td class="num" data-l="${tr('Highest')}">${esc(gtxt(mx))}</td><td data-l="${tr('Unit')}">${esc(r.unit === 'pH units' ? '' : r.unit.replace(/^u/, 'µ'))}</td><td data-l="${tr('Spread')}">${svg}</td><td data-l="${tr('Sampled')}">${esc(span4(r.first, r.last))}</td></tr>`;
 }).join('');
 const lab = p && R.length ? paramTxt(R[0].label) : '', un = R.length ? R[0].unit.replace(/^u/, 'µ') : '', md = R.filter(r => !r.q[2].below).map(r => r.q[2].v).sort((x, y) => x - y);
 $('#gread').textContent = !R.length ? tr('No landfill matches these filters.') : one ? tr('{p}: {n} landfills. Median of landfill medians: {m}. Highest median: {top}.', {p: lab, n: nf(R.length), m: R.length - md.length > R.length / 2 ? tr('below detection') : fmt(quantile(R.map(r => r.q[2].v).sort((x, y) => x - y), .5)) + ' ' + un, top: `${GF[R[0].landfill_id].name}, ${gtxt(R[0].q[2])} ${un}`}) : trn(R.length, '{n} row. Select a parameter to rank the landfills.', '{n} rows. Select a parameter to rank the landfills.');
 $('#ginfo').textContent = R.length ? tr('Rows {a} to {b} of {n}', {a: nf(gpage * per + 1), b: nf(Math.min(R.length, gpage * per + per)), n: nf(R.length)}) : '';
 $('#gprev').disabled = gpage === 0; $('#gnext').disabled = gpage >= pages - 1;
}
const quantile = (v, q) => { const i = q * (v.length - 1), k = Math.floor(i); return v[k] + (v[Math.min(k + 1, v.length - 1)] - v[k]) * (i - k); };
function regCsv() {
 const head = ['landfill_id', 'name', 'program', 'waste', 'waste_status', 'parameter', 'label', 'group', 'unit', 'n', 'n_below', 'min', 'p25', 'median', 'p75', 'max', 'first', 'last'];
 return toCsv(head, grows().map(r => { const f = GF[r.landfill_id]; return Object.assign({}, r, {name: f.name, program: f.program === 'ECCC' ? 'Canada, federal' : f.program === 'BC' ? 'British Columbia' : 'England', waste: f.waste, waste_status: f.state}); }));
}

function init([meta, packed, cfg]) {
 META = meta;
 for (const s of meta.sites) SITE[s.site_id] = s;
 for (const s of meta.samples) { SMP[s.sample_id] = s; (OF[s.site_id] ||= []).push(s); }
 const ms = M = unpack(packed);
 for (const s of meta.sources) SRC[s.source_id] = s;
 for (const c of meta.countries || []) { c.en = c.name; c.name = countryTxt(c); CTY[c.code] = c; }
 $('#k-src').textContent = meta.sources.length; $('#k-site').textContent = meta.sites.length; $('#k-smp').textContent = nf(meta.samples.length);
 $('#k-val').textContent = ms.length.toLocaleString(LOC); $('#k-flag').textContent = nf(ms.filter(m => m.qa === 'flagged').length);
 const ver = 'v' + String(meta.version || '').replace(/-.*$/, ''), nS = meta.sources.length, codes = [...new Set(meta.sites.map(s => s.country))];
 const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'], nw = n => (LANG === 'en' && words[n]) || nf(n);
 $('#proto').textContent = tr('Prototype {v} · pilot data from {n} papers and reports · single extraction, not yet verified · not for citation', {v: ver, n: nw(nS)});
 $('#ver').textContent = ver; $('#nsrc').textContent = nw(nS); $('#built').textContent = meta.generated || ''; $('#tag').textContent = tr('Prototype {v}', {v: ver});
 if (cfg && cfg.plan_url) { $('#planlink').href = cfg.plan_url; $('#planbox').hidden = false; }
 const nLf = meta.sites.filter(s => /landfill/.test(s.site_type)).length, nDs = meta.sites.filter(s => /dump/.test(s.site_type) && !/landfill/.test(s.site_type)).length;
 $('#sitecount').textContent = tr('{n} sites ({a}, {b}) in {c} countries and territories', {n: nw(meta.sites.length).replace(/^./, c => c.toUpperCase()), a: trn(nLf, '{n} landfill', '{n} landfills'), b: trn(nDs, '{n} dumpsite', '{n} dumpsites'), c: nw(codes.length)});
 const conts = CONT.filter(c => codes.some(k => (CTY[k] || {}).continent === c));
 $('#legend').insertAdjacentHTML('afterbegin', conts.map(c => { const i = CONT.indexOf(c), cs = codes.filter(k => CTY[k].continent === c).map(cname).sort(byName); return `<span><i class="sw" style="background:${CCOL[c]}${c === 'North America' ? ';border-radius:2px' : c === 'Oceania' ? ';border-radius:1px;transform:rotate(45deg) scale(.86)' : ''}"></i><span>${esc(tr(c))}<span class="mute">: ${esc(listed(cs))}</span> <b id="n-c${i}" class="mute"></b></span></span>`; }).join(''));
 $('#fcty').insertAdjacentHTML('beforeend', codes.map(k => [k, cname(k)]).sort((a, b) => byName(a[1], b[1])).map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join(''));
 const present = new Set(ms.map(m => m.parameter));
 const opts = ORDER.filter(p => present.has(p) || p === 'bodcod');
 $('#par').innerHTML = menu(opts);
 $('#par').value = 'cod';
 $('#fpar').innerHTML = `<option value="">${tr('All')}</option>` + menu(ORDER.filter(p => present.has(p)));
 $('#fsite').insertAdjacentHTML('beforeend', meta.sites.map(s => [s.site_id, short(s.name) + ', ' + cname(s.country)]).sort((a, b) => byName(a[1], b[1])).map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join(''));
 draw(); renderRecords(); renderSites(); renderSources(false); fromHash();
 regJson().then(r => {
  RL = r.landfills.filter(f => f.fy != null || f.state === 'active' || f.ly != null);
  if (!RL.length) return;
  $('#legend').insertAdjacentHTML('beforeend', '<span><i class="sw" style="width:7px;height:7px;background:var(--c-eu);opacity:.6"></i>' + tr('Landfill in government monitoring, hollow when inactive') + ' <b id="n-rg" class="mute"></b></span><span><svg width="10" height="16" aria-hidden="true"><circle cx="5" cy="4" r="3" fill="var(--c-eu)" opacity=".6"/><path d="M5 8v6m-2.5 -2.5l2.5 2.5l2.5 -2.5" fill="none" stroke="var(--c-eu)" stroke-width="1.3"/></svg>' + tr('Median below detection, shown at its limit') + '</span>');
  $('#rgpl').hidden = false; draw();
 }).catch(() => { /* the chart stands without them */ });
 addEventListener('hashchange', fromHash);
 const ro = new ResizeObserver(() => draw()); ro.observe($('#fig'));
}
$('#par').addEventListener('change', draw);
$('#clk').addEventListener('change', draw);
$('#flg').addEventListener('change', draw);
$('#lg').addEventListener('change', draw);
$('#rgp').addEventListener('change', draw);
$('#chart').addEventListener('pointermove', tip);
$('#chart').addEventListener('pointerdown', tip);
$('#chart').addEventListener('pointerleave', () => { $('#tip').hidden = true; const h = $('#hl'); if (h) h.setAttribute('visibility', 'hidden'); });
function fromHash() {
 if (/^#reg-/i.test(location.hash)) { const id = location.hash.slice(5).toUpperCase(); loadReg().then(() => { const k = Object.keys(GF).find(x => x.toUpperCase() === id); if (!k) return; $('#gsite').value = k; $('#gpar').value = ''; $('#gprog').value = ''; $('#gwst').value = ''; $('#gst').value = ''; gpage = 0; renderReg(); $('#regulators').scrollIntoView(); }); return; }
 const id = location.hash.slice(1).toUpperCase();
 if (!SITE[id]) return;
 $('#fsite').value = id; $('#fcty').value = ''; $('#fpar').value = ''; $('#fqa').value = ''; page = 0; renderRecords();
 $('#records').scrollIntoView();
}
for (const id of ['#fpar', '#fcty', '#fsite', '#fqa']) $(id).addEventListener('change', () => { page = 0; renderRecords(); });
for (const id of ['#gpar', '#gsite', '#gprog', '#gwst', '#gst']) $(id).addEventListener('change', () => { if (id === '#gsite') $('#gpar').value = $(id).value ? '' : 'cod'; gpage = 0; renderReg(); });
$('#gprev').addEventListener('click', () => { gpage--; renderReg(); });
$('#gnext').addEventListener('click', () => { gpage++; renderReg(); });
$('#sprev').addEventListener('click', () => { spage--; renderSites(); });
$('#snext').addEventListener('click', () => { spage++; renderSites(); });
$('#sfind').addEventListener('input', () => { spage = 0; renderSites(); });
$('#srcall').addEventListener('click', () => renderSources($('#srcall').getAttribute('aria-expanded') !== 'true'));
$('#cpg').addEventListener('click', () => REG && copy(regCsv(), tr('Rows'), '#cpgmsg', '#copybox3'));
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); loadReg(); } }, {rootMargin: '900px'}).observe($('#regulators'));
$('#prev').addEventListener('click', () => { page--; renderRecords(); });
$('#next').addEventListener('click', () => { page++; renderRecords(); });
$('#totable').addEventListener('click', () => { const p = $('#par').value; $('#fpar').value = p === 'bodcod' ? 'bod5' : p; page = 0; renderRecords(); $('#records').scrollIntoView(); });
$('#cpm').addEventListener('click', () => META && copy(measCsv(), tr('Values')));
$('#cps').addEventListener('click', () => META && copy(sitesCsv(), tr('Landfills')));
$('#cpt').addEventListener('click', () => copy(templateCsv(), tr('Template'), '#cptmsg', '#copybox2'));
Promise.all([fetch(ROOT + 'assets/data/meta.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('meta ' + r.status); return r.json(); }), fetch(ROOT + 'assets/data/values.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('values ' + r.status); return r.json(); }), fetch(ROOT + 'atlas.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))])
 .then(init)
 .catch(e => { $('#readout').textContent = tr('Could not load the data files ({e}). The page needs assets/data/meta.json and assets/data/values.json.', {e: e.message}); });
}
