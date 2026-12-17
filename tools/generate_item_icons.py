#!/usr/bin/env python3
"""
Hand-painted 32x32 32-bit JRPG item/equipment icons (37 items) for 《홍연의 성흔》.
Pure Python + NumPy. Writes assets/items/<itemId>.png, a contact sheet, and exposes
build_item_icons_dict() -> {itemId: data-uri}.
"""
import base64
import math
import os
import struct
import sys
import zlib
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT_DIR = os.path.join(ROOT, 'assets', 'items')
S = 32
YY, XX = np.mgrid[0:S, 0:S]
CX = XX + 0.5
CY = YY + 0.5
OUTLINE = (22, 11, 15)


def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def R(*hexes):
    return [hx(h) for h in hexes]


STEEL = R('#f4f9ff', '#c4d4ea', '#8a9ebb', '#586886', '#2c3550')
BRONZE = R('#ffd9a0', '#e0a25c', '#b87636', '#80491f', '#472510')
GOLD = R('#fff8b4', '#f6d458', '#d09e2a', '#966816', '#4a2e08')
SILVER = R('#ffffff', '#e2e9f2', '#b2bfd0', '#7a879e', '#3e475c')
WOOD = R('#e8b67c', '#be844c', '#8e5a2e', '#60381a', '#321b0c')
LEATHER = R('#dca472', '#ae7044', '#7e4a28', '#542d16', '#2a1409')
CRIM = R('#ff9aa0', '#e63c52', '#b81e36', '#7a1026', '#3d0716')
EMER = R('#b4ffc4', '#58d284', '#2ea45e', '#18703f', '#0a3a22')
SAPH = R('#c8f0ff', '#62c8ff', '#2f8ee6', '#1c56ae', '#102c6a')
PURP = R('#ecc0ff', '#b46cf0', '#7c3cbe', '#4c1f80', '#260c46')
IVORY = R('#ffffff', '#f6f1e4', '#d8cfba', '#a89e8c', '#524942')
IRON = R('#aab4c4', '#78839a', '#4e576c', '#323a4c', '#1a1f2c')
OBSID = R('#9a8cb8', '#6a5a88', '#463864', '#2a2044', '#120a22')
AMBER = R('#fff0a0', '#ffc43d', '#ff9a26', '#cc5a18', '#6a2408')
CYAN = R('#e0ffff', '#8af0ff', '#3ec4ec', '#2088b8', '#124a78')
INDIGO = R('#a2a4ff', '#7274e8', '#4c4ab6', '#2e2c80', '#16154a')
FOREST = R('#a8d88a', '#6ca858', '#4a8040', '#2e5430', '#18301c')
TEAL = R('#a0fff0', '#4ad8c0', '#22a890', '#146c64', '#0a3a40')
SKY = R('#e4f6ff', '#a4d6f8', '#64a6dc', '#3e72b0', '#223e74')
MAHOG = R('#d27a58', '#a04a34', '#74301f', '#4c1e14', '#2a0e0c')
PEARL = R('#ffffff', '#fff0f8', '#e8d0f0', '#c0a0d8', '#7a5a98')
LEAFG = R('#fff6a0', '#c8f070', '#74d060', '#3a9a48', '#1a5a30')
GLASS = (196, 226, 244)


def new_icon():
    return np.zeros((S, S, 4), dtype=np.uint8)


# ---------- masks ----------
def circle(cx, cy, r):
    return (CX - cx) ** 2 + (CY - cy) ** 2 <= r * r


def ellipse(cx, cy, rx, ry):
    return ((CX - cx) / rx) ** 2 + ((CY - cy) / ry) ** 2 <= 1.0


def rect(x, y, w, h):
    return (XX >= x) & (XX < x + w) & (YY >= y) & (YY < y + h)


def line(x0, y0, x1, y1, w=1.5):
    dx, dy = x1 - x0, y1 - y0
    L2 = dx * dx + dy * dy
    if L2 == 0:
        return circle(x0, y0, w / 2)
    t = np.clip(((CX - x0) * dx + (CY - y0) * dy) / L2, 0, 1)
    px = x0 + t * dx
    py = y0 + t * dy
    return (CX - px) ** 2 + (CY - py) ** 2 <= (w / 2) ** 2


def poly(pts):
    m = np.zeros((S, S), dtype=bool)
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        if y1 == y2:
            continue
        cond = ((y1 <= CY) & (CY < y2)) | ((y2 <= CY) & (CY < y1))
        xint = x1 + (CY - y1) * (x2 - x1) / (y2 - y1)
        m ^= cond & (CX < xint)
    return m


def sym(half, cx=16):
    right = [(cx + dx, y) for dx, y in half]
    left = [(cx - dx, y) for dx, y in reversed(half)]
    return right + left


def mirror(pts, cx=16):
    return [(2 * cx - x, y) for x, y in pts]


def bez(p0, p1, p2, w=2.0, n=28):
    m = np.zeros((S, S), dtype=bool)
    prev = p0
    for i in range(1, n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        m |= line(prev[0], prev[1], x, y, w)
        prev = (x, y)
    return m


def leaf_mask(base, tip, w):
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy)
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    left, right = [], []
    for i in range(0, 13):
        t = i / 12
        half = w * math.sin(math.pi * t ** 0.85) * 0.5
        cx_, cy_ = bx + dx * t, by + dy * t
        left.append((cx_ + nx * half, cy_ + ny * half))
        right.append((cx_ - nx * half, cy_ - ny * half))
    return poly(left + right[::-1])


def regpoly(cx, cy, r, n, rot=0.0):
    return poly([(cx + r * math.cos(rot + 2 * math.pi * i / n),
                  cy + r * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)])


