/* LixiviATLAS, the Submit page. It writes an email from the form and stores nothing. lang.js has to load first. */
{
const $ = s => document.querySelector(s), TO = 'papers@lixiviatlas.org', val = id => $(id).value.trim(), esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const kind = () => $('input[name=kind]:checked').value, plain = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/æ/g, 'ae');
let LIST = null, paper = null;

function show() {
 for (const p of document.querySelectorAll('[data-kind]')) p.hidden = p.dataset.kind !== kind();
 $('#warn').hidden = $('#ready').hidden = true; if (kind() === 'fix') load();
}
const load = (() => { let w; return () => w ||= fetch(ROOT + 'assets/data/papers.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('papers ' + r.status); return r.json(); })
 .then(d => { LIST = d.papers.map(p => ({id: p[0], cite: p[1], url: p[2], n: p[3], bad: p[4], fills: p[5], key: plain(p[1] + ' ' + p[2])})); find(); })
 .catch(e => { console.error(e); w = null; warn(tr('The list of papers could not load. Reload the page to try again.')); }); })();
const warn = t => { $('#warn').textContent = t; $('#warn').hidden = !t; };

function find() {
 const words = plain(val('#find')).split(/\s+/).filter(Boolean), ul = $('#found'); if (!LIST || !words.length) { ul.hidden = true; return; }
 const hit = LIST.filter(p => words.every(w => p.key.includes(w)));
 ul.innerHTML = hit.slice(0, 30).map(p => `<li><button type="button" data-id="${p.id}">${esc(p.cite)}</button></li>`).join('') || `<li><button type="button" disabled>${esc(tr('No paper matches. It may not be in the atlas yet: send it as a paper.'))}</button></li>`;
 ul.hidden = false;
}
function pick(id) {
 paper = LIST.find(p => p.id === id); $('#found').hidden = true; const b = $('#picked'); b.hidden = false;
 const links = paper.fills.slice(0, 12).map(([i, n]) => `<a href="explore.html#${encodeURIComponent(i)}" target="_blank" rel="noopener">${esc(n)}</a>`), more = paper.fills.length - links.length;
 b.innerHTML = `<p><a href="${esc(paper.url)}" target="_blank" rel="noopener">${esc(paper.cite)}</a></p><p>${esc(trn(paper.n, '{n} value in the atlas', '{n} values in the atlas'))}${paper.bad ? esc(tr(', {n} of them flagged', {n: nf(paper.bad)})) : ''}${LANG === 'zh' ? '。' : '.'}</p><p>${esc(tr('See the values by landfill:'))} ${links.join(', ')}${more > 0 ? ' ' + esc(tr('and {n} more', {n: nf(more)})) : ''}</p>`;
}

function check() {
 const k = kind();
 if (k === 'paper' && !val('#link')) return ['#link', tr('Please give a DOI or a link.')];
 if (k === 'data' && !val('#country')) return ['#country', tr('Please give the country of the landfill.')];
 if (k === 'data' && !$('#may').checked) return ['#may', tr('Please confirm that you are allowed to share these results.')];
 if (k === 'data' && !$('#lic').checked) return ['#lic', tr('Please confirm that the results may be published under CC BY 4.0.')];
 if (k === 'fix' && !paper) return ['#find', tr('Please find and choose your paper first.')];
 if (k === 'fix' && !val('#verdict')) return ['#verdict', tr('Please choose an answer.')];
 if (!val('#name')) return ['#name', tr('Please give your name.')];
 return null;
}
function write() {
 const k = kind(), L = [], pair = (t, v) => { if (v) L.push(tr('{label}: {value}', {label: t, value: v})); }, pickTxt = id => val(id) ? $(id).selectedOptions[0].textContent : ''; let subject;
 if (k === 'paper') { subject = tr('A study for the atlas: {x}', {x: val('#link')}); pair(tr('DOI or link'), val('#link')); pair(tr('Notes'), val('#pnote')); }
 if (k === 'data') {
  const anon = $('#anon').checked; subject = tr('Leachate results from {x}', {x: anon || !val('#fill') ? val('#country') : val('#fill') + ', ' + val('#country')});
  pair(tr('Country'), val('#country')); pair(tr('Landfill'), val('#fill')); if (anon) L.push(tr('Please keep the landfill unnamed.'));
  pair(tr('Still taking waste when sampled'), pickTxt('#open')); pair(tr('Sampling dates'), val('#when')); pair(tr('Type of sample'), pickTxt('#what')); pair(tr('Notes'), val('#dnote'));
  L.push('', tr('I am allowed to share these results, and they may be published under CC BY 4.0.'), tr('The results are in the attached file.'));
 }
 if (k === 'fix') { subject = tr('My paper in the atlas, {id}', {id: paper.id}); pair(tr('Paper'), paper.cite); pair(tr('Number in the atlas'), paper.id); pair(tr('Answer'), pickTxt('#verdict')); pair(tr('Details'), val('#fnote')); }
 L.push('', $('#credit').checked ? tr('You may name me as a contributor in the release.') : tr('Please do not name me in the release.'), '', val('#name')); if (val('#org')) L.push(val('#org'));
 return {subject, body: L.join('\n')};
}
$('#form').addEventListener('submit', e => {
 e.preventDefault(); const bad = check(); if (bad) { $('#ready').hidden = true; warn(bad[1]); $(bad[0]).focus(); return; } warn('');
 const m = write(), link = b => `mailto:${TO}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(b)}`; let href = link(m.body.replace(/\n/g, '\r\n'));
 if (href.length > 1900) href = link(tr('(Paste the text from the page here.)'));   // some email apps cut a longer link
 $('#mail').value = `${tr('To')}: ${TO}\n${tr('Subject')}: ${m.subject}\n\n${m.body}`; $('#open-mail').href = href; $('#attach').hidden = kind() !== 'data'; $('#copied').textContent = ''; $('#ready').hidden = false; $('#readyh').focus();
});
$('#form').addEventListener('input', e => { if (!e.target.closest('#ready')) $('#ready').hidden = true; });
document.querySelectorAll('input[name=kind]').forEach(r => r.addEventListener('change', show));
$('#find').addEventListener('input', () => { paper = null; $('#picked').hidden = true; find(); });
$('#find').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('#found button[data-id]'); if (b && !$('#found').hidden) b.focus(); } });
$('#found').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) { pick(b.dataset.id); $('#verdict').focus(); $('#ready').hidden = true; } });
$('#copy').addEventListener('click', async () => { const t = $('#mail'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } $('#copied').textContent = tr('Copied'); });

// submit.html#S0123 opens the check of that paper, for links from elsewhere
function fromHash() {
 const id = location.hash.slice(1).toUpperCase(); if (id === 'DATA') { $('input[value=data]').checked = true; show(); return; }
 if (!/^S\d{4}$/.test(id)) return; $('input[value=fix]').checked = true; show(); load().then(() => { if (LIST && LIST.some(p => p.id === id)) pick(id); });
}
addEventListener('hashchange', fromHash); show(); fromHash();
}
