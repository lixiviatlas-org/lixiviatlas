#!/usr/bin/env python3
"""Fetch the zoom tiles of the globe from NASA's Global Imagery Browse Services (GIBS).

    python3 scripts/get_tiles.py

The picture is NASA Blue Marble Next Generation with shaded relief and bathymetry
(public domain), 500 m per pixel, in plate carree tiles of 512 px. It writes:

  assets/tiles/marble/<width>/<x>-<y>.jpg   the levels kept in this repository (LOCAL)
  assets/tiles/marble/tiles.json            every level, coarsest first, with the credit
  assets/img/earth-marble-2k.jpg and -4k.jpg   the whole globe, loaded first, made from
                                            the tiles (only when Pillow is installed)

The levels in LIVE are only listed: the page asks NASA for them when someone zooms
in that far, and falls back to the local levels when NASA does not answer. Tiles
already on disk are kept, so a stopped run can be started again. Needs only Python,
and Pillow (pip install pillow) for the two whole-globe images.
"""
import concurrent.futures as cf
import json
import pathlib
import shutil
import time
import urllib.request

LAYER = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_ShadedRelief_Bathymetry/default/500m"
LOCAL, LIVE = (4, 5), (6, 7)   # zoom levels: 10,240, 20,480, 40,960 and 81,920 px around the Earth
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "tiles" / "marble"


def level(z):
    cols = 10 * 2 ** (z - 3)   # a tile spans 288 / 2^z degrees
    return {"w": 512 * cols, "h": 256 * cols, "cols": cols, "rows": cols // 2}


def get(z, x, y, path):
    for wait in (0, 2, 6):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(f"{LAYER}/{z}/{y}/{x}.jpeg", timeout=40) as r:
                b = r.read()
            if b[:2] == b"\xff\xd8" and b[-2:] == b"\xff\xd9":
                path.write_bytes(b)
                return len(b)
        except OSError:
            pass
    raise SystemExit(f"NASA did not answer for tile {z}/{y}/{x}: run this again later")


def globe_images(lv):
    try:
        from PIL import Image
    except ImportError:
        return print("Pillow is missing: assets/img/ left as it was")
    im = Image.new("RGB", (lv["w"], lv["h"]))
    for x in range(lv["cols"]):
        for y in range(lv["rows"]):
            with Image.open(OUT / str(lv["w"]) / f"{x}-{y}.jpg") as t:
                im.paste(t, (x * 512, y * 512))
    for tag, w, q in (("2k", 2048, 82), ("4k", 4096, 84)):
        im.resize((w, w // 2), Image.LANCZOS).save(OUT.parents[1] / "img" / f"earth-marble-{tag}.jpg", "JPEG", quality=q, optimize=True, progressive=True)


def main():
    levels = []
    for z in LOCAL:
        lv = level(z)
        d = OUT / str(lv["w"])
        d.mkdir(parents=True, exist_ok=True)
        jobs = [(z, x, y, d / f"{x}-{y}.jpg") for x in range(lv["cols"]) for y in range(lv["rows"])]
        with cf.ThreadPoolExecutor(4) as ex:   # four at a time, to go easy on a public service
            list(ex.map(lambda j: j[3].exists() or get(*j), jobs))
        print(lv["w"], len(jobs), "tiles", round(sum(j[3].stat().st_size for j in jobs) / 1e6, 1), "MB")
        levels.append(lv)
    globe_images(levels[0])
    for z in LIVE:
        levels.append({**level(z), "url": f"{LAYER}/{z}/{{y}}/{{x}}.jpeg"})
    keep = {str(lv["w"]) for lv in levels}
    for old in OUT.iterdir():
        if old.is_dir() and old.name.isdigit() and old.name not in keep:
            shutil.rmtree(old)
    (OUT / "tiles.json").write_text(json.dumps({
        "tile": 512,
        "source": "NASA Blue Marble Next Generation with shaded relief and bathymetry, Reto Stöckli, NASA Earth Observatory "
                  "(public domain), from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data "
                  "and Information System (ESDIS)",
        "levels": levels}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
