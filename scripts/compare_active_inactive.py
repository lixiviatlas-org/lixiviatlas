#!/usr/bin/env python3
"""Do active landfills differ from inactive ones? Prints the numbers behind the two clocks.

    python3 scripts/compare_active_inactive.py            # every landfill whose status is known
    python3 scripts/compare_active_inactive.py --over 20  # only those first filled more than 20 years before sampling

Active means that waste was still going in when the leachate was sampled. Standard library only. Every landfill counts once on each side. From papers: the median of its samples'
central values, with flagged values, samples that are not raw leachate (tier C) and hazardous waste
landfills left out; a landfill with an active and an inactive part counts on both sides. From regulators: the
landfill's median. A median below detection counts at its limit, which can only make a gap look smaller.
"mixed" landfills are left out of the comparison, because nobody can say which waste fed the sample.
"""
import csv
import pathlib
import statistics
import sys

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
CENTRAL = ["median", "mean", "single", "not stated"]
SHOW = ["bod5", "cod", "bod5/cod", "nh3n", "cl", "cod/cl"]


def read(name):
    with open(DATA / name, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def add_ratios(v):
    for a, b in (("bod5", "cod"), ("cod", "cl")):
        if v.get(a) and v.get(b):
            v[f"{a}/{b}"] = v[a] / v[b]
    return v


def landfills():
    """(id, status, years since first waste, years since last waste, {parameter: value}), one row per landfill and side."""
    site = {s["site_id"]: s for s in read("sites.csv")}
    central = {}
    for m in read("measurements.csv"):
        value = m["value_std"] or (m["dl_std"] if m["censored"] == "<" else "")
        if m["qa"] != "flagged" and value and m["statistic"] in CENTRAL:
            k = (m["sample_id"], m["parameter"])
            rank = CENTRAL.index(m["statistic"])
            if k not in central or rank < central[k][0]:
                central[k] = (rank, float(value))
    sides = {}
    for s in read("samples.csv"):
        if not s["tier"].startswith("C") and not site[s["site_id"]]["site_type"].startswith("hazardous"):
            sides.setdefault((s["site_id"], s["waste_status"]), []).append(s)
    out = []
    for (sid, status), ss in sides.items():
        v = {}
        for p in ("bod5", "cod", "nh3n", "cl"):
            x = [central[(s["sample_id"], p)][1] for s in ss if (s["sample_id"], p) in central]
            if x:
                v[p] = statistics.median(x)
        years = [[float(s[k]) for s in ss if s[k]] for k in ("age_y", "last_waste_y")]
        out.append((sid, status, *(statistics.median(y) if y else None for y in years), add_ratios(v)))
    reg = {}
    for r in read("regulators/summary.csv"):
        if r["parameter"] in ("bod5", "cod", "nh3n", "cl"):
            reg.setdefault(r["landfill_id"], {})[r["parameter"]] = float(r["median"].lstrip("<"))
    for f in read("regulators/landfills.csv"):
        if f["waste"] == "special (hazardous)":
            continue
        mid = int(f["middle"][:4])
        first = max(0, mid - int(f["opened"])) if f["opened"] else None
        last = max(0, mid - int(f["closed"])) if f["closed"] and f["waste_status"] == "inactive" else None
        out.append((f["landfill_id"], f["waste_status"], first, last, add_ratios(reg.get(f["landfill_id"], {}))))
    return out


def main():
    over = float(sys.argv[sys.argv.index("--over") + 1]) if "--over" in sys.argv else None
    rows = [r for r in landfills() if over is None or (r[2] is not None and r[2] > over)]
    print("Landfills" + (f" first filled more than {over:g} years before sampling" if over is not None else ""))
    print(f"{'':10}{'active':>24}{'inactive':>18}")
    for p in SHOW:
        a, b = ([r[4][p] for r in rows if r[1] == s and p in r[4]] for s in ("active", "inactive"))
        cell = lambda x: f"{statistics.median(x):,.3g} (n={len(x)})" if x else "none"
        print(f"{p:10}{cell(a):>24}{cell(b):>18}")
    r = [(x[4]["bod5/cod"] >= 0.3, x[1]) for x in rows if "bod5/cod" in x[4]]
    print("BOD5/COD at or over 0.3: " + ", ".join(f"{sum(h for h, s in r if s == w)} of {sum(s == w for _, s in r)} {w}" for w in ("active", "inactive")))


if __name__ == "__main__":
    main()