def star_mask(cx, cy, ro, ri, n=5, rot=-math.pi / 2):
    pts = []
    for i in range(n * 2):
        r = ro if i % 2 == 0 else ri
        a = rot + math.pi * i / n
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return poly(pts)


# ---------- painting ----------
def shift(m, dx, dy):
    out = np.zeros_like(m)
    ys = slice(max(0, dy), S + min(0, dy))
    yd = slice(max(0, -dy), S + min(0, -dy))
    xs = slice(max(0, dx), S + min(0, dx))
    xd = slice(max(0, -dx), S + min(0, -dx))
    out[ys, xs] = m[yd, xd]
    return out


def dilate(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)


def put(img, mask, color, alpha=255):
    img[mask, 0] = color[0]
    img[mask, 1] = color[1]
    img[mask, 2] = color[2]
    img[mask, 3] = alpha


def paint(img, mask, ramp, light=(-1.0, -1.0), outline=True, bias=0.0):
    if not mask.any():
        return
    if outline:
        put(img, dilate(mask) & ~mask, OUTLINE)
    ys, xs = np.nonzero(mask)
    proj = xs * light[0] + ys * light[1]
    t = (proj - proj.min()) / (proj.max() - proj.min() + 1e-6)
    n = len(ramp)
    idx = np.round(t * (n - 1) * 0.92 + bias).astype(int)
    topn = shift(mask, 0, 1)[ys, xs]
    leftn = shift(mask, 1, 0)[ys, xs]
    botn = shift(mask, 0, -1)[ys, xs]
    rightn = shift(mask, -1, 0)[ys, xs]
    idx = idx - ((~topn) | (~leftn)).astype(int) + ((~botn) | (~rightn)).astype(int)
    idx = np.clip(idx, 0, n - 1)
    for i in range(n):
        sel = idx == i
        if sel.any():
            c = ramp[i]
            img[ys[sel], xs[sel], 0] = c[0]
            img[ys[sel], xs[sel], 1] = c[1]
            img[ys[sel], xs[sel], 2] = c[2]
            img[ys[sel], xs[sel], 3] = 255


def flat(img, mask, color, outline=True):
    if outline:
        put(img, dilate(mask) & ~mask, OUTLINE)
    put(img, mask, color)


def px(img, x, y, color):
    if 0 <= x < S and 0 <= y < S:
        img[y, x, :3] = color
        img[y, x, 3] = 255


def spark(img, x, y, color=(255, 255, 255), r=2):
    px(img, x, y, color)
    for k in range(1, r + 1):
        for dx, dy in ((k, 0), (-k, 0), (0, k), (0, -k)):
            if k == r:
                c = tuple(int(v * 0.6 + 40) for v in color)
            else:
                c = color
            px(img, x + dx, y + dy, c)


def glow(img, cx, cy, r, color, strength=0.6):
    d = np.sqrt((CX - cx) ** 2 + (CY - cy) ** 2)
    a = np.clip(1 - d / r, 0, 1) ** 1.8 * strength
    cur_a = img[:, :, 3].astype(np.float32) / 255.0
    for ch in range(3):
        img[:, :, ch] = np.where(
            a > 0,
            np.clip((img[:, :, ch] * cur_a * (1 - a) + color[ch] * a) / np.maximum(cur_a * (1 - a) + a, 1e-6), 0, 255),
            img[:, :, ch],
        ).astype(np.uint8)
    img[:, :, 3] = np.clip(np.maximum(img[:, :, 3], (a * 255)), 0, 255).astype(np.uint8)


def finish(img):
    solid = img[:, :, 3] > 200
    sh = shift(solid, 1, 1) & ~(img[:, :, 3] > 0)
    img[sh, 0] = 0
    img[sh, 1] = 0
    img[sh, 2] = 0
    img[sh, 3] = 72
    return img


# ---------- icon painters ----------
def blade_sword(img, rb, rg, rgrip, glow_col=None, tip_col=None):
    H = (7.5, 24.5)
    d = (0.7071, -0.7071)
    n = (0.7071, 0.7071)

    def P(a, b):
        return (H[0] + d[0] * a + n[0] * b, H[1] + d[1] * a + n[1] * b)

    L = 27.5
    if glow_col:
        glow(img, 17, 14, 17, glow_col, 0.55)
    # pommel & grip
    paint(img, circle(*P(-1.5, 0), 2.2), rg)
    paint(img, line(*P(-0.5, 0), *P(4.0, 0), 2.6), rgrip)
    # blade
    bl = poly([P(5.5, -2.7), P(L - 8, -2.3), P(L - 2.5, -0.9), P(L, 0), P(L - 2.5, 0.9), P(L - 8, 2.3), P(5.5, 2.7)])
    flat(img, bl, rb[2])
    top = poly([P(5.5, -2.7), P(L - 8, -2.3), P(L - 2.5, -0.9), P(L, 0), P(5.5, 0)])
    bot = poly([P(5.5, 2.7), P(L - 8, 2.3), P(L - 2.5, 0.9), P(L, 0), P(5.5, 0)])
    put(img, top & bl, rb[1])
    put(img, bot & bl, rb[3])
    put(img, line(*P(6.5, 0), *P(L - 3, 0), 1.0) & bl, rb[0])
    if tip_col:
        put(img, line(*P(L - 3, 0), *P(L, 0), 1.2) & bl, tip_col)
    # guard
    paint(img, line(*P(4.5, -5.8), *P(4.5, 5.8), 2.6), rg)
    for b in (-5.8, 5.8):
        paint(img, circle(*P(4.5, b), 1.5), rg)


