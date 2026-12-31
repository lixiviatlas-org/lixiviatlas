/* LixiviATLAS, the four views under the chart on the Explore page: a limit, two parameters, PFAS fingerprints and one
   landfill through the years. They draw assets/data/views.json, which loads when the first of them comes near the screen.
   lang.js and explore.js have to load first. */
{
const $ = s => document.querySelector(s), {P, CONT, CCOL, mark, esc} = window.EXPLORE;
const tick = v => v >= 1e6 ? dec(+(v / 1e6).toPrecision(3)) + 'M' : v >= 1e3 ? dec(+(v / 1e3).toPrecision(3)) + 'k' : dec(+v.toPrecision(3));
const quant = (a, q) => { const s = [...a].sort((x, y) => x - y), i = q * (s.length - 1), k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); }, med = a => quant(a, .5);
const nm = p => P[p][0].replace(/\s*[(（].*/, ''), un = p => P[p][3], full = p => P[p][1] === un(p) || !un(p) ? un(p) : P[p][1];
const low = t => /^\p{Lu}\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t;   // a name inside a sentence
// a colour of the page as three numbers, for the canvas
const col = n => { const t = document.createElement('i'); t.style.color = n; $('#pfas').append(t); const c = getComputedStyle(t).color; t.remove(); return c.match(/[\d.]+/g).slice(0, 3).map(x => c.startsWith('color(') ? x * 255 : +x); };
const rgb = a => `rgb(${a.map(Math.round).join()})`;

function start(D) {
 const F = D.fills, cont = f => (D.countries[F[f][2]] || [])[1], land = c => L10N.countries[c] || (D.countries[c] || [c])[0], place = f => `${F[f][1]}, ${land(F[f][2])}`;
 const V = {}; for (const p in D.medians) { const [f, x, b] = D.medians[p], low = new Set(b); V[p] = new Map(f.map((k, i) => [k, [x[i], low.has(i)]])); }
 const menu = L => [[tr('Main parameters and metals'), L.filter(p => !D.pfas.includes(p))], ['PFAS', L.filter(p => D.pfas.includes(p))]].map(([g, a]) => a.length ? `<optgroup label="${esc(g)}">${a.map(p => `<option value="${p}">${esc(nm(p))}</option>`).join('')}</optgroup>` : '').join('');
 const dot = (f, x, y, r, faint) => mark(cont(f), x, y, `fill="${CCOL[cont(f)] || 'var(--mute)'}" fill-opacity="${faint ? .25 : .82}"`, r);
 const keyOf = L => CONT.map(c => [c, L.filter(f => cont(f) === c).length]).filter(d => d[1]).map(([c, n]) => `<span><svg width="14" height="14" aria-hidden="true">${mark(c, 7, 7, `fill="${CCOL[c]}"`, .9)}</svg>${esc(tr(c))} (${nf(n)})</span>`).join('');

 // ---- pop-ups: HIT keeps the places of the marks of each drawing
 const HIT = new WeakMap(), tip = document.createElement('div'); tip.id = 'vtip'; tip.className = 'tip'; tip.hidden = true; document.body.append(tip);
 const hide = () => { tip.hidden = true; document.querySelectorAll('.vw .ring').forEach(r => r.setAttribute('visibility', 'hidden')); };
 function probe(svg, e, reach) {
  const b = svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, ring = svg.querySelector('.ring'); let o = null, m = reach;
  for (const q of HIT.get(svg) || []) { const d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; o = q; } }
  hide(); if (!o) return;
  if (ring) { ring.setAttribute('cx', o.x); ring.setAttribute('cy', o.y); ring.setAttribute('visibility', 'visible'); }
  tip.innerHTML = o.t(); tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight, X = b.left + o.x, Y = b.top + o.y;
  tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, X - w / 2)) + 'px'; tip.style.top = (Y - h - 14 > 8 ? Y - h - 14 : Y + 18) + 'px';
 }
 const tips = sel => { const r = $(sel), at = e => e.target.closest('svg'); r.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && at(e)) probe(at(e), e, 14); }); r.addEventListener('click', e => { if (at(e)) { e.stopPropagation(); probe(at(e), e, 24); } }); r.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); }); };
 addEventListener('scroll', hide, {passive: true}); document.addEventListener('click', hide);
 const RING = '<circle class="ring" r="8" fill="none" stroke="var(--ink)" stroke-width="2" visibility="hidden"/>';
 const line = (p, d) => `${esc(nm(p))}${LANG === 'fr' ? '\u00a0' : ''}: ${d[1] ? '&lt; ' : ''}${fmt(d[0])} ${esc(full(p))}`;

 // ---- 1. a limit
 const START = {nh3n: 500, cod: 1000, bod5: 100, cl: 1000, pfoa: 100, pfos: 100}, nice = v => +v.toPrecision(2), mids = p => [...V[p].values()].map(d => d[0]);
 $('#lpar').innerHTML = menu([...D.main, ...D.pfas].filter(p => p !== 'ph' && V[p].size >= 60)); $('#lpar').value = 'nh3n';
 let lim = START.nh3n, inv = null;
 function limit() {
  const p = $('#lpar').value, all = [...V[p]].filter(d => d[1][0] > 0), xs = all.map(d => d[1][0]), svg = $('#lsvg'), W = svg.clientWidth, H = 300, u = un(p); if (W < 50) return;
  const a = Math.log10(Math.min(...xs)) - .05, b = Math.log10(Math.max(...xs)) + .05, L = 8, R = W - 8, X = v => L + (Math.log10(v) - a) / (b - a) * (R - L), base = H - 34;
  inv = x => 10 ** (a + (Math.min(R, Math.max(L, x)) - L) / (R - L) * (b - a));
  let r = W < 500 ? 3.1 : 5, w, bins;
  for (;; r *= .93) { w = r * 2.3; const n = Math.floor((R - L) / w); bins = Array.from({length: n + 1}, () => []); for (const d of all) bins[Math.min(n, Math.floor((X(d[1][0]) - L) / w))].push(d); if (Math.max(...bins.map(k => k.length)) * w < base - 34 || r < 1.2) break; }
  const hit = []; let g = '';
  for (let e = Math.ceil(a); e <= b; e++) g += `<line x1="${X(10 ** e)}" x2="${X(10 ** e)}" y1="${base}" y2="${base + 5}" stroke="var(--mute)"/><text x="${Math.min(W - 14, Math.max(12, X(10 ** e)))}" y="${base + 20}" text-anchor="middle">${tick(10 ** e)}</text>`;
  g += `<line x1="${L}" x2="${R}" y1="${base}" y2="${base}" stroke="var(--mute)"/>`;
  bins.forEach((k, i) => k.sort((m, n) => CONT.indexOf(cont(m[0])) - CONT.indexOf(cont(n[0]))).forEach(([f, d], j) => { const x = +(L + (i + .5) * w).toFixed(1), y = +(base - (j + .5) * w - 1).toFixed(1); g += dot(f, x, y, +(r * .16).toFixed(3), d[0] <= lim); hit.push({x, y, t: () => `<b>${esc(place(f))}</b><br>${line(p, d)}`}); }));
  const x = X(Math.min(10 ** b, Math.max(10 ** a, lim))), left = x > W - 130;
  svg.innerHTML = g + `<line x1="${x}" x2="${x}" y1="12" y2="${base}" stroke="var(--ink)" stroke-width="2"/><rect x="${x - 11}" y="2" width="22" height="22" rx="6" fill="var(--ink)"/><path d="M${x - 3} 8v10M${x + 3} 8v10" stroke="var(--bg)" stroke-width="2"/><text class="l" x="${left ? x - 17 : x + 17}" y="18" text-anchor="${left ? 'end' : 'start'}" style="font-weight:600">${fmt(lim)} ${esc(u)}</text>` + RING;
  HIT.set(svg, hit);
  const v = mids(p), over = v.filter(k => k > lim).length, p90 = quant(v, .9), s = Math.round(over / v.length * 100);
  $('#lun').textContent = u; if (document.activeElement !== $('#lval')) $('#lval').value = nice(lim);
  $('#lsay').textContent = tr('{p}: {a}% of {n} landfills are over {v} {u}.', {p: nm(p), a: nf(over && !s ? +(over / v.length * 100).toFixed(1) : s), n: nf(v.length), v: fmt(lim), u});
  $('#lsub').textContent = p90 > lim ? tr('Nine in ten landfills are under {v} {u}. A plant that removes {r}% would bring all nine under the limit.', {v: fmt(p90), u, r: nf(Math.ceil((1 - lim / p90) * (lim / p90 < .01 ? 1e4 : 100)) / (lim / p90 < .01 ? 100 : 1))}) : tr('Nine in ten landfills are under this limit without treatment.');
  $('#lkey').innerHTML = keyOf(all.map(d => d[0]));
 }
 const drag = e => { lim = nice(inv(e.clientX - $('#lsvg').getBoundingClientRect().left)); $('#lval').value = lim; limit(); };
 $('#lsvg').addEventListener('pointerdown', e => { hide(); $('#lsvg').setPointerCapture(e.pointerId); drag(e); });
 $('#lsvg').addEventListener('pointermove', e => { if (e.buttons) drag(e); else if (e.pointerType === 'mouse') probe($('#lsvg'), e, 10); });
 $('#lsvg').addEventListener('pointerleave', hide);
 $('#lval').addEventListener('input', e => { if (+e.target.value > 0) { lim = +e.target.value; limit(); } });
 $('#lpar').addEventListener('change', e => { const p = e.target.value; lim = START[p] || nice(med(mids(p))); limit(); });

 // ---- 2. two parameters
 const PRE = [['cod', 'bod5'], ['cl', 'nh3n'], ['cl', 'ec'], ['pfos', 'pfoa'], ['ph', 'fe']], both = [...D.main, ...D.pfas];
 $('#px').innerHTML = $('#py').innerHTML = menu(both); $('#px').value = 'cod'; $('#py').value = 'bod5';
 $('#pchips').innerHTML = PRE.map(([x, y], i) => `<button class="vchip" type="button" data-i="${i}">${esc(tr('{y} and {x}', {y: nm(y), x: low(nm(x))}))}</button>`).join('');
 const ranks = a => { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = []; for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) r[o[k][1]] = (i + j - 1) / 2; i = j; } return r; };
 const spear = (a, b) => { const x = ranks(a), y = ranks(b), m = (a.length - 1) / 2; let s = 0, u = 0, v = 0; x.forEach((k, i) => { s += (k - m) * (y[i] - m); u += (k - m) ** 2; v += (y[i] - m) ** 2; }); return s / Math.sqrt(u * v); };
 function pair() {
  const px = $('#px').value, py = $('#py').value, svg = $('#psvg'), W = svg.clientWidth, H = W < 500 ? 380 : 480; if (W < 50) return; svg.setAttribute('height', H);
  $('#pchips').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', PRE[i][0] === px && PRE[i][1] === py));
  const lx = px === 'ph', ly = py === 'ph', d = [...V[px]].map(([f, v]) => ({f, a: v, b: V[py].get(f)})).filter(k => k.b && !k.a[1] && !k.b[1] && (lx || k.a[0] > 0) && (ly || k.b[0] > 0)).map(k => ({f: k.f, x: k.a[0], y: k.b[0]}));
  const none = px === py ? tr('Choose two different parameters.') : d.length < 10 ? tr('Fewer than ten landfills report both.') : '';
  if (none) { svg.innerHTML = ''; HIT.set(svg, []); $('#psay').textContent = none; $('#psub').textContent = ''; $('#pkey').innerHTML = ''; return; }
  const ax = (vals, lin, p0, p1) => { const f = lin ? v => v : Math.log10, v = vals.map(f), a = Math.min(...v), b = Math.max(...v), pad = (b - a) * .05 || .1, s = x => p0 + (f(x) - a + pad) / (b - a + 2 * pad) * (p1 - p0), t = []; if (lin) for (let k = Math.ceil(a - pad); k <= b + pad; k++) t.push(k); else for (let e = Math.floor(a - pad); e <= b + pad; e++) for (const q of b - a < 2 ? [1, 2, 5] : [1]) { const k = q * 10 ** e; if (f(k) >= a - pad && f(k) <= b + pad) t.push(k); } return {s, t, a: a - pad, b: b + pad}; };
  const l = 46, r = W - 10, t = 26, bt = H - 42, A = ax(d.map(k => k.x), lx, l, r), B = ax(d.map(k => k.y), ly, bt, t); let g = `<clipPath id="pc"><rect x="${l}" y="${t}" width="${r - l}" height="${bt - t}"/></clipPath>`, lab = '';
  for (const k of A.t) g += `<line x1="${A.s(k)}" x2="${A.s(k)}" y1="${t}" y2="${bt}" stroke="var(--rule)"/><text x="${A.s(k)}" y="${bt + 18}" text-anchor="middle">${tick(k)}</text>`;
  for (const k of B.t) g += `<line x1="${l}" x2="${r}" y1="${B.s(k)}" y2="${B.s(k)}" stroke="var(--rule)"/><text x="${l - 6}" y="${B.s(k) + 4}" text-anchor="end">${tick(k)}</text>`;
  const same = !lx && !ly && un(px) === un(py);
  if (same) for (const q of px === 'cod' && py === 'bod5' ? [.5, .1, .02] : [10, 1, .1, .01]) {
   const x0 = 10 ** A.a, x1 = 10 ** A.b; g += `<line clip-path="url(#pc)" x1="${A.s(x0)}" y1="${B.s(x0 * q)}" x2="${A.s(x1)}" y2="${B.s(x1 * q)}" stroke="var(--ink)" stroke-dasharray="2 5" stroke-width="1.3"/>`;
   let xe = x1 * .8, ye = xe * q; if (B.s(ye) < t + 12) { ye = 10 ** (B.b - (B.b - B.a) * .05); xe = ye / q; }
   if (A.s(xe) > l + 60 && B.s(ye) < bt - 4) lab += `<text class="l" x="${A.s(xe) - 6}" y="${B.s(ye) - 5}" text-anchor="end">${esc(tr('ratio {q}', {q: fmt(q)}))}</text>`;
  }
  const z = W < 500 ? .6 : .78, hit = d.map(k => ({...k, X: +A.s(k.x).toFixed(1), Y: +B.s(k.y).toFixed(1)}));
  svg.innerHTML = g + hit.map(k => dot(k.f, k.X, k.Y, z)).join('') + lab + `<text x="${(l + r) / 2}" y="${H - 6}" text-anchor="middle" style="fill:var(--ink)">${esc(listed([nm(px), full(px)].filter(Boolean)))}</text><text x="0" y="14" style="fill:var(--ink)">${esc(listed([nm(py), full(py)].filter(Boolean)))}</text>` + RING;
  HIT.set(svg, hit.map(k => ({x: k.X, y: k.Y, t: () => `<b>${esc(place(k.f))}</b><br>${line(px, [k.x])}<br>${line(py, [k.y])}${same ? '<br>' + esc(tr('ratio {q}', {q: fmt(k.y / k.x)})) : ''}`})));
  const s = spear(d.map(k => k.x), d.map(k => k.y)), n = {x: low(nm(px)), y: low(nm(py))}, m = Math.abs(s);
  $('#psay').textContent = m < .25 ? tr('Knowing {x} says little about {y}.', n)
   : s > 0 ? (m >= .8 ? tr('Landfills high in {x} are almost always high in {y}.', n) : m >= .5 ? tr('Landfills high in {x} are usually high in {y}.', n) : tr('Landfills high in {x} tend to be high in {y}, with many exceptions.', n))
   : (m >= .8 ? tr('Landfills high in {x} are almost always low in {y}.', n) : m >= .5 ? tr('Landfills high in {x} are usually low in {y}.', n) : tr('Landfills high in {x} tend to be low in {y}, with many exceptions.', n));
  $('#psub').textContent = tr('{n} landfills report both. Correlation {s}.', {n: nf(d.length), s: dec(s.toFixed(2))}) + (same ? (LANG === 'zh' ? '' : ' ') + tr('Median ratio of {y} to {x}: {q}.', {...n, q: fmt(med(d.map(k => k.y / k.x)))}) : '');
  $('#pkey').innerHTML = keyOf(d.map(k => k.f));
 }
 $('#pchips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { [$('#px').value, $('#py').value] = PRE[b.dataset.i]; hide(); pair(); } });
 for (const i of ['#px', '#py']) $(i).addEventListener('change', pair);
 tips('#psvg');

 // ---- 3. PFAS: one row per landfill, one column per compound
 const Q = D.pfas, GR = [[tr('Carboxylic acids'), 11], [tr('Sulfonic acids'), 7], [tr('Fluorotelomers'), 5], [tr('Sulfonamides'), 3]], typ = Q.map(p => med(mids(p)));
 const HM = F.map((_, f) => ({f, v: Q.map(p => V[p].get(f))})).filter(r => r.v.filter(Boolean).length >= 10).map(r => ({...r, sum: r.v.reduce((a, d) => a + (d && !d[1] ? d[0] : 0), 0)}));
 // Similar rows side by side: Ward's clustering of the profiles (logs, less each landfill's own mean), and at every join the two groups are turned so that the closest ends touch
 {
  const X = HM.map(r => { const l = r.v.map(d => d ? Math.log10(Math.max(d[0], .01)) : null), k = l.filter(v => v != null), m = k.reduce((a, b) => a + b, 0) / k.length; return l.map(v => v == null ? null : v - m); });
  const mid = Q.map((_, j) => med(X.map(r => r[j]).filter(v => v != null))); X.forEach(r => r.forEach((v, j) => { if (v == null) r[j] = mid[j]; }));
  const gap = (a, b) => a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0); let G = X.map((c, i) => ({c, L: [i]}));
  const cost = (a, b) => gap(a.c, b.c) * a.L.length * b.L.length / (a.L.length + b.L.length), T = G.map((a, i) => G.map((b, j) => j < i ? cost(a, b) : 1 / 0));
  for (let left = G.length; left > 1; left--) {
   let m = 1 / 0, i = 0, j = 0; for (let a = 1; a < G.length; a++) if (G[a]) for (let b = 0; b < a; b++) if (T[a][b] < m) { m = T[a][b]; i = a; j = b; }
   const a = G[j], b = G[i], end = (x, y) => gap(X[x], X[y]), [p, q] = [[a.L, b.L], [a.L, [...b.L].reverse()], [[...a.L].reverse(), b.L], [[...a.L].reverse(), [...b.L].reverse()]].sort((x, y) => end(x[0].at(-1), x[1][0]) - end(y[0].at(-1), y[1][0]))[0], n = a.L.length + b.L.length;
   G[j] = {c: a.c.map((v, k) => (v * a.L.length + b.c[k] * b.L.length) / n), L: [...p, ...q]}; G[i] = null; for (let k = 0; k < G.length; k++) { T[Math.max(i, k)][Math.min(i, k)] = 1 / 0; if (G[k] && k !== j) T[Math.max(j, k)][Math.min(j, k)] = cost(G[k], G[j]); }
  }
  G.find(Boolean).L.forEach((k, i) => { HM[k].i = i; });
 }
 let fo = [...HM].sort((a, b) => a.i - b.i), fr = HM.reduce((a, b) => b.sum > a.sum ? b : a), fc = Q.indexOf('pfoa'), at = null;
 $('#flede').textContent = tr('{n} landfills down, {m} compounds across. Move over the chart to read each landfill.', {n: nf(HM.length), m: Q.length});
 function prints() {
  const cv = $('#fcv'), W = cv.clientWidth; if (W < 50) return; const nar = W < 560, bar = 92, rh = nar ? 1.8 : 2, foot = 74, H = Math.round(bar + rh * fo.length + foot), dp = Math.min(3, devicePixelRatio || 1);
  cv.style.height = H + 'px'; cv.width = W * dp; cv.height = H * dp; const c = cv.getContext('2d'), v = n => col(`var(${n})`); c.scale(dp, dp);
  const ink = rgb(v('--ink')), mute = rgb(v('--mute')), h0 = v('--h0'), h1 = v('--h1'), nd = rgb(v('--nd')), act = rgb(v('--link')), C = Object.fromEntries(CONT.map(k => [k, rgb(col(CCOL[k]))])), font = getComputedStyle(cv).fontFamily;
  const st = 8, gap = 5, cw = (W - st - gap * 4) / Q.length, bw = cw - (nar ? .6 : 1.5), cx = []; { let x = st + gap, k = 0; for (const [, n] of GR) { for (let i = 0; i < n; i++) { cx[k++] = x; x += cw; } x += gap; } }
  const shade = z => { const t = Math.min(1, Math.max(0, (Math.log10(z) + .5) / 4.5)); return rgb(h0.map((a, i) => a + (h1[i] - a) * t)); };
  fo.forEach((r, i) => { const y = bar + i * rh; c.fillStyle = C[cont(r.f)] || mute; c.fillRect(0, y, st - 3, rh + .3); r.v.forEach((d, j) => { if (d) { c.fillStyle = d[1] ? nd : shade(d[0]); c.fillRect(cx[j], y, bw, rh + .3); } }); });
  const ys = z => Math.max(1, Math.min(1, Math.max(0, (Math.log10(z) + .5) / 4.8)) * (bar - 26));
  fr.v.forEach((d, j) => { if (d) { c.fillStyle = d[1] ? nd : j === fc ? ink : act; const h = ys(d[0]); c.fillRect(cx[j], bar - 6 - h, bw, h); } c.fillStyle = mute; c.fillRect(cx[j], bar - 7 - ys(typ[j]), bw, 2); });
  c.strokeStyle = ink; c.lineWidth = 1.5; c.strokeRect(.75, bar + fo.indexOf(fr) * rh - 2, W - 1.5, rh + 4);
  c.textBaseline = 'middle'; c.font = `${nar ? 10.5 : 13}px ${font}`; Q.forEach((p, j) => { c.save(); c.translate(cx[j] + cw / 2, bar + rh * fo.length + 6); c.rotate(-Math.PI / 2); c.textAlign = 'right'; c.fillStyle = j === fc ? ink : mute; c.fillText(nm(p), 0, 0); c.restore(); });
  c.font = `13px ${font}`; c.fillStyle = mute; c.textAlign = 'left'; { let k = 0; for (const [t, n] of GR) { if (c.measureText(t).width < n * cw) c.fillText(t, cx[k], 7); k += n; } }
  at = (X, Y) => { let j = cx.findIndex(z => X < z + cw); if (j < 0) j = Q.length - 1; return [fo[Math.min(fo.length - 1, Math.max(0, Math.floor((Y - bar) / rh)))], j]; };
  const d = fr.v[fc], big = fr.v.map((z, j) => [z && !z[1] ? z[0] : 0, j]).sort((a, b) => b[0] - a[0]).slice(0, 3).filter(z => z[0]), name = nm(Q[fc]);
  $('#fsay').textContent = place(fr.f);
  $('#fsub').textContent = (!d ? tr('{p}: not measured.', {p: name}) : d[1] ? tr('{p}: below {v} ng/L.', {p: name, v: fmt(d[0])}) : tr('{p}: {v} ng/L.', {p: name, v: fmt(d[0])})) + (LANG === 'zh' ? '' : ' ') + tr('Highest: {x} ng/L.', {x: listed(big.map(([z, j]) => `${nm(Q[j])} ${fmt(z)}`))});
  $('#framp').innerHTML = `1 <i style="width:110px;height:12px;display:inline-block;background:linear-gradient(90deg,${[1, 10, 100, 1000, 10000].map(shade).join()})"></i> ${nf(10000)} ng/L`;
 }
 const read = e => { if (!at) return; const b = $('#fcv').getBoundingClientRect(), [r, j] = at(e.clientX - b.left, e.clientY - b.top); if (r !== fr || j !== fc) { fr = r; fc = j; prints(); } };
 for (const k of ['pointermove', 'pointerdown']) $('#fcv').addEventListener(k, read);
 $('#fcv').addEventListener('keydown', e => { const m = {ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]}[e.key]; if (!m) return; e.preventDefault(); fr = fo[Math.min(fo.length - 1, Math.max(0, fo.indexOf(fr) + m[0]))]; fc = Math.min(Q.length - 1, Math.max(0, fc + m[1])); prints(); });
 $('#fsort').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of $('#fsort').children) x.setAttribute('aria-pressed', x === b); const k = b.dataset.v, w = r => CONT.indexOf(cont(r.f)); fo = [...HM].sort(k === 'sim' ? (a, b) => a.i - b.i : k === 'sum' ? (a, b) => b.sum - a.sum : (a, b) => w(a) - w(b) || byName(land(F[a.f][2]), land(F[b.f][2])) || b.sum - a.sum); prints(); });

 // ---- 4. one landfill through the years
 const Y = D.years, len = f => Math.max(...Object.values(Y[f]).map(s => s[0].length)), list = Object.keys(Y).sort((a, b) => len(b) - len(a) || byName(place(a), place(b)));
 $('#ysel').innerHTML = list.map(f => `<option value="${f}">${esc(tr('{name} ({n} years)', {name: place(f), n: len(f)}))}</option>`).join('');
 function years() {
  const f = $('#ysel').value, L = Object.entries(Y[f]), y0 = Math.min(...L.map(s => s[1][0][0])), y1 = Math.max(...L.map(s => s[1][0].at(-1))), box = $('#ypan');
  $('#ysay').textContent = tr('{name}, {a} to {b}', {name: F[f][1], a: y0, b: y1});
  $('#ysub').textContent = `${land(F[f][2])} · ${F[f][3] ? tr('from government monitoring') : tr('from papers and reports')}`;
  box.innerHTML = L.map(([p, s], i) => `<div><h3>${esc(nm(p))}</h3><p>${esc(full(p))} · ${esc(tr('{n} years of results', {n: s[0].length}))}</p><svg class="plot" height="150" data-i="${i}" role="img" aria-label="${esc(tr('{p} by year, {a} to {b}', {p: nm(p), a: s[0][0], b: s[0].at(-1)}))}"></svg></div>`).join('');
  box.querySelectorAll('svg').forEach(svg => {
   const [p, [ys, vs]] = L[svg.dataset.i], W = svg.clientWidth, H = 150, l = W < 200 ? 34 : 40, r = W - 8, t = 10, b = H - 24; if (W < 50) return;
   let a = Math.log10(Math.min(...vs)), z = Math.log10(Math.max(...vs)); const m = Math.max(0, 1 - (z - a)) / 2 + .06; a -= m; z += m;
   const X = y => +(l + (y - y0) / Math.max(1, y1 - y0) * (r - l)).toFixed(1), S = v => +(b - (Math.log10(v) - a) / (z - a) * (b - t)).toFixed(1); let g = '';
   for (let e = Math.floor(a); e <= z; e++) for (const q of z - a < 1.7 ? [1, 3] : [1]) { const v = q * 10 ** e, k = Math.log10(v); if (k >= a && k <= z) g += `<line x1="${l}" x2="${r}" y1="${S(v)}" y2="${S(v)}" stroke="var(--rule)"/><text x="${l - 6}" y="${S(v) + 4}" text-anchor="end">${tick(v)}</text>`; }
   const step = [1, 2, 5, 10, 20, 40].find(k => k / Math.max(1, y1 - y0) * (r - l) > 42) || 40; for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) g += `<text x="${X(y)}" y="${H - 6}" text-anchor="middle">${y}</text>`;
   svg.innerHTML = g + `<path d="${ys.map((y, i) => (i && y - ys[i - 1] < 4 ? 'L' : 'M') + X(y) + ' ' + S(vs[i])).join('')}" fill="none" stroke="var(--link)" stroke-width="1.6" stroke-opacity=".55"/>` + ys.map((y, i) => `<circle cx="${X(y)}" cy="${S(vs[i])}" r="3" fill="var(--link)"/>`).join('') + RING;
   HIT.set(svg, ys.map((y, i) => ({x: X(y), y: S(vs[i]), t: () => `<b>${y}</b><br>${line(p, [vs[i]])}`})));
  });
 }
 tips('#ypan'); $('#ysel').addEventListener('change', years);

 const all = () => { limit(); pair(); prints(); years(); }; let w = innerWidth;
 all(); addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; hide(); all(); } });
 document.fonts?.ready.then(prints); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', prints);
}
const near = new IntersectionObserver(e => {
 if (!e.some(x => x.isIntersecting)) return; near.disconnect();
 fetch(ROOT + 'assets/data/views.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('views ' + r.status); return r.json(); }).then(start)
  .catch(e => { console.error(e); $('#lsay').textContent = tr('The data for these views could not load. Reload the page to try again.'); });
}, {rootMargin: '900px'});
document.querySelectorAll('.vw').forEach(s => near.observe(s));
}
