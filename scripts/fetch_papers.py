#!/usr/bin/env python3
"""Find and download the free, legal copies of the papers in a search export.

    python3 scripts/fetch_papers.py SEARCH.csv [MORE.ris ...] --out papers

Reads Publish or Perish exports (CSV, RIS, BibTeX) or a plain list of DOIs, keeps the
papers that mention leachate, drops duplicates and papers LixiviATLAS already holds or has
screened, finds each paper's DOI, asks OpenAlex for open-access copies, and saves the PDFs
it can get. Run it again into the same folder to pick up where it stopped. In --out:

  <Author>_<Year>_<title>.pdf   the papers it downloaded
  manifest.csv                  one line per paper: what happened, and where the copy came from
  to_get_by_hand.html           links for the rest: open the paper's page, or through your library

Only copies that OpenAlex lists as open access are downloaded. A site that refuses is
left alone and its paper goes on the by-hand list: this script never tries to get round a
paywall, a login or a block, and it never uses shadow libraries.

Needs Python 3.8 or later and curl (already on Windows 10 and later, macOS and Linux).
"""
import argparse
import csv
import datetime
import hashlib
import html
import json
import pathlib
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
AGENT = "LixiviATLAS paper getter (open landfill leachate atlas; open-access copies only)"
FIELDS = "id,ids,doi,title,publication_year,authorships,type,is_retracted,open_access,best_oa_location,locations,cited_by_count,primary_location"
MANIFEST = ["status", "title", "authors", "year", "source", "doi", "cites", "oa_status", "licence", "copy_from", "file", "bytes", "sha256", "note", "checked"]


def norm_doi(s):
    m = re.search(r"10\.\d{4,9}/[^\s\"<>?#&]+", urllib.parse.unquote(s or ""))
    if not m:
        return ""
    d = re.sub(r"(/(full|pdf|abstract|epdf|html)|\.pdf)+$", "", m.group(0).lower()).rstrip(".,;:")
    while d.endswith((")", "]")) and d.count("(") + d.count("[") < d.count(")") + d.count("]"):
        d = d[:-1]
    return d


def bare(t):
    """A title without the [PDF], [HTML] or [CITATION] that Google Scholar puts in front."""
    return re.sub(r"^(\s*\[[^\]]{1,12}\])+\s*", "", t or "")


def cut_off(t):
    return bool(re.search(r"(\u2026|\.\.\.)\s*$", t or ""))   # Scholar shortens long titles


def same_title(asked, found):
    asked = bare(asked)
    if cut_off(asked):
        start = " ".join(norm_title(asked).split()[:-1])
        return len(start) >= 30 and norm_title(found).startswith(start)
    return alike(asked, found) >= 0.85