def e_bronze_sword(img):
    blade_sword(img, BRONZE, GOLD[:1] + BRONZE[1:], LEATHER)


def e_steel_sword(img):
    blade_sword(img, STEEL, SILVER, SAPH[2:] + SAPH[:2] if False else R('#6a86c8', '#4a64a8', '#324a86', '#22346a', '#121c40'))


def e_crimson_sword(img):
    blade_sword(img, CRIM, GOLD, R('#5a1822', '#44101a', '#34090f', '#220509', '#140205'),
                glow_col=(255, 70, 90), tip_col=(255, 220, 190))
    spark(img, 26, 4, (255, 240, 200), 2)
    spark(img, 12, 8, (255, 140, 120), 1)
    spark(img, 25, 15, (255, 190, 150), 1)


def staff_shaft(img, ramp, a=(6.5, 28.0), b=(20.5, 11.5), w=2.6):
    paint(img, line(a[0], a[1], b[0], b[1], w), ramp)
    paint(img, circle(a[0], a[1], 1.6), ramp)


def e_oak_staff(img):
    staff_shaft(img, WOOD)
    # knotted wood cradle
    paint(img, ellipse(22, 8, 4.8, 4.8), WOOD)
    paint(img, line(18, 12, 20, 6, 2.0), WOOD)
    paint(img, line(25, 11, 25, 4, 2.0), WOOD)
    paint(img, circle(22.5, 8, 3.0), AMBER)
    px(img, 21, 6, (255, 255, 235))
    px(img, 22, 6, (255, 255, 235))
    glow(img, 22, 8, 8, (255, 190, 80), 0.35)
    px(img, 21, 6, (255, 255, 235))


def e_silver_staff(img):
    staff_shaft(img, SILVER)
    ring = circle(22, 8, 5.4) & ~circle(22, 8, 3.2)
    paint(img, ring, SILVER)
    glow(img, 22, 8, 9, (90, 220, 255), 0.5)
    paint(img, circle(22, 8, 3.0), CYAN, outline=False)
    px(img, 21, 7, (255, 255, 255))
    paint(img, poly([(17, 16), (14, 12), (19, 14)]), SILVER)
    paint(img, poly([(25, 15), (27, 20), (22, 17)]), SILVER)
    px(img, 21, 7, (255, 255, 255))


def e_saint_staff(img):
    staff_shaft(img, GOLD, w=2.8)
    glow(img, 21, 9, 12, (255, 240, 160), 0.55)
    paint(img, poly([(18, 9), (9, 3), (11, 9), (8, 12), (17, 13)]), IVORY)
    paint(img, poly([(24, 9), (31, 3), (30, 9), (31, 12), (25, 13)]), IVORY)
    ring = circle(21, 8, 5.6) & ~circle(21, 8, 3.8)
    paint(img, ring, GOLD)
    paint(img, circle(21, 8, 3.3), PEARL, outline=False)
    spark(img, 21, 8, (255, 255, 255), 1)
    paint(img, poly([(21, 1), (23, 3), (21, 5), (19, 3)]), GOLD)


def bow_core(img, ramp, tips, string_col=(245, 240, 225)):
    paint(img, bez((22, 3), (2, 16), (22, 29), 3.0), ramp)
    for (x, y) in ((22, 3), (22, 29)):
        paint(img, circle(x, y, 1.9), tips)
    for y0, y1 in ((3.2, 15.8), (15.8, 28.8)):
        pass
    sm = line(22, 3, 14, 16, 1.0) | line(14, 16, 22, 29, 1.0)
    put(img, sm, string_col)


def arrow(img, tip_ramp, shaft=WOOD, fletch=CRIM, x0=14, x1=29, y=16):
    paint(img, line(x0, y, x1 - 1, y, 1.4), shaft)
    paint(img, poly([(x1 - 3, y - 2.6), (x1 + 2, y), (x1 - 3, y + 2.6)]), tip_ramp)
    paint(img, poly([(x0 - 1, y), (x0 + 3, y - 3), (x0 + 5, y - 3), (x0 + 3, y)]), fletch)
    paint(img, poly([(x0 - 1, y), (x0 + 3, y + 3), (x0 + 5, y + 3), (x0 + 3, y)]), fletch)


def e_hunter_bow(img):
    bow_core(img, WOOD, BRONZE)
    arrow(img, STEEL)
    for yy in (9, 23):
        px(img, 10 + (0 if yy < 16 else 0), yy, WOOD[3])


def e_composite_bow(img):
    bow_core(img, STEEL, SILVER)
    # horn bands
    for (bx, by) in ((9.4, 10.5), (6.8, 16), (9.4, 21.5)):
        flat(img, circle(bx, by, 1.5), R('#f0e2b8')[0], outline=False)
    arrow(img, SILVER, shaft=IVORY, fletch=SAPH)


def e_sylph_bow(img):
    glow(img, 14, 16, 17, (120, 255, 170), 0.5)
    wing_l = poly([(20, 2), (26, 0), (30, 3), (27, 3), (28, 6), (24, 5)])
    wing_r = poly([(20, 30), (26, 32), (30, 29), (27, 29), (28, 26), (24, 27)])
    paint(img, wing_l, IVORY)
    paint(img, wing_r, IVORY)
    bow_core(img, EMER, GOLD, string_col=(200, 255, 220))
    paint(img, line(14, 16, 29, 16, 1.6), LEAFG, outline=False)
    paint(img, poly([(26, 13.5), (31, 16), (26, 18.5)]), GOLD)
    spark(img, 12, 16, (255, 255, 255), 1)
    paint(img, circle(7.2, 16, 1.7), CYAN)


