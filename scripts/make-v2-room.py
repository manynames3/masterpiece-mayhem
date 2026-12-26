"""Bakes the gallery around the v2 painting. All original, no source pictures.

wall.webp   red silk damask, a seamless tile
frame.webp  carved gilt frame with a clear middle, used as a CSS border-image
floor.webp  oak chevron floor seen in perspective
plate.webp  engraved brass nameplate, a CSS border-image like the frame

Run: python3 scripts/make-v2-room.py   (needs numpy and Pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'public/art/v2'
rng = np.random.default_rng(7)
to_img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
arr = lambda im: np.asarray(im, float) / 255


def blur(a, r):  # wraps round, so tiles stay seamless
    p = int(r * 3) + 1
    return arr(to_img(np.pad(a, p, mode='wrap')).filter(ImageFilter.GaussianBlur(r)))[p:-p, p:-p]


def ramp(t, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][c] / 255 for s in stops]) for c in range(3)], -1)


# ------------------------------------------------------------------ wall
def wall():
    TW, TH, SS = 360, 520, 3
    im = Image.new('L', (TW * SS, TH * SS), 0); dr = ImageDraw.Draw(im)

    def poly(pts, fill):  # drawn nine times so it wraps
        for ox in (-TW, 0, TW):
            for oy in (-TH, 0, TH):
                dr.polygon([((x + ox) * SS, (y + oy) * SS) for x, y in pts], fill=fill)

    def leaf(x, y, ang, ln, wd, bend=0., fill=255, tip=.8):
        """A curling leaf that grows from x, y; ang 0 points up; a higher tip makes a rounder end."""
        l, r, a, px, py, n = [], [], ang, x, y, 30
        for i in range(n + 1):
            t = i / n; w = wd * np.sin(np.pi * t ** tip) ** .8
            l.append((px + np.cos(a) * w, py + np.sin(a) * w)); r.append((px - np.cos(a) * w, py - np.sin(a) * w))
            px += np.sin(a) * ln / n; py -= np.cos(a) * ln / n; a += bend / n
        poly(l + r[::-1], fill)

    def oval(cx, cy, rx, ry, fill=255): poly([(cx + np.cos(t) * rx, cy + np.sin(t) * ry) for t in np.linspace(0, 6.283, 48)], fill)

    def motif(cx, cy):  # a pomegranate in a cup of curling leaves
        for s in (-1, 1):
            for x, y, ang, ln, wd, bend in ((10, 66, 1.45, 118, 15, -2.5), (8, 74, 1.9, 92, 12, -3.4), (6, 84, 2.5, 70, 10, -2.6)):
                leaf(cx + s * x, cy + y, s * ang, ln, wd, s * bend); leaf(cx + s * (x + 9), cy + y, s * ang, ln * .72, wd * .26, s * bend, 0)
            for x, ang, ln, wd in ((15, .62, 50, 9), (8, .30, 58, 9)): leaf(cx + s * x, cy - 44, s * ang, ln, wd, s * .9, tip=1.7)
        leaf(cx, cy - 42, 0, 62, 9, tip=1.7)
        oval(cx, cy + 4, 47, 59); oval(cx, cy + 4, 41, 53, 0); oval(cx, cy + 4, 36, 48)
        for j in range(-4, 5):  # seeds
            for i in range(-3, 4):
                x, y = (i + (j % 2) / 2) * 15, j * 11.5
                if (x / 31) ** 2 + (y / 43) ** 2 < 1: oval(cx + x, cy + 4 + y, 4.4, 5.6, 0)
        leaf(cx, cy + 66, np.pi, 58, 6)

    motif(TW / 2, TH * .25); motif(0, TH * .75)
    wave = lambda s, t: TW / 4 * (2 + s) + s * (TW / 4 - 14) * np.cos(2 * np.pi * (t - .25))
    for s in (-1, 1):  # the ribbons that weave round the fruit
        ts = np.linspace(0, 1, 160)
        for off, wd in ((-6, 1.2), (0, 3.4), (6, 1.2)):
            for a, b in zip(ts, ts[1:]): poly([(wave(s, a) + off - wd, a * TH), (wave(s, a) + off + wd, a * TH), (wave(s, b) + off + wd, b * TH + .6), (wave(s, b) + off - wd, b * TH + .6)], 255)
    m = blur(arr(im.resize((TW, TH), Image.LANCZOS)), .5)
    yy, xx = np.mgrid[0:TH, 0:TW]
    satin = .5 + .5 * np.sin(yy * np.pi)  # woven threads: across the flowers, down the ground
    thread = rng.random((TH, 1)) * .5 + rng.random((TH, TW)) * .5; warp = rng.random((1, TW)) * .5 + rng.random((TH, TW)) * .5
    edge = np.roll(m, 1, 0) - np.roll(m, -1, 0)
    v = .40 + .235 * m + .10 * (thread - .5) * m + .12 * (warp - .5) * (1 - m) - .10 * edge + .012 * satin
    to_img(ramp(v, [(0, (30, 3, 8)), (.38, (104, 18, 26)), (.66, (158, 38, 42)), (1, (226, 110, 92))])).save(OUT / 'wall.webp', quality=74, method=6)


# ------------------------------------------------------------------ frame
def frame():
    B, IW, IH, SS = 100, 800, 947, 2
    w, h = (IW + 2 * B) * SS, (IH + 2 * B) * SS
    y, x = np.mgrid[0:h, 0:w] / SS + .25
    dl, dr_, dt, db = x, w / SS - x, y, h / SS - y
    dx, dy = np.minimum(dl, dr_), np.minimum(dt, db)
    side = dx < dy; d = np.minimum(dx, dy) / B  # 0 outside edge, 1 sight edge
    s = np.where(side, y - h / SS / 2, x - w / SS / 2)  # along the moulding, from its middle
    half = np.where(side, h, w) / SS / 2
    bump = lambda c, r: np.sqrt(np.clip(1 - ((d - c) / r) ** 2, 0, 1))
    H = np.interp(d, [0, .02, .16, .2, .24, .46, .66, .70, .84, .88, 1], [0, .30, .34, .26, .60, .74, .42, .36, .30, .30, .04])
    H = H + .13 * bump(.09, .08)
    # carved leaves: a whole number to each side, all growing out from the middle
    n = np.round(half / 44); p = half / n; u = (np.abs(s) % p) / p; v = np.clip((d - .23) / .44, 0, 1); on = (d > .23) & (d < .67)
    mid = .5 + .20 * np.sin(v * np.pi) ; wide = .46 * np.sin(np.pi * np.clip(v * .94 + .06, 0, 1)) ** .6
    q = np.abs(u - mid) / np.maximum(wide, 1e-3); lobes = .5 + .5 * np.cos((v * 5.2 - q * 1.15) * 2 * np.pi)
    lf = np.clip(1 - q ** 2.4, 0, 1) ** .7 * (.62 + .38 * lobes); rib = np.exp(-(q / .10) ** 2)
    H += on * (.27 * lf + .09 * rib * (lf > .05) - .10 * (lf < .05))
    # two rows of beads
    for c, r, cnt, amp in ((.77, .055, 11.2, .22), (.185, .028, 6.1, .12)):
        k = np.round(half / cnt); pp = half / k; bu = ((np.abs(s) % pp) / pp - .5) * pp / (r * B)
        H += amp * np.sqrt(np.clip(1 - bu ** 2 - ((d - c) / r) ** 2, 0, 1))
    # a shell on each corner and a smaller one in the middle of each side
    def shell(cx, cy, R, ax, ay, ribs):
        nonlocal H
        X, Y = x - cx, y - cy; rr = np.hypot(X, Y) / R; th = np.arctan2(X * ay - Y * ax, X * ax + Y * ay)
        scal = 1 - .10 * (.5 - .5 * np.cos(th * ribs)); e = rr / scal; body = np.clip(1 - e ** 5, 0, 1) ** .5
        carved = .40 + .42 * body * (.60 + .40 * np.cos(th * ribs)) * (.35 + .65 * np.clip(rr * 1.5, 0, 1)) + .34 * np.exp(-(rr / .20) ** 2)
        H = np.where(e < 1, np.maximum(carved + .12, H * .5), H - .12 * np.exp(-((e - 1) / .10) ** 2) * (e < 1.4))
    Wd, Hd = w / SS, h / SS
    for cx, ax in ((B * .52, 1), (Wd - B * .52, -1)):
        for cy, ay in ((B * .52, 1), (Hd - B * .52, -1)): shell(cx, cy, B * .50, ax * .7071, ay * .7071, 12)
    for cx, cy, ax, ay in ((Wd / 2, B * .46, 0, 1), (Wd / 2, Hd - B * .46, 0, -1), (B * .46, Hd / 2, 1, 0), (Wd - B * .46, Hd / 2, -1, 0)): shell(cx, cy, B * .34, ax, ay, 10)
    H = arr(to_img(H / 1.6).filter(ImageFilter.GaussianBlur(1.1))) * 1.6
    H += (arr(to_img(rng.random((h // 5, w // 5))).resize((w, h), Image.BICUBIC)) - .5) * .018
    gy, gx = np.gradient(H * B * .62 * SS); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nx, ny = -gx * nz, -gy * nz
    L = np.array([-.34, -.72, .60]); L /= np.linalg.norm(L)
    dif = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv)
    spec = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1) ** 26
    pit = np.clip(arr(to_img(H / 1.6).filter(ImageFilter.GaussianBlur(9))) * 1.6 - H, 0, .3) / .3  # grime sits in the hollows
    wear = arr(to_img(rng.random((60, 52))).resize((w, h), Image.BICUBIC))
    t = np.clip(.10 + .66 * dif + .46 * spec - .42 * pit + .10 * (wear - .5), 0, 1)
    c = ramp(t, [(0, (26, 12, 4)), (.22, (84, 45, 12)), (.45, (158, 102, 30)), (.66, (214, 160, 62)), (.84, (246, 213, 128)), (1, (255, 246, 214))])
    c = c * (1 - .20 * (pit * (1 - spec))[..., None]) + np.array([.10, .015, .0]) * (np.clip(wear - .55, 0, 1) * (1 - dif))[..., None]
    c *= np.interp(d, [.90, 1], [1, .55])[..., None]
    a = ((d < 1) * 1.)[..., None]
    im = Image.fromarray((np.clip(np.concatenate([c, a], -1), 0, 1) * 255).astype('uint8'), 'RGBA').resize((w // SS, h // SS), Image.LANCZOS)
    im.save(OUT / 'frame.webp', quality=80, method=6)


# ------------------------------------------------------------------ floor
def floor():
    FW, FH, SS = 1800, 300, 3
    y, x = np.mgrid[0:FH * SS, 0:FW * SS].astype('float32') / SS
    z = 1 / (y / FH * .86 + .20)              # far away at the top
    X = (x - FW / 2) * z / 150; Z = z * 3.4
    col = np.floor(X); u = X - col; v = Z + np.where(col % 2 == 0, u, 1 - u) * .62; pw = .23
    pl = np.floor(v / pw); f = v / pw - pl
    rnd = lambda a, b, k: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453))[0]
    tone = rnd(col, pl, 1); hue = rnd(col, pl, 2)
    G = arr(to_img(rng.random((256, 256))).resize((1024, 1024), Image.BICUBIC))
    grain = G[(f * 150 + tone * 900).astype(int) % 1024, (u * 60 + hue * 900).astype(int) % 1024]
    fine = G[(f * 520 + hue * 900).astype(int) % 1024, (u * 42 + tone * 900).astype(int) % 1024]
    val = .40 + .26 * (tone - .5) + .20 * (grain - .5) + .16 * (fine - .5)
    gap = np.minimum(np.minimum(f, 1 - f) * pw * 1.4, np.minimum(u, 1 - u)) / z * 150 / z ** .15
    val *= np.clip(.42 + gap * .55, 0, 1)
    c = ramp(val, [(0, (22, 10, 5)), (.25, (78, 42, 20)), (.5, (142, 86, 42)), (.75, (194, 133, 72)), (1, (236, 188, 122))])
    c *= (1 + .07 * (hue - .5))[..., None] ** np.array([1, 0, -1])
    im = to_img(c).resize((FW, FH), Image.LANCZOS); c = arr(im)
    yy, xx = np.mgrid[0:FH, 0:FW]; ny, nx = yy / FH, (xx - FW / 2) / 330
    c = c * (1 - .34 * np.exp(-ny * 5))[..., None] + np.array([.40, .06, .07]) * (.30 * np.exp(-ny * 4.5))[..., None]  # polish mirrors the wall
    shine = np.exp(-nx ** 2 * 1.3 - ((ny - .30) / .36) ** 2); c += np.array([1, .80, .50]) * (.20 * shine * (.55 + .9 * c.mean(2)))[..., None]
    to_img(c).save(OUT / 'floor.webp', quality=76, method=6)


# ------------------------------------------------------------------ nameplate
def plate():
    w, h, SS, R = 560, 240, 3, 22
    y, x = np.mgrid[0:h * SS, 0:w * SS] / SS + .17
    ex, ey = np.minimum(x, w - x), np.minimum(y, h - y)
    d = np.minimum(np.minimum(ex, ey), np.hypot(ex, ey) - R)  # distance in from the edge, with a bite out of each corner
    H = 5 * np.clip(d / 6, 0, 1) ** .6
    for c, r, deep in ((13, 1.7, 2.2), (18.5, .9, 1.2)): H -= deep * np.clip(1 - np.abs(d - c) / r, 0, 1)  # two cut lines
    sx, sy = ex - 41, ey - 41; sr = np.hypot(sx, sy); head = sr < 9
    H = np.where(head, 5.5 + 3.4 * np.sqrt(np.clip(1 - (sr / 9.4) ** 2, 0, 1)), H - 2.6 * np.exp(-((sr - 10.2) / 1.1) ** 2))
    turn = np.where((x < w / 2) == (y < h / 2), .5, -.95)  # nobody lines up four screws
    H -= 3 * (head & (np.abs(sx * np.sin(turn) - sy * np.cos(turn)) < 1.4))
    H = arr(to_img(H / 10).filter(ImageFilter.GaussianBlur(1.6))) * 10
    gy, gx = np.gradient(H * SS); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); L = np.array([-.36, -.70, .62])
    dif = -gx * nz * L[0] - gy * nz * L[1] + nz * L[2]
    size = (w * SS, h * SS)
    brush = arr(to_img(rng.random((h * SS // 2, 9))).resize(size, Image.BICUBIC)) - .5
    cloud = arr(to_img(rng.random((6, 11))).resize(size, Image.BICUBIC)) - .5
    sheen = np.exp(-((x + y * .9 - w * .46) / 120) ** 2)
    t = .70 + .62 * (dif - L[2]) + .085 * brush + .10 * cloud + .10 * sheen - .20 * np.exp(-np.clip(d, 0, None) / 9) - .14 * np.exp(-np.clip(sr - 9, 0, None) / 5) * ~head
    c = ramp(t, [(0, (38, 20, 6)), (.3, (112, 71, 24)), (.52, (183, 133, 55)), (.7, (222, 180, 96)), (.86, (247, 219, 148)), (1, (255, 247, 218))])
    a = np.clip(d * SS + .5, 0, 1)[..., None]
    Image.fromarray((np.clip(np.concatenate([c, a], -1), 0, 1) * 255).astype('uint8'), 'RGBA').resize((w, h), Image.LANCZOS).save(OUT / 'plate.webp', quality=86, method=6)


wall(); frame(); floor(); plate()
for n in ('wall', 'frame', 'floor', 'plate'): print(n, (OUT / f'{n}.webp').stat().st_size // 1024, 'KB')
