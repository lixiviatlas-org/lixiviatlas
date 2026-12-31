#!/usr/bin/env python3
"""Make the site in the other languages from the English pages.

The English pages (index.html, explore.html, compare.html, submit.html) and scripts are the originals. For each language in
LANGUAGES this writes

    <language>/index.html and the other pages               the page with its text translated
    assets/i18n/<language>.js                               the text that the scripts write, and the country names

from the translations in i18n/<language>.json, and it keeps the language menu, the links that tell search engines
about the other languages, and sitemap.xml up to date. Never edit the files it writes: change the English page or the
translation, then run

    python3 scripts/build_site_data.py          # runs this too
    python3 scripts/build_languages.py --missing   # lists the English text that has no translation yet, per language

A text without a translation shows in English, so the site never breaks because of a new sentence.
"""
import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://lixiviatlas.org/"
LANGUAGES = {"en": "English", "fr": "Français", "es": "Español", "zh": "简体中文"}   # code: the name in its own language
TAGS = {"zh": "zh-Hans"}   # what search engines and browsers want to read, where it differs from the folder
MENU = {"en": "Language", "fr": "Langue", "es": "Idioma", "zh": "语言"}
PAGES = ("index.html", "explore.html", "compare.html", "submit.html")
SCRIPTS = ("lang.js", "home.js", "explore.js", "views.js", "compare.js", "submit.js")

SPLIT = re.compile(r"(<!--.*?-->|<style.*?</style>|<script.*?</script>|<svg.*?</svg>|<[^>]+>)", re.S)
INLINE = {"a", "b", "i", "span", "code", "em", "strong", "svg", "img"}   # these stay inside a sentence; every other tag ends it
ALONE = {"svg", "img"}   # and these have no text inside
EMPTY = r"\s|<svg.*?</svg>|<img[^>]*>|<([a-z]+)[^>]*></\1>"
WORDS = re.compile(r"[^\W\d_]{2,}")
SAME = re.compile(r"LixiviATLAS|\S+@\S+|[mµ]g/L|µS/cm|mg/L × 1000|mS/cm × 1000|sources|sites|samples|measurements|regulators")   # the same in every language: units, addresses, names of tables
ATTR = re.compile(r'\b(aria-label|title|placeholder|alt)="([^"]*)"')
META = re.compile(r'(<meta (?:name="description"|property="og:(?:title|description|image:alt)") content=")([^"]*)(")')


def tag(token):
    m = re.match(r"<(/?)([a-z0-9]+)", token)
    return (m.group(2), bool(m.group(1))) if m else (None, False)


def nests(token):
    """The same, but None for a tag with nothing inside, such as a picture."""
    name, close = tag(token) if token.startswith("<") else (None, False)
    return (None if name in ALONE else name), close


def worded(text):
    return bool(WORDS.search(re.sub(r"<svg.*?</svg>|<[^>]+>|&[a-z]+;", " ", text, flags=re.S)))


def pieces(run):
    """Cut a run of text and inline tags into (text to keep, text to translate) pairs, ending with what is left over.

    A run with words of its own is one sentence, inline tags and all. A run of only links or spans, such as a menu, is cut
    into the text inside each of them."""
    parts, depth, own = [p for p in SPLIT.split(run) if p], 0, False
    for p in parts:
        name, close = nests(p)
        if name:
            depth += -1 if close else 1
        elif depth == 0 and not p.startswith("<") and WORDS.search(re.sub(r"&[a-z]+;", " ", p)):
            own = True
    if own:
        lead = re.match(r"(?:" + EMPTY + r")*", run, re.S).group(0)
        rest = run[len(lead):]
        tail = re.search(r"(?:" + EMPTY + r")*$", rest, re.S).group(0)
        return [(lead, rest[:len(rest) - len(tail)]), (tail, "")]
    out, keep, depth, inner = [], "", 0, ""
    for p in parts:
        name, close = nests(p)
        if name and close:
            depth -= 1
            if depth == 0:
                if worded(inner):
                    for k, t in pieces(inner):
                        out.append((keep + k, t))
                        keep = ""
                else:
                    keep += inner
                inner = ""
                keep += p
                continue
        if depth == 0:
            keep += p
        else:
            inner += p
        if name and not close:
            depth += 1
    return out + [(keep, "")]


def translate(html, look):
    """The page with every sentence and label passed through look(text)."""
    out, run = [], []

    def flush():
        text = "".join(run)
        run.clear()
        if not worded(text):
            out.append(text)
            return
        for keep, words in pieces(text):
            out.append(keep + (look(words) if words else ""))
    for p in SPLIT.split(html):
        name = tag(p)[0] if p.startswith("<") else None
        if p.startswith(("<style", "<script", "<!--")):
            flush()
            out.append(p)
        elif p.startswith("<") and name in INLINE:
            run.append(ATTR.sub(lambda m: f'{m.group(1)}="{look(m.group(2))}"' if worded(m.group(2)) else m.group(0), p))
        elif p.startswith("<"):
            flush()
            p = META.sub(lambda m: m.group(1) + look(m.group(2)) + m.group(3), p)
            out.append(ATTR.sub(lambda m: f'{m.group(1)}="{look(m.group(2))}"' if worded(m.group(2)) else m.group(0), p))
        else:
            run.append(p)
    flush()
    return "".join(out)


def address(lang, page):
    return SITE + ("" if lang == "en" else lang + "/") + ("" if page == "index.html" else page)