def tome_base(img, cover, trim, pages=IVORY):
    paint(img, rect(8, 7, 18, 22), pages)
    for yy in (27, 28):
        put(img, rect(10, yy, 15, 1), pages[3])
    put(img, rect(25, 9, 1, 18), pages[3])
    paint(img, rect(5, 3, 19, 23), cover)
    flat(img, rect(5, 3, 4, 23), cover[3], outline=False)
    put(img, rect(9, 3, 1, 23), cover[4])
    for (x, y) in ((5, 3), (21, 3), (5, 23), (21, 23)):
        flat(img, rect(x, y, 3, 3), trim[1], outline=False)
        px(img, x, y, trim[0])


def e_apprentice_tome(img):
    tome_base(img, SAPH[2:] + [SAPH[4]] if False else R('#5c86d0', '#3e66b0', '#2c4c90', '#1e3670', '#10214a'), BRONZE)
    paint(img, circle(16, 14, 4.2), BRONZE)
    put(img, rect(15, 10, 2, 8), BRONZE[0])
    put(img, rect(12, 13, 8, 2), BRONZE[0])
    put(img, rect(11, 20, 10, 1), BRONZE[1])


def e_sage_tome(img):
    tome_base(img, PURP, GOLD)
    glow(img, 15, 14, 10, (220, 180, 255), 0.3)
    paint(img, star_mask(15, 14, 5.6, 2.4, 8), GOLD)
    paint(img, circle(15, 14, 1.8), AMBER)
    paint(img, rect(21, 11, 4, 6), GOLD)
    px(img, 22, 14, OUTLINE)
    put(img, rect(11, 22, 8, 1), GOLD[1])


def e_astral_tome(img):
    tome_base(img, OBSID, GOLD)
    glow(img, 15, 14, 12, (255, 60, 90), 0.5)
    paint(img, regpoly(15, 14, 5.2, 4, math.pi / 4), CRIM)
    put(img, rect(14, 6, 2, 3), GOLD[1])
    put(img, rect(14, 19, 2, 3), GOLD[1])
    put(img, rect(7, 13, 3, 2), GOLD[1])
    put(img, rect(20, 13, 3, 2), GOLD[1])
    spark(img, 14, 13, (255, 220, 220), 1)
    paint(img, rect(21, 11, 4, 6), GOLD)
    px(img, 22, 14, CRIM[1])


# ----- armor -----
def tunic(img, ramp, hem=26):
    half = [(0, 8), (3, 5), (8, 4), (11, 5), (15, 8), (14, 12), (10, 13), (10, 19), (11, hem), (0, hem + 1)]
    m = poly(sym(half))
    paint(img, m, ramp)
    return m


def e_leather_mail(img):
    tunic(img, LEATHER)
    paint(img, rect(7, 19, 18, 3), LEATHER[3:] + [LEATHER[4]] if False else R('#6a4020', '#52301a', '#3c2210', '#2a160a', '#180c05'))
    paint(img, rect(14, 18, 4, 5), GOLD)
    put(img, rect(15, 20, 2, 1), OUTLINE)
    put(img, rect(16, 9, 1, 9), LEATHER[3])
    for y in (12, 15):
        for x in (11, 20):
            px(img, x, y, GOLD[1])
    px(img, 12, 7, LEATHER[0])


def e_iron_brigandine(img):
    m = tunic(img, IRON)
    cloth = poly(sym([(0, 22), (10, 22), (11, 27), (0, 28)]))
    paint(img, cloth & ~poly(sym([(0, 8), (3, 5), (8, 4), (11, 5), (15, 8), (14, 12), (10, 13), (10, 19), (11, 21), (0, 21)])), CRIM)
    for y in range(11, 21, 3):
        for x in range(9, 24, 3):
            if m[y, x]:
                px(img, x, y, IRON[0])
    put(img, rect(16, 9, 1, 12), IRON[4])
    paint(img, poly([(2, 8), (7, 5), (9, 11), (5, 13)]), CRIM)
    paint(img, poly([(30, 8), (25, 5), (23, 11), (27, 13)]), CRIM)
    paint(img, rect(7, 19, 18, 2), LEATHER)


def e_knight_plate(img):
    tunic(img, STEEL, hem=25)
    paint(img, circle(6.5, 9, 4.4), STEEL)
    paint(img, circle(25.5, 9, 4.4), STEEL)
    put(img, rect(4, 9, 5, 1), GOLD[1])
    put(img, rect(23, 9, 5, 1), GOLD[1])
    put(img, rect(16, 9, 1, 15), STEEL[4])
    paint(img, poly([(7, 14), (16, 12), (25, 14), (23, 18), (16, 16), (9, 18)]), STEEL)
    put(img, rect(10, 24, 12, 1), GOLD[1])
    paint(img, poly([(13, 6), (16, 9), (19, 6), (19, 7), (16, 10), (13, 7)]), GOLD, outline=False)
    paint(img, circle(16, 20, 2.0), CRIM)


def robe_body(img, ramp, sleeve):
    body = poly(sym([(0, 7), (3, 5), (7, 5), (9, 8), (10, 16), (13, 28), (0, 28)]))
    sl_r = poly([(21, 7), (25, 9), (28, 20), (24, 21), (22, 13)])
    sl_l = poly(mirror([(21, 7), (25, 9), (28, 20), (24, 21), (22, 13)]))
    paint(img, body, ramp)
    paint(img, sl_r, sleeve)
    paint(img, sl_l, sleeve)
    return body


