#!/usr/bin/env python3
"""Bring regulators' open landfill leachate data into LixiviATLAS.

Three governments publish leachate results measured at real landfills, under open
licences. This script downloads them, keeps only raw landfill leachate, puts the
parameters on one set of names and units, and writes data/regulators/:

    landfills.csv        one row per landfill
    points.csv           every sampling point looked at, kept or left out, and why
    summary.csv          one row per landfill and parameter: n, percentiles, dates
    results_*.csv.gz     every result kept, as reported and in standard units

It also reads data/regulators/status.csv, a short list kept by hand: landfills whose opening,
closing or status was looked up on a page named there.

    python3 scripts/import_regulators.py fetch raw/    # downloads; BC's archive alone is an 8 GB read
    python3 scripts/import_regulators.py build raw/    # sorts and summarizes; about a minute

Standard library only, Python 3.8 or later. The rules, in short:

  * Raw leachate only. Treated leachate, lagoons, surface water, groundwater, mine and
    mill waste, animal burial sites and catch-all codes are left out and logged.
  * A point is never dropped because its numbers look weak or strong. Only its label counts.
  * A result below detection stays "below" its limit. Nothing is replaced by zero or half.
  * One value per sample and parameter: total before dissolved, laboratory before field.
  * Some operators sent grams as milligrams, or milligrams as micrograms, or the other way round.
    A result cleaner than rainwater, a metal below what routine laboratories can measure, or a
    detection limit too high to say anything is set aside, never corrected; two signs of a wrong
    unit in one sample set aside that sample's metals or major ions.
  * A result reported as zero counts as below the lowest value or limit on file for that landfill.
  * England's sampling records do not say what a landfill took in. Its two landfill registers
    do, with fill dates for many closed sites, so each landfill is matched to them by place.
  * Was waste still coming in when the leachate was sampled? "receiving" when the place holds a
    permit under the Landfill Regulations 2002, which every landfill taking waste after 16 July
    2002 needed; "closed" when the register dates the last waste and no other licence is on file
    for the place; "part closed" when it dates the last waste of one part and another licence is
    on file, so newer waste may still feed the leachate; otherwise "not stated". Nothing is
    guessed from the chemistry.
"""
import collections
import concurrent.futures
import csv
import datetime
import glob
import gzip
import io
import json
import math
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "regulators"
RULES = ROOT / "scripts" / "regulators"
csv.field_size_limit(10 ** 9)

PROGRAMS = {
    "BC": dict(name="BC Environmental Monitoring System (EMS)", country="CA", region="British Columbia",
               owner="Province of British Columbia, Ministry of Environment and Parks",
               licence="Open Government Licence - British Columbia", url="https://catalogue.data.gov.bc.ca/dataset/bc-environmental-monitoring-system-results"),
    "EA": dict(name="Water Quality Archive", country="GB", region="England",
               owner="Environment Agency", licence="Open Government Licence v3.0", url="https://environment.data.gov.uk/water-quality"),
    "ECCC": dict(name="Chemicals Management Plan wastewater monitoring", country="CA", region="location withheld by the program",
                 owner="Environment and Climate Change Canada", licence="Open Government Licence - Canada", url="https://open.canada.ca/data/en/dataset?q=municipal+wastewater+leachate"),
}
BC_FILES = "https://pub.data.gov.bc.ca/datasets/949f2233-9612-4b06-92a9-903e817da659/ems_sample_results_%s_expanded.csv"
EA_API = "https://environment.data.gov.uk/water-quality/data/observation"
EA_REGISTERS = {   # the agency's open registers of closed and permitted landfills, as map services
    "historic": "https://environment.data.gov.uk/spatialdata/historic-landfill/ogc/features/v1/collections/Historic_Landfill_Sites/items",
    "permitted": "https://environment.data.gov.uk/spatialdata/permitted-waste-sites-authorised-landfill-site-boundaries/ogc/features/v1/collections/Permitted_Waste_Sites_Authorised_Landfill_Site_Boundaries/items",
}
ECCC_API = "https://data-donnees.az.ec.gc.ca/api/file?path="
ECCC_ROOT = "/substances/monitor/chemicals-management-plan-wastewater-monitoring-program/"
ECCC_GROUP = {   # file: (group shown on the site, folder on the federal server)
    "MetalsWastewater": ("Metals", "total-recoverable-and-dissolved-metals-in-canadian-municipal-wastewater-treatment-systems"),
    "MercuryWastewater": ("Metals", "mercury-in-canadian-municipal-wastewater-treatment-systems"),
    "PFASWastewater": ("PFAS", "perfluoroalkyl-and-polyfluoroalkyl-substances-in-canadian-municipal-wastewater-treatment-systems"),
    "PPCPWastewater": ("Pharmaceuticals and personal care products", "pharmaceutical-and-personal-care-products-and-hormones-in-canadian-municipal-wastewater-treatment-systems"),
    "BPWastewater": ("Bisphenols", "bisphenols-in-canadian-municipal-wastewater-treatment-systems"),
    "TCSWastewater": ("Triclosan", "triclosan-in-canadian-municipal-wastewater-treatment-systems"),
    "PBDEWastewater": ("Flame retardants", "polybrominated-diphenyl-ethers-in-canadian-municipal-wastewater-treatment-systems"),
    "HBCDWastewater": ("Flame retardants", "hexabromocyclododecane-in-canadian-municipal-wastewater-treatment-systems"),
    "HFRWastewater": ("Flame retardants", "halogenated-flame-retardants-in-canadian-municipal-wastewater-treatment-systems"),
    "BFRWastewater": ("Flame retardants", "brominated-flame-retardants-in-canadian-municipal-wastewater-treatment-systems"),
    "TBBPAWastewater": ("Flame retardants", "tetrabromobisphenol-a-in-canadian-municipal-wastewater-treatment-systems"),
    "ChlorinatedParaffinsWastewater": ("Chlorinated paraffins", "chlorinated-paraffins-in-canadian-municipal-wastewater-treatment-systems"),
    "PCBWastewater": ("PCBs", "polychlorinated-biphenyls-in-canadian-municipal-wastewater-treatment-systems"),
}

