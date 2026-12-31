#!/usr/bin/env python3
"""Check the tables, then bring the website's data files and the documents up to date.

Reads the dataset in data/*.csv, the regulators' tables in data/regulators/ (made by
scripts/import_regulators.py) and the release details in atlas.json, then writes the
files the web pages load:

    assets/data/meta.json          sources, sites, samples and countries
    assets/data/values.json  every reported value, one sample per line, packed so that the page stays quick
    assets/data/sites.json         one summary per site, for the globe
    assets/data/regulators.json    one summary per regulator landfill, for the globe and the compare page

the pages of the site in the other languages (scripts/build_languages.py does that part), and
the version, dates and counts in README.md, data/README.md, datapackage.json and
CITATION.cff. In the two README files only the parts between <!-- name --> and
<!-- end name --> are rewritten; the rest is yours to edit.

Run it from anywhere after changing anything in data/ (standard library only,
Python 3.8 or later):

    python3 scripts/build_site_data.py           # check, then write the files
    python3 scripts/build_site_data.py --check   # check only; fails if the files are stale

It stops with a list of problems if an ID repeats, a link between tables is broken, a
site has no map position, a country, parameter or unit is not in the lists, or a table's
columns differ from what datapackage.json describes.
"""
import collections
import csv
import gzip
import hashlib
import io
import json
import pathlib
import re
import statistics
import sys

import build_languages

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "assets" / "data"

CENTRAL = ["median", "mean", "single", "not stated"]   # first one present is the sample's central value
KEY = ["ph", "cod", "bod5", "nh3n", "cl", "ec", "alk",   # parameters summarised per site for the globe
       "so4", "na", "k", "ca", "mg", "fe", "mn", "tss", "tds", "toc", "b", "zn", "ni", "cu", "pb", "cr", "cd", "as",   # and for the compare page
       "benzene", "toluene", "ethylbenzene", "xylmp", "pfos", "pfoa", "pfhxa", "pfbs", "ftca53"]
PRECISION = {"paper", "locality", "area", "withheld"}
QA = {"unverified", "flagged", "verified"}
WASTE = {"active", "inactive", "not stated"}   # active: waste was still going in when sampled