def e_acolyte_robe(img):
    robe_body(img, IVORY, SKY)
    paint(img, poly([(14, 5), (18, 5), (19, 28), (13, 28)]), GOLD)
    for y in (12, 17, 22):
        put(img, rect(15, y, 2, 1), GOLD[3])
    put(img, rect(14, 27, 4, 1), GOLD[3])


def e_mage_coat(img):
    robe_body(img, INDIGO, INDIGO)
    paint(img, poly([(10, 3), (22, 3), (23, 8), (16, 11), (9, 8)]), R('#38368f', '#2a287a', '#1e1c60', '#141245', '#0a092a'))
    put(img, rect(8, 27, 16, 1), SILVER[1])
    put(img, rect(16, 11, 1, 16), INDIGO[4])
    for y in (14, 18, 22):
        spark(img, 16, y, SILVER[0], 0)
    px(img, 10, 22, SILVER[1])
    px(img, 22, 22, SILVER[1])


def e_saint_robe(img):
    glow(img, 16, 16, 16, (255, 240, 170), 0.35)
    robe_body(img, IVORY, IVORY)
    for (a, b, c, d) in ((9, 8, 11, 28), (23, 8, 21, 28)):
        pass
    put(img, rect(8, 27, 17, 1), GOLD[1])
    put(img, rect(5, 19, 5, 1), GOLD[1])
    put(img, rect(23, 19, 5, 1), GOLD[1])
    paint(img, poly([(13, 5), (19, 5), (16, 12)]), GOLD)
    paint(img, circle(16, 9, 1.9), CRIM)
    put(img, rect(15, 13, 2, 14), GOLD[2])
    put(img, rect(10, 8, 1, 10), GOLD[2])
    put(img, rect(21, 8, 1, 10), GOLD[2])


def e_ranger_vest(img):
    inner = poly(sym([(0, 8), (3, 5), (8, 4), (11, 5), (15, 8), (14, 12), (10, 13), (10, 19), (11, 25), (0, 26)]))
    paint(img, inner, LEATHER)
    vest_r = poly([(18, 6), (24, 4), (27, 9), (25, 13), (23, 25), (18, 26)])
    paint(img, vest_r, FOREST)
    paint(img, poly(mirror([(18, 6), (24, 4), (27, 9), (25, 13), (23, 25), (18, 26)])), FOREST)
    paint(img, line(9, 6, 24, 24, 2.2), LEATHER[2:] + [LEATHER[4]] if False else R('#7a4a28', '#603818', '#482a12', '#321c0a', '#1c0f05'))
    paint(img, rect(15, 14, 3, 3), GOLD)
    paint(img, poly([(11, 4), (21, 4), (20, 8), (16, 10), (12, 8)]), R('#e8d6a8', '#c8b080', '#a08858', '#78623c', '#4a3a22'))


def e_sylph_cloak(img):
    glow(img, 16, 17, 15, (120, 255, 200), 0.3)
    cloak = poly([(16, 3), (21, 4), (24, 9), (28, 20), (26, 29), (22, 26), (18, 30), (14, 26), (10, 30), (6, 28), (4, 20), (8, 9), (11, 4)])
    paint(img, cloak, TEAL)
    paint(img, poly([(16, 6), (19, 10), (16, 14), (13, 10)]), TEAL[3:] + [TEAL[4]] if False else R('#146c64', '#0e5654', '#0a4046', '#062c34', '#031820'))
    paint(img, poly([(16, 2), (21, 4), (18, 8), (16, 7), (14, 8), (11, 4)]), TEAL)
    for (x0, y0, x1, y1) in ((10, 14, 14, 24), (22, 14, 18, 24), (16, 15, 16, 25)):
        put(img, line(x0, y0, x1, y1, 1.0) & cloak, TEAL[0])
    paint(img, leaf_mask((16, 14), (16, 7.5), 5), GOLD)
    paint(img, circle(16, 12, 1.4), AMBER)


# ----- accessories -----
def e_spirit_ring(img):
    glow(img, 16, 12, 12, (120, 255, 230), 0.45)
    band = ellipse(16, 20, 10.5, 8.5) & ~ellipse(16, 20, 6.7, 5.0)
    paint(img, band, GOLD)
    for (x, y) in ((12, 9), (20, 9), (16, 7)):
        paint(img, circle(x, y, 1.4), GOLD)
    paint(img, poly([(16, 4), (21, 9), (16, 14), (11, 9)]), TEAL)
    put(img, rect(15, 6, 2, 2), (255, 255, 255))
    spark(img, 20, 6, (230, 255, 255), 1)


def e_gale_boots(img):
    for pts in ([(8, 13), (0, 8), (3, 14)], [(8, 17), (0, 14), (3, 20)], [(8, 21), (1, 20), (3, 25)]):
        paint(img, poly(pts), IVORY)
    boot = poly([(9, 4), (19, 4), (19, 16), (26, 19), (29, 23), (29, 27), (8, 27)])
    paint(img, boot, LEATHER)
    paint(img, rect(8, 25, 22, 3), R('#4a4e66', '#383c52', '#2a2c3e', '#1c1e2c', '#0e0e18'))
    paint(img, rect(9, 3, 11, 4), SILVER)
    put(img, rect(10, 12, 9, 1), SILVER[2])
    put(img, rect(10, 17, 9, 1), SILVER[2])
    px(img, 12, 8, LEATHER[0])
    spark(img, 3, 5, (255, 255, 255), 1)