# ---------------------------------------------------------------- parameters
# key: (label, standard unit, highest value believed; anything above, or below zero, is set aside)
KEYS = {
    "ph": ("pH", "pH units", 14), "ec": ("Conductivity at 25 °C", "uS/cm", 2e5), "cod": ("COD", "mg/L", 2e5),
    "bod5": ("BOD5", "mg/L", 1.5e5), "toc": ("TOC", "mg/L", 8e4), "doc": ("DOC", "mg/L", 8e4),
    "nh3n": ("Ammonia nitrogen, as N", "mg/L", 2e4), "noxn": ("Nitrate plus nitrite, as N", "mg/L", 5e3),
    "tkn": ("TKN, as N", "mg/L", 2e4), "cl": ("Chloride", "mg/L", 1e5), "so4": ("Sulfate", "mg/L", 5e4),
    "alk": ("Alkalinity, as CaCO3", "mg/L", 6e4), "na": ("Sodium", "mg/L", 5e4), "k": ("Potassium", "mg/L", 2e4),
    "ca": ("Calcium", "mg/L", 2e4), "mg": ("Magnesium", "mg/L", 2e4), "fe": ("Iron", "mg/L", 2e4),
    "mn": ("Manganese", "mg/L", 5e3), "tss": ("TSS", "mg/L", 2e5), "tds": ("TDS", "mg/L", 2e5),
    "p": ("Phosphorus, total", "mg/L", 2e3), "f": ("Fluoride", "mg/L", 5e2), "phenols": ("Phenols", "mg/L", 5e3),
    "b": ("Boron", "ug/L", 2e5), "zn": ("Zinc", "ug/L", 2e6), "ni": ("Nickel", "ug/L", 2e5), "cu": ("Copper", "ug/L", 2e5),
    "pb": ("Lead", "ug/L", 2e5), "cr": ("Chromium", "ug/L", 2e5), "cd": ("Cadmium", "ug/L", 2e4), "as": ("Arsenic", "ug/L", 5e4),
    "hg": ("Mercury", "ug/L", 5e2), "se": ("Selenium", "ug/L", 1e4), "co": ("Cobalt", "ug/L", 2e4), "ba": ("Barium", "ug/L", 2e5),
    "v": ("Vanadium", "ug/L", 5e4), "mecoprop": ("Mecoprop", "ug/L", 5e4),
}
# measured results under these are set aside: major ions cleaner than rainwater, metals below routine laboratory reach
RAIN = {"cl": 2, "na": 1, "k": 0.5, "ca": 2, "mg": 0.3, "alk": 15}
TRACE = {"zn": 1, "ni": 0.5, "cu": 0.2, "fe": 0.005, "mn": 0.0005, "b": 5, "ba": 1}
TRACE_EA = {"pb": 0.1, "cr": 0.1, "cd": 0.005, "as": 0.05, "hg": 0.005}   # same, for operators' returns in England only
IONS, METALS = set(RAIN) | {"so4"}, {"fe", "mn", "b", "zn", "ni", "cu", "pb", "cr", "cd", "as", "hg", "se", "co", "ba", "v"}
# ug/L: a detection limit above LIMIT_MAX says nothing about leachate; a result above STRANGE can be real in acid industrial
# leachate, so it stays unless something else in the same sample also points to a wrong unit
LIMIT_MAX = {"hg": 20, **{k: 1000 for k in ("zn", "ni", "cu", "pb", "cr", "cd", "as", "se", "co", "ba", "v")}}
STRANGE = {"pb": 2000, "cd": 300, "cr": 10000, "cu": 5000, "ni": 10000, "hg": 50, "as": 2000, "zn": 200000}
# agency code: (key, factor to the standard unit after units are made mg/L, ug/L or uS/cm, rank, basis). Rank 1 wins over 2.
EC20 = "measured at 20 °C, times 1.116 (ISO 7888) to 25 °C"
EA = {
    "0061": ("ph", 1, 1, ""), "9921": ("ph", 1, 2, "field meter"), "0077": ("ec", 1, 1, ""), "0062": ("ec", 1.116, 2, EC20), "3170": ("ec", 1, 3, "field meter"),
    "0092": ("cod", 1, 1, ""), "0085": ("bod5", 1, 1, "nitrification inhibited (ATU)"), "0088": ("bod5", 1, 2, ""), "9285": ("bod5", 1, 2, "nitrification inhibited (ATU)"),
    "0099": ("toc", 1, 1, ""), "0301": ("doc", 1, 1, ""), "0111": ("nh3n", 1, 1, ""), "9993": ("nh3n", 1, 2, "filtered"), "0116": ("noxn", 1, 1, ""), "9943": ("noxn", 1, 2, "filtered"),
    "0114": ("tkn", 1, 1, ""), "0172": ("cl", 1, 1, ""), "7190": ("cl", 1, 2, "filtered"), "0183": ("so4", 1, 1, ""), "7859": ("so4", 1, 2, "filtered"),
    "0162": ("alk", 1, 1, ""), "9134": ("alk", 1, 1, ""), "7867": ("alk", 1, 2, "filtered"), "0207": ("na", 1, 1, ""), "0205": ("na", 1, 2, "filtered"), "0211": ("k", 1, 1, ""), "0209": ("k", 1, 2, "filtered"),
    "0241": ("ca", 1, 1, ""), "0239": ("ca", 1, 2, "filtered"), "0237": ("mg", 1, 1, ""), "0235": ("mg", 1, 2, "filtered"), "0135": ("tss", 1, 1, ""), "0138": ("tds", 1, 1, ""), "0348": ("p", 1, 1, ""),
    "0177": ("f", 1, 1, ""), "0749": ("phenols", 1, 1, "monohydric"), "6051": ("fe", 1, 1, ""), "6050": ("mn", 1, 1, ""), "6059": ("b", 1, 1, ""), "6455": ("zn", 1, 1, ""), "6462": ("ni", 1, 1, ""), "6452": ("cu", 1, 1, ""),
    "0050": ("pb", 1, 1, ""), "3164": ("cr", 1, 1, ""), "0108": ("cd", 1, 1, ""), "6046": ("as", 1, 1, ""), "0105": ("hg", 1, 1, ""), "6049": ("se", 1, 1, ""), "6054": ("co", 1, 1, ""), "6062": ("ba", 1, 1, ""),
    "6061": ("v", 1, 1, ""), "3549": ("mecoprop", 1, 1, ""),
}
BC = {
    "0004": ("ph", 1, 1, ""), "PH-F": ("ph", 1, 2, "field meter"), "0011": ("ec", 1, 1, ""), "SC-F": ("ec", 1, 2, "field meter"), "EC-F": ("ec", 1, 3, "field meter"), "0116": ("cod", 1, 1, ""), "0115": ("bod5", 1, 1, ""),
    "0103": ("toc", 1, 1, ""), "1103": ("doc", 1, 1, ""), "0108": ("nh3n", 1, 1, ""), "1108": ("nh3n", 1, 2, "filtered"), "0109": ("noxn", 1, 1, ""), "1109": ("noxn", 1, 2, "filtered"), "0113": ("tkn", 1, 1, ""),
    "0104": ("cl", 1, 1, ""), "1104": ("cl", 1, 2, "filtered"), "0121": ("so4", 1, 1, ""), "1121": ("so4", 1, 2, "filtered"), "0102": ("alk", 1, 1, ""), "AK-T": ("alk", 1, 2, ""), "0008": ("tss", 1, 1, ""), "0007": ("tds", 1, 1, ""),
    "P--T": ("p", 1, 1, ""), "0106": ("f", 1, 1, ""), "1106": ("f", 1, 2, "filtered"), "0117": ("phenols", 1, 1, ""), "NA-T": ("na", 1, 1, ""), "NA-D": ("na", 1, 2, "filtered"), "K--T": ("k", 1, 1, ""), "K--D": ("k", 1, 2, "filtered"),
    "CA-T": ("ca", 1, 1, ""), "CA-D": ("ca", 1, 2, "filtered"), "MG-T": ("mg", 1, 1, ""), "MG-D": ("mg", 1, 2, "filtered"), "FE-T": ("fe", 1, 1, ""), "MN-T": ("mn", 1, 1, ""), "B--T": ("b", 1, 1, ""), "ZN-T": ("zn", 1, 1, ""), "NI-T": ("ni", 1, 1, ""),
    "CU-T": ("cu", 1, 1, ""), "PB-T": ("pb", 1, 1, ""), "CR-T": ("cr", 1, 1, ""), "CD-T": ("cd", 1, 1, ""), "AS-T": ("as", 1, 1, ""), "HG-T": ("hg", 1, 1, ""), "SE-T": ("se", 1, 1, ""), "CO-T": ("co", 1, 1, ""), "BA-T": ("ba", 1, 1, ""), "V--T": ("v", 1, 1, ""),
}
FED = {"boron": "b", "iron": "fe", "zinc": "zn", "arsenic": "as", "barium": "ba", "chromium": "cr", "copper": "cu", "manganese": "mn", "nickel": "ni", "selenium": "se", "vanadium": "v", "cadmium": "cd", "cobalt": "co", "lead": "pb", "mercury": "hg"}
MASS = {"mg/l": 1.0, "milligram per litre": 1.0, "ug/l": 1e-3, "µg/l": 1e-3, "microgram per litre": 1e-3, "ng/l": 1e-6, "nanogram per litre": 1e-6, "pg/l": 1e-9, "g/l": 1e3}
COND = {"us/cm": 1.0, "microsiemens per centimetre": 1.0, "millisiemens per centimetre": 1e3, "ms/cm": 1e3}


