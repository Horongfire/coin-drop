"""Placeholder art for COIN DROP.

Writes stand-ins with the exact names, sizes and framing the real photos use,
so the layout is real before the photos arrive. Real files overwrite these.

  assets/crew/01.webp .. 05.webp   1344x756, overhead crew on a pale grey floor,
                                   people in the central 60%, a small star mark
                                   bottom-right (the real Flow watermark sits there)
  assets/rack/<id>.webp            700x930 RGBA cut-out, garment on a hanger,
  assets/rack/<id>-2.webp, -3      hook top at x=50%, y=2% (the pendulum pivot)

Run:  python -I src-assets/placeholders.py   (from the coin-drop folder)
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CREW = os.path.join(ROOT, "assets", "crew")
RACK = os.path.join(ROOT, "assets", "rack")

FLOOR = (232, 230, 225)  # matches --stage in style.css

# id: (kind, [hex per colourway])  -- mirrors data.js
PIECES = {
    "01a": ("jacket", ["#a9b8c6", "#2b2b2e", "#e2dac8"]),
    "01b": ("shirt", ["#2f3f5f"]),
    "01c": ("trousers", ["#8fa3b5"]),
    "02a": ("jacket", ["#b08a5a", "#27304a", "#6b6a45"]),
    "02b": ("vest", ["#66673f"]),
    "02c": ("shirt", ["#a5532f"]),
    "03a": ("knit", ["#ece4d2", "#232224", "#a3ad8e"]),
    "03b": ("shirt", ["#c4b2d6"]),
    "03c": ("knit", ["#b7c9de"]),
    "04a": ("puffer", ["#222224", "#bfc3c7", "#9e1d2a"]),
    "04b": ("knit", ["#2f7a78"]),
    "04c": ("vest", ["#c99a2e"]),
    "05a": ("blazer", ["#232325", "#26304a", "#b48a5c"]),
    "05b": ("blazer", ["#b9bab8"]),
    "05c": ("blazer", ["#5a3e2e"]),
}


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def star(draw, cx, cy, r, fill):
    pts = []
    for i in range(8):
        a = math.pi / 4 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.28
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    draw.polygon(pts, fill=fill)


def crew(no, colours):
    W, H = 1344, 756
    im = Image.new("RGB", (W, H), FLOOR)
    # soft fisheye vignette toward the corners
    vign = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vign).ellipse((-W * 0.05, -H * 0.12, W * 1.05, H * 1.12), fill=255)
    vign = vign.filter(ImageFilter.GaussianBlur(120))
    im = Image.composite(im, Image.new("RGB", (W, H), shade(FLOOR, 0.9)), vign)
    rnd = random.Random(int(no))
    sx, sy = 0.62, 1.45  # foreshortened figures, about 70% of the frame tall
    for i, x in enumerate([W * 0.4, W * 0.5, W * 0.6]):
        c = rgb(colours[i % len(colours)])
        y0 = H * 0.5 - 45 * sy + rnd.uniform(-12, 12)

        def E(x1, y1, x2, y2):
            return (x + x1 * sx, y0 + y1 * sy, x + x2 * sx, y0 + y2 * sy)

        sh = Image.new("L", (W, H), 0)
        ImageDraw.Draw(sh).ellipse(E(-150, -60, 170, 230), fill=60)
        sh = sh.filter(ImageFilter.GaussianBlur(24))
        im.paste(shade(FLOOR, 0.8), (0, 0), sh)
        d = ImageDraw.Draw(im)
        d.ellipse(E(-70, 120, -18, 210), fill=shade(c, 0.7))
        d.ellipse(E(18, 120, 70, 210), fill=shade(c, 0.7))
        d.ellipse(E(-135, -40, 135, 170), fill=c)
        d.ellipse(E(-120, -30, 120, 60), fill=shade(c, 1.08))
        d.ellipse(E(-62, -120, 62, 4), fill=(196, 160, 132))
        d.ellipse(E(-30, -72, -16, -58), fill=(52, 40, 34))
        d.ellipse(E(16, -72, 30, -58), fill=(52, 40, 34))
    d = ImageDraw.Draw(im)
    d.text((40, 36), f"placeholder crew {no}", fill=shade(FLOOR, 0.6))
    star(d, W - 38, H - 38, 13, (250, 250, 248))
    im.save(os.path.join(CREW, f"{no}.webp"), "WEBP", quality=82)


def garment(path, kind, hexc):
    W, H = 700, 930
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = rgb(hexc)
    dark = shade(c, 0.78)
    cx = W // 2

    def poly(pts, fill):
        d.polygon([(cx + x, y) for x, y in pts], fill=fill)

    top = 150
    if kind in ("jacket", "blazer", "knit", "puffer", "shirt", "vest"):
        if kind != "vest":
            sleeve_len = 640 if kind != "puffer" else 600
            poly([(-205, top + 10), (-285, top + 120), (-300, sleeve_len), (-215, sleeve_len + 10), (-170, top + 160)], dark)
            poly([(205, top + 10), (285, top + 120), (300, sleeve_len), (215, sleeve_len + 10), (170, top + 160)], dark)
        hem = {"jacket": 700, "blazer": 760, "knit": 720, "puffer": 690, "shirt": 760, "vest": 640}[kind]
        body_w = 215 if kind != "vest" else 190
        poly([(-60, top - 20), (-body_w, top + 10), (-body_w + 5, hem), (body_w - 5, hem), (body_w, top + 10), (60, top - 20)], c)
        if kind == "puffer":
            for yy in range(top + 80, hem, 90):
                d.line([(cx - body_w + 8, yy), (cx + body_w - 8, yy)], fill=dark, width=6)
        if kind in ("jacket", "blazer", "shirt", "knit"):
            d.line([(cx, top + 20), (cx, hem)], fill=dark, width=4)
        if kind == "blazer":
            poly([(-60, top - 20), (-10, top + 260), (-95, top + 40)], dark)
            poly([(60, top - 20), (10, top + 260), (95, top + 40)], dark)
        if kind == "jacket":
            d.rectangle((cx - 170, top + 150, cx - 80, top + 230), outline=dark, width=5)
            d.rectangle((cx + 80, top + 150, cx + 170, top + 230), outline=dark, width=5)
        poly([(-60, top - 22), (0, top + 30), (60, top - 22)], shade(c, 0.6))
    else:  # trousers / skirt hang from a clip bar
        d.rounded_rectangle((cx - 190, 190, cx + 190, 210), 6, fill=(150, 154, 160))
        poly([(-180, 205), (180, 205), (200, 880), (30, 885), (0, 360), (-30, 885), (-200, 880)], c)
        d.line([(cx, 215), (cx, 350)], fill=dark, width=4)
        d.line([(cx - 180, 245), (cx + 180, 245)], fill=dark, width=5)
    # gentle side shading
    sh = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(sh)
    for i in range(30):
        sd.rectangle((cx - 320 + i * 4, 0, cx + 320 - i * 4, H), fill=int(i * 2.2))
    alpha = im.split()[3]
    darkl = Image.new("RGBA", (W, H), (0, 0, 0, 60))
    mask = Image.composite(Image.new("L", (W, H), 0), Image.new("L", (W, H), 60), sh.point(lambda v: 255 if v > 50 else 0))
    im = Image.composite(Image.alpha_composite(im, darkl), im, Image.composite(mask, Image.new("L", (W, H), 0), alpha))
    d = ImageDraw.Draw(im)
    # hanger: hook top at y = 18 (2% of 930), centred
    chrome = (142, 146, 152, 255)
    if kind in ("trousers",):
        d.arc((cx - 28, 18, cx + 28, 74), 180, 360, fill=chrome, width=8)
        d.line([(cx + 28, 46), (cx + 28, 60), (cx, 96), (cx, 190)], fill=chrome, width=8, joint="curve")
        d.line([(cx - 150, 192), (cx, 120), (cx + 150, 192)], fill=chrome, width=7, joint="curve")
    else:
        d.arc((cx - 28, 18, cx + 28, 74), 180, 360, fill=chrome, width=8)
        d.line([(cx + 28, 46), (cx + 28, 60), (cx, 96), (cx, 118)], fill=chrome, width=8, joint="curve")
        d.line([(cx - 230, 168), (cx, 112), (cx + 230, 168)], fill=(122, 92, 60, 255), width=12, joint="curve")
    im.save(path, "WEBP", quality=84)


def main():
    os.makedirs(CREW, exist_ok=True)
    os.makedirs(RACK, exist_ok=True)
    for no in ("01", "02", "03", "04", "05"):
        cols = [PIECES[f"{no}{s}"][1][0] for s in "abc"]
        crew(no, cols)
    for pid, (kind, hexes) in PIECES.items():
        for i, hx in enumerate(hexes):
            name = pid if i == 0 else f"{pid}-{i + 1}"
            garment(os.path.join(RACK, f"{name}.webp"), kind, hx)
    print("placeholders written to", os.path.relpath(CREW, ROOT), "and", os.path.relpath(RACK, ROOT))


if __name__ == "__main__":
    sys.exit(main())
