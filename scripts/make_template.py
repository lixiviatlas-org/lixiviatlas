#!/usr/bin/env python3
"""Make assets/files/LixiviATLAS_data_template.xlsx, the workbook that contributors fill in (see submit.html).

    pip install openpyxl
    python3 scripts/make_template.py

Run it after a change to the list below. Names and units come from data/parameters.csv, so the template and the database agree."""
import csv
import pathlib

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.properties import PageSetupProperties

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARAMETERS = """ph ec temp alk cod bod5 toc tss tds nh3n no3n tkn cl so4 p na k ca mg fe mn zn cu ni cr pb cd as hg b
pfba pfpea pfhxa pfhpa pfoa pfna pfda pfbs pfhxs pfos fts62 fts82 ftca53 mefosaa etfosaa""".split()
UNIT = {"pH units": "pH units", "uS/cm": "µS/cm", "degC": "°C", "ug/L": "µg/L"}
INK, LINE = "10131A", Side(style="thin", color="C9CED6")
FONT = lambda **k: Font(**{"name": "Arial", "size": 11, "color": INK, **k})
FILL = lambda c: PatternFill("solid", fgColor=c)
YELLOW, HEAD, EXAMPLE = FILL("FFF9DB"), FILL("10131A"), FILL("EEF1F5")
WRAP = Alignment(wrap_text=True, vertical="top")
ROWS = 300


def main():
    par = {r["parameter"]: r for r in csv.DictReader(open(ROOT / "data" / "parameters.csv", encoding="utf-8"))}
    wb = Workbook()

    s = wb.active
    s.title = "Start here"
    s.sheet_view.showGridLines = False
    s.column_dimensions["A"].width, s.column_dimensions["B"].width = 4, 96
    s["B2"] = "LixiviATLAS data template"
    s["B2"].font = FONT(size=18, bold=True)
    lines = ["Fill in the yellow cells of the next two sheets, Landfill and Results. Leave blank whatever you do not have.",
             "Landfill: one row per landfill. Results: one row per sample, or one row per average.",
             "Write results as your laboratory reported them. If your unit is not the one in row 2 of Results, change the unit in row 2.",
             "Write a result below detection with its limit, for example <5. Never write 0 for a result below detection.",
             "Give the leachate before treatment. If it was mixed with gas condensate, runoff or groundwater, say so in Notes.",
             "A parameter that is not listed goes in the columns named Other, at the far right of Results. Write its name in row 1 and its unit in row 2.",
             "The grey rows are examples with invented numbers. Delete them, or leave them: they are never entered in the database.",
             "Send the file to papers@lixiviatlas.org. The page https://lixiviatlas.org/submit.html prepares the email for you."]
    for i, t in enumerate(lines):
        s.cell(4 + i, 1, i + 1).font = FONT(bold=True)
        s.cell(4 + i, 1).alignment = Alignment(vertical="top")
        c = s.cell(4 + i, 2, t)
        c.font, c.alignment = FONT(), WRAP
        s.row_dimensions[4 + i].height = 32

    def head(ws, row, cells):
        for j, t in enumerate(cells, 1):
            c = ws.cell(row, j, t)
            c.font, c.fill, c.alignment = FONT(bold=True, color="FFFFFF"), HEAD, Alignment(wrap_text=True, vertical="center")

    def body(ws, first, last, width, example):
        for r in range(first, last + 1):
            for j in range(1, width + 1):
                c = ws.cell(r, j)
                c.font, c.border, c.fill = FONT(italic=r == first, color="555D6B" if r == first else INK), Border(bottom=LINE, right=LINE), EXAMPLE if r == first else YELLOW
                if r == first and j <= len(example):
                    c.value = example[j - 1]

    f = wb.create_sheet("Landfill")
    cols = [("Landfill", 30), ("Country", 18), ("Province, state or region", 24), ("May we publish its name?", 18), ("Year of the first waste", 16), ("Year of the last waste (blank if still open)", 22),
            ("Main waste (household, industrial, ash, ...)", 28), ("Liner and leachate collection", 30), ("Laboratory and methods", 30), ("Notes", 44)]
    head(f, 1, [c for c, _ in cols])
    f.row_dimensions[1].height = 48
    for j, (_, w) in enumerate(cols, 1):
        f.column_dimensions[L(j)].width = w
    body(f, 2, 30, len(cols), ["Example Landfill", "Canada", "Ontario", "No", 1985, 2015, "household and commercial", "clay liner, drains in the older part", "accredited laboratory", "example row, invented"])
    yes = DataValidation(type="list", formula1='"Yes,No"', allow_blank=True)
    f.add_data_validation(yes)
    yes.add("D2:D30")
    f.freeze_panes = "B2"

    r = wb.create_sheet("Results")
    first = [("Landfill", 24), ("Sample point", 20), ("Sampling date (or period)", 20), ("Still taking waste then?", 14), ("Number of samples, if this is an average", 18), ("Notes", 30)]
    extra = 8
    heads = [c for c, _ in first] + [par[p]["name"] for p in PARAMETERS] + ["Other"] * extra
    head(r, 1, heads)
    r.row_dimensions[1].height = 64
    n = len(first)
    for j, (_, w) in enumerate(first, 1):
        r.column_dimensions[L(j)].width = w
    for j in range(1, len(heads) + 1):
        for row in (2, 3):
            c = r.cell(row, j)
            c.font, c.alignment, c.border = FONT(bold=row == 2), Alignment(wrap_text=True), Border(bottom=LINE, right=LINE)
        if j > n:
            r.column_dimensions[L(j)].width = 15
            r.cell(2, j).fill = YELLOW
    r["A2"], r["A3"] = "Unit (change it if yours differs)", "Expressed as"
    r.row_dimensions[2].height = 32
    for j, p in enumerate(PARAMETERS, n + 1):
        r.cell(2, j, UNIT.get(par[p]["unit_std"], par[p]["unit_std"]))
        r.cell(3, j, par[p]["basis"] if par[p]["basis"].startswith("as ") else None)
    for j in range(len(heads) - extra + 1, len(heads) + 1):
        c = r.cell(1, j)
        c.fill, c.font = YELLOW, FONT(bold=True)
    example = dict(ph=7.6, ec=9800, cod=1450, bod5=160, nh3n=520, cl=1300, fe=6.2, cd="<0.5", pfoa=410, pfos="<20")
    body(r, 4, ROWS, len(heads), ["Example Landfill", "leachate pond inlet", "2021-06-15", "No", None, "example row, invented"] + [example.get(p) for p in PARAMETERS])
    state = DataValidation(type="list", formula1='"Yes,No,Not sure"', allow_blank=True)
    r.add_data_validation(state)
    state.add(f"D4:D{ROWS}")
    r.freeze_panes = "C4"

    for ws in (s, f, r):
        ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
        ws.page_setup.orientation, ws.page_setup.fitToWidth, ws.page_setup.fitToHeight = "landscape", 1, 0
    wb.properties.creator, wb.properties.title = "LixiviATLAS", "LixiviATLAS data template"
    out = ROOT / "assets" / "files" / "LixiviATLAS_data_template.xlsx"
    out.parent.mkdir(exist_ok=True)
    wb.save(out)
    print("Wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