def standard(value, unit, key):
    """The value in the key's standard unit, or None when the units don't fit."""
    u, want = unit.strip().lower(), KEYS[key][1]
    if want == "pH units":
        return value if u.startswith("ph") else None
    if want == "uS/cm":
        return value * COND[u] if u in COND else None
    if u not in MASS:
        return None
    return value * MASS[u] * (1000.0 if want == "ug/L" else 1.0)


def sig(x, n=4):
    return None if x is None else float(f"{x:.{n}g}")


def show(x):
    return "" if x is None else (f"{x:g}" if abs(x) < 1e6 else f"{x:.0f}")


NUM = re.compile(r"^\s*([<>]?)\s*(-?\d*\.?\d+(?:[eE][+-]?\d+)?)\s*$")


# ---------------------------------------------------------------- England: which points are raw leachate
LEACH_TYPES = {"WASTE SITE - LEACHATE BOREHOLE": "leachate borehole", "WASTE SITE - LEACHATE SUMP": "leachate sump", "WASTE SITE - LEACHATE WELL": "leachate well",
               "WASTE SITE - GAS & LEACHATE": "gas and leachate well", "WASTE SITE - LEACHATE MANAGEMENT SYSTEM": "leachate management system"}
NAMED_TYPES = {"WASTE SITE - UNSPECIFIED", "WASTE SITE - DOMESTIC & INDUSTRIAL LANDFILL", "WASTE SITE - GAS & GROUNDWATER"}
LEAVE_OUT = [(re.compile(rx), why) for rx, why in (
    (r"\bE?MISC\b|\bAD[- ]?HOC\b|\bADHOC\b|\bDUMP\b|\b1 OFF SAMPLE|SAMPLES? OF WASTE|DUMMY|BUCKET|WASTE (SOLIDS|SAMPLE)", "catch-all code, place not stated"),
    (r"GREAT ORTON", "animal burial site from the 2001 foot and mouth outbreak, not a refuse landfill"),
    (r"ALCAN|ACCORDIS|KEMSLEY|PAPER MILL|\bICI\b|CROSBY WARREN|DEERPLAY|LIMEBED|CHEMICAL|TIP DRAINAGE GIBSON|ALBION WORKS|RUGBY CEMENT", "industrial or mine waste"),
    (r"TREATED|TREATMENT|EFFLUENT|DISCH|\bDIS\b|SEWER|SEWAGE|\bLTP\b|REED BED|TANKERED", "treated or discharged"),
    (r"\bTANK\b|\bSILO\b", "tank, may mix or age leachate"),
    (r"LAGOON|\bPOND|CASCADE|BASIN|\bPOOLS?\b|\bCHANNEL\b", "lagoon, pond or open channel"),
    (r"GROUND ?WATER|\bGW ?\d|\bQM\d+", "groundwater"),
    (r"SURFACE WATER|UP-?STREAM|DOWN-?STREAM|CULVERT|\bDRAIN|\bSPRING\b|\bISSUE\b|BEFORE SITE|\bRIVER\b|\bRIV\b|BROOK\b|\bBECK\b|OUTFALL|INTERCEPTION", "surface water or drain"),
)]
LEACH_CODE = re.compile(r"(LEACH|\bLCH\b|SUMP|\bSMP|CHIMNEY|CHAMBER|\bCELL\b|PRIMARY FEED|\b(LW|LWT|LC|LCT|LCP|LMP|LMW|LM|LS|LD|LEW|LTW|BHL|L)[ /-]?\w*\d|\bCV[A-Z]?0|\b[A-Z]{2}/L\d|\b(CO|CR|SL)/?L?\d)")


def england_point(name, kind):
    """(kept, what it is or why it was left out), from the agency's own label and type. The numbers are never looked at."""
    u = " " + re.sub(r"\s+", " ", name.upper()) + " "
    for rx, why in LEAVE_OUT:
        if rx.search(u):
            return False, why
    if kind in LEACH_TYPES:
        return True, LEACH_TYPES[kind]
    if kind in NAMED_TYPES:
        tail = u.split("OPERATOR")[0] + " " if "OPERATOR" in u else re.sub(r"^.*?(LANDFILL|LFS|WLS|WDS|SITE|QUARRY)", "", u)
        if "LEACH" in u or LEACH_CODE.search(tail):
            return True, "named as leachate"
    return False, "sample coded leachate, but the point does not say it sits in the waste"


SPELLING = [("STAM=NMORE", "STANMORE"), ("WOD FAM", "WOOD FARM"), ("WOOD FRAM", "WOOD FARM"), ("WASPEYS", "WAPSEYS"), ("WASPSEYS", "WAPSEYS"), ("ACCOMODATION", "ACCOMMODATION"), ("CTNY", "COURTENAY"),
            ("COCNE MOOR", "CONCE MOOR"), ("KNOWSGATE", "KNOWESGATE"), ("SANDYLANE", "SANDY LANE"), ("HIMLEYWOOD", "HIMLEY WOOD"), ("FM,", "FARM,"), ("BROOKHURSTWOOD", "BROOKHURST WOOD")]
