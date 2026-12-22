#!/usr/bin/env python3
"""Make the city lights for the night side of the globe on the home page.

    python3 scripts/make_lights.py ne_10m_populated_places_simple.geojson

The input is Natural Earth's list of populated places (public domain), from
https://github.com/nvkelso/natural-earth-vector, folder geojson. The output,
assets/vendor/places-10m.json, keeps three whole numbers for each place:
longitude and latitude in hundredths of a degree, and ten times the log10 of
its population. Scenery only: no leachate data goes in or out.
"""
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    flat = []
    for f in json.load(open(sys.argv[1], encoding="utf-8"))["features"]:
        p = f["properties"]
        if p["pop_max"] < 1000:
            continue
        flat += [round(p["longitude"] * 100), round(p["latitude"] * 100), round(10 * math.log10(p["pop_max"]))]
    out = {"source": "Natural Earth 1:10m populated places (public domain)", "places": flat}
    path = ROOT / "assets/vendor/places-10m.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{path.relative_to(ROOT)}: {len(flat) // 3} places, {path.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
