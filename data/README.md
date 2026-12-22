# The data

<!-- version -->
Version 0.0.11 (2026-12-22).
<!-- end version -->
Linked CSV tables, UTF-8, comma separated, one header row. `datapackage.json` at the top of the repository describes every column (Frictionless Data Package standard), so tools such as `frictionless validate datapackage.json` can check the files.

<!-- tables -->
| File | Rows | What one row is |
|---|---:|---|
| `data/sources.csv` | 156 | One paper, thesis, report or dataset that reports leachate values. |
| `data/sites.csv` | 166 | One landfill or dumpsite. One site keeps one ID across every source that reports it. |
| `data/samples.csv` | 603 | One sampling event, or one summary of n sampling events as a source reports it. |
| `data/measurements.csv` | 13,588 | One reported value. Long format: one row per value, never overwritten. |
| `data/screening_log.csv` | 259 | Every candidate source screened, with the decision and the reason, included or not. |
| `data/countries.csv` | 53 | Countries that have at least one landfill, from papers or regulators. |
| `data/parameters.csv` | 67 | One parameter: its code, name, and the one unit the atlas keeps it in. |
| `data/regulators/landfills.csv` | 181 | One landfill in a regulator's open records. |
| `data/regulators/status.csv` | 3 | Opening, closing and waste status looked up by hand for one landfill, with the page that says so. |
| `data/regulators/points.csv` | 2,626 | Every sampling point looked at, kept or left out, and why. |
| `data/regulators/summary.csv` | 5,727 | Percentiles of every result, for each landfill and parameter. |
| `data/regulators/results_british_columbia.csv.gz` | 61,699 | One result for raw landfill leachate in British Columbia's Environmental Monitoring System. |
| `data/regulators/results_england.csv.gz` | 73,605 | One result for raw landfill leachate in the Environment Agency's Water Quality Archive. |
| `data/regulators/results_canada_federal.csv.gz` | 8,194 | One result for raw landfill leachate in Canada's federal wastewater monitoring program. |
<!-- end tables -->

## How the tables link

A measurement belongs to a sample and has one parameter; a sample belongs to a site and a source; a site belongs to a country. Values are never overwritten: the value and unit as printed sit beside the standardized value, and a value that fails a plausibility check is flagged, not deleted.

The regulators' tables stand on their own. Each result belongs to a landfill in `regulators/landfills.csv`, and uses the same parameter codes and units. A few landfills could appear both there and in a paper; the two are never merged, and a landfill in the federal Canadian program cannot be matched to anything because the program withholds its location.

## How old is the leachate? Two clocks

Years since opening is only the age of the oldest waste. A landfill that opened 50 years ago and is still active keeps making fresh leachate, or a blend of fresh and old, so one age cannot describe it. The tables keep two clocks and never merge them:

- **`age_y`, years since the first waste.** An upper limit on the age of the waste. `age_basis` says how it was worked out.
- **`last_waste_y`, years since the last waste.** The age of the youngest waste. Leachate weakens as this clock runs: across 101 landfills, [Gibbons et al. 2014](https://doi.org/10.1016/j.wasman.2014.05.016) found every constituent trending down after closing. It is 0 while the landfill is active and blank when the source does not say.

`waste_status` is one of two words, judged on the day of sampling: `active` means waste was still going in, `inactive` means it no longer was, capped or not. It says `not stated` when the source does not tell. `waste_scope` says whether that describes the whole `landfill` or the `cell` that drains to the sample point. Compare active landfills with active ones, and inactive with inactive, before drawing a trend against age.

Chemistry can hint but not settle it. A BOD5/COD ratio of 0.3 or more suggests fresh waste, but many active landfills sit well below that (50 of the 65 in this version). One reason is where the new waste goes. In a new cell it adds young leachate to the blend; on top of old waste, its leachate gets treated on the way down. [Stegmann 1983](https://doi.org/10.1177/0734242X8300100125) put fresh waste on top of a lift whose leachate had gone weak, and the leachate at the bottom stayed weak. So the status always comes from dates and records, never from the numbers. `python3 scripts/compare_active_inactive.py` prints the comparison.

In the regulators' tables, `waste_status` rests on England's registers or on a page named in `regulators/status.csv`; `status_basis` says which. `mixed` means an older part is inactive while the place holds another licence, so newer waste may still feed the leachate.

## The regulators' records

`scripts/import_regulators.py` makes these tables from three open sources:

- **British Columbia.** The Environmental Monitoring System (EMS), run by the Ministry of Environment and Parks. The files used stop on 26 February 2026, when the province moved to a new system.
- **England.** The Environment Agency's Water Quality Archive, samples coded as leachate. What a landfill took in when it started and whether it was active come from the agency's registers of closed and permitted landfills.
- **Canada.** Environment and Climate Change Canada's wastewater monitoring under the Chemicals Management Plan, which also samples landfill leachate. The landfills carry a code, not a name, because they take part on that condition. Please do not try to work out which they are.

What to know before using them:

- **Only raw leachate is kept.** Treated leachate, lagoons, streams, boreholes outside the waste, mine and mill waste, and catch-all codes are left out. The choice rests on the sampling point's label alone, never on its numbers, and `regulators/points.csv` gives the reason for every point.
- **"<" stays "<".** A percentile that falls among results below detection is written as less than that limit. No zero or half-limit is put in its place, and a result reported as zero counts as below the lowest value or limit on file for that landfill.
- **Some results are set aside.** They stay in the results files with the reason in `qa`, and are left out of the summary: values outside a believable range, and signs of a wrong unit, such as chloride cleaner than rainwater or a detection limit of 50 mg/L for lead. Two such signs in one sample set aside its other metals or major ions too. Nothing is corrected by guesswork.
- **The records are not a random sample.** Regulators sample where they have a reason to. England's records are almost all from 2000 to 2008.
- **England's dates and waste types come from the register entry that fits best**, either because the sampling points sit inside its outline or because the name is the same within 400 m. A site with several phases can have more than one entry.

## Parameters

Codes used in every table, with the unit and basis the values are kept in (`parameters.csv`).

<!-- parameters -->
| Code | Parameter | Standard unit | Basis | Values from papers |
|---|---|---|---|---:|
| `ph` | pH | pH units |  | 731 |
| `ec` | Electrical conductivity | uS/cm |  | 599 |
| `alk` | Total alkalinity | mg/L | as CaCO3 | 409 |
| `do` | Dissolved oxygen | mg/L |  | 34 |
| `color` | Apparent colour | CU | apparent colour, platinum-cobalt units | 43 |
| `temp` | Temperature | degC |  | 106 |
| `cod` | Chemical oxygen demand | mg/L | as O2 | 558 |
| `bod5` | Five-day biochemical oxygen demand | mg/L | as O2 | 610 |
| `toc` | Total organic carbon | mg/L | as C | 93 |
| `doc` | Dissolved organic carbon | mg/L | as C | 135 |
| `nh3n` | Ammonia nitrogen | mg/L | as N | 625 |
| `no3n` | Nitrate nitrogen | mg/L | as N | 385 |
| `noxn` | Nitrate plus nitrite nitrogen | mg/L | as N | 2 |
| `tkn` | Total Kjeldahl nitrogen | mg/L | as N | 349 |
| `orgn` | Organic nitrogen | mg/L | as N | 21 |
| `tn` | Total nitrogen (form as printed) | mg/L | as N (form as printed) | 80 |
| `po4` | Phosphate (basis not stated) | mg/L | as reported (PO4 or P not stated) | 79 |
| `p` | Phosphorus (form not stated) | mg/L | form not stated | 301 |
| `tds` | Total dissolved solids | mg/L |  | 265 |
| `ts` | Total solids | mg/L |  | 79 |
| `tss` | Total suspended solids | mg/L |  | 393 |
| `tfs` | Total fixed solids | mg/L |  | 32 |
| `tvs` | Total volatile solids | mg/L |  | 38 |
| `fss` | Fixed suspended solids | mg/L |  | 19 |
| `vss` | Volatile suspended solids | mg/L |  | 29 |
| `cl` | Chloride | mg/L |  | 528 |
| `so4` | Sulfate | mg/L | as SO4 | 347 |
| `s_tot` | Sulfur (total) | mg/L | as S | 3 |
| `s2` | Sulfide | ug/L |  | 44 |
| `f` | Fluoride | mg/L |  | 66 |
| `na` | Sodium | mg/L |  | 352 |
| `k` | Potassium | mg/L |  | 325 |
| `ca` | Calcium | mg/L |  | 373 |
| `mg` | Magnesium | mg/L |  | 377 |
| `fe` | Iron | mg/L |  | 508 |
| `fe2` | Iron (II) | mg/L |  | 4 |
| `mn` | Manganese | mg/L |  | 374 |
| `zn` | Zinc | ug/L |  | 424 |
| `ni` | Nickel | ug/L |  | 391 |
| `cu` | Copper | ug/L |  | 427 |
| `pb` | Lead | ug/L |  | 414 |
| `cr` | Chromium | ug/L |  | 429 |
| `cr6` | Chromium (VI) | ug/L |  | 22 |
| `cd` | Cadmium | ug/L |  | 414 |
| `as` | Arsenic | ug/L |  | 132 |
| `hg` | Mercury | ug/L |  | 86 |
| `se` | Selenium | ug/L |  | 34 |
| `co` | Cobalt | ug/L |  | 215 |
| `v` | Vanadium | ug/L |  | 175 |
| `ba` | Barium | ug/L |  | 215 |
| `b` | Boron | ug/L |  | 245 |
| `sn` | Tin | ug/L |  | 104 |
| `ag` | Silver | ug/L |  | 172 |
| `pfba` | Perfluorobutanoic acid (PFBA) | ng/L |  | 6 |
| `pfpea` | Perfluoropentanoic acid (PFPeA) | ng/L |  | 6 |
| `pfhxa` | Perfluorohexanoic acid (PFHxA) | ng/L |  | 6 |
| `pfhpa` | Perfluoroheptanoic acid (PFHpA) | ng/L |  | 6 |
| `pfoa` | Perfluorooctanoic acid (PFOA) | ng/L |  | 6 |
| `pfna` | Perfluorononanoic acid (PFNA) | ng/L |  | 6 |
| `pfbs` | Perfluorobutane sulfonate (PFBS) | ng/L |  | 6 |
| `pfhxs` | Perfluorohexane sulfonate (PFHxS) | ng/L |  | 6 |
| `pfos` | Perfluorooctane sulfonate (PFOS) | ng/L |  | 6 |
| `phenols` | Phenols | mg/L |  | 276 |
| `oilgrease` | Hexane-extractable material (oil and grease) | mg/L |  | 32 |
| `mecoprop` | Mecoprop (MCPP) | ug/L |  |  |
| `ecoli` | E. coli | MPN/100 mL |  | 5 |
| `tcoli` | Total coliforms | MPN/100 mL |  | 6 |
<!-- end parameters -->

The federal Canadian records hold several hundred more substances (PFAS, flame retardants, PCBs, chlorinated paraffins, pharmaceuticals). They have no code here and are kept under the name the program uses.

## Map positions

`coord_precision` in `sites.csv` says how exact a position is: `paper` (printed in the source), `locality` (town or city, about 5 km), `area` (district, province or metropolitan area, about 25 km) or `withheld` (the source names only a region). Approximate positions only place the site on the globe; do not use them for distance or catchment work. A regulator landfill sits at the middle of its sampling points.

## Quality status

Every value from a paper is `unverified` until a second person checks it against the source, then `verified`. `flagged` means it failed one of the plausibility checks (for example BOD5 above COD, ammonia nitrogen above TKN, or a minimum above its median); the reason is in `note`.

`scripts/check_sources.py` looks up every paper on Crossref and stops if one has been retracted. A retracted paper leaves the tables and stays in `screening_log.csv` with the reason.