ONE_NAME = [("WARESLEY", "Waresley"), ("HIMLEY", "Himley Wood"), ("SUTTON COURTENAY", "Sutton Courtenay"), ("SUTTON WICK", "Sutton Wick"), ("HYKEHAM", "North Hykeham"), ("WHISBY ROAD", "North Hykeham"), ("BLUE HAZE", "Blue Haze"),
            ("WARMWELL", "Warmwell North"), ("GARDDEN LODGE", "Gardden Lodge"), ("ROXBY", "Roxby Gullet"), ("SANDY CROSS", "Sandy Cross"), ("WAPSEYS", "Wapseys Wood"), ("BEENHAM", "Beenham"), ("EWELME", "Ewelme"), ("EWELL0", "Ewelme"),
            ("WESTMILL", "Westmill Quarry, Ware"), ("WARE QUARRY", "Westmill Quarry, Ware"), ("HARMONDSWORTH", "Harmondsworth Lane"), ("ELSENHAM", "Elsenham Quarry"), ("STANMORE", "Wood Farm, Stanmore"), ("SHAW FARM", "Shaw Farm, Swindon"),
            ("DUCKWORTH HALL", "Duckworth Hall"), ("ULNES WALTON", "Ulnes Walton"), ("PILSWORTH", "Pilsworth"), ("CHURCHFIELDS", "Churchfields"), ("CANDLES", "Candles"), ("GRANVILLE", "Granville"), ("S WALNEY", "South Walney"),
            ("HELPSTON", "Helpston Lodge Farm"), ("AMEY LECA", "Amey Leca, phase 1"), ("SCOBY SCAUR", "Scoby Scaur"), ("TODHILLS", "Scoby Scaur"), ("SOUTH OCKENDON", "South Ockendon"), ("ACCOMMODATION LANE", "Accommodation Lane"),
            ("MOOR LANE", "Accommodation Lane"), ("PENNYHILL", "Pennyhill Quarry"), ("PURTON", "Purton"), ("LW002", "Sandy Cross")]


def england_site(name):
    """The landfill's name, read out of the sampling point's label."""
    u = re.sub(r"\s+", " ", name.upper()).strip()
    for a, b in SPELLING:
        u = u.replace(a, b)
    for word, title in ONE_NAME:
        if word in u:
            return title
    m = re.search(r"(?:OPERATORE?|OP) REF .*?(?:SITE|WASTE|LANDFILL) AT (.+)$", u)
    if m:
        s = m.group(1)
    else:
        s = re.sub(r"^(L\d+-LEACHATE MONITORS,|LEACHATE (WELL|BOREHOLE|COLLECTION SUMP)( PHASE)? ?[\w/]*( IS)?( AT)?,? )", "", u)
        s = re.split(r"\s+(?:LANDFILL|LAND FILL|LFS|WLS|WDS|WD WLS|CCC|WS|TIP)\b|\s+LEACH|\s+-\s+|\s+(?:LW|LC|LMP|LM|BHL|CV[A-Z]?\d|CV\d|SPT|B/H|BH)\s?\d|\s+LW EAST|\s+CO/L|\s+CV", s)[0]
    s = re.sub(r"\b(LANDFILL|LFS|SITE|PHASE|CLEANAWAY|BIFFA WASTE|BIFFA|CORY)\b", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" .,-")
    return " ".join(w if w in ("H", "M11") else w.capitalize() if not w.startswith("(") else "(" + w[1:].capitalize() for w in s.split(" "))