def norm_title(s):
    s = unicodedata.normalize("NFKD", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def alike(a, b):
    """Share of words two titles have in common, 0 to 1."""
    x, y = set(norm_title(a).split()), set(norm_title(b).split())
    return len(x & y) / max(len(x | y), 1)


# ---------- reading search exports ----------
def read_csv(text):
    rows = list(csv.DictReader(text.splitlines()))
    out = []
    for r in rows:
        r = {(k or "").strip().lower(): (v or "").strip() for k, v in r.items() if isinstance(v, str) or v is None}
        t = r.get("title") or r.get("article title")
        if not t and not r.get("doi"):
            continue
        out.append({"title": t or "", "authors": r.get("authors", ""), "year": (r.get("year") or r.get("publication year") or "")[:4], "source": r.get("source") or r.get("source title") or "",
                    "doi": norm_doi(r.get("doi") or r.get("articleurl") or ""), "cites": r.get("cites") or r.get("times cited, wos core") or "", "url": r.get("articleurl", "")})
    return out


def read_ris(text):
    out, cur = [], {}
    for line in text.splitlines():
        m = re.match(r"^([A-Z][A-Z0-9])  - ?(.*)$", line)
        if not m:
            continue
        k, v = m.group(1), m.group(2).strip()
        if k == "TY":
            cur = {"title": "", "authors": "", "year": "", "source": "", "doi": "", "cites": "", "url": ""}
        elif k in ("TI", "T1"):
            cur["title"] = cur.get("title") or v
        elif k in ("AU", "A1"):
            cur["authors"] = (cur.get("authors", "") + ", " + v).strip(", ")
        elif k in ("PY", "Y1", "DA"):
            cur["year"] = cur.get("year") or v[:4]
        elif k in ("JO", "JF", "T2"):
            cur["source"] = cur.get("source") or v
        elif k == "DO":
            cur["doi"] = norm_doi(v)
        elif k == "UR":
            cur["url"] = cur.get("url") or v
            cur["doi"] = cur.get("doi") or norm_doi(v)
        elif k == "ER" and cur:
            out.append(cur)
            cur = {}
    return out


def read_bib(text):
    out = []
    for e in re.split(r"(?m)^@", text)[1:]:
        g = lambda k: re.sub(r"[{}]", "", (re.search(r"(?is)\b" + k + r"\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|\"([^\"]*)\"|(\d+))", e) or [None, "", "", ""])[1] or "").strip()
        num = re.search(r"(?is)\byear\s*=\s*[{\"]?(\d{4})", e)
        if g("title"):
            out.append({"title": g("title"), "authors": g("author").replace(" and ", ", "), "year": num.group(1) if num else "", "source": g("journal") or g("booktitle"), "doi": norm_doi(g("doi") or g("url")), "cites": "", "url": g("url")})
    return out


def read_file(p):
    raw = pathlib.Path(p).read_bytes()
    text = raw.decode("utf-8-sig", "replace") if raw[:2] not in (b"\xff\xfe", b"\xfe\xff") else raw.decode("utf-16")
    if re.search(r"(?m)^TY  - ", text):
        return read_ris(text)
    if re.search(r"(?m)^@\w+\s*\{", text):
        return read_bib(text)
    head = text.splitlines()[0].lower() if text.strip() else ""
    if "title" in head and "," in head:
        return read_csv(text)
    return [{"title": "", "authors": "", "year": "", "source": "", "doi": d, "cites": "", "url": ""} for d in map(norm_doi, text.splitlines()) if d]


# ---------- network, through curl ----------
def curl(url, out=None, timeout=60):
    """GET an https address. Arguments go to curl as a list, never through a shell."""
    if not re.match(r"^https?://[^\s]+$", url):
        return 0, b"", ""
    cmd = ["curl", "-sS", "-L", "--max-redirs", "8", "--proto", "=http,https", "--max-time", str(timeout), "--max-filesize", "90000000", "-A", AGENT,
           "-w", "\n%{http_code} %{url_effective}"]
    if out:
        cmd += ["-o", str(out)]
    r = subprocess.run(cmd + ["--url", url], capture_output=True)
    body, _, tail = r.stdout.rpartition(b"\n")
    code, _, eff = tail.decode("utf-8", "replace").partition(" ")
    return int(code) if code.isdigit() else 0, body, eff


LAST = {}


def ask(url):
    """JSON from OpenAlex or Crossref, one question a second each; None when there is no such record."""
    host = urllib.parse.urlparse(url).netloc
    for wait in (0, 3, 10):
        time.sleep(max(wait, 1.1 - (time.time() - LAST.get(host, 0)), 0))
        LAST[host] = time.time()
        code, body, _ = curl(url)
        if code == 200:
            try:
                return json.loads(body)
            except ValueError:
                continue
        if code in (400, 404):
            return None
    return None


def openalex(path):
    return ask("https://api.openalex.org/" + path)


def crossref(query):
    return ((ask("https://api.crossref.org/works?" + query) or {}).get("message") or {}).get("items") or []


def near(p, year):
    return not p["year"].isdigit() or not year or abs(int(year) - int(p["year"])) <= 1


def find_doi(p):
    """The DOI, from the export, the article's address, Elsevier's article number or Crossref's title search."""
    doi = p["doi"] or norm_doi(p["url"])
    if doi:
        return doi
    m = re.search(r"sciencedirect\.com/science/article/(?:abs/)?pii/([SB][0-9X]{15,17})", p["url"], re.I)
    if m:
        w = crossref("rows=1&select=DOI,title&filter=alternative-id:" + m.group(1).upper())
        if w and (same_title(p["title"], (w[0].get("title") or [""])[0]) or alike(bare(p["title"]), (w[0].get("title") or [""])[0]) >= 0.5):
            return norm_doi(w[0]["DOI"])   # the title has to agree, in case the address belongs to another paper
    if len(norm_title(bare(p["title"])).split()) < 4:
        return ""
    words = norm_title(bare(p["title"])) + " " + norm_title(re.split(r"[;,]", p["authors"])[0])
    for w in crossref("rows=5&select=DOI,title,issued&query.bibliographic=" + urllib.parse.quote(words)):
        if same_title(p["title"], (w.get("title") or [""])[0]) and near(p, ((w.get("issued") or {}).get("date-parts") or [[None]])[0][0]):
            return norm_doi(w["DOI"])
    return ""


def look_up(p):
    """The paper's OpenAlex record: by DOI, else by a title that really matches."""
    doi = find_doi(p)
    if doi:
        w = openalex("works/doi:" + urllib.parse.quote(doi, safe="/:;()._-") + "?select=" + FIELDS)
        if w:
            return w, "", doi
    words = norm_title(bare(p["title"])).split()
    if len(words) >= 4:
        d = openalex("works?per-page=5&select=" + FIELDS + "&filter=title.search:" + urllib.parse.quote(" ".join(words[:-1] if cut_off(p["title"]) else words))) or {}
        for w in d.get("results", []):
            if same_title(p["title"], w.get("title")) and near(p, w.get("publication_year")):
                return w, "matched by title", doi
    return None, "not found in OpenAlex" if doi else "no DOI found for it", doi


def copies(w):
    """Open-access PDF addresses, best first: publisher or repository copies that OpenAlex lists as free."""
    seen, out = set(), []
    for loc in [w.get("best_oa_location")] + (w.get("locations") or []):
        if not loc or not loc.get("is_oa"):
            continue
        src = (loc.get("source") or {}).get("display_name") or ""
        for u in (loc.get("pdf_url"), loc.get("landing_page_url")):
            if not u:
                continue
            if "ncbi.nlm.nih.gov" in u:
                continue   # PubMed Central asks software to use its open-data library instead: see below
            if u not in seen and (u == loc.get("pdf_url") or u.lower().endswith(".pdf")):
                seen.add(u)
                out.append((u, src, loc.get("license") or ""))
    m = re.search(r"(\d{5,9})", str((w.get("ids") or {}).get("pmcid") or "")) or re.search(r"ncbi\.nlm\.nih\.gov[^\s\"]*/articles/(?:PMC)?(\d+)", json.dumps(w.get("locations") or []))
    if m:
        u = pmc_file(m.group(1), "pdf")
        if u:
            out.insert(0, (u, "PubMed Central open-access subset", ""))
    return out


def pmc_file(pmcid, kind):
    """Address of an article's file in PubMed Central's open-data library on AWS, its official route for software."""
    base = "https://pmc-oa-opendata.s3.amazonaws.com/"
    code, body, _ = curl(base + f"?list-type=2&prefix=PMC{pmcid}.&max-keys=200")
    keys = re.findall(rf"<Key>(PMC{pmcid}\.\d+/PMC{pmcid}\.\d+\.{kind})</Key>", body.decode("utf-8", "replace")) if code == 200 else []
    return base + sorted(keys, key=lambda k: int(re.search(r"\.(\d+)/", k).group(1)))[-1] if keys else ""


def file_name(w, p):
    a = ((w.get("authorships") or [{}])[0].get("author") or {}).get("display_name") or p["authors"].split(",")[0] or "Unknown"
    last = norm_title(a).split()[-1:] or ["unknown"]
    words = [x for x in norm_title(w.get("title") or p["title"]).split() if x not in ("the", "a", "an", "of", "and", "for", "in", "on", "from", "to", "by", "with")][:7]
    return f"{last[0].capitalize()}_{w.get('publication_year') or p['year']}_{'-'.join(words)}.pdf"


# ---------- what LixiviATLAS already has ----------
def known():
    dois = {}
    for f, col, why in (("sources.csv", "doi", "already in LixiviATLAS"), ("screening_log.csv", "doi", "already screened")):
        p = ROOT / "data" / f
        if p.is_file():
            for r in csv.DictReader(p.open(encoding="utf-8")):
                if r.get(col) and (f == "sources.csv" or not r.get("decision", "").startswith("queued")):
                    dois[norm_doi(r[col])] = why
    return dois


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("search", nargs="+", type=pathlib.Path, help="Publish or Perish CSV, RIS or BibTeX exports, or a text file of DOIs")
    ap.add_argument("--out", type=pathlib.Path, default=pathlib.Path("papers"))
    ap.add_argument("--library", default="", help="your library's proxy prefix, for the by-hand links, such as https://proxy.example.ca/login?url=")
    ap.add_argument("--limit", type=int, default=0, help="stop after this many papers")
    ap.add_argument("--list-only", action="store_true", help="find the copies but download nothing")
    ap.add_argument("--all", action="store_true", help="also fetch papers LixiviATLAS already holds or has screened")
    ap.add_argument("--about", default="leachate|lixiviat", help="only papers whose title has one of these words; --about '' takes every paper")
    a = ap.parse_args()

    hits, seen = [], set()
    for f in a.search:
        got = read_file(f)
        print(f"{f.name}: {len(got)} entries")
        for p in got:
            k = p["doi"] or norm_title(p["title"])
            if k and k not in seen and norm_title(p["title"]) not in seen:
                seen.update(x for x in (p["doi"], norm_title(p["title"])) if x)
                hits.append(p)
    print(f"{len(hits)} different papers")
    if a.about:
        off = [p for p in hits if p["title"] and not re.search(a.about, p["title"], re.I)]
        hits = [p for p in hits if p not in off]
        if off:
            print(f"{len(off)} left out: no '{a.about}' in the title (use --about '' to take them too)")
    have = {} if a.all else known()
    a.out.mkdir(parents=True, exist_ok=True)
    rows, last, before = [], {}, {}
    if (a.out / "manifest.csv").is_file():   # an earlier run into this folder: keep what it got
        with (a.out / "manifest.csv").open(encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                for k in {r["doi"], norm_title(r["title"])} - {""}:
                    before[k] = r
        old = {id(r): r for r in before.values()}
        now = {k for p in hits for k in (p["doi"], norm_title(bare(p["title"])))}
        rows = [r for r in old.values() if r["doi"] not in now and norm_title(r["title"]) not in now]
    for i, p in enumerate(hits[:a.limit or None], 1):
        row = dict.fromkeys(MANIFEST, "")
        row.update({k: p[k] for k in ("title", "authors", "year", "source", "doi", "cites")}, checked=datetime.date.today().isoformat())
        done = before.get(p["doi"]) or before.get(norm_title(bare(p["title"])))
        if p["doi"] in have:
            row.update(status="skipped", note=have[p["doi"]])
        elif done and done["status"] == "downloaded" and (a.out / done["file"]).is_file():
            row = done
        else:
            w, note, doi = look_up(p)
            row["doi"] = doi
            if not w:
                row.update(status="skipped", note=have[doi]) if doi in have else row.update(status="by hand", note=note)
            else:
                row.update(title=w.get("title") or p["title"], year=w.get("publication_year") or p["year"], doi=norm_doi(w.get("doi") or "") or p["doi"], oa_status=(w.get("open_access") or {}).get("oa_status", ""),
                           source=((w.get("primary_location") or {}).get("source") or {}).get("display_name") or p["source"], cites=w.get("cited_by_count", p["cites"]), note=note)
                row["authors"] = p["authors"] or ", ".join((x.get("author") or {}).get("display_name", "") for x in (w.get("authorships") or [])[:6])
                cp = copies(w)
                if row["doi"] in have:
                    row.update(status="skipped", note=have[row["doi"]])
                elif w.get("is_retracted"):
                    row.update(status="retracted", note="OpenAlex marks this paper as retracted")
                elif not cp:
                    row.update(status="by hand", note=(note + "; " if note else "") + ("open access, but no direct PDF listed" if (w.get("open_access") or {}).get("is_oa") else "no free copy listed"))
                elif a.list_only:
                    row.update(status="free copy found", copy_from=cp[0][0], licence=cp[0][2])
                else:
                    name, tried = file_name(w, p), []
                    for u, src, lic in cp[:4]:
                        host = urllib.parse.urlparse(u).netloc
                        time.sleep(max(0, 1.5 - (time.time() - last.get(host, 0))))   # at most one request per site every 1.5 s
                        tmp = a.out / (name + ".part")
                        code, _, eff = curl(u, tmp, 120)
                        last[host] = time.time()
                        ok = code == 200 and tmp.is_file() and tmp.stat().st_size > 8000 and b"%PDF" in tmp.open("rb").read(1024)
                        if ok:
                            tmp.replace(a.out / name)
                            b = (a.out / name).read_bytes()
                            row.update(status="downloaded", copy_from=eff or u, licence=lic, file=name, bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
                            break
                        if tmp.is_file():
                            tmp.unlink()
                        tried.append(f"{host} {'sent no PDF' if code == 200 else 'refused (' + str(code) + ')'}")
                    else:
                        row.update(status="by hand", copy_from=cp[0][0], licence=cp[0][2], note="free copy listed, but " + "; ".join(tried))
        rows.append(row)
        print(f"{i:4d} {row['status']:<16} {str(row['title'])[:84]}" + (f"  [{row['note'][:70]}]" if row["note"] else ""), flush=True)

    latest = {}
    for r in rows:   # one line per paper: a later look replaces an earlier one
        latest[r["doi"] or norm_title(r["title"])] = r
    rows = list(latest.values())
    with (a.out / "manifest.csv").open("w", newline="", encoding="utf-8-sig") as f:
        wr = csv.DictWriter(f, MANIFEST)
        wr.writeheader()
        wr.writerows(rows)
    e = lambda s: html.escape(str(s), quote=True)
    left = [r for r in rows if r["status"] == "by hand"]
    items = []
    for r in left:
        doi = "https://doi.org/" + r["doi"] if r["doi"] else ""
        links = [f'<a href="{e(r["copy_from"])}">free copy</a>'] if r["copy_from"] else []
        links += [f'<a href="{e(doi)}">publisher page</a>'] if doi else []
        links += [f'<a href="{e(a.library + doi)}">through your library</a>'] if doi and a.library else []
        links += [f'<a href="https://scholar.google.com/scholar?q={urllib.parse.quote(str(r["title"]))}">Google Scholar</a>'] if r["title"] else []
        items.append(f'<li><b>{e(r["title"] or r["doi"])}</b><br>{e(r["authors"])[:160]} · {e(r["year"])} · {e(r["source"])}<br><small>{e(r["note"])}</small><br>{" · ".join(links)}</li>')
    (a.out / "to_get_by_hand.html").write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Papers to get by hand</title><style>body{font:16px/1.5 Georgia,serif;max-width:46rem;margin:2rem auto;padding:0 1rem}li{margin:0 0 1rem}small{color:#555}</style>'
                                                f'<h1>Papers to get by hand ({len(left)})</h1><ol>{"".join(items)}</ol></html>', encoding="utf-8")
    n = {s: sum(r["status"] == s for r in rows) for s in ("downloaded", "free copy found", "by hand", "skipped", "retracted")}
    print("\n" + ", ".join(f"{v} {k}" for k, v in n.items() if v) + f". Saved in {a.out}")


if __name__ == "__main__":
    sys.exit(main())
