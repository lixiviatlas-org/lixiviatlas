# Contributing

Thank you for helping fill the map. There are three ways in.

## Send a study

Email the DOI or a link to papers@lixiviatlas.org, or open an issue with the "Send a study" form. Please send a link rather than a publisher's PDF. Every candidate is screened and the decision goes into `data/screening_log.csv` with a reason, whether it is included or not. Primary measurements of leachate from municipal solid waste landfills and dumpsites qualify when they give units and at least one of landfill age, sampling date or location. Reviews are mined for the studies they cite, never entered as data.

Five facts turn a leachate result into something others can compare, and papers often leave them out. If you know them, say so in the form, and please report them in your own papers:

1. The year the first waste went in.
2. Whether the landfill was active (still taking waste) or inactive on the sampling date and, if inactive, the date of the last waste.
3. Which cell or area drains to the sampling point, with its own two dates when they differ.
4. Whether new waste goes into a new cell or on top of old waste. On top, the old waste treats the fresh leachate on its way down, so the result can look older than it is.
5. Roughly how much waste goes in each year.

## Check values

Every value starts as `unverified`. A verifier compares it with the table in the source and marks it `verified`, or explains what is wrong. Verifiers are named in each release. Open an issue to offer a hand.

## Report an error

Use the "Report an error" form, or write to contact@lixiviatlas.org. Give the record (a measurement, sample or site ID, or the site and parameter) and the page or table that shows the right value. Fixes go into the next version and are listed in `CHANGELOG.md`.

## Adding rows yourself

Fill `data/templates/new_study.csv`, one row per reported value, keeping each value and unit exactly as printed and naming the table it came from. Then open a pull request. The data check runs on every pull request; a maintainer converts the rows into the linked tables and runs `python3 scripts/build_site_data.py`.

## Ground rules

Link papers by DOI and never upload the papers themselves. Keep values as printed. Flag doubtful values instead of deleting them. Be courteous: disagreements about data are settled by the source.