def e_power_crest(img):
    glow(img, 16, 15, 14, (255, 90, 90), 0.4)
    paint(img, poly(sym([(0, 3), (9, 5), (11, 9), (10, 17), (6, 24), (0, 29)])), GOLD)
    paint(img, poly(sym([(0, 7), (7, 9), (8, 12), (7, 17), (4, 22), (0, 25)])), CRIM)
    paint(img, regpoly(16, 15, 4.6, 4, 0), GOLD)
    paint(img, circle(16, 15, 2.0), AMBER)
    put(img, rect(15, 8, 2, 3), GOLD[0])
    put(img, rect(15, 19, 2, 3), GOLD[0])


def e_crimson_pendant(img):
    glow(img, 16, 22, 12, (255, 60, 90), 0.5)
    chain = line(5, 2, 14, 15, 1.6) | line(27, 2, 18, 15, 1.6)
    flat(img, chain, GOLD[2], outline=True)
    for t in range(0, 6):
        x = 5 + (14 - 5) * t / 5
        y = 2 + (15 - 2) * t / 5
        px(img, int(x), int(y), GOLD[0])
        x = 27 + (18 - 27) * t / 5
        px(img, int(x), int(y), GOLD[0])
    bezel = circle(16, 22.5, 6.6) | poly([(16, 12), (9.5, 21), (22.5, 21)])
    paint(img, bezel, GOLD)
    gem = circle(16, 22.5, 5.0) | poly([(16, 14), (11, 21), (21, 21)])
    paint(img, gem, CRIM, outline=False)
    put(img, rect(13, 19, 2, 3), (255, 235, 235))
    spark(img, 20, 26, (255, 200, 210), 1)


def e_guard_talisman(img):
    ring = ellipse(16, 4.5, 3.2, 3.2) & ~ellipse(16, 4.5, 1.8, 1.8)
    paint(img, ring, GOLD)
    paint(img, regpoly(16, 18, 12.2, 8, math.pi / 8), GOLD)
    paint(img, regpoly(16, 18, 9.4, 8, math.pi / 8), SAPH, outline=True)
    glow(img, 16, 18, 8, (140, 220, 255), 0.4)
    paint(img, line(16, 12, 16, 24, 2.2), GOLD, outline=False)
    paint(img, line(11, 16, 21, 16, 2.2), GOLD, outline=False)
    paint(img, circle(16, 16, 1.8), CYAN, outline=False)


def e_lucky_coin(img):
    glow(img, 16, 16, 16, (255, 235, 120), 0.35)
    paint(img, circle(16, 16, 12.3), GOLD)
    flat(img, circle(16, 16, 9.4), GOLD[1])
    paint(img, circle(16, 16, 8.6), GOLD, outline=False, bias=-0.5)
    paint(img, star_mask(16, 16.5, 6.4, 2.8, 5), GOLD[3:] + [GOLD[4]] if False else R('#fff2a0', '#f9dc60', '#e0b030', '#b07c18', '#6a4408'))
    spark(img, 9, 8, (255, 255, 255), 2)


def e_misc_placeholder(img):
    pass


# ----- consumables -----
def cork(img, x, y, w=6, h=4):
    paint(img, rect(x, y, w, h), WOOD)


def i_herb_small(img):
    paint(img, leaf_mask((16, 24), (7, 8), 7), EMER)
    paint(img, leaf_mask((16, 24), (25, 8), 7), EMER)
    paint(img, leaf_mask((16, 25), (16, 3), 8), EMER)
    for (tx, ty) in ((7, 8), (25, 8), (16, 3)):
        put(img, line(16, 24, tx, ty, 1.0) & leaf_mask((16, 24), (tx, ty), 7 if tx != 16 else 8), EMER[0])
    paint(img, rect(13, 23, 6, 4), LEATHER)
    put(img, rect(13, 25, 6, 1), LEATHER[4])
    px(img, 11, 10, (255, 255, 255))


def flask_round(img, liquid, glow_col=None, body=(16, 20, 8.6), neck=(13, 8, 6, 7), level=17.0):
    cx, cy, r = body
    if glow_col:
        glow(img, cx, cy, 13, glow_col, 0.35)
    glass = circle(cx, cy, r) | rect(*neck)
    flat(img, glass, GLASS)
    liq = (circle(cx, cy, r - 1.4)) & (CY >= level)
    paint(img, liq, liquid, outline=False, light=(-0.4, -1.0))
    put(img, rect(cx - 5.5, cy - 3, 2, 6) & glass & (CY < level + 8), (255, 255, 255)) if False else None
    put(img, line(cx - 5, cy - 1, cx - 5, cy + 4, 1.2) & glass, (255, 255, 255))
    put(img, line(neck[0] + 1, neck[1] + 1, neck[0] + 1, neck[1] + 5, 1.0) & glass, (255, 255, 255))


def i_herb_medium(img):
    flask_round(img, EMER, (120, 255, 160))
    cork(img, 12, 4, 8, 5)
    spark(img, 20, 17, (230, 255, 240), 1)


def i_herb_high(img):
    flask_round(img, R('#e6ffb0', '#9af070', '#4ccc70', '#24985a', '#0e5c38'), (200, 255, 130),
                body=(16, 19.5, 9.6), neck=(13, 8, 6, 6), level=15.5)
    paint(img, rect(11.5, 8, 9, 2), GOLD)
    paint(img, rect(13, 3, 6, 5), GOLD)
    paint(img, poly([(13, 4), (7, 2), (9, 7), (13, 7)]), IVORY)
    paint(img, poly([(19, 4), (25, 2), (23, 7), (19, 7)]), IVORY)
    spark(img, 22, 14, (255, 255, 200), 2)
    spark(img, 10, 22, (255, 255, 220), 1)


