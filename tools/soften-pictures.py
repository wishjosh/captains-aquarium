"""Soften the drawn pictures to the one set of colours (palette.css): colour correction only, nothing is redrawn.

    python tools/soften-pictures.py            every picture below, written over the file of the same name
    python tools/soften-pictures.py --out DIR  written into DIR instead (to look before replacing)

Each picture is read from the commit named in BASE, never from the working file, so running it twice gives
the same bytes as running it once. Needs Pillow and numpy.

What one pass does, in this order:
  1. lift:  dark parts come up (L' = lift + (1 - lift) * L ** gamma) and colours calm down (S' = S * sat);
  2. blue:  dark, heavy blues (the deep sea, navy cloth) come up further toward the sea's own blues;
  3. ink:   what was nearly black (outlines, the stone frame, the notebook's cover) leans to the brown of --text;
  4. skin:  faces and hands keep most of their own colour.
"""
import io, subprocess, sys, os
import numpy as np
from PIL import Image

BASE = "230ee58"
FOLDER = "site/studies/captain-dive"
TEXT = (0x5a, 0x4a, 0x42)  # --text

# lift, gamma, sat: the whole picture.  blue: extra lift of dark blues.  ink: how far near-black leans to --text,
# below lightness `dark`.  skin: how much of their own colour faces keep.
PLAIN = dict(lift=.10, gamma=.90, sat=.88, blue=.45, ink=.55, dark=.30, skin=.75)
PICTURES = {
    # The cover: the deep sea at the foot was the darkest part of the whole game.
    "entry-sea.webp": dict(PLAIN, lift=.12, gamma=.84, blue=.62),
    # The name of the game: only the outline leans to brown; letters and bubbles stay as bright as they were.
    "entry-title.webp": dict(PLAIN, lift=.04, gamma=1, sat=.94, blue=.25, ink=.7, dark=.36),
    "world-map.webp": dict(PLAIN, lift=.14, gamma=.82, blue=.6),
    "harbor-repair.webp": dict(PLAIN, lift=.12, gamma=.86, blue=.55),
    "haenyeo-work.webp": dict(PLAIN, lift=.12, gamma=.86, blue=.55),
    # Grandpa's notebook: a navy cover becomes a soft blue one, half way to the sea's blue;
    # the leather corners keep their brown and the fish and waves stay clear.
    "note-cover.webp": dict(PLAIN, lift=.14, gamma=.84, sat=.92, blue=.40, ink=.10),
    "talk-curious.webp": dict(PLAIN),
    "talk-smile.webp": dict(PLAIN),
    # Grandpa's window: the black stone frame comes up to a grey stone.
    "talk-grandpa.webp": dict(PLAIN, lift=.20, gamma=.80, ink=.5),
    "talk-haenyeo.webp": dict(PLAIN, lift=.16, gamma=.84),
    "talk-harbor.webp": dict(PLAIN),
    "talk-morgan.webp": dict(PLAIN, lift=.14, gamma=.86),
    "captain-icon-192.png": dict(PLAIN, lift=.08, sat=.86, blue=.5),
    "captain-icon-512.png": dict(PLAIN, lift=.08, sat=.86, blue=.5),
    "captain-apple-touch-icon.png": dict(PLAIN, lift=.08, sat=.86, blue=.5),
}

def to_hsl(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hi, lo = rgb.max(-1), rgb.min(-1)
    l = (hi + lo) / 2
    d = hi - lo
    s = np.where(d == 0, 0, d / np.maximum(1e-6, 1 - np.abs(2 * l - 1)))
    safe = np.where(d == 0, 1, d)
    h = np.where(hi == r, ((g - b) / safe) % 6, np.where(hi == g, (b - r) / safe + 2, (r - g) / safe + 4))
    return np.where(d == 0, 0, h / 6), np.clip(s, 0, 1), l

def to_rgb(h, s, l):
    c = (1 - np.abs(2 * l - 1)) * s
    k = h * 6
    x = c * (1 - np.abs(k % 2 - 1))
    z = np.zeros_like(c)
    sector = np.floor(k).astype(int) % 6
    r = np.choose(sector, [c, x, z, z, x, c])
    g = np.choose(sector, [x, c, c, x, z, z])
    b = np.choose(sector, [z, z, x, c, c, x])
    m = l - c / 2
    return np.stack([r + m, g + m, b + m], -1)

def band(v, lo, hi, soft):
    """1 inside [lo, hi], falling to 0 over `soft` on each side."""
    return np.clip((v - (lo - soft)) / soft, 0, 1) * np.clip(((hi + soft) - v) / soft, 0, 1)

def soften(image, lift, gamma, sat, blue, ink, dark, skin):
    rgba = np.asarray(image.convert("RGBA")).astype(np.float64) / 255
    rgb, alpha = rgba[..., :3], rgba[..., 3:]
    h, s, l = to_hsl(rgb)
    deg = h * 360
    # 1. lift
    l2 = lift + (1 - lift) * l ** gamma
    s2 = s * sat
    # 2. dark, heavy blues
    blues = band(deg, 190, 255, 20) * np.clip(s * 2, 0, 1) * np.clip((.62 - l) / .4, 0, 1)
    l2 = l2 + blue * blues * (.70 - l2).clip(0)
    s2 = s2 * (1 - .22 * blue * blues)
    out = to_rgb(h, np.clip(s2, 0, 1), np.clip(l2, 0, 1))
    # 3. near-black leans to the brown of --text, keeping the lightness it has come up to
    th, ts, _ = to_hsl(np.array(TEXT, dtype=np.float64)[None, :] / 255)
    brown = to_rgb(np.full_like(l2, th[0]), np.full_like(l2, ts[0]), np.clip(l2, 0, 1))
    weight = (ink * np.clip((dark - l) / dark, 0, 1) ** .7)[..., None]
    out = out * (1 - weight) + brown * weight
    # 4. skin keeps its own colour
    face = (band(deg, 12, 42, 8) * band(s, .30, .95, .12) * band(l, .48, .86, .08))[..., None] * skin
    out = out * (1 - face) + rgb * face
    done = np.concatenate([np.clip(out, 0, 1), alpha], -1)
    result = Image.fromarray((done * 255 + .5).astype(np.uint8), "RGBA")
    return result if image.mode == "RGBA" else result.convert("RGB")

def original(name):
    data = subprocess.run(["git", "show", f"{BASE}:{FOLDER}/{name}"], check=True, capture_output=True).stdout
    return Image.open(io.BytesIO(data))

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)
    out = os.path.join(root, FOLDER)
    if "--out" in sys.argv:
        out = sys.argv[sys.argv.index("--out") + 1]
        os.makedirs(out, exist_ok=True)
    for name, settings in PICTURES.items():
        picture = soften(original(name), **settings)
        path = os.path.join(out, name)
        if name.endswith(".webp"):
            picture.save(path, "WEBP", quality=90, method=6)
        else:
            picture.save(path, "PNG", optimize=True)
        print(name, picture.size, os.path.getsize(path))

if __name__ == "__main__":
    main()
