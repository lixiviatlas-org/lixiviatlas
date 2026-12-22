#!/usr/bin/env python3
"""Check every source and every screened paper against its Crossref record.

    python3 scripts/check_sources.py              # sources.csv and screening_log.csv
    python3 scripts/check_sources.py --sources    # only the papers whose values are in the atlas

Two things are looked for:

  * Has the paper been retracted, corrected or put under an expression of concern since it was
    entered? Crossref carries the publishers' notices and the Retraction Watch list.
  * Does the citation in the table match the record: first author, year, volume, first page?

A retracted source, or a DOI that Crossref does not know, ends the script with an error, so a
scheduled run on GitHub turns red. A mismatch in a citation is printed for a person to settle.
Standard library only. Crossref asks for one request at a time, so 90 papers take a few minutes.
"""
import csv
import json
import pathlib
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
AGENT = "LixiviATLAS source check (open landfill leachate atlas)"


def record(doi):
    """The Crossref record, None when Crossref has no such DOI, or 'busy' when it would not answer."""
    url = "https://api.crossref.org/works/" + urllib.parse.quote(doi, safe="")
    for wait in (1, 5, 20, 60):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=40) as r:
                return json.load(r)["message"]
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
        except (OSError, ValueError):
            pass
    return "busy"


def plain(text):
    text = unicodedata.normalize("NFKD", str(text)).replace("ł", "l").replace("Ł", "L").replace("ø", "o").replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in text if not unicodedata.combining(c)).lower()).strip()


def notices(rec):
    """[(kind, DOI of the notice)] for everything published about this paper later."""
    return sorted({(u.get("type", "notice").replace("_", " "), u.get("DOI", "")) for u in rec.get("updated-by") or []})


def mismatches(rec, citation, used=True):
    out, text = [], plain(citation)
    who = (rec.get("author") or [{}])[0]
    name = plain(who.get("family") or who.get("name") or "").split() + [w for w in plain(who.get("given") or "").split() if len(w) > 2]
    if name and not any(w in text.split() for w in name):
        out.append(f"first author is {who.get('family') or who.get('name')}")
    years = {str((rec.get(k) or {}).get("date-parts", [[None]])[0][0]) for k in ("issued", "published", "published-print", "published-online")} - {"None"}
    if years and not years & set(re.findall(r"\b(?:19|20)\d\d\b", citation)):
        out.append("year is " + " or ".join(sorted(years)))
    tail = re.split(r"\b(?:19|20)\d\d\b", citation, maxsplit=1)[-1]
    if used and re.search(r"\d", tail):   # the screening log's citations are short, so only sources are held to volume and page
        numbers = set(re.findall(r"[A-Za-z]*\d+", tail))
        volume, page = str(rec.get("volume") or ""), str(rec.get("article-number") or rec.get("page") or "").split("-")[0]
        for what, value in (("volume", volume), ("first page", page)):
            if value and value.lstrip("0") not in {n.lstrip("0") for n in numbers} and value not in ("1", citation):
                out.append(f"{what} is {value}")
    return out


def main():
    rows = [("source " + r["source_id"], r["doi"], r["citation"], True) for r in csv.DictReader(open(DATA / "sources.csv", encoding="utf-8"))]
    if "--sources" not in sys.argv[1:]:
        have = {r[1].lower() for r in rows if r[1]}
        rows += [("screened " + r["candidate_id"], r["doi"], r["citation"], False) for r in csv.DictReader(open(DATA / "screening_log.csv", encoding="utf-8")) if r["doi"].lower() not in have]
    bad = busy = 0
    for who, doi, citation, used in rows:
        if not doi:
            print(f"{who}: no DOI, check by hand: {citation[:80]}")
            continue
        rec = record(doi)
        if rec == "busy":
            busy += 1
            print(f"{who}: Crossref did not answer for {doi}, run again later")
            continue
        if rec is None:
            bad += used
            print(f"{who}: Crossref has no record of {doi}")
            continue
        for kind, notice in notices(rec):
            stop = "retract" in kind or "withdraw" in kind or "removal" in kind
            bad += stop and used
            print(f"{who}: {kind.upper() if stop else kind}, notice {notice}: {citation[:80]}")
        for m in mismatches(rec, citation, used):
            print(f"{who}: {m}, in the table: {citation[:110]}")
    print(f"{len(rows)} papers looked at, {bad} that cannot stay as they are, {busy} not answered")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
