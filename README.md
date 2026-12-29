# LixiviATLAS: the open landfill leachate atlas

An open, versioned database of landfill leachate quality, built from published studies and open government monitoring records, with an interactive globe and a page to compare your own results. Every value keeps the number and unit as reported, where it came from, and its quality-check status. The name joins *lixivium*, Latin for lye (the liquid obtained by running water through ashes), and atlas; it also matches *lixiviat*, French for leachate.

**Open the atlas: [lixiviatlas.org](https://lixiviatlas.org)**

<!-- status -->
**Status: prototype 0.0.75 (2026-12-29).** Pilot data from 497 papers and reports: 1067 landfills and dumpsites in 89 countries and territories, 3234 samples and 73,034 values, of which 1527 are flagged by the plausibility checks. Beside them, 181 landfills from open government monitoring records: 15 from British Columbia (61,699 results, 1972 to 2026), 156 from England (73,605 results, 2000 to 2016) and 10 from Canada's federal program (8,194 results, 2011 to 2023).
<!-- end status -->

Each value from a paper was extracted once, with AI assistance, and has not yet been checked by a second person. Government monitoring results are shown as reported. Please do not cite the values until the first verified release, which will carry a DOI.

## What is in this repository

| Path | What it is |
|---|---|
| `data/` | The dataset: linked tables as CSV, described in `data/README.md` |
| `data/regulators/` | Landfills, sampling points, percentiles and every result from open government monitoring records |
| `datapackage.json` | Column-by-column description of the tables (Frictionless Data Package) |
| `index.html`, `explore.html`, `compare.html` | The website: the globe, the explorer with every value, and the page that ranks your own leachate against the atlas |
| `fr/`, `es/`, `zh/` | The same pages in French, Spanish and Simplified Chinese, made by `scripts/build_languages.py`: do not edit them |
| `i18n/` | The translations, one file for each language |
| `assets/` | Website styles, script, fonts, map outlines, Earth images and the built data files |
| `assets/img/`, `assets/tiles/` | Earth images for the globe (a whole-globe image, plus tiles loaded only for the part in view once people zoom in) and the site icon, `assets/img/icon.svg` |
| `scripts/build_site_data.py` | Checks the tables, rebuilds `assets/data/`, refreshes the version and counts in the documents, and marks changed scripts and styles so browsers fetch them |
| `scripts/build_languages.py` | Makes the pages in the other languages from the English ones, the language menu and `sitemap.xml`; the script above runs it |
| `scripts/check_sources.py` | Looks up every paper on Crossref: retracted, corrected, or cited wrongly? |
| `scripts/import_regulators.py` | Downloads and sorts the government monitoring records |
| `scripts/compare_active_inactive.py` | Prints how active landfills differ from inactive ones |
| `scripts/fetch_papers.py` | Gets the free, legal copies of the papers in a Publish or Perish search |
| `scripts/get_tiles.py` | Fetches the Earth images and zoom tiles from NASA |
| `scripts/make_lights.py` | Rebuilds the city lights on the night side of the globe from Natural Earth's list of places |
| `atlas.json` | Release details shown on the website: name, version, links, licences |
| `CITATION.cff`, `.zenodo.json` | Citation details for GitHub and for Zenodo releases |

## Use the data

Download the CSV files in `data/`, or the whole repository as a zip. Cite the version you used (see `CITATION.cff`). Where you rely on particular values, cite the original studies too; they are listed in `data/sources.csv` with their DOIs. Papers themselves are never stored here.

## Updating the data

1. Change the CSV files in `data/`.
2. Run `python3 scripts/build_site_data.py`. It needs only Python 3.8 or later, with no installs, and stops with a list of problems if something does not fit: a broken link between tables, a parameter in the wrong unit, a column that should not be there.
3. Run `python3 scripts/check_sources.py` when you add papers. It stops if one has been retracted.
4. Commit everything the script changed. A check runs on every push and pull request and fails if the tables and the website data are out of step; another looks for new retractions on the first of each month.
5. For a release, raise the version and date in `atlas.json`, run step 2 again (it carries them everywhere else), add a line to `CHANGELOG.md`, and publish a GitHub release; Zenodo then archives it with a DOI.

To refresh the government monitoring records, run `python3 scripts/import_regulators.py fetch raw` and then `build raw`, with `raw` a folder outside the repository. British Columbia's archive alone is an 8 GB read, so leave it running.

## Translations

The English pages and scripts are the originals. To correct a translation, change it in `i18n/fr.json`, `i18n/es.json` or `i18n/zh.json` (English on the left, translation on the right) and run `python3 scripts/build_site_data.py`. After changing English text, run `python3 scripts/build_languages.py --missing` to list what needs a translation; until then it shows in English. To add a language, add it to `LANGUAGES` in that script and copy one of the files in `i18n/`.

The translations were made with AI assistance and have not been reviewed by a person. Corrections are welcome at contact@lixiviatlas.org.

## Finding papers

Save a Publish or Perish search as CSV, then:

```
python3 scripts/fetch_papers.py search.csv --out papers
```

It keeps the papers that mention leachate, skips what the atlas already holds or has screened, and downloads the copies that are free to everyone. The rest go into `to_get_by_hand.html` with links to the publisher, and to your library if you give `--library`. It never works around a paywall. Keep the `papers` folder out of this repository.

## Earth images and zoom tiles

The globe starts with a whole-globe image (`assets/img/`, 2,048 px, then 4,096 px when the globe is big enough to use it). Once someone zooms past what that image holds, it loads sharper 512 px tiles for the patch in view only (`assets/tiles/<look>/<width>/`), plus finer 1:50m country outlines. Nothing extra loads for people who never zoom.

The picture is NASA Blue Marble Next Generation with shaded relief and bathymetry (public domain), 500 m per pixel. Two levels are kept here, 10,240 and 20,480 px around the Earth (about 25 MB). The two sharpest, 40,960 and 81,920 px, are loaded from NASA's Global Imagery Browse Services when someone zooms in that far. If NASA does not answer, the globe uses the levels kept here. To fetch everything again:

```
pip install pillow
python3 scripts/get_tiles.py
```

We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).

