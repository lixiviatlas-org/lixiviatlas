#!/usr/bin/env python3
"""Cut a whole-world image into the images the globe shows.

    python3 scripts/make_tiles.py SOURCE.jpg LOOK --credit "who made the image"

SOURCE is a whole-world image in plate carree (equirectangular) projection: twice
as wide as it is tall, west edge at 180 W, top edge at 90 N. NASA's Blue Marble
Next Generation and Tom Patterson's shaded relief come this way. LOOK is the
globe look it feeds: marble or relief.

It writes, for that look:
  assets/img/earth-LOOK-2k.jpg and -4k.jpg   the whole globe, loaded first
  assets/tiles/LOOK/<width>/<x>-<y>.jpg      675 px tiles, loaded only for the part
                                             of the Earth in view once people zoom in
  assets/tiles/LOOK/tiles.json               the list of tile levels, with the credit

A source wider than 16,384 px also gets half-width levels (down to 8,100 px or
more), so a moderate zoom downloads the lighter tiles. Old tiles of that look
are removed first. Needs Pillow: pip install pillow. A 21,600 px source needs
about 1 GB of memory.

Run it only on images you trust: Pillow's size guard is lifted for big maps.
"""
import argparse
import json
import pathlib
import re
import shutil
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is missing: pip install pillow")

TILE = 675          # divides 5,400, 10,800, 21,600 and 86,400, the usual whole-world widths
MIN_LEVEL = 8192    # coarser levels would not beat the 4,096 px globe image by enough to load
ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("source", type=pathlib.Path)
    ap.add_argument("look", choices=["marble", "relief"])
    ap.add_argument("--credit", required=True, help="credit line stored in tiles.json")
    ap.add_argument("--quality", type=int, default=84, help="JPEG quality of the tiles (default 84)")
    a = ap.parse_args()

    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(a.source)
    im.draft("RGB", im.size)
    im = im.convert("RGB")
    w, h = im.size
    if abs(w - 2 * h) > 2:
        sys.exit(f"{a.source.name} is {w} x {h}: a whole-world image is twice as wide as it is tall")
    fw = (w // TILE) * TILE
    if fw < 4096:
        sys.exit(f"{a.source.name} is only {w} px wide: tiles help only above 4,096 px")
    if (fw, fw // 2) != (w, h):
        print(f"resizing {w} x {h} to {fw} x {fw // 2} so the tiles line up")
        im = im.resize((fw, fw // 2), Image.LANCZOS)

    img_dir = ROOT / "assets" / "img"
    img_dir.mkdir(parents=True, exist_ok=True)
    for tag, gw in (("2k", 2048), ("4k", 4096)):
        im.resize((gw, gw // 2), Image.LANCZOS).save(img_dir / f"earth-{a.look}-{tag}.jpg", "JPEG", quality=80, optimize=True)

    out = ROOT / "assets" / "tiles" / a.look
    out.mkdir(parents=True, exist_ok=True)
    for old in out.iterdir():   # only earlier tile levels and the list, nothing else
        if old.is_dir() and re.fullmatch(r"\d+", old.name):
            shutil.rmtree(old)
        elif old.name == "tiles.json":
            old.unlink()

    widths, lw = [fw], fw
    while lw % 2 == 0 and (lw // 2) % TILE == 0 and lw // 2 >= MIN_LEVEL:
        lw //= 2
        widths.append(lw)
    levels, level_im, total = [], im, 0
    for lw in widths:   # finest first, each level halved from the one before
        if level_im.size[0] != lw:
            level_im = level_im.reduce(level_im.size[0] // lw)
        cols, rows = lw // TILE, lw // 2 // TILE
        d = out / str(lw)
        d.mkdir()
        for x in range(cols):
            for y in range(rows):
                p = d / f"{x}-{y}.jpg"
                level_im.crop((x * TILE, y * TILE, (x + 1) * TILE, (y + 1) * TILE)).save(p, "JPEG", quality=a.quality, optimize=True)
                total += p.stat().st_size
        levels.append({"w": lw, "h": lw // 2, "cols": cols, "rows": rows})
        print(f"level {lw} x {lw // 2}: {cols * rows} tiles")
    levels.reverse()   # coarsest first, the order the globe reads them in
    (out / "tiles.json").write_text(json.dumps({"tile": TILE, "source": a.credit, "levels": levels}, indent=1) + "\n", encoding="utf-8")
    print(f"{a.look}: {sum(l['cols'] * l['rows'] for l in levels)} tiles, {total / 1e6:.1f} MB, in {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
