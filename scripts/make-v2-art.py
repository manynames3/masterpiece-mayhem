"""Bakes three layers for each v2 painting, from the public-domain pictures in public/art.

clean.jpg   the painting, resized
dirty.jpg   the same picture under brown varnish, soot, dust and one coffee ring
secret.jpg  our guess at what scans found: a green curtain behind the Girl, eyebrows on Mona Lisa

Also cuts the close-ups for the memory levels (memory/*.jpg) and one strip of thumbnails for the level list.

Run: python3 scripts/make-v2-art.py   (needs numpy and Pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/art/v2'
W, H = 1000, 1184
K = W / 1351  # the outline below was traced on the 1351 px wide original
rng = np.random.default_rng(11)
yy, xx = np.mgrid[0:H, 0:W]

to_img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
arr = lambda im: np.asarray(im, float) / 255
blur = lambda a, r: arr(to_img(a).filter(ImageFilter.GaussianBlur(r)))


def noise(cell, octaves=5, sx=1, sy=1):
    out = np.zeros((H, W)); amp = 1
    for k in range(octaves):
        c = max(1.5, cell / 2 ** k)
        g = rng.random((int(H / (c * sy)) + 3, int(W / (c * sx)) + 3))
        out += amp * arr(to_img(g).resize((W, H), Image.BICUBIC)); amp *= .55
    return (out - out.min()) / (out.max() - out.min())


def layers(name, im):
    """Saves the clean and dirty pictures; returns the clean one."""
    im.save(OUT / name / 'clean.jpg', quality=84, optimize=True); clean = arr(im)
    n1, n2, n3 = noise(260), noise(80), noise(8, 3)
    drip = noise(18, 3, sx=.8, sy=16)
    a = np.clip(.60 + .50 * (n1 - .45) + .36 * (n2 - .5) + .24 * (drip - .5), .40, .92)[..., None]
    under = (blur(clean, 1.2) * .5 + clean * .5) ** .92 * np.array([.78, .55, .24])
    dust = np.array([.255, .205, .135]) * (.70 + .75 * n2[..., None])  # paler than the black wall, so wiping makes it pop
    d = under * (1 - a) + dust * a + ((n3 - .5) * .075)[..., None]
    sp = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(sp)
    for _ in range(620):
        x, y = rng.random(2) * [W, H]; r = rng.random() ** 5 * 5 + .6
        dr.ellipse((x - r, y - r * .9, x + r, y + r), fill=int(rng.uniform(90, 235)))
    d *= 1 - .7 * arr(sp.filter(ImageFilter.GaussianBlur(.7)))[..., None]
    ang = np.arctan2(yy - 965, xx - 200); rad = np.hypot(xx - 200, yy - 965) + 5 * np.sin(ang * 3) + 9 * (n2 - .5)
    ring = np.exp(-((rad - 118) / 5) ** 2) * .85 + np.exp(-((rad - 108) / 11) ** 2) * .35 + (rad < 112) * .10
    ring *= .62 + .38 * np.sin(ang * 1.0 + 1.2)
    d = d * (1 - .75 * np.clip(ring, 0, 1)[..., None]) + np.array([.10, .055, .02]) * np.clip(ring, 0, 1)[..., None] * .75
    to_img(d).save(OUT / name / 'dirty.jpg', quality=82, optimize=True)
    return clean


clean = layers('pearl', Image.open(ROOT / 'public/art/pearl-earring.jpg').convert('RGB').resize((W, H), Image.LANCZOS))

# --- the curtain, only where the dark wall is
girl = [(395, 1600), (440, 1480), (540, 1270), (565, 1180), (600, 1110), (612, 1040), (655, 1003), (632, 950), (560, 962), (478, 905),
        (438, 800), (414, 680), (420, 560), (440, 470), (446, 420), (500, 335), (600, 280), (680, 246), (735, 212), (820, 181),
        (920, 190), (1000, 235), (1062, 305), (1092, 400), (1132, 500), (1184, 680), (1244, 900), (1266, 1040), (1294, 1130), (1289, 1203), (1254, 1218), (1256, 1600)]
gap = [(915, 772), (1000, 705), (1022, 760), (1028, 893), (960, 893), (900, 898), (902, 850)]  # wall seen between neck and scarf
m = Image.new('L', (W, H), 255); dr = ImageDraw.Draw(m)
dr.polygon([(x * K, y * K) for x, y in girl], fill=0); dr.polygon([(x * K, y * K) for x, y in gap], fill=170)
wall = arr(m.filter(ImageFilter.GaussianBlur(3.2)))
lum = clean @ [.3, .59, .11]
wall *= np.clip((.40 - blur(lum, 1.5)) / .16, 0, 1)
u = xx / W + .10 * (yy / H) ** 1.4 + .016 * np.sin(yy / 170) + .03 * (noise(420, 2) - .5)
fold = .5 + .5 * np.sin(u * 46 + 2.3 * np.sin(u * 13)); fold = fold ** 1.5 * (.72 + .28 * np.sin(u * 19 + 1))
fold = np.clip(fold + .10 * (noise(40, 4, sx=.4, sy=4) - .5), 0, 1)[..., None]
green = np.array([.035, .115, .065]) * (1 - fold) + np.array([.20, .475, .275]) * fold
green *= (1.12 - .42 * xx / W - .20 * yy / H)[..., None]
detail = clean - blur(clean, 4)  # keep the real cracks
to_img(clean * (1 - wall[..., None]) + (green + detail * 1.3) * wall[..., None]).save(OUT / 'pearl/secret.jpg', quality=84, optimize=True)

# --- Mona Lisa: the top of the picture, then eyebrows one hair at a time
im = Image.open(ROOT / 'public/art/mona-lisa.jpg').convert('RGB')
clean = layers('mona', im.resize((W, round(im.height * W / im.width)), Image.LANCZOS).crop((0, 0, W, H)))
SS = 4; brow = Image.new('L', (W * SS, H * SS), 0); dr = ImageDraw.Draw(brow)
for pts, lean in (([(434, 318), (412, 303), (388, 303), (364, 322)], -1), ([(466, 316), (496, 298), (530, 299), (566, 324)], 1)):
    for _ in range(330):
        t = rng.random() ** .85; q = t * 3; k = min(2, int(q)); f = q - k
        x = pts[k][0] * (1 - f) + pts[k + 1][0] * f; y = pts[k][1] * (1 - f) + pts[k + 1][1] * f + rng.normal(0, 3.1 * (1 - .75 * t))
        ln = rng.uniform(7, 14); up = rng.uniform(.2, .75) * (1 - t)
        dr.line([(x * SS, y * SS), ((x + lean * ln * .6) * SS, (y - ln * up * .7) * SS), ((x + lean * ln) * SS, (y - ln * up * .8 + 1) * SS)], fill=int(rng.uniform(120, 215)), width=int(rng.integers(3, 6)))
a = arr(brow.resize((W, H), Image.LANCZOS))[..., None]
to_img(clean * (1 - a) + np.array([.17, .085, .035]) * a).save(OUT / 'mona/secret.jpg', quality=86, optimize=True)

# --- memory levels: close-ups, in the order of LEVELS in src/v2/levels.ts (source, x, y, width in the original's pixels)
CUTS = [('moon', 'starry-night', 1180, 0, 400), ('fuji', 'great-wave', 780, 520, 430), ('pearl', 'pearl-earring', 640, 690, 400), ('parasol', 'grande-jatte', 640, 110, 300),
        ('lips', 'pearl-earring', 400, 690, 360), ('hands', 'creation-of-adam', 455, 170, 280), ('eye', 'pearl-earring', 400, 440, 340), ('claw', 'great-wave', 360, 110, 560),
        ('smile', 'mona-lisa', 350, 240, 300), ('face', 'pearl-earring', 330, 440, 560), ('flip', 'pearl-earring', 330, 440, 560), ('mona', 'mona-lisa', 270, 130, 480)]
strip = Image.new('RGB', (150 * len(CUTS), 178)); (OUT / 'memory').mkdir(exist_ok=True)
for i, (name, src, x, y, w) in enumerate(CUTS):
    im = Image.open(ROOT / f'public/art/{src}.jpg').convert('RGB').crop((x, y, x + w, y + round(w * H / W))).resize((W, H), Image.LANCZOS)
    if name == 'flip': im = im.rotate(180)
    im.save(OUT / f'memory/{name}.jpg', quality=80, optimize=True); strip.paste(im.resize((150, 178), Image.LANCZOS), (150 * i, 0))
strip.save(OUT / 'memory/levels.webp', quality=78)