## Put it online

The site is static files, so GitHub Pages hosts it for free from this repository: Settings, Pages, Build and deployment, Deploy from a branch, `main`, `/ (root)`. It appears at `https://<organization>.github.io/<repository>/` within a few minutes.

For a custom domain such as lixiviatlas.org:

1. Verify the domain for the GitHub organization first (organization Settings, Pages, Add a domain, then the TXT record it shows). Keep that TXT record for good.
2. Enter the domain under the repository's Settings, Pages, Custom domain, and only then add the DNS records at the registrar: four `A` records for the bare domain to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153 (optionally the four `AAAA` records GitHub lists), and a `CNAME` for `www` to `<organization>.github.io`.
3. On Cloudflare DNS, set those records to DNS only (grey cloud), or GitHub cannot issue and renew the certificate.
4. When the certificate is ready, tick Enforce HTTPS.

Keep it safe: never add wildcard DNS records (`*.lixiviatlas.org`); never leave Pages turned off while a custom domain is still set; turn on two-factor sign-in for every GitHub and registrar account, with at least two organization owners; turn on auto-renew and the registrar lock for the domain; keep keys, passwords and personal files out of the repository, because everything in it is public.

## Contribute

Send a study, report an error or offer to verify values through the issue forms on GitHub, or by email: studies to papers@lixiviatlas.org, everything else to contact@lixiviatlas.org. See `CONTRIBUTING.md`.

## Licences

- Data (`data/`, `assets/data/`): Creative Commons Attribution 4.0 (CC BY 4.0), except the government monitoring records, which stay under the open government licences of British Columbia, Canada and the United Kingdom. `DATA-LICENSE.md` has the lines to keep when you reuse them.
- Code: MIT, see `LICENSE`.
- Third-party files keep their own licences: `assets/vendor/` (d3, topojson-client and world-atlas under ISC; country outlines and city positions from Natural Earth, public domain), `assets/fonts/` (IBM Plex Sans and Rajdhani, SIL Open Font License), and `assets/img/` with `assets/tiles/` (NASA Blue Marble Next Generation, public domain, by way of the MIT-licensed basemap-data package).

## Team

Led by Patrick D'Aoust, P.Eng., Polytechnique Montréal ([ORCID 0000-0002-7301-7378](https://orcid.org/0000-0002-7301-7378)). Collaborators welcome.