def read(name):
    with open(DATA / name, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def number(text, kind):
    """A blank cell becomes None (null in JSON); kind is int, float, or 'auto' (int when whole)."""
    text = (text or "").strip()
    if text == "":
        return None
    x = float(text)
    if kind is int or (kind == "auto" and x.is_integer()):
        return int(x)
    return x


def sig(x, digits=4):
    return None if x is None else float(f"{x:.{digits}g}")


def load():
    tables = {n: read(n + ".csv") for n in ("sources", "sites", "samples", "measurements", "countries", "parameters", "screening_log", "search_log")}
    for s in tables["sources"]:
        s["year"] = number(s["year"], int)
    for s in tables["sites"]:
        s["opened"], s["closed"] = number(s["opened"], int), number(s["closed"], int)
        s["lat"], s["lon"] = number(s["lat"], float), number(s["lon"], float)
    for s in tables["samples"]:
        s["n"], s["age_y"], s["last_waste_y"] = number(s["n"], int), number(s["age_y"], "auto"), number(s["last_waste_y"], "auto")
    for m in tables["measurements"]:
        for k in ("value_std", "dl_std"):
            m[k] = None if m[k].strip() == "" else float(m[k])
    return tables


def check(t):
    errs = []
    for name, key in (("sources", "source_id"), ("sites", "site_id"), ("samples", "sample_id"),
                      ("measurements", "measurement_id"), ("countries", "code"), ("parameters", "parameter"),
                      ("screening_log", "candidate_id"), ("search_log", "search_id")):
        seen = set()
        for row in t[name]:
            if row[key] in seen:
                errs.append(f"{name}: {key} {row[key]} appears more than once")
            seen.add(row[key])
    src = {s["source_id"] for s in t["sources"]}
    site = {s["site_id"] for s in t["sites"]}
    smp = {s["sample_id"] for s in t["samples"]}
    cty = {c["code"] for c in t["countries"]}
    for s in t["sites"]:
        sid = s["site_id"]
        if not re.fullmatch(r"[A-Z]{2}-[A-Z0-9]{1,3}-\d{4}", sid):
            errs.append(f"sites: {sid} is not a country, a subdivision and four digits, such as CA-QC-0001")
        if s["country"] not in cty:
            errs.append(f"sites: {sid} has country {s['country']}, which is not in countries.csv")
        if s.get("coord_precision") == "withheld":
            if s["lat"] is not None or s["lon"] is not None:
                errs.append(f"sites: {sid} is withheld by its source, so it must have no position")
        elif s["lat"] is None or s["lon"] is None:
            errs.append(f"sites: {sid} has no map position (lat, lon)")
        elif not (-90 <= s["lat"] <= 90 and -180 <= s["lon"] <= 180):
            errs.append(f"sites: {sid} has a position off the globe ({s['lat']}, {s['lon']})")
        if s.get("coord_precision") not in PRECISION:
            errs.append(f"sites: {sid} coord_precision must be one of {sorted(PRECISION)}")
        if s["status"] not in WASTE:
            errs.append(f"sites: {sid} status must be one of {sorted(WASTE)}")
    for s in t["samples"]:
        if s["site_id"] not in site:
            errs.append(f"samples: {s['sample_id']} points to unknown site {s['site_id']}")
        if s["source_id"] not in src:
            errs.append(f"samples: {s['sample_id']} points to unknown source {s['source_id']}")
        last, first = s["last_waste_y"], s["age_y"]
        if s["waste_status"] not in WASTE:
            errs.append(f"samples: {s['sample_id']} waste_status must be one of {sorted(WASTE)}")
        elif s["waste_status"] == "active" and last != 0:
            errs.append(f"samples: {s['sample_id']} is from an active landfill, so last_waste_y must be 0")
        elif s["waste_status"] == "not stated" and last is not None:
            errs.append(f"samples: {s['sample_id']} has last_waste_y but its waste_status is not stated")
        elif last is not None and (last < 0 or (first is not None and last > first)):
            errs.append(f"samples: {s['sample_id']} has its last waste {last} years before sampling, outside 0 to its first waste ({first})")
    unit = {p["parameter"]: p["unit_std"] for p in t["parameters"]}
    for m in t["measurements"]:
        if m["parameter"] not in unit:
            errs.append(f"measurements: {m['measurement_id']} has parameter '{m['parameter']}', which is not in parameters.csv")
        elif m["unit_std"] not in (unit[m["parameter"]], "not stated"):
            errs.append(f"measurements: {m['measurement_id']} is in {m['unit_std']}, but {m['parameter']} is kept in {unit[m['parameter']]}")
        if m["sample_id"] not in smp:
            errs.append(f"measurements: {m['measurement_id']} points to unknown sample {m['sample_id']}")
        if m["source_id"] not in src:
            errs.append(f"measurements: {m['measurement_id']} points to unknown source {m['source_id']}")
        if m["qa"] not in QA:
            errs.append(f"measurements: {m['measurement_id']} has qa '{m['qa']}', expected one of {sorted(QA)}")
    return errs


def check_columns():
    """Every table named in datapackage.json exists and has exactly the columns described there."""
    errs = []
    for r in json.loads((ROOT / "datapackage.json").read_text(encoding="utf-8"))["resources"]:
        path = ROOT / r["path"]
        if not path.exists():
            errs.append(f"datapackage.json: {r['path']} is missing")
            continue
        with (io.TextIOWrapper(gzip.open(path), encoding="utf-8", newline="") if path.suffix == ".gz" else open(path, encoding="utf-8", newline="")) as f:
            head = next(csv.reader(f), [])
        want = [c["name"] for c in r["schema"]["fields"]]
        if head != want:
            errs.append(f"{r['path']}: columns {head} differ from datapackage.json, which has {want}")
    return errs


def waste_state(samples):
    """One word for a landfill: active, inactive, mixed (its parts differ, or it was sampled in both states) or not stated."""
    seen = {s["waste_status"] for s in samples} - {"not stated"}
    return "mixed" if len(seen) > 1 else seen.pop() if seen else "not stated"


def site_summaries(t):
    by = {}
    for m in t["measurements"]:
        by.setdefault((m["sample_id"], m["parameter"]), []).append(m)
    values = {}
    for m in t["measurements"]:
        values.setdefault(m["sample_id"], []).append(m)

    def summary(samples, p):
        """Median of the samples' central values, leaving out flagged values unless every value is flagged."""
        good, bad = [], []
        for s in samples:
            rows = by.get((s["sample_id"], p), [])
            c = next((m for st in CENTRAL for m in rows if m["statistic"] == st and m["value_std"] is not None), None)
            if c is None:
                continue
            v = c["value_std"]
            lo = next((m["value_std"] for m in rows if m["statistic"] == "min" and m["value_std"] is not None), v)
            hi = next((m["value_std"] for m in rows if m["statistic"] == "max" and m["value_std"] is not None), v)
            (bad if c["qa"] == "flagged" else good).append((v, lo, hi, c["unit_std"]))
        use = good or bad
        if not use:
            return None
        return {"n": len(use), "med": sig(statistics.median(v for v, _, _, _ in use)),
                "lo": sig(min(lo for _, lo, _, _ in use)), "hi": sig(max(hi for _, _, hi, _ in use)),
                "u": use[0][3], "left_out": len(bad) if good else 0, "flagged_only": not good}

    out = []
    for site in t["sites"]:
        ss = [s for s in t["samples"] if s["site_id"] == site["site_id"]]
        raw = [s for s in ss if not s["tier"].startswith("C")] or ss   # tier C is not raw leachate: keep it out of typical values
        ms = [m for s in ss for m in values.get(s["sample_id"], [])]
        ages = [s["age_y"] for s in ss if s["age_y"] is not None]
        since = [s["last_waste_y"] for s in ss if s["waste_status"] == "inactive" and s["last_waste_y"] is not None]
        starts = sorted(s["date_start"] for s in ss if s["date_start"])
        ends = sorted(s["date_end"] for s in ss if s["date_end"])
        key = {}
        for p in KEY:
            sm = summary(raw, p)
            if sm:
                key[p] = sm
        out.append({
            "id": site["site_id"], "name": site["name"], "country": site["country"], "region": site["region"],
            "type": site["site_type"], "status": site["status"], "opened": site["opened"], "closed": site["closed"],
            "waste": site["waste"], "operation": site["operation"], "lat": site["lat"], "lon": site["lon"], "coord": site["coord_precision"],
            "samples": len(ss), "values": len(ms), "flagged": sum(m["qa"] == "flagged" for m in ms),
            "tier_c": bool(ss) and all(s["tier"].startswith("C") for s in ss),   # only tier C samples: shown, but not compared
            "first": starts[0] if starts else "", "last": ends[-1] if ends else "",
            "state": waste_state(ss),   # and two clocks, in years before sampling: the first waste and, once inactive, the last
            "first_waste": {"min": min(ages), "max": max(ages), "gt": any(s["age_qual"] == ">" for s in ss)} if ages else None,
            "last_waste": {"min": min(since), "max": max(since)} if since else None, "sources": list(dict.fromkeys([s["source_id"] for s in ss] + [m["source_id"] for m in ms])), "key": key,
        })
    return out


# the federal Canadian records keep PFAS under the name the program uses; these are the ones with a code in parameters.csv
PFAS_CODE = {"4:2 FTS": "fts42", "6:2 FTS": "fts62", "8:2 FTS": "fts82", "3:3 FTCA": "ftca33", "5:3 FTCA": "ftca53", 
             "7:3 FTCA": "ftca73", "9Cl-PF3ONS": "f53b", "ADONA": "adona", "HFPO-DA": "hfpoda", "EtFOSAA": "etfosaa", 
             "MeFOSAA": "mefosaa", "N-EtFOSA": "etfosa", "N-MeFOSA": "mefosa", "N-EtFOSE": "etfose", "N-MeFOSE": "mefose", 
             "PFBA": "pfba", "PFPeA": "pfpea", "PFHxA": "pfhxa", "PFHpA": "pfhpa", "PFOA": "pfoa", "PFNA": "pfna", 
             "PFDA": "pfda", "PFUnA": "pfunda", "PFDoA": "pfdoda", "PFTrDA": "pftrda", "PFTeDA": "pfteda", "PFBS": "pfbs", 
             "PFPeS": "pfpes", "PFHxS": "pfhxs", "PFHpS": "pfhps", "PFOS": "pfos", "PFNS": "pfns", "PFDS": "pfds", 
             "PFOSA": "fosa"}
TYPICAL = ["zn", "cu", "ni", "hg", "cd", "as", "tkn", "nh3n", "bod5", "cod", "pfos", "pfoa", "pfhxa", "pfbs", "ftca53", "toluene", "ethylbenzene", "xylmp", "benzene", "dcb14", "dioxane14", "s2", "ph"]


def typical(t):
    """The mean and the median landfill for the home page: {parameter: {unit, all, active, inactive}}, each side as
    [landfills, how many sit below detection, mean, median, is the median below detection].

    Every landfill counts once on a side, at the median of its samples' central values. Left out: flagged values, samples
    that are not raw leachate (tier C) and hazardous waste landfills. A result below detection counts at its limit,
    unless that limit is above the median of the landfills with a measured result: then it says too little to count."""
    def middle(rows):   # rows of (value, below detection)
        rows = sorted(rows)
        a, b = rows[(len(rows) - 1) // 2], rows[len(rows) // 2]
        return (a[0] + b[0]) / 2, a[1] and b[1]
    kind = {s["site_id"]: s["site_type"] for s in t["sites"]}
    central = {}
    for m in t["measurements"]:
        if m["qa"] == "flagged" or m["statistic"] not in CENTRAL or m["parameter"] not in TYPICAL:
            continue
        below = m["value_std"] is None and m["censored"] == "<" and m["dl_std"] is not None
        if m["value_std"] is None and not below:
            continue
        k, rank = (m["sample_id"], m["parameter"]), CENTRAL.index(m["statistic"])
        if k not in central or rank < central[k][0]:
            central[k] = (rank, m["dl_std"] if below else m["value_std"], below)
    pool = {p: {"all": {}, "active": {}, "inactive": {}} for p in TYPICAL}
    for s in t["samples"]:
        if s["tier"].startswith("C") or kind[s["site_id"]].startswith("hazardous"):
            continue
        for p in TYPICAL:
            if (s["sample_id"], p) in central:
                for side in ("all", s["waste_status"]):
                    if side in pool[p]:
                        pool[p][side].setdefault(s["site_id"], []).append(central[s["sample_id"], p][1:])
    if (DATA / "regulators" / "landfills.csv").exists():
        fills = {f["landfill_id"]: f for f in read("regulators/landfills.csv")}
        for r in read("regulators/summary.csv"):
            p, f = r["parameter"] or PFAS_CODE.get(r["label"]), fills[r["landfill_id"]]
            if p in pool and f["waste"] != "special (hazardous)":
                for side in ("all", f["waste_status"]):
                    if side in pool[p]:
                        pool[p][side][r["landfill_id"]] = [(float(r["median"].lstrip("<")), r["median"].startswith("<"))]
    unit = {p["parameter"]: p["unit_std"] for p in t["parameters"]}
    out = {}
    for p, sides in pool.items():
        out[p] = {"unit": unit[p]}
        seen = [v for v, b in map(middle, sides["all"].values()) if not b]
        top = statistics.median(seen) if seen else float("inf")
        for side, fills in sides.items():
            mids = [(v, b) for v, b in map(middle, fills.values()) if not (b and v > top)]
            if mids:
                m, below = middle(mids)
                out[p][side] = [len(mids), sum(b for _, b in mids), sig(statistics.mean(v for v, _ in mids)), sig(m), below]
    return out


def regulators(cfg):
    """One line per regulator landfill with its percentiles, from data/regulators/. None when that folder is missing."""
    folder = DATA / "regulators"
    if not (folder / "landfills.csv").exists():
        return None
    from import_regulators import KEYS, PROGRAMS
    rows = {}
    for r in read("regulators/summary.csv"):
        key = r["parameter"] or PFAS_CODE.get(r["label"])
        if key:
            below = r["median"].startswith("<")
            rows.setdefault(r["landfill_id"], {})[key] = [int(r["n"]), int(r["n_below"])] + [number(r[k].lstrip("<"), float) for k in ("min", "p25", "median", "p75", "max")] + ([1] if below else [])
    fills = []
    for f in read("regulators/landfills.csv"):
        mid = int(f["middle"][:4])   # the two clocks run to the middle sampling day
        d = {"id": f["landfill_id"], "name": f["name"], "program": f["program"], "country": f["country"], "place": f["place"], "waste": f["waste"],
             "opened": number(f["opened"], int), "closed": number(f["closed"], int), "lat": number(f["lat"], float), "lon": number(f["lon"], float),
             "points": int(f["points"]), "days": int(f["sampling_days"]), "results": int(f["results"]), "first": f["first"], "last": f["last"],
             "state": f["waste_status"], "basis": f["status_basis"] or None, "fy": max(0, mid - int(f["opened"])) if f["opened"] else None,
             "ly": max(0, mid - int(f["closed"])) if f["closed"] and f["waste_status"] == "inactive" else None, "v": rows.get(f["landfill_id"], {})}
        fills.append({k: v for k, v in d.items() if v is not None})
    programs = {}
    for k, v in PROGRAMS.items():
        own = [f for f in fills if f["program"] == k]
        programs[k] = dict(v, landfills=len(own), results=sum(f["results"] for f in own), first=min(f["first"] for f in own), last=max(f["last"] for f in own))
    points = read("regulators/points.csv")
    return {"version": cfg["version"], "generated": cfg["released"], "programs": programs,
            "points": {"seen": len(points), "kept": sum(x["decision"] == "kept" for x in points)},
            "params": {k: list(v[:2]) for k, v in KEYS.items()} | {k: [n, "ng/L"] for n, k in PFAS_CODE.items()}, "landfills": fills}


VIEW_MAIN = "bod5 cod toc nh3n tkn tn no3n cl so4 na k ca mg alk ec tds tss ph p fe mn zn cu ni cr pb cd as b".split()
VIEW_PFAS = "pfba pfpea pfhxa pfhpa pfoa pfna pfda pfunda pfdoda pftrda pfteda pfbs pfpes pfhxs pfhps pfos pfns pfds fts42 fts62 fts82 ftca53 ftca73 fosa mefosaa etfosaa".split()
VIEW_YEARS = "bod5 nh3n cod cl alk ec toc pfoa".split()


def views(t, fills):
    """What the four views under the chart on the Explore page draw, for papers and government records together.

    medians: {parameter: [landfills, values, places of the values below detection]}: every landfill once, at the median of
    its samples' central values, with a result below detection at its limit. years: {landfill: {parameter: [years, yearly
    medians of the detected results]}} for landfills with results of at least five years. A landfill is a place in the list
    `fills` of [id, name, country, 1 when the data are government records]. Left out: flagged values, samples that are not
    raw leachate (tier C) and hazardous waste landfills."""
    want = set(VIEW_MAIN + VIEW_PFAS)
    site = {s["site_id"]: s for s in t["sites"]}
    ok = {s["sample_id"]: s for s in t["samples"] if not s["tier"].startswith("C") and not site[s["site_id"]]["site_type"].startswith("hazardous")}
    central = {}
    for m in t["measurements"]:
        if m["qa"] == "flagged" or m["statistic"] not in CENTRAL or m["parameter"] not in want or m["sample_id"] not in ok:
            continue
        below = m["value_std"] is None and m["censored"] == "<" and m["dl_std"] is not None
        if m["value_std"] is None and not below:
            continue
        k, rank = (m["sample_id"], m["parameter"]), (below, CENTRAL.index(m["statistic"]))
        if k not in central or rank < central[k][0]:
            central[k] = (rank, m["dl_std"] if below else m["value_std"], below)
    pool, yearly = {}, {}
    for (sid, p), (_, v, below) in central.items():
        s = ok[sid]
        pool.setdefault((s["site_id"], p), []).append((v, below))
        a, b = s["date_start"][:4], s["date_end"][:4]
        if p in VIEW_YEARS and not below and v > 0 and re.fullmatch(r"\d{4}", a) and b in ("", a):
            yearly.setdefault((s["site_id"], p), {}).setdefault(int(a), []).append(v)
    mid = {}
    for k, rows in pool.items():
        rows.sort()
        a, b = rows[(len(rows) - 1) // 2], rows[len(rows) // 2]
        mid[k] = ((a[0] + b[0]) / 2, a[1] and b[1])
    gov = {f["id"]: f for f in fills if f["waste"] != "special (hazardous)"}
    for i, f in gov.items():
        for p, v in f["v"].items():
            if p in want:
                mid[i, p] = (v[4], len(v) > 7)
    for path in sorted((DATA / "regulators").glob("results_*.csv.gz")):
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f):
                if r["parameter"] in VIEW_YEARS and r["landfill_id"] in gov and r["qa"] == "reported" and not r["qualifier"] and r["value_std"] and float(r["value_std"]) > 0:
                    yearly.setdefault((r["landfill_id"], r["parameter"]), {}).setdefault(int(r["sampled"][:4]), []).append(float(r["value_std"]))
    yearly = {k: v for k, v in yearly.items() if len(v) >= 5}
    ids = sorted({f for f, _ in mid} | {f for f, _ in yearly})
    at = {f: i for i, f in enumerate(ids)}
    medians = {}
    for p in VIEW_MAIN + VIEW_PFAS:
        rows = sorted((at[f], *v) for (f, q), v in mid.items() if q == p)
        medians[p] = [[r[0] for r in rows], [sig(r[1]) for r in rows], [i for i, r in enumerate(rows) if r[2]]]
    years = {}
    for (f, p), v in sorted(yearly.items(), key=lambda x: (x[0][0], VIEW_YEARS.index(x[0][1]))):
        years.setdefault(str(at[f]), {})[p] = [sorted(v), [sig(statistics.median(v[y])) for y in sorted(v)]]
    row = lambda i: [i, gov[i]["name"], gov[i]["country"], 1] if i in gov else [i, re.sub(r"\s*\(.*\)$", "", site[i]["name"]), site[i]["country"], 0]
    land = {c["code"]: [c["name"], c["continent"]] for c in t["countries"]}
    out = [row(i) for i in ids]
    return {"main": VIEW_MAIN, "pfas": VIEW_PFAS, "countries": {c: land[c] for c in sorted({f[2] for f in out})}, "fills": out, "medians": medians, "years": years}


def papers(t):
    """The list on the Submit page where authors look up their own paper: [id, citation, link, values, flagged values,
    [[landfill, name]]] for each source, newest first."""
    of = {s["sample_id"]: s["site_id"] for s in t["samples"]}
    name = {s["site_id"]: re.sub(r"\s*\(.*\)$", "", s["name"]) for s in t["sites"]}
    n, bad, where = collections.Counter(), collections.Counter(), {}
    for m in t["measurements"]:
        k = m["source_id"]
        n[k] += 1
        bad[k] += m["qa"] == "flagged"
        where.setdefault(k, {})[of[m["sample_id"]]] = None
    rows = sorted((s for s in t["sources"] if n[s["source_id"]]), key=lambda s: (-(s["year"] or 0), s["citation"]))
    return {"papers": [[s["source_id"], s["citation"], "https://doi.org/" + s["doi"] if s["doi"] else s["url"], n[s["source_id"]], bad[s["source_id"]],
                        [[i, name[i]] for i in where[s["source_id"]]]] for s in rows]}


def packed(t):
    """Every reported value for the explorer, one line per sample. A text that comes back often (a unit, a table number, a
    note) stands once in a list, and the lines point to it by its place. A column that says the same for the whole sample is
    one value and not a list; what few rows have (a limit, a flag, a note) is {row: value}. explore.js unpacks it."""
    lists = {k: {} for k in ("kinds", "stats", "units", "places", "how", "notes")}
    at = lambda k, v: lists[k].setdefault(v, len(lists[k]))
    own = {s["sample_id"]: s["source_id"] for s in t["samples"]}
    by = {}
    for m in t["measurements"]:
        by.setdefault(m["sample_id"], []).append(m)
    out = []
    for sid, rows in by.items():
        ids = [int(m["measurement_id"][1:]) for m in rows]
        col = {"k": [at("kinds", (m["parameter"], m["unit_std"], m["basis"])) for m in rows], "t": [at("stats", m["statistic"]) for m in rows],
               "r": [m["value_reported"] for m in rows], "u": [at("units", m["unit_reported"]) for m in rows], "v": [m["value_std"] for m in rows],
               "l": [at("places", m["location"]) for m in rows], "x": [at("how", m["extraction"]) for m in rows]}
        line = {"s": sid, "i": ids[0] if ids == list(range(ids[0], ids[0] + len(ids))) else ids}
        line.update({k: v[0] if k in "tulx" and len(set(v)) == 1 else v for k, v in col.items()})
        few = {"c": {i: m["censored"] for i, m in enumerate(rows) if m["censored"]}, "d": {i: m["dl_std"] for i, m in enumerate(rows) if m["dl_std"] is not None},
               "f": [i for i, m in enumerate(rows) if m["qa"] == "flagged"], "n": {i: at("notes", m["note"]) for i, m in enumerate(rows) if m["note"]},
               "o": {i: m["source_id"] for i, m in enumerate(rows) if m["source_id"] != own[sid]}}
        odd = {m["qa"] for m in rows} - {"unverified", "flagged"}
        if odd:
            few["q"] = {i: m["qa"] for i, m in enumerate(rows) if m["qa"] in odd}
        line.update({k: v for k, v in few.items() if v})
        out.append(line)
    return dict({k: list(v) for k, v in lists.items()}, rows=len(t["measurements"]), samples=out)


def build(t, cfg):
    stamp = {"version": cfg["version"], "generated": cfg["released"]}
    countries = [dict(c) for c in t["countries"]]
    meta = dict(stamp, countries=countries, sources=t["sources"], sites=t["sites"], samples=t["samples"])
    sites = site_summaries(t)
    reg = regulators(cfg)
    fills = reg["landfills"] if reg else []
    used = {s["country"] for s in t["sites"]} | {f["country"] for f in fills}
    lost = used - {c["code"] for c in t["countries"]}
    if lost:
        sys.exit("countries.csv has no row for " + ", ".join(sorted(lost)))
    globe = dict(stamp,
                 counts={"checked": sum(m["qa"] not in ("unverified", "flagged") for m in t["measurements"]), **{k: len(t[k]) for k in ("sources", "sites", "samples", "measurements", "parameters", "screening_log")}},
                 countries=[dict(c, sites=sum(s["country"] == c["code"] for s in sites),
                                 values=sum(s["values"] for s in sites if s["country"] == c["code"]),
                                 regs=sum(f["country"] == c["code"] for f in fills),
                                 results=sum(f["results"] for f in fills if f["country"] == c["code"]))
                            for c in countries if c["code"] in used],
                 sources={s["source_id"]: {k: s[k] for k in ("short", "citation", "doi", "url", "year")}
                          for s in t["sources"]},
                 typical=typical(t), sites=sites)
    files = {"meta.json": meta, "values.json": dict(stamp, **packed(t)), "sites.json": globe}
    files["views.json"] = dict(stamp, **views(t, fills))
    files["papers.json"] = dict(stamp, **papers(t))
    if reg:
        files["regulators.json"] = reg
    return files


def documents(t, cfg, files):
    """The README files, datapackage.json and CITATION.cff with this version's numbers: {path from the top: text}."""
    n = {k: len(v) for k, v in t.items()}
    flagged = sum(m["qa"] == "flagged" for m in t["measurements"])
    reg = files.get("regulators.json")
    v, day = cfg["version"], cfg["released"]
    status = (f"**Status: {cfg['stage']} {v} ({day}).** Pilot data from {n['sources']} papers and reports: {n['sites']} landfills and dumpsites in "
              f"{len({s['country'] for s in t['sites']})} countries and territories, {n['samples']} samples and {n['measurements']:,} values, of which {flagged} are flagged by the plausibility checks.")
    if reg:
        who = {"BC": "British Columbia", "EA": "England", "ECCC": "Canada's federal program"}
        parts = [f"{p['landfills']} from {who.get(k, p['region'])} ({p['results']:,} results, {p['first'][:4]} to {p['last'][:4]})" for k, p in reg["programs"].items()]
        status += (f" Beside them, {len(reg['landfills'])} landfills from open government monitoring records: " + ", ".join(parts[:-1]) + " and " + parts[-1] + ".")
    pkg = json.loads((ROOT / "datapackage.json").read_text(encoding="utf-8"))
    pkg["version"], pkg["created"] = v, day + "T00:00:00Z"
    rows = {}
    for r in pkg["resources"]:
        path = ROOT / r["path"]
        with (io.TextIOWrapper(gzip.open(path), encoding="utf-8", newline="") if path.suffix == ".gz" else open(path, encoding="utf-8", newline="")) as f:
            rows[r["path"]] = sum(1 for _ in csv.reader(f)) - 1
    tables = "| File | Rows | What one row is |\n|---|---:|---|\n" + "\n".join(f"| `{r['path']}` | {rows[r['path']]:,} | {r['description']} |" for r in pkg["resources"])
    used = collections.Counter(m["parameter"] for m in t["measurements"])
    params = "| Code | Parameter | Standard unit | Basis | Values from papers |\n|---|---|---|---|---:|\n" + "\n".join(
        f"| `{p['parameter']}` | {p['name']} | {p['unit_std']} | {p['basis']} | {used[p['parameter']] or ''} |" for p in t["parameters"])
    out = {"datapackage.json": json.dumps(pkg, ensure_ascii=False, indent=1) + "\n"}
    for name, parts in (("README.md", {"status": status}), ("data/README.md", {"version": f"Version {v} ({day}).", "tables": tables, "parameters": params})):
        body = (ROOT / name).read_text(encoding="utf-8")
        for k, new in parts.items():
            a, b = f"<!-- {k} -->\n", f"\n<!-- end {k} -->"
            if a not in body or b not in body:
                sys.exit(f"{name} has lost its <!-- {k} --> and <!-- end {k} --> markers")
            body = body[:body.index(a) + len(a)] + new + body[body.index(b):]
        out[name] = body
    cff = (ROOT / "CITATION.cff").read_text(encoding="utf-8")
    cff = re.sub(r'(?m)^version: ".*"$', f'version: "{v}"', cff)
    out["CITATION.cff"] = re.sub(r'(?m)^date-released: ".*"$', f'date-released: "{day}"', cff)
    return out


def pages():
    """The English pages, with each script and style marked by a code of its content, so that browsers never mix old and new files."""
    def mark(m):
        body = (ROOT / m.group(2)).read_bytes().replace(b"\r\n", b"\n")   # the same code on Windows
        return f'{m.group(1)}="{m.group(2)}?v={hashlib.sha256(body).hexdigest()[:8]}"'
    return {n: re.sub(r'(src|href)="(assets/[^"?]+\.(?:js|css))(?:\?v=[0-9a-f]*)?"', mark, (ROOT / n).read_text(encoding="utf-8")) for n in build_languages.PAGES}


def text(obj, name):
    if name == "regulators.json":   # one landfill per line
        head = json.dumps({k: v for k, v in obj.items() if k != "landfills"}, ensure_ascii=False)
        return head[:-1] + ',\n"landfills": [\n' + ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":"), allow_nan=False) for f in obj["landfills"]) + "\n]}\n"
    tight = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    if name == "papers.json":   # one paper per line
        head = json.dumps({k: v for k, v in obj.items() if k != "papers"}, ensure_ascii=False)
        return head[:-1] + ',\n"papers": [\n' + ",\n".join(map(tight, obj["papers"])) + "\n]}\n"
    if name == "views.json":
        return "{\n" + ",\n".join(f'"{k}":{tight(v)}' for k, v in obj.items()) + "\n}\n"
    if name == "values.json":   # one sample per line, so a change shows as a changed line
        head = json.dumps({k: v for k, v in obj.items() if k != "samples"}, ensure_ascii=False, separators=(",", ":"))
        return head[:-1] + ',\n"samples":[\n' + ",\n".join(map(tight, obj["samples"])) + "\n]}\n"
    if name == "meta.json":   # one record per line
        return "{\n" + ",\n".join(f'"{k}":' + ("[\n" + ",\n".join(map(tight, v)) + "\n]" if isinstance(v, list) else tight(v)) for k, v in obj.items()) + "\n}\n"
    return json.dumps(obj, ensure_ascii=False, indent=1, allow_nan=False) + "\n"


