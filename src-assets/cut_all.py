# key the green-screen garments and place each on a 700x930 canvas with the hanger hook at (50%, 2%)
# python -I cut_all.py <out dir>
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'flow')
OUT = sys.argv[1]
W, H = 700, 930
SCALE = W / 864

MAP = {
    '01a': 'f7', '01a-2': 'g01a-2', '01a-3': 'g01a-3', '01b': 'f5', '01c': 'f4',
    '02a': 'f2', '02a-2': 'g02a-2', '02a-3': 'g02a-3', '02b': 'g02b', '02c': 'g02c',
    '03a': 'g03a', '03a-2': 'g03a-2', '03a-3': 'g03a-3', '03b': 'g03b', '03c': 'g03c',
    '04a': 'g04a', '04a-2': 'g04a-2', '04a-3': 'g04a-3', '04b': 'g04b', '04c': 'g04c',
    '05a': 'g05a', '05a-2': 'g05a-2', '05a-3': 'g05a-3', '05b': 'g05b', '05c': 'g05c',
}


def key(path, half=70):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    spill = g - np.maximum(r, b)
    a = 1 - np.clip((spill - 18) / (90 - 18), 0, 1)
    # keep every blob bigger than a speck (the hook can be thin but is joined to the hanger)
    lab, n = ndimage.label(a > 0.5)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.nonzero(sizes > 1500)[0])
        a = a * ndimage.binary_dilation(keep, iterations=3)
    # eat the green fringe, despill harder at the edge
    a = ndimage.grey_erosion(a, size=(3, 3))
    # the silver hook reflects the green screen, so key the zone above the hanger more loosely
    ys, xs = np.nonzero(a > 0.5)
    y0 = ys.min()
    cx = int(xs[ys < y0 + 20].mean())
    hook = np.zeros_like(a, dtype=bool)
    hook[max(0, y0 - 160):y0 + 20, max(0, cx - half):cx + half] = True
    loose = 1 - np.clip((spill - 75) / (115 - 75), 0, 1)
    loose = loose * ((r > 60) & (b > 60))
    a = np.where(hook, np.maximum(a, loose), a)
    edge = ndimage.binary_dilation(a < 0.99, iterations=4)
    g2 = np.minimum(g, np.maximum(r, b))
    g2 = np.where(edge, np.minimum(g2, (r + b) / 2), g2)
    g2 = np.where(hook, np.minimum(g2, (r + b) / 2), g2)
    out = Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    out.putalpha(out.getchannel('A').filter(ImageFilter.GaussianBlur(0.6)))
    return out


def place(img):
    img = img.resize((round(img.width * SCALE), round(img.height * SCALE)), Image.LANCZOS)
    al = np.asarray(img.getchannel('A')) > 40
    ys, xs = np.nonzero(al)
    top = ys.min()
    band = al[top:top + 12]
    hx = np.nonzero(band.any(axis=0))[0].mean()
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(img, (round(W / 2 - hx), round(H * 0.02 - top)))
    return canvas, (int(top), float(hx), int(ys.max()))


os.makedirs(OUT, exist_ok=True)
for name, src in MAP.items():
    c, info = place(key(os.path.join(SRC, src + '.webp'), 300 if name == '01c' else 70))
    c.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, alpha_quality=100, method=6)
    print(name, src, info)
