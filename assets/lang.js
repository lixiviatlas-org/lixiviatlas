/* Language helpers, shared by every page and loaded before the page's own script.
   The English pages carry the text itself. For the others, scripts/build_languages.py writes /fr, /es and /zh from the
   English pages, and assets/i18n/<language>.js with the translations of the text that the scripts write. A text with
   no translation shows in English. Edit the translations in i18n/<language>.json, never in the pages made from them. */
const LANG = document.documentElement.lang || 'en', ROOT = document.documentElement.dataset.root || '';   // ROOT leads from this page to the top of the site
const L10N = window.L10N || {strings: {}, countries: {}};
const LOC = {fr: 'fr-CA', es: 'es-ES', zh: 'zh-CN'}[LANG] || 'en-US', COMMA = LANG === 'fr' || LANG === 'es';   // decimal comma
// tr('Under {a}', {a: 5}) looks the English text up and fills in the braces; trn picks the singular or the plural
const tr = (s, v) => { const t = L10N.strings[s] ?? s; return v ? t.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m) : t; };
const nf = (n, o) => Number(n).toLocaleString(LOC, o);
const trn = (n, one, many, v) => tr((LANG === 'fr' ? Math.abs(n) < 2 : +n === 1) ? one : many, {n: nf(n), ...v});
const fmt = v => v == null ? '' : (Math.abs(v) >= 100 ? nf(Math.round(v)) : nf(+v.toPrecision(3), {maximumFractionDigits: 6}));
const thousands = n => n < 1e4 ? nf(n) : LANG === 'zh' ? nf(n / 1e4, {maximumFractionDigits: 1}) + '万' : tr('{n}k', {n: nf(Math.round(n / 1e3))});
const dec = t => COMMA ? String(t).replace('.', ',') : String(t);   // a plain number with this language's decimal mark
const listed = a => a.join(LANG === 'zh' ? '、' : ', ');
const trList = t => tr(t) !== t ? tr(t) : listed(String(t).split(', ').map(x => tr(x)));   // 'household, commercial, inert'
const unitTxt = u => { const m = /^(\S+) as (.+)$/.exec(u || ''); return m ? tr('{u} as {x}', {u: m[1], x: tr(m[2])}) : tr(u || ''); };
const paramTxt = t => { const m = /^(.+), Total Recoverable$/.exec(t); return m && LANG !== 'en' ? tr('{x}, total recoverable', {x: tr(m[1])}) : tr(t); };
const countryTxt = c => L10N.countries[c.code] || c.name;
const byName = (a, b) => a.localeCompare(b, LOC);
// What people type: French and Spanish write 7,5 for seven and a half. A comma is then the decimal mark, and so is a
// single point (7.5), except in Spanish before exactly three digits, where 1.250 is one thousand two hundred and fifty.
function parseNum(t) {
 t = String(t).replace(/\s/g, '');
 if (!COMMA) return t.replace(/,/g, '');
 if (t.includes(',')) return t.replace(/\./g, '').replace(',', '.');
 return LANG === 'es' && /^[1-9]\d{0,2}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t;
}

// The language menu keeps the selected landfill (the part of the address after #), and closes on Esc or a click elsewhere
{
 const menu = document.querySelector('.lang');
 if (menu) {
  menu.addEventListener('click', e => { const a = e.target.closest('a'); if (a) a.hash = location.hash; });
  addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
 }
}