def main():
    only_check = "--check" in sys.argv[1:]
    cfg = json.loads((ROOT / "atlas.json").read_text(encoding="utf-8"))
    t = load()
    errs = check(t) + check_columns()
    if errs:
        print(f"{len(errs)} problem(s) in data/:")
        for e in errs[:60]:
            print("  " + e)
        sys.exit(1)
    made = build(t, cfg)
    files = {f"assets/data/{name}": text(obj, name) for name, obj in made.items()}
    files.update(documents(t, cfg, made))
    stale = [n for n, body in files.items()
             if not (ROOT / n).exists() or (ROOT / n).read_text(encoding="utf-8") != body]
    n = {k: len(t[k]) for k in ("sources", "sites", "samples", "measurements")}
    print(f"Tables link up: {n['sources']} sources, {n['sites']} sites, {n['samples']} samples, "
          f"{n['measurements']} values (version {cfg['version']}).")
    marked, missing = build_languages.build(pages())   # the pages in every language
    for lang, texts in missing.items():
        if texts:
            print(f"Note: {len(texts)} text(s) show in English on the {lang} pages. python3 scripts/build_languages.py --missing lists them; add them to i18n/{lang}.json.")
    if only_check:
        stale += [k for k, body in marked.items() if not (ROOT / k).exists() or (ROOT / k).read_text(encoding="utf-8") != body]
        if stale:
            print("Out of date: " + ", ".join(stale) + ". Run python3 scripts/build_site_data.py and commit the result.")
            sys.exit(1)
        print("Website data files and documents are up to date.")
        return
    files.update(marked)
    stale += [k for k, body in marked.items() if not (ROOT / k).exists() or (ROOT / k).read_text(encoding="utf-8") != body]
    for name in stale:
        (ROOT / name).parent.mkdir(parents=True, exist_ok=True)
        with open(ROOT / name, "w", encoding="utf-8", newline="\n") as f:
            f.write(files[name])
    print("Wrote " + ", ".join(stale) if stale else "Everything was already up to date.")


if __name__ == "__main__":
    main()