def between(html, name, new):
    a, b = f"<!-- {name} -->", f"<!-- end {name} -->"
    if a not in html or b not in html:
        sys.exit(f"A page has lost its {a} and {b} markers")
    return html[:html.index(a) + len(a)] + new + html[html.index(b):]


def common(html, lang, page):
    """The language menu and the links to the other languages, on a page of any language."""
    up = "" if lang == "en" else "../"
    alt = "\n" + "".join(f'<link rel="alternate" hreflang="{TAGS.get(k, k)}" href="{address(k, page)}">\n' for k in LANGUAGES)
    alt += f'<link rel="alternate" hreflang="x-default" href="{address("en", page)}">\n'
    rows = "".join(f'<li><a href="{up}{"" if k == "en" else k + "/"}{page}" hreflang="{TAGS.get(k, k)}" lang="{TAGS.get(k, k)}"' + (' aria-current="true"' if k == lang else "") + f">{v}</a></li>" for k, v in LANGUAGES.items())
    globe = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c4 4 4 9 0 13M8 1.5c-4 4-4 9 0 13"/></svg>'
    menu = f'<details class="lang"><summary aria-label="{MENU[lang]}: {LANGUAGES[lang]}">{globe}<span>{LANGUAGES[lang]}</span></summary><ul>{rows}</ul></details>'
    return between(between(html, "languages", alt), "language menu", menu)


def load(lang):
    path = ROOT / "i18n" / f"{lang}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def script(lang, words, seen):
    """assets/i18n/<language>.js: all the text but the sentences that only the pages use"""
    own = {k: v for k, v in words["text"].items() if v != k and not (k in seen and (len(k) > 60 or "<" in k))}
    return (f"/* Made by scripts/build_languages.py from i18n/{lang}.json: edit that file, not this one. */\n"
            "window.L10N = " + json.dumps({"strings": own, "countries": words["countries"]}, ensure_ascii=False, indent=0) + ";\n")


def used_by_scripts():
    """The English text inside tr('...') and trn(n, '...', '...') in the scripts."""
    lit = r"'((?:[^'\\]|\\.)*)'"
    seen = {}
    for name in SCRIPTS:
        code = re.sub(r"(?m)^\s*//.*$", "", (ROOT / "assets" / name).read_text(encoding="utf-8"))
        for m in re.finditer(r"\btr\(" + lit, code):
            seen[m.group(1).replace("\\'", "'")] = None
        for m in re.finditer(r"\btrn\([^']*?" + lit + r", " + lit, code):
            seen[m.group(1)] = seen[m.group(2)] = None
    return list(seen)


def build(pages):
    """Every file of the other languages, and the English pages with their menu: {path: text}. `pages` are the English ones."""
    out, missing = {}, {}
    pages = {n: common(html, "en", n) for n, html in pages.items()}
    bare = {n: between(between(html, "languages", ""), "language menu", "") for n, html in pages.items()}
    code, seen = used_by_scripts(), {}
    for html in bare.values():
        translate(html, lambda text: seen.setdefault(text, None) or text)
    only_here = {t: None for t in seen if t not in code}
    out.update(pages)
    for lang in LANGUAGES:
        if lang == "en":
            continue
        words, lost = load(lang), {}
        js = script(lang, words, only_here)
        mark = hashlib.sha256(js.encode("utf-8")).hexdigest()[:8]

        def look(text):
            if text not in words["text"] and not SAME.fullmatch(text):
                lost[text] = None
            return words["text"].get(text, text)
        for name, html in bare.items():
            html = translate(html, look)
            html = html.replace('<html lang="en">', f'<html lang="{lang}" data-root="../">', 1)
            html = re.sub(r'\b(src|href)="(assets/)', r'\1="../\2', html)
            html = html.replace(f'"{address("en", name)}"', f'"{address(lang, name)}"')
            html = re.sub(r'(<script src="\.\./assets/lang\.js)', f'<script src="../assets/i18n/{lang}.js?v={mark}"></script>\n\\1', html, count=1)
            html = html.replace("<!-- translation note -->", f'<p>{words["note"]}</p>')
            html = html.replace("<!DOCTYPE html>\n", f"<!DOCTYPE html>\n<!-- Made by scripts/build_languages.py from ../{name} and ../i18n/{lang}.json: edit those, not this page. -->\n", 1)
            out[f"{lang}/{name}"] = common(html, lang, name)
        out[f"assets/i18n/{lang}.js"] = js
        for t in code:
            if t not in words["text"]:
                lost[t] = None
        missing[lang] = list(lost)
    urls = "".join(f"<url><loc>{address(k, n)}</loc>" + "".join(f'<xhtml:link rel="alternate" hreflang="{TAGS.get(j, j)}" href="{address(j, n)}"/>' for j in LANGUAGES) + "</url>\n" for n in PAGES for k in LANGUAGES)
    out["sitemap.xml"] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + "</urlset>\n"
    return out, missing


if __name__ == "__main__":
    if "--missing" not in sys.argv[1:]:
        sys.exit("Run python3 scripts/build_site_data.py to build the pages, or add --missing to list the text without a translation.")
    for lang, texts in build({n: (ROOT / n).read_text(encoding="utf-8") for n in PAGES})[1].items():
        print(f"{lang}: {len(texts)} without a translation")
        for t in texts:
            print("  " + t.replace("\n", "\\n"))