def km(a, b):
    la, lo, lb, lp = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lb - la) / 2) ** 2 + math.cos(la) * math.cos(lb) * math.sin((lp - lo) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def middle(xs):
    """The median of the positions given; blanks are skipped, and with nothing left there is no position."""
    xs = sorted(x for x in xs if x is not None and x == x)
    n = len(xs)
    return (xs[(n - 1) // 2] + xs[n // 2]) / 2 if n else None


def inside(lon, lat, rings):
    """Is the point inside this polygon (first ring the outline, the rest holes)?"""
    hit = False
    for ring in rings:
        j = len(ring) - 1
        for i in range(len(ring)):
            (xi, yi), (xj, yj) = ring[i][:2], ring[j][:2]
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                hit = not hit
            j = i
    return hit


def away(lon, lat, polygons):
    """Kilometres from the point to the nearest corner of the outline; 0 when the point is inside."""
    if any(inside(lon, lat, rings) for rings in polygons):
        return 0.0
    return min((km((lat, lon), (y, x)) for rings in polygons for x, y, *_ in rings[0]), default=9e9)


PERMIT = {"A01": "household, industrial and hazardous (co-disposal)", "A02": "special (hazardous)", "A03": "borehole", "A04": "household, commercial and industrial", "A05": "non-biodegradable", "A06": "other", "A07": "industrial, on a factory site"}
GENERIC = {"LANDFILL", "SITE", "TIP", "QUARRY", "PIT", "REFUSE", "WASTE", "DISPOSAL", "FORMER", "CLOSED", "THE", "OF", "AND", "AT", "LTD", "LIMITED", "PHASE", "STAGE", "NO", "AREA", "PART"}


def core(name):
    """The words and numbers that tell one site from another; generic words and permit numbers are left out."""
    text = re.sub(r"\S*/\S*|\([^)]*\)", " ", name.upper().replace("'", ""))
    return {w.lstrip("0") for w in re.findall(r"[A-Z]+|\d+", text)} - GENERIC - {""}


def register_match(site, places, features):
    """The register entry for this landfill: at least half its sampling points sit inside the outline, or the
    name is the same and a point is within 400 m. A neighbour or an earlier tip next door is not good enough."""
    found = {}
    for reg, f in features:
        g, a = f["geometry"], f["properties"]
        polygons = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        d = [away(lon, lat, polygons) for lat, lon in places]
        share = sum(x == 0 for x in d) / len(d)
        name = (a.get("site_name") if reg == "historic" else (a.get("lic_site") or a.get("site_name"))) or ""
        same = bool(core(name)) and core(name) == core(site["name"].split(",")[0])
        same = same and not ("TIP" in name.upper().split() and "QUARRY" in site["name"].upper())   # the old council tip beside a newer quarry landfill
        if share < 0.5 and not (same and min(d) < 0.4):
            continue
        score = share + (0.5 if same else 0)
        if reg not in found or score > found[reg][0]:
            found[reg] = (score, name, a, "points inside its outline" if share >= 0.5 else "same name, within 400 m")
    return found


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


# ---------------------------------------------------------------- readers: each yields one dict per result
def read_england(raw):
    """Decide every point first, group the kept ones into landfills by name and place, then yield their results."""
    points, rows = {}, []
    for f in sorted(glob.glob(str(raw / "ea" / "*.csv"))):
        with open(f, encoding="utf-8", newline="") as fh:
            for r in csv.DictReader(fh):
                k = r["samplingPoint.notation"]
                if k not in points:
                    name, kind = r["samplingPoint.prefLabel"].strip(), r["samplingPoint.samplingPointType"]
                    ok, why = england_point(name, kind)
                    points[k] = dict(program="EA", point_id=k, name=re.sub(r"\s+", " ", name), agency_type=kind, lat=float(r["samplingPoint.latitude"]), lon=float(r["samplingPoint.longitude"]),
                                     kept=ok, reason=why, area=r["samplingPoint.area"], site=england_site(name) if ok else "", results=0)
                points[k]["results"] += 1
                if points[k]["kept"]:
                    rows.append(r)
    kept = [p for p in points.values() if p["kept"]]
    group = {p["point_id"]: p["point_id"] for p in kept}

    def root(x):
        while group[x] != x:
            group[x] = group[group[x]]
            x = group[x]
        return x
    for i, a in enumerate(kept):
        for b in kept[i + 1:]:
            d = km((a["lat"], a["lon"]), (b["lat"], b["lon"]))
            if d < 0.4 or (a["site"] == b["site"] and (d < 5 or "," in a["site"])):
                group[root(a["point_id"])] = root(b["point_id"])
    members = collections.defaultdict(list)
    for p in kept:
        members[root(p["point_id"])].append(p)
    used, sites = set(), {}
    for m in sorted(members.values(), key=lambda m: min(p["point_id"] for p in m)):
        name = collections.Counter(p["site"] for p in m).most_common(1)[0][0]
        lid = "EA-" + slug(name)
        while lid in used:
            lid += "-2"
        used.add(lid)
        sites[lid] = dict(landfill_id=lid, program="EA", name=name, place=area_name(m[0]["area"]), waste="not stated", lat=middle([p["lat"] for p in m]), lon=middle([p["lon"] for p in m]))
        for p in m:
            p["landfill_id"] = lid
    reg = raw / "ea" / "register.json"
    if reg.exists():
        near = json.loads(reg.read_text(encoding="utf-8"))
        for lid, s in sites.items():
            places = [(p["lat"], p["lon"]) for p in kept if p["landfill_id"] == lid]
            hit = register_match(s, places, near.get(lid, []))
            old, new = hit.get("historic"), hit.get("permitted")
            if old:
                a = old[2]
                took = [w for w, k in (("household", "household"), ("commercial", "commercial"), ("industrial", "industrial"), ("special (hazardous)", "special"), ("liquid sludge", "liqsludge"), ("inert", "inert")) if a.get(k) == "Yes"]
                s.update(waste=", ".join(took) or "not stated", opened=(a.get("firstinput") or "")[:4], closed=(a.get("lastinput") or "")[:4], register=f'{a["hld_ref"]} {old[1]}', register_basis=old[3])
                year = min(r["phenomenonTime"][:4] for r in rows if points[r["samplingPoint.notation"]].get("landfill_id") == lid)
                if (s["opened"] or "0") > year or (s["closed"] or "9") < (s["opened"] or "0"):
                    s.update(opened="", closed="")   # the entry is for a later phase than the one sampled
            licences = [f["properties"] for r, f in near.get(lid, []) if r == "permitted" and register_match(s, places, [(r, f)])]
            stays = any((a.get("type_desc") or "").startswith("Waste Landfilling") for a in licences)   # section 5.2 permit, issued to landfills that stayed open
            if s.get("closed"):
                s.update(waste_status="part closed" if licences else "closed",
                         status_basis="last waste of one part is dated in the register, and another licence is on file for the place" if licences else "last waste is dated in the register, and no other licence is on file for the place")
            elif stays:
                s.update(waste_status="receiving", status_basis="holds a landfill permit, needed to take waste after 16 July 2002")
            if new:
                kind = PERMIT.get((new[2].get("lic_ltype") or "")[:3], "")
                s.update(permit=new[2].get("lic_epr") or new[2].get("lic_nmbr") or "", permit_type=(new[2].get("type_desc") or "").strip())
                if s["waste"] == "not stated" and kind:
                    s["waste"] = kind
                if not s.get("register"):
                    s.update(register=f'{s["permit"]} {new[1]}'.strip(), register_basis=new[3])
    skip = ("coded result", "text result", "metre", "number", "unitless value", "cubic metre", "percentage", "celsius")

    def results():
        for r in rows:
            unit = r["unit"]
            if unit.lower() in skip or "KILOGRAM" in unit:
                continue
            code = r["determinand.notation"]
            yield dict(landfill_id=points[r["samplingPoint.notation"]]["landfill_id"], point_id=r["samplingPoint.notation"], sampled=r["phenomenonTime"][:16], code=code, name=r["determinand.prefLabel"],
                       result=r["result"], letter="", unit=unit, limit="", map=EA.get(code), ref=r["id"].split("/sampling-point/")[-1].replace("/sample/", "/").replace("/observation/", "/"))
    return sites, list(points.values()), results()


def area_name(area):
    names = {"LINCS": "Lincolnshire", "NORTHANTS": "Northamptonshire", "CAMBS": "Cambridgeshire", "GTR MANCS": "Greater Manchester", "MERSEY": "Merseyside", "CHES": "Cheshire", "STAFFS": "Staffordshire", "WARKS": "Warwickshire",
             "WEST MIDS": "West Midlands", "SHROPS": "Shropshire", "HEREF": "Herefordshire", "WORCS": "Worcestershire", "GLOS": "Gloucestershire", "HERTS": "Hertfordshire", "TEES": "Teesside", "DERBYS": "Derbyshire", "NOTTS": "Nottinghamshire", "LEICS": "Leicestershire"}
    s = area.split(" - ")[-1]
    for a, b in names.items():
        s = re.sub(r"\b" + a + r"\b", b.upper(), s)
    return " ".join(w.lower() if w in ("AND", "OF") else w.capitalize() for w in s.split())


def read_bc(raw):
    with open(RULES / "bc_points.csv", encoding="utf-8", newline="") as f:
        chosen = {r["ems_id"]: r for r in csv.DictReader(f)}
    points, sites, rows, seen = {}, {}, [], set()
    for part in ("historic", "current"):
        with open(raw / "bc" / f"{part}_hits.csv", encoding="utf-8-sig", errors="replace", newline="") as fh:
            for r in csv.DictReader(fh):
                k, name = (r["EMS_ID"] or "").strip(), (r["MONITORING_LOCATION"] or "").strip()
                labelled = (r["SAMPLE_DESCRIPTOR"] or "") == "Leachate"
                if k not in chosen and not labelled and "LEACH" not in name.upper():
                    continue
                if k not in points:
                    c = chosen.get(k)
                    points[k] = dict(program="BC", point_id=k, name=name, agency_type=r["LOCATION_TYPE"], lat=place(r["LATITUDE"], c, "lat"), lon=place(r["LONGITUDE"], c, "lon"), kept=bool(c),
                                     reason=f'{c["kind"]}: {c["why"]}' if c else bc_reason(name, r["LOCATION_TYPE"] or ""), landfill_id="BC-" + slug(c["landfill"].split(" (")[0]) if c else "", results=0)
                points[k]["results"] += 1
                if k not in chosen or r["SAMPLE_CLASS"] not in ("Regular", "Replicate-First") or (r["UNIT"] or "") in ("%", "C", "mV", "meq/L", "NTU", "Col. Unit"):
                    continue
                one = (k, r["COLLECTION_START"], r["PARAMETER_CODE"], r["RESULT_LETTER"], r["RESULT"], r["UNIT"])
                if one in seen:   # the same result sits in both of the province's files
                    continue
                seen.add(one)
                rows.append(r)
    by = collections.defaultdict(list)
    for k, c in chosen.items():
        if k in points:
            by[points[k]["landfill_id"]].append((c, points[k]))
    for lid, m in by.items():
        sites[lid] = dict(landfill_id=lid, program="BC", name=m[0][0]["landfill"], place=m[0][0]["place"], waste=m[0][0]["waste"], lat=middle([p["lat"] for _, p in m]), lon=middle([p["lon"] for _, p in m]))

    def results():
        for r in rows:
            t = r["COLLECTION_START"]
            code = r["PARAMETER_CODE"].strip()
            yield dict(landfill_id=points[r["EMS_ID"].strip()]["landfill_id"], point_id=r["EMS_ID"].strip(), sampled=f"{t[:4]}-{t[4:6]}-{t[6:8]}T{t[8:10]}:{t[10:12]}", code=code, name=r["PARAMETER"].replace(";", ","),
                       result=r["RESULT"], letter=r["RESULT_LETTER"] if r["RESULT_LETTER"] in ("<", ">") else "", unit=r["UNIT"], limit=r["METHOD_DETECTION_LIMIT"], map=BC.get(code), ref=r["REQUISITION_ID"] or "")
    return sites, list(points.values()), results()


def place(reported, chosen, axis):
    """The station's own position; when the province left it blank, the one noted beside the station in bc_points.csv."""
    return float(reported) if reported else float(chosen[axis]) if chosen and chosen.get(axis) else None


def bc_reason(name, kind):
    u = name.upper()
    if re.search(r"\bPE ?-?0?\d+|MINE|TECK|LCO|GOLD|COMINCO|TAILING|ADIT|PORTAL|ALCAN|RED CHRIS|ENDAKO|EQUITY|BRITANNIA|CANDORADO|BETHLEHEM|HEAP|WASTE ROCK|STEMWINDER|DENAK|DAM", u) or re.search(r"PULP|CPP|HARMAC|HSPP|WESTERN PULP|PR1634|SWALLOWFIELD|WOODFIBRE|CASCADE CEDAR|WOODWASTE|1240|POWER CONSOLIDATED|EUROCAN", u):
        return "mine, smelter or mill waste"
    if "WAHLEACH" in u or "LEACH CR" in u:
        return "a place name, not leachate"
    if re.search(r"COMPOST|BIOWASTE|OGOGROW|NET ZERO|THAIN", u):
        return "compost or organics site"
    if "WELL" in kind or re.search(r"\bWELL\b|\bMW|\bBH", u):
        return "monitoring well: groundwater around the site"
    if re.search(r"TREATED|TREATMENT|EFFLUENT|DISCHARGE|OUTFALL|LAGOON|POND|WETLAND|SEDIMENT", u) or "OUTFALL" in kind:
        return "treated, discharged or held in a pond"
    if "RIVER" in kind or "LAKE" in kind or re.search(r"CREEK|\bCK\b|\bCR\b|SWALE|SLOUGH", u):
        return "surface water or drainage"
    return "not clearly raw landfill leachate"


def read_federal(raw):
    sites, points, rows = {}, {}, []
    for stem, (group, _) in ECCC_GROUP.items():
        f = raw / "eccc" / f"{stem}_EN_FR.csv"
        if not f.exists():
            continue
        table = list(csv.reader(io.StringIO(f.read_text(encoding="latin-1"))))
        at = next(i for i, r in enumerate(table) if r and r[0].strip().upper() == "SAMPLE_NAME")
        head = [c.strip() for c in table[at]]
        for r in table[at + 1:]:
            r = dict(zip(head, (c.strip() for c in r)))
            where = r.get("LOCATION") or ""
            if "leachate" not in where.lower() or not r.get("WWTP_CODE"):
                continue
            code, unit = r["WWTP_CODE"].upper(), r.get("UNIT") or r.get("UNITS") or ""
            pid = f"{code}: {where}"
            why = {"Raw Leachate": "raw leachate", "Leachate": "leachate; the program does not say raw or treated", "Treated Leachate": "treated or discharged"}.get(where, "equipment blank")
            p = points.setdefault(pid, dict(program="ECCC", point_id=pid, name=pid, agency_type=where, lat=None, lon=None, kept=where in ("Raw Leachate", "Leachate"), reason=why, landfill_id="ECCC-" + code.lower() if where in ("Raw Leachate", "Leachate") else "", results=0))
            p["results"] += 1
            if not p["kept"] or "recovery" in unit.lower() or "duplicate" in r["SAMPLE_NAME"].lower():
                continue
            sites.setdefault("ECCC-" + code.lower(), dict(landfill_id="ECCC-" + code.lower(), program="ECCC", name=f"Landfill {code}", place="Canada, location withheld", waste="not stated", lat=None, lon=None))
            found = r.get("CONCENTRATION_FOUND") or r.get("RESULT") or ""
            low = found.lower().startswith("non-detect")
            name = (r.get("COMPOUND") or r.get("ANALYTE") or "").strip()
            key = FED.get(name.split(",")[0].lower()) if group == "Metals" else None
            rows.append(dict(landfill_id="ECCC-" + code.lower(), point_id=pid, sampled=federal_date(r.get("COLLECTION_DATE") or r.get("SAMPLE_DATE") or ""), code=r.get("CAS_NUMBER") or "", name=name, group=group,
                             result=r.get("DETECTION_LIMIT", "") if low else found, letter="<" if low else "", unit=unit.replace("µ", "u"), limit=r.get("DETECTION_LIMIT", ""), map=(key, 1, 1, "total recoverable") if key else None, ref=r["SAMPLE_NAME"]))
    return sites, list(points.values()), iter(rows)


def federal_date(t):
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d-%b-%y", "%d-%b-%Y", "%Y/%m/%d", "%b %d, %Y", "%B %d, %Y"):
        try:
            return datetime.datetime.strptime(t.strip(), fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return ""


# ---------------------------------------------------------------- build
def percentile(vals, q):
    """The value at rank q of [(value, below)], and whether the ranks that set it are below detection. Linear between ranks."""
    n = len(vals)
    x = q * (n - 1)
    i, j = int(math.floor(x)), int(math.ceil(x))
    v = vals[i][0] + (vals[j][0] - vals[i][0]) * (x - i)
    return v, vals[i][1] and vals[j][1]


def build(raw):
    raw = pathlib.Path(raw)
    OUT.mkdir(parents=True, exist_ok=True)
    looked_up = {}
    if (OUT / "status.csv").exists():
        with open(OUT / "status.csv", encoding="utf-8", newline="") as f:
            looked_up = {r["landfill_id"]: r for r in csv.DictReader(f)}
    landfills, all_points, summary, notes = [], [], [], collections.Counter()
    for program, reader in (("BC", read_bc), ("EA", read_england), ("ECCC", read_federal)):
        sites, points, results = reader(raw)
        best, trace, kept = {}, collections.defaultdict(list), []
        read, odd, wrong = [], collections.Counter(), set()
        for r in results:
            m = NUM.match(r["letter"] + r["result"])
            if not m:
                notes[f"{program}: result not a number"] += 1
                continue
            sign, x = m.group(1), float(m.group(2))
            key, factor, rank, basis = r["map"] or ("", 1, 9, "")
            std = standard(x, r["unit"], key) if key else None
            std = std * factor if std is not None else None
            qa = "reported"
            if key and (std is None or std < 0 or std > KEYS[key][2] or (key == "ph" and std < 1)):
                qa = "set aside: " + ("unit does not fit" if std is None else "outside the believable range")
            floor = RAIN.get(key) or TRACE.get(key) or (TRACE_EA.get(key) if program == "EA" else None)
            sample = (r["point_id"], r["sampled"], key in IONS)
            if qa == "reported" and floor and 0 < std < floor and (sign != "<" or program == "EA"):   # BC's and Canada's laboratories do reach such limits
                qa = "set aside: " + ("cleaner than rainwater, so the unit looks wrong" if key in RAIN else "below what routine laboratories measure, so the unit looks wrong")
                odd[sample] += 1
            elif qa == "reported" and sign == "<" and key in LIMIT_MAX and std > LIMIT_MAX[key]:
                qa = "set aside: detection limit too high to say anything, so the unit looks wrong"
                odd[sample] += 1
                wrong.add((r["landfill_id"], key, r["sampled"][:4]))
            elif qa == "reported" and key in STRANGE and std > STRANGE[key]:
                odd[sample] += 1
            read.append((r, m, sign, x, key, rank, basis, std, qa))
        for r, m, sign, x, key, rank, basis, std, qa in read:
            if qa == "reported" and (key in IONS or key in METALS) and odd[(r["point_id"], r["sampled"], key in IONS)] > 1:
                qa = "set aside: other results in this sample have the wrong unit"
            elif qa == "reported" and (r["landfill_id"], key, r["sampled"][:4]) in wrong:
                qa = "set aside: this landfill's limits for it are in the wrong unit that year"
            if qa != "reported":
                notes[f"{program}: {qa}"] += 1
            unit = r["unit"]
            if program == "EA":
                for long, brief in (("microgram per litre", "ug/L"), ("milligram per litre", "mg/L"), ("nanogram per litre", "ng/L"), ("microsiemens per centimetre", "uS/cm"), ("millisiemens per centimetre", "mS/cm"), ("ph units", "pH units")):
                    unit = brief if unit.lower() == long else unit
            kept.append(dict(landfill_id=r["landfill_id"], point_id=r["point_id"], sampled=r["sampled"], parameter=key, name_reported=r["name"], code_reported=r["code"], qualifier=sign, value_reported=m.group(2), unit_reported=unit,
                             value_std=show(sig(std, 6)), unit_std=KEYS[key][1] if key else "", basis=basis, detection_limit=r["limit"], qa=qa, reference=r["ref"]))
            if key and qa == "reported" and sign != ">":
                at = (r["landfill_id"], r["point_id"], r["sampled"], key)
                if at not in best or rank < best[at][0]:
                    best[at] = (rank, [(std, sign == "<")])
                elif rank == best[at][0]:
                    best[at][1].append((std, sign == "<"))
            elif program == "ECCC" and not key and r["unit"].lower() in MASS and x >= 0:
                trace[(r["landfill_id"], r["name"], r["group"])].append((x * MASS[r["unit"].lower()] * 1e6, sign == "<", r["sampled"]))
        series = collections.defaultdict(list)
        for (lid, pid, when, key), (_, vals) in best.items():
            seen = [v for v in vals if not v[1]] or vals   # several results for one sample: measured ones win, then the middle one
            seen.sort()
            series[(lid, key)].append((*seen[len(seen) // 2], when))
        for (lid, key), v in sorted(series.items()):
            above = [x[0] for x in v if x[0] > 0]
            v = [x if x[0] > 0 else (min(above), True, x[2]) for x in v] if above else []   # a zero is "not detected" without its limit
            if v:
                summary.append(summarize(lid, key, KEYS[key][0], "Metals" if key in FED.values() else "Main parameters", KEYS[key][1], v))
        for (lid, name, group), v in sorted(trace.items()):
            summary.append(summarize(lid, "", name, group, "ng/L", v))
        by_site = collections.defaultdict(list)
        for k in kept:
            by_site[k["landfill_id"]].append(k)
        for lid, s in sorted(sites.items()):
            v = by_site.get(lid, [])
            if not v:
                continue
            days = sorted({k["sampled"][:10] for k in v if k["sampled"]})
            if lid in looked_up:
                hand = looked_up.pop(lid)
                s.update({k: hand[k] for k in ("opened", "closed", "waste_status") if hand[k]}, status_basis="looked up, see status.csv")
            landfills.append(dict(landfill_id=lid, program=program, name=s["name"], place=s["place"], country=PROGRAMS[program]["country"], region=PROGRAMS[program]["region"], waste=s["waste"], opened=s.get("opened", ""), closed=s.get("closed", ""), register=s.get("register", ""), register_basis=s.get("register_basis", ""), permit_type=s.get("permit_type", ""),
                                  waste_status=s.get("waste_status", "not stated"), status_basis=s.get("status_basis", ""), lat=show(sig(s["lat"], 7)) if s["lat"] is not None else "", lon=show(sig(s["lon"], 7)) if s["lon"] is not None else "",
                                  points=len({k["point_id"] for k in v}), sampling_days=len(days), results=len(v), first=days[0] if days else "", middle=days[len(days) // 2] if days else "", last=days[-1] if days else ""))
        for p in sorted(points, key=lambda p: (not p["kept"], p["point_id"])):
            all_points.append(dict(program=program, point_id=p["point_id"], name=p["name"], agency_type=p["agency_type"], decision="kept" if p["kept"] else "left out", reason=p["reason"], landfill_id=p.get("landfill_id", "") if p["kept"] else "", lat="" if p["lat"] is None else p["lat"], lon="" if p["lon"] is None else p["lon"], results=p["results"]))
        kept.sort(key=lambda k: (k["landfill_id"], k["point_id"], k["sampled"], k["name_reported"], k["value_reported"]))
        write(OUT / f'results_{ {"BC": "british_columbia", "EA": "england", "ECCC": "canada_federal"}[program] }.csv.gz', kept)
        print(f"{program}: {len(by_site)} landfills, {sum(p['kept'] for p in points)} of {len(points)} points kept, {len(kept):,} results")
    if looked_up:
        sys.exit("status.csv names landfills that are not in the records: " + ", ".join(looked_up))
    write(OUT / "landfills.csv", landfills)
    write(OUT / "points.csv", all_points)
    write(OUT / "summary.csv", summary)
    for k, n in sorted(notes.items()):
        print(f"  {n:6,}  {k}")
    print(f"{len(landfills)} landfills, {sum(l['results'] for l in landfills):,} results, {len(summary):,} summary rows, in {OUT.relative_to(ROOT)}/")


def summarize(lid, key, label, group, unit, v):
    v = sorted(v)
    days = sorted(x[2][:10] for x in v if x[2])
    row = dict(landfill_id=lid, parameter=key, label=label, group=group, unit=unit, n=len(v), n_below=sum(x[1] for x in v))
    pairs = [(x[0], x[1]) for x in v]
    for name, q in (("min", 0), ("p25", .25), ("median", .5), ("p75", .75), ("max", 1)):
        x, below = percentile(pairs, q)
        row[name] = ("<" if below else "") + show(sig(x))
    row.update(first=days[0] if days else "", last=days[-1] if days else "")
    return row


def write(path, rows):
    text = io.StringIO()
    w = csv.DictWriter(text, fieldnames=list(rows[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
    data = text.getvalue().encode("utf-8")
    if path.suffix == ".gz":   # no time stamp inside, so the same data always gives the same file
        with open(path, "wb") as f, gzip.GzipFile(filename="", mode="wb", fileobj=f, compresslevel=9, mtime=0) as z:
            z.write(data)
    else:
        path.write_bytes(data)


# ---------------------------------------------------------------- fetch
def get(url, method="GET", headers=None, timeout=300):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": "LixiviATLAS import (open leachate atlas)", **(headers or {})})
    return urllib.request.urlopen(req, timeout=timeout)


def look_up(folder, reg, boxes):
    """What one register holds around each landfill, as [register, feature] pairs."""
    folder.mkdir(exist_ok=True)
    out = {}
    for lid, box in boxes.items():
        f = folder / f"{lid}__{reg}.json"
        for wait in (0, 5, 15, 45, 90):
            if f.exists():
                break
            time.sleep(wait)
            try:
                d = json.loads(get(f"{EA_REGISTERS[reg]}?{urllib.parse.urlencode({'f': 'application/geo+json', 'limit': 100, 'bbox': box})}", timeout=40).read())
                f.write_text(json.dumps([dict(properties=x["properties"], geometry=x["geometry"]) for x in d["features"] if x.get("geometry")]))
            except (OSError, ValueError):
                continue
        if not f.exists():
            sys.exit(f"the {reg} register did not answer for {lid}; run the same command again to carry on")
        out[lid] = [(reg, x) for x in json.loads(f.read_text())]
        time.sleep(0.05)
    return out


def fetch(raw):
    raw = pathlib.Path(raw)
    for d in ("bc", "ea", "eccc"):
        (raw / d).mkdir(parents=True, exist_ok=True)
    for stem, (_, folder) in ECCC_GROUP.items():
        f = raw / "eccc" / f"{stem}_EN_FR.csv"
        if not f.exists():
            data = get(ECCC_API + urllib.parse.quote(f"{ECCC_ROOT}{folder}/{f.name}", safe="")).read()
            if b"SAMPLE_NAME" in data:
                f.write_bytes(data)
            print("Canada", f.name, len(data) if f.exists() else "not found at the usual address; look it up on open.canada.ca")
    this_year = datetime.date.today().year
    for y in range(2000, this_year + 1):   # the agency's service answers one year at most, 2,500 rows a page
        skip = 0
        while True:
            f = raw / "ea" / f"{y}_{skip:06d}.csv"
            if not f.exists() or y == this_year:
                q = urllib.parse.urlencode({"sampleMaterialType": "6ZZZ", "limit": 2500, "skip": skip, "dateFrom": f"{y}-01-01", "dateTo": f"{y}-12-31"})
                f.write_bytes(get(f"{EA_API}?{q}", "POST", {"Accept": "text/csv", "Accept-Crs": "http://www.opengis.net/def/crs/EPSG/0/4326"}).read())
                time.sleep(0.4)
            n = sum(1 for _ in open(f, encoding="utf-8")) - 1
            if n < 2500:
                break
            skip += 2500
        print("England", y, skip + max(n, 0))
    sites, points, _ = read_england(raw)
    boxes = {}
    for lid in sites:   # about 1 km around the landfill's sampling points
        pts = [(p["lat"], p["lon"]) for p in points if p.get("landfill_id") == lid]
        boxes[lid] = f"{min(p[1] for p in pts) - .007:.4f},{min(p[0] for p in pts) - .0045:.4f},{max(p[1] for p in pts) + .007:.4f},{max(p[0] for p in pts) + .0045:.4f}"
    with concurrent.futures.ThreadPoolExecutor(2) as pool:   # a slow service: one lookup at a time per register, kept on disk so a rerun picks up where it stopped
        near = list(pool.map(lambda reg: look_up(raw / "ea" / "register_cache", reg, boxes), EA_REGISTERS))
    (raw / "ea" / "register.json").write_text(json.dumps({lid: near[0][lid] + near[1][lid] for lid in boxes}), encoding="utf-8")
    print("England registers", len(boxes), "landfills looked up")
    for part in ("current", "historic"):   # read as a stream; only lines that mention a landfill or leachate are kept
        f = raw / "bc" / f"{part}_hits.csv"
        if f.exists() and part == "historic":
            continue
        n = 0
        with get(BC_FILES % part) as r, open(f, "wb") as out:
            out.write(r.readline())
            for line in r:
                low = line.lower()
                if b"leach" in low or b"landfill" in low:
                    out.write(line)
                    n += 1
        print("British Columbia", part, n)


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("fetch", "build"):
        sys.exit(__doc__)
    {"fetch": fetch, "build": build}[sys.argv[1]](sys.argv[2])