def i_ether_small(img):
    glass = circle(16, 21, 7.4) | poly([(14, 8), (18, 8), (18, 12), (22.5, 18), (9.5, 18), (14, 12)])
    glow(img, 16, 20, 12, (90, 200, 255), 0.4)
    flat(img, glass, GLASS)
    liq = circle(16, 21, 6.0) & (CY >= 16)
    paint(img, liq, SAPH, outline=False, light=(-0.4, -1))
    put(img, line(11.5, 19, 11.5, 24, 1.2) & glass, (255, 255, 255))
    paint(img, rect(13, 5, 6, 4), GOLD)
    spark(img, 20, 20, (230, 250, 255), 1)


def i_ether_high(img):
    glow(img, 16, 19, 15, (150, 130, 255), 0.45)
    body = poly([(10, 12), (22, 12), (26, 18), (24, 26), (8, 26), (6, 18)])
    flat(img, body, GLASS)
    liq = body & (CY >= 15)
    paint(img, liq, R('#e0d0ff', '#9a8cff', '#6258e8', '#3a30b0', '#1c1470'), outline=False, light=(-0.4, -1.0))
    for (x0, y0, x1, y1) in ((10, 12, 8, 26), (22, 12, 24, 26), (16, 12, 16, 26)):
        put(img, line(x0, y0, x1, y1, 0.9) & body, (225, 220, 255))
    put(img, line(10, 16, 8, 21, 1.2) & body, (255, 255, 255))
    paint(img, rect(12, 8, 8, 4), GOLD)
    paint(img, rect(13, 6, 6, 3), GOLD)
    paint(img, poly([(16, 0), (19, 3), (16, 6), (13, 3)]), SAPH)
    spark(img, 22, 17, (255, 255, 255), 1)


def i_revive_leaf(img):
    glow(img, 17, 15, 16, (255, 240, 120), 0.55)
    lm = leaf_mask((8, 27), (26, 5), 12)
    paint(img, lm, LEAFG)
    put(img, line(8, 27, 25, 6, 1.0) & lm, LEAFG[0])
    for t in (0.3, 0.5, 0.7):
        bx = 8 + 18 * t
        by = 27 - 22 * t
        put(img, line(bx, by, bx + 4, by + 1, 0.9) & lm, LEAFG[1])
        put(img, line(bx, by, bx - 2, by - 4, 0.9) & lm, LEAFG[1])
    paint(img, line(5, 29, 9, 25, 1.8), LEATHER)
    spark(img, 9, 8, (255, 255, 200), 2)
    spark(img, 27, 20, (255, 255, 255), 1)
    spark(img, 22, 4, (255, 255, 180), 1)


def i_panacea(img):
    glow(img, 16, 18, 13, (255, 220, 250), 0.35)
    vial = rect(10, 9, 12, 16) | ellipse(16, 24.5, 6, 4.2) | rect(13, 5, 6, 5)
    flat(img, vial, GLASS)
    liq = (rect(11, 12, 10, 13) | ellipse(16, 24.5, 5, 3.4)) & vial
    paint(img, liq, PEARL, outline=False, light=(-0.6, -1))
    paint(img, rect(10, 15, 12, 7), IVORY)
    put(img, rect(15, 16, 2, 5), CRIM[2])
    put(img, rect(13, 18, 6, 2), CRIM[2])
    put(img, line(11.5, 10, 11.5, 14, 1.0), (255, 255, 255))
    paint(img, circle(16, 4, 3.0), GOLD)
    spark(img, 24, 12, (255, 255, 255), 1)


def i_fire_bomb(img):
    glow(img, 15, 20, 13, (255, 90, 40), 0.35)
    paint(img, circle(15, 20, 9.5), IRON)
    paint(img, rect(11.5, 9, 7, 3), IRON[2:] + [IRON[4]] if False else R('#5a647a', '#46506a', '#343c52', '#222838', '#10141e'))
    put(img, line(9, 23, 14, 17, 1.2) & circle(15, 20, 9), (255, 90, 40))
    put(img, line(14, 17, 18, 22, 1.2) & circle(15, 20, 9), (255, 160, 50))
    put(img, line(18, 22, 22, 17, 1.2) & circle(15, 20, 9), (255, 90, 40))
    put(img, line(10, 14, 12, 12, 1.5), IRON[0])
    paint(img, bez((17, 9), (20, 3), (25, 6), 1.8), R('#e8d4a0', '#c8aa78', '#a08458', '#78603c', '#483822'))
    glow(img, 26, 6, 6, (255, 200, 60), 0.7)
    spark(img, 26, 5, (255, 250, 200), 2)
    px(img, 24, 8, (255, 140, 40))


# ----- key items -----
def k_moon_herb(img):
    glow(img, 16, 12, 15, (190, 210, 255), 0.55)
    paint(img, line(16, 29, 16, 14, 1.8), EMER)
    paint(img, leaf_mask((16, 24), (6, 17), 6), R('#d0ffe4', '#86e8b8', '#46b890', '#2a806e', '#14463e'))
    paint(img, leaf_mask((16, 22), (26, 15), 6), R('#d0ffe4', '#86e8b8', '#46b890', '#2a806e', '#14463e'))
    pet = R('#ffffff', '#e8f0ff', '#bcd0f8', '#8aa4e0', '#5470b8')
    for ang in range(0, 360, 60):
        a = math.radians(ang - 90)
        paint(img, ellipse(16 + math.cos(a) * 4.8, 10 + math.sin(a) * 4.8, 2.9, 2.9), pet)
    paint(img, circle(16, 10, 2.6), CYAN)
    px(img, 15, 9, (255, 255, 255))
    spark(img, 6, 6, (255, 255, 255), 2)
    spark(img, 27, 9, (220, 235, 255), 1)
    spark(img, 25, 24, (220, 235, 255), 1)


