# The data

<!-- version -->
Version 0.0.97 (2026-12-31).
<!-- end version -->
Linked CSV tables, UTF-8, comma separated, one header row. `datapackage.json` at the top of the repository describes every column (Frictionless Data Package standard), so tools such as `frictionless validate datapackage.json` can check the files.

<!-- tables -->
| File | Rows | What one row is |
|---|---:|---|
| `data/sources.csv` | 620 | One paper, thesis, report or dataset that reports leachate values. |
| `data/sites.csv` | 1,291 | One landfill or dumpsite. One site keeps one ID across every source that reports it. |
| `data/samples.csv` | 4,370 | One sampling event, or one summary of n sampling events as a source reports it. |
| `data/measurements.csv` | 94,337 | One reported value. Long format: one row per value, never overwritten. |
| `data/search_log.csv` | 35 | Every search run to find papers and reports: where, when, the exact words, and how many results. |
| `data/screening_log.csv` | 855 | Every candidate source screened, with the decision and the reason, included or not. |
| `data/countries.csv` | 98 | Countries that have at least one landfill, from papers or regulators. |
| `data/parameters.csv` | 153 | One parameter: its code, name, and the one unit the atlas keeps it in. |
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

Chemistry can hint but not settle it. A BOD5/COD ratio of 0.3 or more suggests fresh waste, but many active landfills sit well below that (76 of the 118 in this version). One reason is where the new waste goes. In a new cell it adds young leachate to the blend; on top of old waste, its leachate gets treated on the way down. [Stegmann 1983](https://doi.org/10.1177/0734242X8300100125) put fresh waste on top of a lift whose leachate had gone weak, and the leachate at the bottom stayed weak. So the status always comes from dates and records, never from the numbers. `python3 scripts/compare_active_inactive.py` prints the comparison.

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
| `ph` | pH | pH units |  | 3726 |
| `ec` | Electrical conductivity | uS/cm |  | 2479 |
| `alk` | Total alkalinity | mg/L | as CaCO3 | 1667 |
| `do` | Dissolved oxygen | mg/L |  | 257 |
| `color` | Apparent colour | CU | apparent colour, platinum-cobalt units | 377 |
| `temp` | Temperature | degC |  | 539 |
| `cod` | Chemical oxygen demand | mg/L | as O2 | 3263 |
| `bod5` | Five-day biochemical oxygen demand | mg/L | as O2 | 2726 |
| `toc` | Total organic carbon | mg/L | as C | 885 |
| `doc` | Dissolved organic carbon | mg/L | as C | 567 |
| `vfa` | Volatile fatty acids (total) | mg/L | as acetic acid | 103 |
| `nh3n` | Ammonia nitrogen | mg/L | as N | 2914 |
| `no3n` | Nitrate nitrogen | mg/L | as N | 1342 |
| `noxn` | Nitrate plus nitrite nitrogen | mg/L | as N | 243 |
| `tkn` | Total Kjeldahl nitrogen | mg/L | as N | 1067 |
| `orgn` | Organic nitrogen | mg/L | as N | 101 |
| `tn` | Total nitrogen (form as printed) | mg/L | as N (form as printed) | 621 |
| `po4` | Phosphate (basis not stated) | mg/L | as reported (PO4 or P not stated) | 756 |
| `p` | Phosphorus (form not stated) | mg/L | form not stated | 1298 |
| `tds` | Total dissolved solids | mg/L |  | 1337 |
| `ts` | Total solids | mg/L |  | 589 |
| `tss` | Total suspended solids | mg/L |  | 1571 |
| `tfs` | Total fixed solids | mg/L |  | 81 |
| `tvs` | Total volatile solids | mg/L |  | 268 |
| `fss` | Fixed suspended solids | mg/L |  | 26 |
| `vss` | Volatile suspended solids | mg/L |  | 269 |
| `cl` | Chloride | mg/L |  | 2440 |
| `so4` | Sulfate | mg/L | as SO4 | 1803 |
| `s_tot` | Sulfur (total) | mg/L | as S | 71 |
| `s2` | Sulfide | ug/L |  | 206 |
| `f` | Fluoride | mg/L |  | 447 |
| `na` | Sodium | mg/L |  | 1355 |
| `k` | Potassium | mg/L |  | 1317 |
| `ca` | Calcium | mg/L |  | 1326 |
| `mg` | Magnesium | mg/L |  | 1346 |
| `sio2` | Silica | mg/L | as SiO2 | 111 |
| `fe` | Iron | mg/L |  | 2148 |
| `fe2` | Iron (II) | mg/L |  | 16 |
| `mn` | Manganese | mg/L |  | 1467 |
| `zn` | Zinc | ug/L |  | 2216 |
| `ni` | Nickel | ug/L |  | 1619 |
| `cu` | Copper | ug/L |  | 1880 |
| `pb` | Lead | ug/L |  | 1948 |
| `cr` | Chromium | ug/L |  | 1828 |
| `cr6` | Chromium (VI) | ug/L |  | 175 |
| `cd` | Cadmium | ug/L |  | 1748 |
| `as` | Arsenic | ug/L |  | 675 |
| `hg` | Mercury | ug/L |  | 467 |
| `se` | Selenium | ug/L |  | 263 |
| `co` | Cobalt | ug/L |  | 592 |
| `v` | Vanadium | ug/L |  | 423 |
| `ba` | Barium | ug/L |  | 694 |
| `b` | Boron | ug/L |  | 657 |
| `sn` | Tin | ug/L |  | 206 |
| `ag` | Silver | ug/L |  | 287 |
| `al` | Aluminium | ug/L |  | 265 |
| `li` | Lithium | ug/L |  | 87 |
| `sr` | Strontium | ug/L |  | 155 |
| `ti` | Titanium | ug/L |  | 45 |
| `mo` | Molybdenum | ug/L |  | 107 |
| `sb` | Antimony | ug/L |  | 126 |
| `tfa` | Trifluoroacetic acid (TFA) | ng/L |  | 3 |
| `pfpra` | Perfluoropropanoic acid (PFPrA) | ng/L |  | 12 |
| `pfba` | Perfluorobutanoic acid (PFBA) | ng/L |  | 899 |
| `pfpea` | Perfluoropentanoic acid (PFPeA) | ng/L |  | 869 |
| `pfhxa` | Perfluorohexanoic acid (PFHxA) | ng/L |  | 1014 |
| `pfhpa` | Perfluoroheptanoic acid (PFHpA) | ng/L |  | 1003 |
| `pfoa` | Perfluorooctanoic acid (PFOA) | ng/L |  | 1139 |
| `pfna` | Perfluorononanoic acid (PFNA) | ng/L |  | 1052 |
| `pfda` | Perfluorodecanoic acid (PFDA) | ng/L |  | 957 |
| `pfunda` | Perfluoroundecanoic acid (PFUnDA) | ng/L |  | 928 |
| `pfdoda` | Perfluorododecanoic acid (PFDoDA) | ng/L |  | 919 |
| `pftrda` | Perfluorotridecanoic acid (PFTrDA) | ng/L |  | 731 |
| `pfteda` | Perfluorotetradecanoic acid (PFTeDA) | ng/L |  | 745 |
| `pfhxda` | Perfluorohexadecanoic acid (PFHxDA) | ng/L |  | 217 |
| `pfoda` | Perfluorooctadecanoic acid (PFODA) | ng/L |  | 199 |
| `pfprs` | Perfluoropropane sulfonate (PFPrS) | ng/L |  | 36 |
| `pfbs` | Perfluorobutane sulfonate (PFBS) | ng/L |  | 993 |
| `pfpes` | Perfluoropentane sulfonate (PFPeS) | ng/L |  | 690 |
| `pfhxs` | Perfluorohexane sulfonate (PFHxS) | ng/L |  | 1062 |
| `pfhps` | Perfluoroheptane sulfonate (PFHpS) | ng/L |  | 698 |
| `pfos` | Perfluorooctane sulfonate (PFOS) | ng/L |  | 1133 |
| `pfns` | Perfluorononane sulfonate (PFNS) | ng/L |  | 507 |
| `pfds` | Perfluorodecane sulfonate (PFDS) | ng/L |  | 757 |
| `pfechs` | Perfluoroethylcyclohexane sulfonate (PFECHS) | ng/L |  | 87 |
| `fts42` | 4:2 Fluorotelomer sulfonate (4:2 FTS) | ng/L |  | 677 |
| `fts62` | 6:2 Fluorotelomer sulfonate (6:2 FTS) | ng/L |  | 748 |
| `fts82` | 8:2 Fluorotelomer sulfonate (8:2 FTS) | ng/L |  | 701 |
| `fts102` | 10:2 Fluorotelomer sulfonate (10:2 FTS) | ng/L |  | 92 |
| `ftca33` | 3:3 Fluorotelomer carboxylic acid (3:3 FTCA) | ng/L |  | 189 |
| `ftca53` | 5:3 Fluorotelomer carboxylic acid (5:3 FTCA) | ng/L |  | 362 |
| `ftca73` | 7:3 Fluorotelomer carboxylic acid (7:3 FTCA) | ng/L |  | 334 |
| `ftca62` | 6:2 Fluorotelomer carboxylic acid (6:2 FTCA) | ng/L |  | 134 |
| `ftca82` | 8:2 Fluorotelomer carboxylic acid (8:2 FTCA) | ng/L |  | 139 |
| `ftca102` | 10:2 Fluorotelomer carboxylic acid (10:2 FTCA) | ng/L |  | 130 |
| `ftuca62` | 6:2 Fluorotelomer unsaturated carboxylic acid (6:2 FTUCA) | ng/L |  | 147 |
| `ftuca82` | 8:2 Fluorotelomer unsaturated carboxylic acid (8:2 FTUCA) | ng/L |  | 174 |
| `ftuca102` | 10:2 Fluorotelomer unsaturated carboxylic acid (10:2 FTUCA) | ng/L |  | 161 |
| `fbsa` | Perfluorobutane sulfonamide (FBSA) | ng/L |  | 25 |
| `fosa` | Perfluorooctane sulfonamide (FOSA) | ng/L |  | 730 |
| `fosaa` | Perfluorooctane sulfonamidoacetic acid (FOSAA) | ng/L |  | 122 |
| `mefosaa` | N-methyl perfluorooctane sulfonamidoacetic acid (MeFOSAA) | ng/L |  | 687 |
| `etfosaa` | N-ethyl perfluorooctane sulfonamidoacetic acid (EtFOSAA) | ng/L |  | 694 |
| `mefbsaa` | N-methyl perfluorobutane sulfonamidoacetic acid (MeFBSAA) | ng/L |  | 90 |
| `mefosa` | N-methyl perfluorooctane sulfonamide (MeFOSA) | ng/L |  | 195 |
| `etfosa` | N-ethyl perfluorooctane sulfonamide (EtFOSA) | ng/L |  | 203 |
| `mefose` | N-methyl perfluorooctane sulfonamidoethanol (MeFOSE) | ng/L |  | 165 |
| `etfose` | N-ethyl perfluorooctane sulfonamidoethanol (EtFOSE) | ng/L |  | 214 |
| `hfpoda` | Hexafluoropropylene oxide dimer acid (HFPO-DA, GenX) | ng/L |  | 184 |
| `adona` | 4,8-Dioxa-3H-perfluorononanoic acid (ADONA) | ng/L |  | 173 |
| `f53b` | 9Cl-PF3ONS (F-53B major component) | ng/L |  | 142 |
| `dipap62` | 6:2 Fluorotelomer phosphate diester (6:2 diPAP) | ng/L |  | 144 |
| `pfas6` | Sum of six PFAS (PFOA, PFOS, PFHpA, PFHxS, PFNA, PFDA) | ng/L |  | 56 |
| `pfas_sum` | Sum of all PFAS measured (the number of compounds differs by study) | ng/L |  | 308 |
| `phenols` | Phenols | mg/L |  | 487 |
| `oilgrease` | Hexane-extractable material (oil and grease) | mg/L |  | 85 |
| `mecoprop` | Mecoprop (MCPP) | ug/L |  | 18 |
| `ecoli` | E. coli | MPN/100 mL |  | 34 |
| `tcoli` | Total coliforms | MPN/100 mL |  | 85 |
| `benzene` | Benzene | ug/L |  | 525 |
| `toluene` | Toluene | ug/L |  | 532 |
| `ethylbenzene` | Ethylbenzene | ug/L |  | 530 |
| `xylmp` | m+p-Xylene | ug/L |  | 449 |
| `xylo` | o-Xylene | ug/L |  | 449 |
| `xylenes` | Xylenes, total | ug/L |  | 162 |
| `styrene` | Styrene | ug/L |  | 283 |
| `cumene` | Isopropylbenzene (cumene) | ug/L |  | 62 |
| `tmb124` | 1,2,4-Trimethylbenzene | ug/L |  | 59 |
| `tmb135` | 1,3,5-Trimethylbenzene | ug/L |  | 100 |
| `naphthalene` | Naphthalene | ug/L |  | 147 |
| `clbz` | Chlorobenzene | ug/L |  | 320 |
| `dcb12` | 1,2-Dichlorobenzene | ug/L |  | 396 |
| `dcb13` | 1,3-Dichlorobenzene | ug/L |  | 375 |
| `dcb14` | 1,4-Dichlorobenzene | ug/L |  | 440 |
| `vc` | Vinyl chloride | ug/L |  | 424 |
| `clethane` | Chloroethane | ug/L |  | 258 |
| `dca11` | 1,1-Dichloroethane | ug/L |  | 325 |
| `dca12` | 1,2-Dichloroethane | ug/L |  | 305 |
| `dce12c` | cis-1,2-Dichloroethene | ug/L |  | 300 |
| `dce12t` | trans-1,2-Dichloroethene | ug/L |  | 307 |
| `tca111` | 1,1,1-Trichloroethane | ug/L |  | 320 |
| `tce` | Trichloroethene (TCE) | ug/L |  | 333 |
| `pce` | Tetrachloroethene (PCE) | ug/L |  | 359 |
| `dcm` | Dichloromethane | ug/L |  | 426 |
| `chcl3` | Chloroform | ug/L |  | 240 |
| `dcp12` | 1,2-Dichloropropane | ug/L |  | 254 |
| `acetone` | Acetone | ug/L |  | 188 |
| `mek` | 2-Butanone (MEK) | ug/L |  | 176 |
| `mibk` | 4-Methyl-2-pentanone (MIBK) | ug/L |  | 66 |
| `mtbe` | Methyl tert-butyl ether (MTBE) | ug/L |  | 62 |
| `tba` | tert-Butyl alcohol | ug/L |  | 17 |
| `thf` | Tetrahydrofuran | ug/L |  | 48 |
| `dioxane14` | 1,4-Dioxane | ug/L |  | 33 |
<!-- end parameters -->

The federal Canadian records hold several hundred more substances (PFAS, flame retardants, PCBs, chlorinated paraffins, pharmaceuticals). They are kept under the name the program uses; for PFAS the website matches that name to the code above.

## PFAS: what to know first

- **The sum is not one parameter.** `pfas_sum` adds up whatever the laboratory looked for: 6 compounds in one study, 40 in another. The note beside each value says how many. Compare single compounds, not sums.
- **"Not found" depends on the laboratory.** `ND` and `<` stay as printed. Quebec's limits are 10 to 100 ng/L and the Bulgarian ones 1,000 ng/L, while several American laboratories reach 1 ng/L.
- **PFOS, PFOA and PFHxS include branched forms where the source gives them.** The note says so when the two were added here.
- **Compounds without a code were left out.** Lang et al. 2017 measured 70; the ones not in this table are in their data file.
- **Unnamed landfills can be counted twice.** Several American, English and Quebec studies hide the names, and one landfill may sit in two of them.
- **Values set from half a limit are not values.** Washington's report prints half the limit for a compound that was not found, so values near the limit were left out.

## Map positions

`coord_precision` in `sites.csv` says how exact a position is: `paper` (printed in the source), `locality` (town or city, about 5 km), `area` (district, province or metropolitan area, about 25 km) or `withheld` (the source names only a region). Approximate positions only place the site on the globe; do not use them for distance or catchment work. A regulator landfill sits at the middle of its sampling points.

## Quality status

Every value from a paper is `unverified` until a second person checks it against the source, then `verified`. `flagged` means it failed one of the plausibility checks (for example BOD5 above COD, ammonia nitrogen above TKN, or a minimum above its median); the reason is in `note`.

`scripts/check_sources.py` looks up every paper on Crossref and stops if one has been retracted. A retracted paper leaves the tables and stays in `screening_log.csv` with the reason.