def k_lockbox(img):
    paint(img, rect(4, 13, 24, 15), MAHOG)
    paint(img, poly([(4, 14), (5, 10), (8, 7), (24, 7), (27, 10), (28, 14)]), MAHOG, bias=-0.3)
    for x in (7, 22):
        paint(img, rect(x, 7, 3, 21), GOLD)
    put(img, rect(4, 13, 24, 1), OUTLINE)
    paint(img, rect(13, 12, 6, 8), GOLD)
    put(img, rect(15, 14, 2, 2), OUTLINE)
    put(img, rect(15, 16, 2, 2), OUTLINE)
    for (x, y) in ((5, 15), (26, 15), (5, 26), (26, 26)):
        px(img, x, y, GOLD[0])
    spark(img, 9, 9, (255, 255, 220), 1)


def k_sylph_crest(img):
    glow(img, 16, 16, 15, (120, 255, 180), 0.5)
    paint(img, poly([(9, 14), (1, 6), (2, 13), (0, 18), (8, 19)]), IVORY)
    paint(img, poly(mirror([(9, 14), (1, 6), (2, 13), (0, 18), (8, 19)])), IVORY)
    paint(img, circle(16, 17, 8.8), GOLD)
    flat(img, circle(16, 17, 6.2), EMER[3])
    paint(img, leaf_mask((16, 21.5), (16, 11.5), 6.2), EMER, outline=False)
    put(img, rect(15, 12, 1, 9), EMER[0])
    paint(img, circle(16, 6.4, 2.0), CYAN)
    spark(img, 22, 11, (255, 255, 255), 1)


PAINTERS = {
    'it_herb_small': i_herb_small,
    'it_herb_medium': i_herb_medium,
    'it_herb_high': i_herb_high,
    'it_ether_small': i_ether_small,
    'it_ether_high': i_ether_high,
    'it_revive_leaf': i_revive_leaf,
    'it_panacea': i_panacea,
    'it_fire_bomb': i_fire_bomb,
    'eq_bronze_sword': e_bronze_sword,
    'eq_steel_sword': e_steel_sword,
    'eq_crimson_sword': e_crimson_sword,
    'eq_oak_staff': e_oak_staff,
    'eq_silver_staff': e_silver_staff,
    'eq_saint_staff': e_saint_staff,
    'eq_hunter_bow': e_hunter_bow,
    'eq_composite_bow': e_composite_bow,
    'eq_sylph_bow': e_sylph_bow,
    'eq_apprentice_tome': e_apprentice_tome,
    'eq_sage_tome': e_sage_tome,
    'eq_astral_tome': e_astral_tome,
    'eq_leather_mail': e_leather_mail,
    'eq_iron_brigandine': e_iron_brigandine,
    'eq_knight_plate': e_knight_plate,
    'eq_acolyte_robe': e_acolyte_robe,
    'eq_mage_coat': e_mage_coat,
    'eq_saint_robe': e_saint_robe,
    'eq_ranger_vest': e_ranger_vest,
    'eq_sylph_cloak': e_sylph_cloak,
    'eq_spirit_ring': e_spirit_ring,
    'eq_gale_boots': e_gale_boots,
    'eq_power_crest': e_power_crest,
    'eq_crimson_pendant': e_crimson_pendant,
    'eq_guard_talisman': e_guard_talisman,
    'eq_lucky_coin': e_lucky_coin,
    'key_moon_herb': k_moon_herb,
    'key_merchant_lockbox': k_lockbox,
    'key_sylph_crest': k_sylph_crest,
}


def paint_icon(item_id):
    img = new_icon()
    PAINTERS[item_id](img)
    return finish(img)


def write_png(path, arr):
    h, w, _ = arr.shape
    raw = b''.join(b'\x00' + arr[y].tobytes() for y in range(h))

    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(png)
    return png


def build_item_icons_dict():
    out = {}
    for item_id in PAINTERS:
        arr = paint_icon(item_id)
        png = write_png(os.path.join(OUT_DIR, f'{item_id}.png'), arr)
        out[item_id] = 'data:image/png;base64,' + base64.b64encode(png).decode('ascii')
    return out


def write_contact_sheet(path, scale=4, cols=8):
    ids = list(PAINTERS.keys())
    rows = (len(ids) + cols - 1) // cols
    cell = S * scale + 8
    sheet = np.zeros((rows * cell, cols * cell, 4), dtype=np.uint8)
    sheet[:, :, :3] = (34, 24, 20)
    sheet[:, :, 3] = 255
    for i, item_id in enumerate(ids):
        arr = paint_icon(item_id)
        big = np.repeat(np.repeat(arr, scale, axis=0), scale, axis=1)
        r, c = divmod(i, cols)
        y0, x0 = r * cell + 4, c * cell + 4
        region = sheet[y0:y0 + S * scale, x0:x0 + S * scale]
        a = big[:, :, 3:4].astype(np.float32) / 255.0
        region[:, :, :3] = (big[:, :, :3] * a + region[:, :, :3] * (1 - a)).astype(np.uint8)
    write_png(path, sheet)


if __name__ == '__main__':
    d = build_item_icons_dict()
    print(f'[item-icons] painted {len(d)} icons -> {OUT_DIR}')
    if len(sys.argv) > 1:
        write_contact_sheet(sys.argv[1])
        print('[item-icons] contact sheet ->', sys.argv[1])
