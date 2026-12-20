#!/usr/bin/env python3
"""
v9 장비·재료·소모품 아이콘 (32x32).

generate_item_icons.py 의 붓(물감·윤곽선·명암 규칙)을 그대로 빌려 새 그림만 그린다.
기존 아이콘 37개는 읽지도 고치지도 않는다.

    python tools/generate_equipment_icons.py [contact_sheet.png]

assets/items/<id>.png 를 쓰고, dist/assets.bundle.js 의 itemIcons 에 새 항목만 더한다.
묶음을 통째로 다시 굽는 generate_pixel_assets.py 도 이 그림들을 함께 담는다.
"""
import base64
import json
import math
import os
import sys

import generate_item_icons as base
from generate_item_icons import (
    AMBER, BRONZE, CRIM, CYAN, EMER, FOREST, GOLD, INDIGO, IRON, IVORY, LEAFG, LEATHER, MAHOG, OBSID, OUTLINE,
    PEARL, PURP, R, ROOT, SAPH, SILVER, SKY, STEEL, TEAL, WOOD,
    arrow, bez, bow_core, circle, cork, ellipse, finish, flat, flask_round, glow, leaf_mask, line, mirror, new_icon,
    paint, poly, put, px, rect, regpoly, robe_body, shift, spark, staff_shaft, star_mask, sym, tome_base, tunic, write_png,
)

BONE = R('#fffbe8', '#ece2c0', '#c8b98e', '#93835c', '#4e4430')
ROSE = R('#ffe0ec', '#ff9cc0', '#e0608f', '#a03460', '#541432')
MAGMA = R('#fff2a0', '#ffb03a', '#f0601c', '#a82a10', '#4a0e08')
MOON = R('#ffffff', '#dcecff', '#a4c4f4', '#6686cc', '#2e3f7e')
STONE = R('#d8d0c4', '#a89e90', '#7c7468', '#544e46', '#2a2622')
MOSS = R('#d4f0a0', '#9cc860', '#6c9a40', '#44682c', '#223a18')
NIGHT = R('#b8a8ff', '#6c5cc8', '#40348c', '#261e5a', '#100c2c')
JELLY = R('#f4ffff', '#a8ecff', '#5cc4f0', '#3088c4', '#164a7c')
PUDD = R('#fff8d8', '#ffe08c', '#f4b84c', '#b87428', '#5c3410')
GRIP = R('#7a5238', '#5c3a26', '#442818', '#2e190e', '#180c06')
DARKGRIP = R('#4a3a58', '#362a44', '#261c32', '#181022', '#0c0814')
WHITE = (255, 255, 255)


# ---------------------------------------------------------------------------
# 무기
# ---------------------------------------------------------------------------

def frame(hx=7.5, hy=24.5):
    d, n = (0.7071, -0.7071), (0.7071, 0.7071)
    return lambda a, b=0.0: (hx + d[0] * a + n[0] * b, hy + d[1] * a + n[1] * b)


def blade(img, prof, ramp, grip, guard, *, glow_col=None, guard_w=5.4, gem=None, guard_style='bar', curve=0.0, start=5.5, pommel=2.2, edge=None):
    """prof: [(손잡이에서의 거리, 위쪽 폭, 아래쪽 폭)...]. curve>0 이면 칼등 쪽으로 휜다."""
    P = frame()
    L = prof[-1][0]
    bend = lambda a: -curve * ((a - start) / (L - start)) ** 2 if a > start else 0
    if glow_col:
        glow(img, 17, 14, 17, glow_col, 0.55)
    paint(img, circle(*P(-1.5), pommel), guard)
    paint(img, line(*P(-0.5), *P(4.0), 2.6), grip)
    up = [P(a, -u + bend(a)) for a, u, _ in prof]
    dn = [P(a, w + bend(a)) for a, _, w in prof]
    mid = [P(a, bend(a)) for a, _, _ in prof]
    full = poly(up + dn[::-1])
    flat(img, full, ramp[2])
    put(img, poly(up + mid[::-1]) & full, ramp[1])
    put(img, poly(dn + mid[::-1]) & full, ramp[3])
    for (x0, y0), (x1, y1) in zip(mid, mid[1:]):
        put(img, line(x0, y0, x1, y1, 1.0) & full, ramp[0])
    if edge is not None:
        for (x0, y0), (x1, y1) in zip(up, up[1:]):
            put(img, line(x0, y0, x1, y1, 1.2) & full, edge)
    if guard_style == 'bar':
        paint(img, line(*P(4.5, -guard_w), *P(4.5, guard_w), 2.6), guard)
        for b in (-guard_w, guard_w):
            paint(img, circle(*P(4.5, b), 1.4), guard)
    elif guard_style == 'disc':
        paint(img, line(*P(4.6, -3.4), *P(4.6, 3.4), 3.2), guard)
    elif guard_style == 'wing':
        paint(img, poly([P(3, 0), P(5, -3), P(9.5, -8), P(8, -3), P(6.5, 0), P(8, 3), P(9.5, 8), P(5, 3)]), guard)
    elif guard_style == 'claw':
        paint(img, poly([P(3, -1), P(4, -6.5), P(7.5, -6.5), P(6, -2), P(6, 2), P(7.5, 6.5), P(4, 6.5), P(3, 1)]), guard)
    if gem:
        paint(img, circle(*P(4.8), 2.0), gem)
        px(img, int(P(4.8)[0]) - 1, int(P(4.8)[1]) - 1, WHITE)
    return P


def sword(prof, ramp, grip, guard, extra=None, **kw):
    def draw(img):
        P = blade(img, prof, ramp, grip, guard, **kw)
        if extra:
            extra(img, P)
    return draw


FALCHION = [(5.5, 1.6, 1.8), (12, 2.0, 2.4), (19, 3.6, 2.8), (23, 3.2, 1.6), (26, 0.2, 0.4)]
KATANA = [(5.5, 1.4, 1.2), (16, 1.5, 1.3), (25, 1.2, 1.2), (29, 0.1, 0.1)]
GREAT = [(5.5, 3.0, 3.0), (9, 4.4, 4.4), (22, 4.4, 4.4), (25, 3.0, 3.0), (28.5, 0.2, 0.2)]
LONG = [(5.5, 2.8, 2.8), (20, 2.4, 2.4), (25, 1.2, 1.2), (28, 0.1, 0.1)]
FLAMB = [(5.5, 2.4, 2.4), (9, 3.4, 1.6), (12, 1.8, 3.2), (15, 3.2, 1.8), (18, 1.8, 3.0), (21, 2.6, 1.4), (24, 1.0, 1.6), (27.5, 0.1, 0.1)]
SAINT = [(6, 2.2, 2.2), (9, 3.6, 3.6), (12, 2.4, 2.4), (22, 2.6, 2.6), (25.5, 1.4, 1.4), (29.5, 0.1, 0.1)]


def ember_marks(img, P):
    for a, b in ((11, -0.5), (15, 0.6), (19, -0.4)):
        x, y = P(a, b)
        px(img, int(x), int(y), (255, 250, 200))
    spark(img, 25, 12, (255, 180, 90), 1)
    spark(img, 14, 6, (255, 140, 70), 1)


def dagger(prof, ramp, grip, guard, **kw):
    def draw(img):
        extra = kw.pop('extra', None) if 'extra' in kw else None
        P = blade(img, prof, ramp, grip, guard, guard_w=kw.get('guard_w', 3.6), **{k: v for k, v in kw.items() if k != 'guard_w'})
        if extra:
            kw['extra'] = extra
            extra(img, P)
    return draw


DIRK = [(5.5, 2.0, 2.0), (12, 2.2, 2.2), (17, 1.2, 1.2), (20.5, 0.1, 0.1)]
FANG = [(5.5, 1.6, 2.6), (11, 2.2, 2.6), (17, 1.6, 1.2), (22, 0.1, 0.1)]
STILETTO = [(5.5, 1.5, 1.5), (14, 1.2, 1.2), (24, 0.1, 0.1)]


def twin(img):
    # 교차한 두 자루
    for flip in (True, False):
        tmp = new_icon()
        blade(tmp, [(5.5, 1.8, 2.0), (12, 2.0, 2.0), (17, 1.2, 1.0), (21.5, 0.1, 0.1)], STEEL if flip else SILVER, GRIP if flip else R('#5a6a98', '#42507c', '#2e3a60', '#1e2744', '#10162a'), BRONZE, guard_w=3.4)
        if flip:
            tmp = tmp[:, ::-1]
        m = tmp[:, :, 3] > 0
        img[m] = tmp[m]


def shaft(img, ramp, w=2.2, a=(4.5, 28.5), b=(24.0, 9.0)):
    paint(img, line(a[0], a[1], b[0], b[1], w), ramp)


def spear(head, sh=WOOD, trim=GOLD, glow_col=None, tassel=None):
    def draw(img):
        if glow_col:
            glow(img, 22, 10, 14, glow_col, 0.55)
        shaft(img, sh)
        P = frame(4.5, 27.5)
        if tassel:
            x, y = P(19.5)
            paint(img, poly([(x - 1, y), (x - 4.5, y + 1), (x - 3, y + 4), (x - 1, y + 7), (x + 1.5, y + 3)]), tassel)
        head(img, P)
        paint(img, line(*P(20.5, -2.0), *P(20.5, 2.0), 2.6), trim)
    return draw


def h_leaf(ramp, w=3.2, l=32.5):
    def d(img, P):
        m = poly([P(21, 0), P(24, -w), P(l, 0), P(24, w)])
        paint(img, m, ramp)
        put(img, line(*P(22.5), *P(l - 2), 1.0) & m, ramp[0])
    return d


def h_boar(ramp):
    def d(img, P):
        paint(img, poly([P(21, 0), P(22, -6.5), P(24, -6.5), P(23.5, 0), P(24, 6.5), P(22, 6.5)]), ramp)
        h_leaf(ramp, 3.0, 32)(img, P)
    return d


def h_glaive(ramp):
    def d(img, P):
        m = poly([P(20, 1.6), P(21, -2.2), P(26, -5.0), P(32, -4.0), P(35, 1.2), P(29, 1.8)])
        paint(img, m, ramp)
        put(img, line(*P(22, -1.4), *P(32, -2.6), 1.0) & m, ramp[0])
    return d


def h_lance(ramp, trim):
    def d(img, P):
        m = poly([P(14, -4.6), P(34, 0), P(14, 4.6)])
        paint(img, m, ramp)
        for a in (18, 22, 26):
            w = 4.6 * (34 - a) / 20
            put(img, line(*P(a, -w), *P(a + 1.6, w), 1.0) & m, trim[1])
        paint(img, line(*P(13.5, -5.4), *P(13.5, 5.4), 2.8), trim)
    return d


def h_trident(ramp):
    def d(img, P):
        for b in (-4.6, 4.6):
            paint(img, poly([P(21, 0), P(23, b * 0.9), P(32, b), P(25, b * 0.3)]), ramp)
        h_leaf(ramp, 2.0, 35)(img, P)
    return d


def h_sun(img, P):
    cx, cy = P(24)
    for i in range(8):
        a = i * math.pi / 4
        paint(img, poly([(cx + math.cos(a) * 3, cy + math.sin(a) * 3), (cx + math.cos(a + 0.28) * 4.6, cy + math.sin(a + 0.28) * 4.6), (cx + math.cos(a) * 7.8, cy + math.sin(a) * 7.8), (cx + math.cos(a - 0.28) * 4.6, cy + math.sin(a - 0.28) * 4.6)]), GOLD)
    h_leaf(SILVER, 2.8, 36)(img, P)
    paint(img, circle(cx, cy, 2.6), AMBER)
    px(img, int(cx) - 1, int(cy) - 1, WHITE)


def hammer(head, sh=WOOD, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 20, 11, 15, glow_col, 0.6)
        paint(img, line(5.5, 27.5, 20, 12, 2.6), sh)
        paint(img, circle(5.5, 27.5, 1.8), IRON)
        head(img)
    return draw


def hm_block(ramp, band, half=8.4, depth=4.8, spikes=False, rune=None):
    def d(img):
        P = frame(20.2, 11.4)
        m = poly([P(-depth, -half), P(depth, -half), P(depth, half), P(-depth, half)])
        if spikes:
            for b in (-half, half):
                s = 1 if b > 0 else -1
                paint(img, poly([P(-3, b), P(0, b + 5 * s), P(3, b)]), ramp)
        paint(img, m, ramp)
        for b in (-half + 2.2, half - 2.2):
            put(img, line(*P(-depth, b), *P(depth, b), 1.6) & m, band[1])
            put(img, line(*P(-depth, b + 0.9), *P(depth, b + 0.9), 1.0) & m, band[3])
        if rune:
            paint(img, regpoly(20.2, 11.4, 3.0, 4, 0), rune)
            px(img, 19, 10, WHITE)
    return d


def hm_ball(ramp):
    def d(img):
        for i in range(8):
            a = i * math.pi / 4 + 0.2
            paint(img, poly([(20 + math.cos(a + 0.35) * 6, 11 + math.sin(a + 0.35) * 6), (20 + math.cos(a) * 10.4, 11 + math.sin(a) * 10.4), (20 + math.cos(a - 0.35) * 6, 11 + math.sin(a - 0.35) * 6)]), STEEL)
        paint(img, circle(20, 11, 7), ramp)
        paint(img, ellipse(17.5, 8.5, 2, 1.4), ramp[:2] + ramp[:3], outline=False)
    return d


def hm_fist(img):
    paint(img, poly([(12, 6), (17, 2), (27, 3), (30, 9), (29, 17), (22, 20), (14, 17), (11, 12)]), STONE)
    for x0, y0, x1, y1 in ((17, 3, 16, 10), (21, 3, 20, 10), (25, 4, 24, 10)):
        put(img, line(x0, y0, x1, y1, 1.0), STONE[4])
    paint(img, poly([(12, 11), (24, 11), (25, 15), (14, 16)]), STONE)
    for x, y in ((18, 18), (26, 13), (14, 8)):
        px(img, x, y, AMBER[1])
    paint(img, circle(20, 13.4, 1.7), AMBER)


def hm_mountain(img):
    paint(img, poly([(8, 15), (14, 4), (17, 8), (22, 1), (26, 8), (31, 13), (26, 20), (14, 20)]), STONE)
    paint(img, poly([(14, 4), (17, 8), (14, 9), (12, 8)]), IVORY, outline=False)
    paint(img, poly([(22, 1), (25, 7), (22, 8), (19, 6)]), IVORY, outline=False)
    glow(img, 20, 14, 7, (255, 90, 60), 0.6)
    paint(img, poly([(20, 10), (24, 14), (20, 19), (16, 14)]), CRIM)
    px(img, 19, 12, WHITE)


def staff(head, sh=WOOD, w=2.6, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 21, 9, 13, glow_col, 0.55)
        staff_shaft(img, sh, w=w)
        head(img)
    return draw


def orb(img, x, y, r, ramp):
    paint(img, circle(x, y, r), ramp)
    px(img, int(x - r * 0.4), int(y - r * 0.5), WHITE)
    px(img, int(x - r * 0.4) + 1, int(y - r * 0.5), WHITE)


def st_willow(img):
    paint(img, bez((19, 13), (20, 2), (28, 6), 2.4), WOOD)
    for a, b in (((24, 4), (30, 9)), ((27, 6), (29, 14)), ((22, 4), (17, 8))):
        paint(img, leaf_mask(a, b, 4), LEAFG)


def st_pilgrim(img):
    ring = circle(22, 8, 5.6) & ~circle(22, 8, 3.4)
    paint(img, ring, BRONZE)
    for x, y in ((17, 12), (27, 12), (22, 14.5)):
        paint(img, circle(x, y, 1.7), GOLD)
    orb(img, 22, 8, 2.2, IVORY)


def st_frostbell(img):
    paint(img, bez((20, 12), (20, 1), (28, 5), 2.2), SILVER)
    paint(img, poly([(25, 6), (30, 6), (31.5, 14), (23.5, 14)]), JELLY)
    paint(img, circle(27.5, 15.4, 1.5), SILVER)
    paint(img, regpoly(15, 5, 3.2, 6), SKY)
    spark(img, 15, 5, WHITE, 2)


def st_rose(img):
    for x, y in ((14, 18), (11, 23), (17, 14)):
        paint(img, poly([(x, y), (x - 4, y - 2), (x - 1, y - 3)]), MOSS)
    paint(img, leaf_mask((19, 13), (30, 15), 5), MOSS)
    for dx, dy, r in ((-4, 1, 3.2), (4, 1, 3.2), (0, -4, 3.4), (-2.5, -2, 3.0), (2.5, -2, 3.0)):
        paint(img, circle(21 + dx, 8 + dy, r), CRIM)
    paint(img, circle(21, 8, 3.0), CRIM)
    put(img, bez((19, 8), (21, 5), (23, 8), 1.0), CRIM[4])
    px(img, 20, 6, CRIM[0])


def st_worldtree(img):
    paint(img, bez((20, 12), (14, 8), (16, 3), 2.0), WOOD)
    paint(img, bez((20, 12), (27, 10), (28, 4), 2.0), WOOD)
    for a, b in (((16, 5), (10, 3)), ((16, 4), (19, 0)), ((28, 6), (31, 1)), ((27, 8), (31, 12)), ((15, 8), (9, 10))):
        paint(img, leaf_mask(a, b, 4.4), LEAFG)
    orb(img, 22, 7.5, 3.4, EMER)


def st_verdict(img):
    paint(img, rect(20, 1, 3, 15), GOLD)
    paint(img, rect(15, 5, 13, 3), GOLD)
    orb(img, 21.5, 6.5, 2.8, AMBER)
    for x, y in ((15, 6), (28, 6), (21, 1)):
        paint(img, circle(x, y, 1.6), IVORY)


def st_dawn(img):
    for i in range(9):
        a = math.pi + i * math.pi / 8
        paint(img, poly([(21 + math.cos(a - 0.15) * 5, 10 + math.sin(a - 0.15) * 5), (21 + math.cos(a) * (10 if i % 2 == 0 else 7.6), 10 + math.sin(a) * (10 if i % 2 == 0 else 7.6)), (21 + math.cos(a + 0.15) * 5, 10 + math.sin(a + 0.15) * 5)]), GOLD)
    paint(img, ellipse(21, 10, 8.4, 2.4), IVORY)
    orb(img, 21, 9.5, 4.2, ROSE)
    spark(img, 21, 9, WHITE, 1)


def bow(ramp, tips, *, tip_ramp=STEEL, fletch=CRIM, sh=WOOD, string=(245, 240, 225), glow_col=None, extra=None, with_arrow=True):
    def draw(img):
        if glow_col:
            glow(img, 14, 16, 17, glow_col, 0.5)
        bow_core(img, ramp, tips, string_col=string)
        if with_arrow:
            arrow(img, tip_ramp, shaft=sh, fletch=fletch)
        if extra:
            extra(img)
    return draw


def bx_short(img):
    for y in (12, 20):
        flat(img, circle(8.4, y, 1.4), GRIP[1], outline=False)


def bx_viper(img):
    for y in (8, 12, 20, 24):
        px(img, 12 if y in (8, 24) else 9, y, (255, 240, 120))
    paint(img, poly([(20, 1), (27, 1), (29, 4), (24, 6), (20, 5)]), EMER)
    px(img, 25, 3, (255, 60, 60))
    put(img, line(29, 4, 31, 5, 1.0), CRIM[1])


def bx_storm(img):
    paint(img, poly([(14, 15), (21, 12), (20, 15), (29, 13), (20, 20), (21, 17)]), AMBER)
    spark(img, 28, 13, WHITE, 2)


def bx_watch(img):
    for y in (9, 23):
        paint(img, rect(7, y - 1, 5, 2), GOLD)
    paint(img, circle(7.4, 16, 2.4), SAPH)
    px(img, 6, 15, WHITE)


def bx_harpy(img):
    for (a, b) in (((21, 4), (30, 1)), ((20, 6), (29, 8)), ((21, 28), (30, 31)), ((20, 26), (29, 24))):
        paint(img, leaf_mask(a, b, 4), SKY)
    paint(img, circle(7.4, 16, 2.0), ROSE)


def bx_tree(img):
    for (a, b) in (((10, 9), (5, 5)), ((8, 13), (2, 11)), ((8, 20), (2, 23)), ((11, 24), (6, 28)), ((22, 3), (28, 2))):
        paint(img, leaf_mask(a, b, 4), LEAFG)


def bx_star(img):
    paint(img, star_mask(27, 16, 5, 2.2, 5, 0), GOLD)
    spark(img, 27, 16, WHITE, 1)
    for x, y in ((19, 9), (24, 6), (20, 24), (12, 3)):
        spark(img, x, y, (200, 220, 255), 1)


def tome(cover, trim, emblem, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 15, 15, 17, glow_col, 0.45)
        tome_base(img, cover, trim)
        emblem(img)
    return draw


def em_flame(img):
    paint(img, poly([(16, 6), (20, 11), (20, 16), (17, 20), (13, 20), (11, 16), (12, 12), (14, 13)]), MAGMA)
    paint(img, poly([(16, 12), (18, 16), (16, 19), (14, 16)]), AMBER, outline=False)


def em_ice(img):
    for a in range(3):
        an = a * math.pi / 3 + math.pi / 2
        paint(img, line(16 - math.cos(an) * 6, 14 - math.sin(an) * 6, 16 + math.cos(an) * 6, 14 + math.sin(an) * 6, 1.8), SKY, outline=False)
    orb(img, 16, 14, 2.0, JELLY)


def em_bolt(img):
    paint(img, poly([(18, 5), (11, 15), (15, 15), (13, 22), (21, 12), (17, 12), (20, 5)]), AMBER)


def em_notes(img):
    put(img, rect(11, 8, 10, 1), IVORY[0])
    for y, w in ((11, 8), (13, 9), (15, 6), (17, 9)):
        put(img, rect(11, y, w, 1), (70, 60, 50))
    paint(img, line(24, 6, 14, 22, 1.8), SKY)
    paint(img, leaf_mask((20, 12), (27, 1), 5), IVORY)


def em_eye(img):
    paint(img, ellipse(15.5, 14, 6, 3.6), IVORY)
    paint(img, circle(15.5, 14, 2.8), CRIM)
    put(img, rect(15, 12, 1, 4), OUTLINE)
    for x in (12, 15, 18):
        put(img, line(x, 18, x - 1, 21, 1.0), CRIM[1])


def em_moon(img):
    paint(img, circle(15.5, 13, 5.2) & ~circle(17.8, 11.6, 4.4), MOON)
    put(img, bez((10, 20), (13, 18), (16, 20), 1.0) | bez((16, 20), (19, 22), (22, 20), 1.0), SKY[1])
    spark(img, 19, 11, WHITE, 1)


def em_origin(img):
    glow(img, 15.5, 14, 11, (255, 240, 180), 0.5)
    paint(img, star_mask(15.5, 14, 7, 2.6, 4), GOLD)
    paint(img, star_mask(15.5, 14, 4.8, 2.0, 4, -math.pi / 4), IVORY)
    orb(img, 15.5, 14, 1.8, ROSE)


def lute(body, neck, hole=OUTLINE, glow_col=None, deco=None):
    def draw(img):
        if glow_col:
            glow(img, 14, 18, 16, glow_col, 0.5)
        paint(img, line(15, 16, 26, 5, 3.0), neck)
        paint(img, poly([(24, 3), (27, 1), (31, 5), (29, 8)]), neck)
        for x, y in ((24, 2), (30, 8)):
            paint(img, circle(x, y, 1.2), GOLD)
        paint(img, ellipse(11.5, 20.5, 8.6, 8.2), body)
        paint(img, circle(13, 18.5, 2.8), [hole] * 5, outline=False)
        for o in (-1, 1):
            put(img, line(8 + o, 24 + o, 26 + o * 0.6, 6 + o * 0.6, 1.0), (245, 238, 215))
        paint(img, line(5.5, 22.5, 9.5, 26.5, 1.8), neck)
        if deco:
            deco(img)
    return draw


def harp(fr, strings=(245, 240, 220), glow_col=None, deco=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 16, 17, glow_col, 0.5)
        for i in range(6):
            x = 10 + i * 2.6
            put(img, line(x, 8 + i * 0.6, x + 0.6, 27 - i * 2.4, 1.0), strings)
        paint(img, bez((8, 28), (4, 14), (9, 4), 3.0), fr)
        paint(img, bez((9, 4), (17, 10), (25, 5), 3.0), fr)
        paint(img, bez((25, 6), (24, 20), (8, 28), 2.8), fr)
        paint(img, circle(9, 4, 2.2), fr)
        paint(img, circle(25.5, 5.5, 1.9), fr)
        if deco:
            deco(img)
    return draw


def hp_swallow(img):
    paint(img, poly([(24, 4), (31, 0), (28, 5), (31, 9), (25, 7)]), INDIGO)


def hp_river(img):
    put(img, bez((6, 22), (10, 19), (14, 22), 1.2) | bez((14, 22), (18, 25), (21, 20), 1.2), SKY[0])
    orb(img, 9, 4, 2.2, SAPH)


def hp_siren(img):
    paint(img, poly([(6, 2), (9, -1), (12, 2), (11, 6), (7, 6)]), PEARL)
    paint(img, circle(17, 8, 1.8), MOON)
    for x, y in ((28, 12), (27, 18), (3, 20)):
        spark(img, x, y, (210, 230, 255), 1)


def hp_endless(img):
    for x, y in ((27, 14), (29, 20), (22, 27)):
        paint(img, circle(x, y, 1.7), GOLD)
        put(img, line(x + 1, y, x + 1, y - 5, 1.0), GOLD[1])
    orb(img, 9, 4, 2.4, CRIM)
    paint(img, leaf_mask((24, 5), (31, 0), 4), IVORY)


def lu_victory(img):
    paint(img, poly([(19, 14), (26, 17), (24, 20), (27, 23), (18, 20)]), CRIM)
    paint(img, star_mask(8, 25, 3, 1.3, 5), GOLD)


def bell(body, ribbon, deco=None, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 18, 16, glow_col, 0.5)
        ring = circle(16, 5, 3.4) & ~circle(16, 5, 1.7)
        paint(img, ring, GOLD)
        paint(img, circle(16, 27, 2.6), GOLD)
        paint(img, poly(sym([(0, 8), (4, 9), (7, 13), (8, 20), (11, 25), (0, 26)])), body)
        paint(img, poly(sym([(0, 22), (10, 22.4), (11.4, 25.4), (0, 26)])), GOLD)
        paint(img, ellipse(12, 14, 1.6, 3.6), body[:1] * 5, outline=False)
        if ribbon:
            paint(img, poly([(16, 9), (9, 5), (8, 11)]), ribbon)
            paint(img, poly([(16, 9), (23, 5), (24, 11)]), ribbon)
            paint(img, circle(16, 9, 1.8), ribbon)
        if deco:
            deco(img)
    return draw


def be_honey(img):
    paint(img, poly([(9, 20), (12, 24), (14, 20), (17, 25), (20, 20), (23, 23), (23, 18), (9, 18)]), AMBER, outline=False)


def be_bolt(img):
    paint(img, poly([(18, 11), (13, 18), (16, 18), (14, 23), (20, 16), (17, 16), (19, 11)]), AMBER)


def be_crown(img):
    paint(img, poly([(9, 8), (9, 1), (13, 5), (16, 0), (19, 5), (23, 1), (23, 8)]), GOLD)
    paint(img, circle(16, 6, 1.3), CRIM)


def be_rainbow(img):
    for i, c in enumerate(((255, 110, 110), (255, 190, 90), (250, 240, 120), (130, 230, 140), (120, 190, 255), (190, 140, 255))):
        put(img, rect(8, 11 + i * 2, 17, 2) & poly(sym([(0, 8), (4, 9), (7, 13), (8, 20), (8.6, 22), (0, 22)])), c)
    paint(img, ellipse(12, 14, 1.3, 3.4), [WHITE] * 5, outline=False)
    spark(img, 25, 6, WHITE, 2)


# ---------------------------------------------------------------------------
# 머리
# ---------------------------------------------------------------------------

def helm(ramp, trim, *, horns=None, plume=None, visor=False, deco=None, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 16, 16, glow_col, 0.4)
        if plume:
            paint(img, bez((16, 5), (27, -1), (29, 13), 4.6), plume)
        if horns:
            for s in (-1, 1):
                paint(img, poly([(16 + s * 8, 12), (16 + s * 14, 8), (16 + s * 13, 1), (16 + s * 17, 9), (16 + s * 9, 17)]), horns)
        paint(img, poly(sym([(0, 4), (6, 5), (10, 10), (10.6, 18), (9.4, 27), (4, 28), (3.4, 20), (0, 20)])), ramp)
        paint(img, rect(15, 4, 2, 14), trim)
        paint(img, poly(sym([(0, 13), (10.6, 13), (10.6, 16), (0, 16.4)])), trim)
        if visor:
            paint(img, poly(sym([(0, 16), (9, 16), (7, 25), (0, 28)])), ramp)
            for y in (19, 22):
                put(img, rect(10, y, 12, 1), OUTLINE)
        else:
            put(img, poly(sym([(0, 17), (6.5, 17), (5, 21), (0, 20)])) & ~rect(15, 4, 2, 20), OUTLINE)
        if deco:
            deco(img)
    return draw


def hd_cap(img):
    paint(img, poly(sym([(0, 6), (6, 7), (10, 12), (11, 20), (0, 20)])), IRON)
    paint(img, ellipse(16, 20.5, 13.6, 3.4), IRON)
    put(img, rect(5, 19, 22, 1), IRON[0])
    paint(img, circle(16, 6, 1.8), BRONZE)
    for x in (8, 12, 20, 24):
        px(img, x, 21, BRONZE[0])


def hood(ramp, inner=DARKGRIP, trim=None, deco=None):
    def draw(img):
        paint(img, poly([(16, 2), (23, 5), (27, 14), (28, 27), (21, 30), (11, 30), (4, 27), (5, 14), (9, 5)]), ramp)
        paint(img, poly(sym([(0, 9), (5, 11), (7, 18), (5, 26), (0, 28)])), inner)
        if trim:
            m = poly(sym([(0, 8), (6, 10), (8.4, 18), (6, 27), (0, 29)])) & ~poly(sym([(0, 9.6), (4.8, 11.4), (6.8, 18), (4.8, 25.6), (0, 27.4)]))
            put(img, m, trim[1])
        if deco:
            deco(img)
    return draw


def hd_wolf(img):
    for s in (-1, 1):
        paint(img, poly([(16 + s * 5, 7), (16 + s * 9, 0), (16 + s * 12, 10)]), MOON)
        px(img, 16 + s * 4 - (1 if s > 0 else 0), 7, (120, 220, 255))
    paint(img, poly([(13, 8), (19, 8), (16, 12)]), IRON)


def hd_feather(img):
    paint(img, ellipse(15, 21, 13.6, 4.4), FOREST)
    paint(img, poly([(7, 20), (9, 10), (15, 7), (22, 9), (24, 20)]), FOREST)
    paint(img, poly([(7, 17), (24, 17), (24, 20), (7, 20)]), LEATHER)
    paint(img, leaf_mask((21, 17), (30, 2), 6.4), CRIM)
    put(img, line(21, 17, 29, 4, 1.0), CRIM[0])


def hd_mask(img):
    paint(img, poly([(3, 11), (10, 8), (16, 10), (22, 8), (29, 11), (28, 18), (21, 22), (16, 19), (11, 22), (4, 18)]), NIGHT)
    for s in (-1, 1):
        paint(img, ellipse(16 + s * 6, 14.6, 3.2, 2.0), [OUTLINE] * 5, outline=False)
        px(img, 16 + s * 6, 14, (255, 210, 90))
        paint(img, poly([(16 + s * 12, 12), (16 + s * 15, 8), (16 + s * 15, 16)]), GOLD)
    paint(img, poly([(5, 20), (10, 23), (8, 30), (4, 26)]), CRIM)
    put(img, rect(8, 9, 5, 1), GOLD[1])
    put(img, rect(19, 9, 5, 1), GOLD[1])


def hd_flowers(img):
    ring = ellipse(16, 17, 12.6, 8.4) & ~ellipse(16, 17, 9.0, 5.2)
    paint(img, ring, MOSS)
    for (x, y, rp) in ((5, 17, ROSE), (10, 11, IVORY), (16, 9.4, ROSE), (22, 11, IVORY), (27, 17, ROSE), (22, 23, IVORY), (16, 25, ROSE), (10, 23, IVORY)):
        for i in range(5):
            a = i * 2 * math.pi / 5 - math.pi / 2
            paint(img, circle(x + math.cos(a) * 2.0, y + math.sin(a) * 2.0, 1.5), rp, outline=i == 0)
        px(img, int(x), int(y), AMBER[1])


def hd_witch(img):
    paint(img, ellipse(16, 24, 15, 4.6), PURP)
    paint(img, poly([(7, 23), (12, 10), (15, 5), (23, 2), (20, 7), (22, 13), (25, 23)]), PURP)
    paint(img, poly([(8.4, 18), (23.6, 18), (25, 22.5), (7.2, 22.5)]), GOLD)
    paint(img, rect(14, 18, 4, 5), AMBER)
    put(img, rect(15, 19, 2, 2), OUTLINE)
    spark(img, 24, 3, (255, 240, 180), 1)


def circlet(ramp, gem, deco=None, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 14, 15, glow_col, 0.45)
        paint(img, (ellipse(16, 18, 13, 8) & ~ellipse(16, 16.4, 11, 6.2)), ramp)
        paint(img, poly([(16, 6), (21, 18), (16, 25), (11, 18)]), ramp)
        paint(img, poly([(16, 11), (19, 17), (16, 22), (13, 17)]), gem)
        px(img, 15, 14, WHITE)
        if deco:
            deco(img)
    return draw


def ci_mitre(img):
    paint(img, poly([(8, 27), (7, 14), (16, 2), (25, 14), (24, 27)]), INDIGO)
    paint(img, rect(14, 5, 4, 22), GOLD)
    paint(img, rect(8, 22, 17, 4), GOLD)
    orb(img, 16, 13, 2.8, CYAN)
    for x in (11, 21):
        px(img, x, 24, CRIM[1])
        paint(img, star_mask(x, 17, 2.4, 1.0, 4), IVORY)


def ha_ribbon(img):
    for s in (-1, 1):
        paint(img, poly([(16, 15), (16 + s * 12, 7), (16 + s * 14, 15), (16 + s * 11, 21)]), EMER)
        put(img, line(16 + s * 3, 15, 16 + s * 10, 12, 1.0), EMER[4])
        paint(img, poly([(16, 16), (16 + s * 4, 18), (16 + s * 8, 29), (16 + s * 2, 27)]), EMER)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        paint(img, circle(16 + math.cos(a) * 2.6, 15 + math.sin(a) * 2.6, 2.4), LEAFG)
    px(img, 16, 15, GOLD[0])


def ha_slime(img):
    paint(img, poly(sym([(0, 6), (4, 8), (9, 13), (12.6, 20), (12, 26), (6, 28), (0, 28)])), JELLY)
    paint(img, ellipse(11, 15, 1.8, 3), [WHITE] * 5, outline=False)
    for s in (-1, 1):
        put(img, bez((16 + s * 5 - 2, 20), (16 + s * 5, 22), (16 + s * 5 + 2, 20), 1.2), OUTLINE)
    put(img, bez((14, 23), (16, 25), (18, 23), 1.0), OUTLINE)
    paint(img, circle(16, 5, 1.8), JELLY)


def ha_skull(img):
    glow(img, 16, 16, 16, (150, 90, 255), 0.35)
    paint(img, poly([(6, 8), (6, 1), (11, 5), (16, 0), (21, 5), (26, 1), (26, 8)]), GOLD)
    paint(img, poly(sym([(0, 6), (7, 7), (11, 12), (10.6, 19), (7, 22), (7, 29), (0, 29)])), BONE)
    for s in (-1, 1):
        paint(img, ellipse(16 + s * 4.6, 15.4, 3.0, 3.2), [OUTLINE] * 5, outline=False)
        put(img, circle(16 + s * 4.6, 15.6, 1.2), (190, 110, 255))
    put(img, poly([(16, 18), (18, 21), (14, 21)]), OUTLINE)
    for x in (12, 15, 18):
        put(img, rect(x, 24, 1, 5), OUTLINE)


def ha_tiara(img):
    glow(img, 16, 14, 17, (255, 230, 150), 0.5)
    paint(img, ellipse(16, 22, 13.6, 6) & ~ellipse(16, 19.6, 11.4, 4.4), GOLD)
    for x, h in ((5, 9), (10.5, 12), (16, 18), (21.5, 12), (27, 9)):
        paint(img, poly([(x - 2.4, 23), (x, 23 - h), (x + 2.4, 23)]), GOLD)
    for x, y in ((10.5, 16), (21.5, 16)):
        orb(img, x, y, 1.7, ROSE)
    orb(img, 16, 12, 2.8, CRIM)
    spark(img, 16, 4, WHITE, 2)


# ---------------------------------------------------------------------------
# 몸
# ---------------------------------------------------------------------------

def ar_chain(img):
    m = tunic(img, SILVER)
    for y in range(6, 27, 2):
        for x in range(4 + (y // 2) % 2, 29, 2):
            if m[y, x]:
                px(img, x, y, IRON[2])
    paint(img, rect(7, 19, 18, 3), LEATHER)
    paint(img, rect(14, 18, 4, 4), BRONZE)


def ar_thorn(img):
    for s in (-1, 1):
        for (x, y, dx, dy) in ((12, 5, 5, -4), (14, 9, 5, 0), (10, 15, 5, -1), (11, 22, 5, 1)):
            paint(img, poly([(16 + s * x, y - 2), (16 + s * (x + dx), y + dy), (16 + s * x, y + 2)]), STEEL)
    tunic(img, IRON)
    paint(img, poly(sym([(0, 8), (6, 9), (7, 16), (0, 20)])), MAHOG)
    for x, y in ((12, 12), (19, 12), (16, 16)):
        paint(img, poly([(x - 1.6, y + 1), (x, y - 3), (x + 1.6, y + 1)]), STEEL)


def ar_golem(img):
    paint(img, poly(sym([(0, 5), (7, 3), (15, 6), (15.5, 13), (11, 15), (11, 27), (0, 28)])), STONE)
    for a, b, c, d in ((9, 5, 8, 14), (23, 5, 24, 14), (9, 20, 23, 20), (16, 20, 16, 27)):
        put(img, line(a, b, c, d, 1.0), STONE[4])
    glow(img, 16, 13, 8, (255, 170, 60), 0.5)
    paint(img, regpoly(16, 13, 4.4, 6), AMBER)
    px(img, 15, 11, WHITE)
    for x, y in ((5, 9), (27, 9), (11, 24), (21, 24)):
        px(img, x, y, AMBER[1])


def ar_border(img):
    for s in (-1, 1):
        paint(img, poly([(16 + s * 4, 5), (16 + s * 10, 5), (16 + s * 12, 30), (16 + s * 3, 29)]), CRIM)
    tunic(img, STEEL, hem=24)
    for s in (-1, 1):
        paint(img, ellipse(16 + s * 11, 7.6, 5.2, 4.2), STEEL)
        put(img, bez((16 + s * 7, 9), (16 + s * 11, 12), (16 + s * 15, 8), 1.0), GOLD[1])
    paint(img, poly(sym([(0, 7), (4, 8), (4.4, 14), (0, 19)])), CRIM)
    paint(img, star_mask(16, 12, 3.4, 1.4, 4), GOLD)
    paint(img, rect(8, 20, 16, 3), GOLD)


def ar_bone(img):
    tunic(img, OBSID)
    for i, y in enumerate((9, 12, 15, 18)):
        w = 8 - i * 0.8
        for s in (-1, 1):
            paint(img, bez((16, y), (16 + s * w, y - 1), (16 + s * w, y + 3), 1.8), BONE)
    paint(img, rect(15, 7, 2, 15), BONE)
    for s in (-1, 1):
        paint(img, circle(16 + s * 11.6, 7.4, 3.6), BONE)
        px(img, 16 + s * 11, 7, OUTLINE)
        px(img, 16 + s * 13, 7, OUTLINE)
    paint(img, rect(8, 22, 16, 3), GOLD)


def ar_wolf(img):
    tunic(img, R('#8aa0c8', '#6078a4', '#445a82', '#2c3c5c', '#161f34'))
    for s in (-1, 1):
        for (x, y) in ((6, 5), (10, 5), (13, 8), (14, 11)):
            paint(img, poly([(16 + s * x, y - 3), (16 + s * (x + 2.6), y + 3), (16 + s * (x - 2.6), y + 3)]), MOON)
    for x in (9, 13, 17, 21):
        paint(img, poly([(x - 1, 23), (x + 3, 23), (x + 1, 29)]), MOON)
    paint(img, rect(15, 10, 2, 12), LEATHER)
    paint(img, poly([(14.6, 9), (17.4, 9), (16, 14)]), BONE)


def ar_shadow(img):
    paint(img, poly([(16, 3), (24, 4), (29, 12), (26, 30), (20, 26), (16, 30), (11, 26), (6, 30), (3, 12), (8, 4)]), NIGHT)
    paint(img, poly([(16, 6), (21, 8), (18, 22), (16, 25), (13, 22), (11, 8)]), OBSID)
    paint(img, line(9, 7, 23, 20, 2.0), CRIM)
    for x, y in ((12, 10), (15, 13), (19, 16)):
        paint(img, line(x, y, x + 2, y - 3, 1.4), STEEL)
    paint(img, circle(9, 7, 1.6), GOLD)


def robe(ramp, sleeve, deco, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 16, 16, glow_col, 0.4)
        robe_body(img, ramp, sleeve)
        deco(img)
    return draw


def ro_phoenix(img):
    paint(img, poly(sym([(0, 5), (4, 5), (3, 12), (0, 16)])), GOLD)
    for x, h in ((9, 6), (13, 8), (17, 8), (21, 6)):
        paint(img, poly([(x - 2, 28), (x + 0.5, 28 - h), (x + 3, 28)]), AMBER, outline=False)
    orb(img, 16, 10, 2.0, CRIM)


def ro_moon(img):
    paint(img, circle(16, 10, 4.6) & ~circle(18.2, 8.8, 3.9), MOON)
    put(img, rect(8, 26, 17, 1), MOON[0])
    for x, y in ((11, 18), (20, 16), (14, 22), (21, 23)):
        px(img, x, y, (230, 240, 255))
    put(img, rect(15, 16, 2, 10), MOON[1])


def ro_star(img):
    paint(img, poly(sym([(0, 5), (5, 5), (3, 10), (0, 12)])), GOLD)
    for x, y, r in ((11, 16, 2.2), (20, 14, 2.6), (14, 22, 2.8), (21, 24, 2.0), (9, 24, 1.8)):
        paint(img, star_mask(x, y, r, r * 0.4, 4), IVORY, outline=False)
    put(img, line(11, 16, 14, 22, 1.0) | line(14, 22, 20, 14, 1.0) | line(14, 22, 21, 24, 1.0), INDIGO[0])


def cloak(ramp, inner, deco=None, glow_col=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 17, 16, glow_col, 0.4)
        paint(img, poly([(16, 3), (21, 4), (24, 9), (28, 20), (27, 29), (21, 27), (16, 30), (11, 27), (5, 29), (4, 20), (8, 9), (11, 4)]), ramp)
        paint(img, poly([(16, 8), (19, 11), (20, 26), (16, 28), (12, 26), (13, 11)]), inner)
        paint(img, poly([(16, 2), (22, 5), (20, 10), (16, 8), (12, 10), (10, 5)]), ramp)
        if deco:
            deco(img)
    return draw


def cl_travel(img):
    paint(img, circle(16, 10, 1.9), BRONZE)
    paint(img, poly([(7, 21), (11, 20), (12, 24), (8, 25)]), R('#c8a878', '#a88858', '#886840', '#644a2a', '#3c2a16'))


def cl_tree(img):
    for s in (-1, 1):
        for y in (13, 18, 23):
            paint(img, leaf_mask((16 + s * 5, y), (16 + s * 11, y - 2), 4.4), LEAFG)
        put(img, line(16 + s * 2, 12, 16 + s * 3, 26, 1.0), WOOD[4])
    orb(img, 16, 10, 2.2, EMER)


def cl_dawn(img):
    for s in (-1, 1):
        for (a, b) in (((7, 10), (15, 2)), ((8, 13), (15.5, 8)), ((8, 16), (15, 14))):
            paint(img, leaf_mask((16 + s * a[0], a[1]), (16 + s * b[0], b[1]), 4.4), IVORY)
    paint(img, poly([(16, 12), (18, 16), (16, 24), (14, 16)]), GOLD)
    orb(img, 16, 9.6, 2.6, CRIM)
    put(img, rect(7, 27, 5, 1) | rect(20, 27, 5, 1), GOLD[1])


# ---------------------------------------------------------------------------
# 장신구 · 성흔석
# ---------------------------------------------------------------------------

def ring(band, gem, shape='diamond', glow_col=None, deco=None):
    def draw(img):
        if glow_col:
            glow(img, 16, 12, 13, glow_col, 0.5)
        paint(img, ellipse(16, 20, 10.5, 8.6) & ~ellipse(16, 20, 6.8, 5.1), band)
        paint(img, poly([(11, 13), (21, 13), (19, 9), (13, 9)]), band)
        if shape == 'diamond':
            paint(img, poly([(16, 3), (21, 8), (16, 14), (11, 8)]), gem)
        elif shape == 'oval':
            paint(img, ellipse(16, 8, 5.4, 4.4), gem)
        elif shape == 'square':
            paint(img, rect(11, 4, 10, 9), gem)
            put(img, rect(13, 6, 6, 5), gem[1])
        elif shape == 'skull':
            paint(img, poly(sym([(0, 2), (4.6, 3), (5.4, 8), (3, 11), (2.6, 14), (0, 14)])), gem)
            for x in (13, 18):
                put(img, rect(x, 7, 2, 2), CRIM[1])
        elif shape == 'bolt':
            paint(img, poly([(19, 1), (11, 9), (15, 9), (13, 15), (21, 7), (17, 7)]), gem)
        px(img, 14, 6, WHITE)
        if deco:
            deco(img)
    return draw


def tr_bracer(img):
    paint(img, poly([(7, 8), (23, 4), (27, 22), (11, 28)]), IRON)
    paint(img, poly([(7, 8), (23, 4), (24, 8), (8, 12)]), BRONZE)
    paint(img, poly([(10, 23), (26, 18), (27, 22), (11, 28)]), BRONZE)
    paint(img, regpoly(17, 15.6, 3.6, 4, 0.3), SAPH)
    px(img, 16, 14, WHITE)


def tr_earring(img):
    paint(img, circle(16, 7, 4.6) & ~circle(16, 7, 2.8), SILVER)
    paint(img, poly([(16, 11), (21, 20), (16, 29), (11, 20)]), SILVER)
    paint(img, poly([(16, 14), (19, 20), (16, 26), (13, 20)]), SAPH)
    px(img, 15, 17, WHITE)


def charm(body, seal, string=CRIM):
    def draw(img):
        paint(img, bez((11, 8), (16, -1), (21, 8), 1.6), string)
        paint(img, poly([(8, 9), (24, 9), (25, 27), (16, 30), (7, 27)]), body)
        paint(img, poly([(8, 9), (24, 9), (23, 13), (9, 13)]), GOLD)
        seal(img)
    return draw


def ch_leaf(img):
    paint(img, leaf_mask((16, 27), (16, 14), 8), LEAFG)
    put(img, line(16, 26, 16, 16, 1.0), LEAFG[3])


def ch_flame(img):
    paint(img, poly([(16, 14), (20, 19), (19, 25), (13, 25), (12, 19), (14, 20)]), SKY)
    paint(img, line(11, 26, 21, 16, 1.8), CRIM, outline=False)


def tr_lens(img):
    for s in (-1, 1):
        paint(img, circle(16 + s * 7.4, 17, 6.4) & ~circle(16 + s * 7.4, 17, 4.6), GOLD)
        put(img, circle(16 + s * 7.4, 17, 4.6), (150, 200, 230), 170)
        px(img, 16 + s * 7 - 2, 14, WHITE)
        px(img, 16 + s * 7 - 1, 14, WHITE)
        paint(img, line(16 + s * 13, 15, 16 + s * 14.5, 9, 1.6), GOLD)
    paint(img, bez((14, 16), (16, 13), (18, 16), 1.6), GOLD)


def tr_rosary(img):
    for i in range(14):
        a = i * 2 * math.pi / 14 - math.pi / 2
        paint(img, circle(16 + math.cos(a) * 10, 12 + math.sin(a) * 9, 1.8), PEARL if i % 3 else GOLD)
    paint(img, rect(15, 20, 3, 11), GOLD)
    paint(img, rect(12, 23, 9, 3), GOLD)
    orb(img, 16.5, 24.5, 1.5, CRIM)


def tr_brooch(img):
    glow(img, 16, 16, 15, (140, 100, 255), 0.4)
    paint(img, circle(16, 16, 11), SILVER)
    paint(img, circle(16, 16, 8.2), NIGHT)
    paint(img, circle(14, 15, 5.2) & ~circle(16.6, 13.6, 4.6), MOON)
    for x, y in ((20, 12), (21, 19), (17, 21)):
        spark(img, x, y, (220, 220, 255), 1)


def tr_orb(img):
    glow(img, 16, 13, 14, (160, 230, 255), 0.45)
    paint(img, poly([(8, 29), (10, 23), (22, 23), (24, 29)]), GOLD)
    orb(img, 16, 14, 10, JELLY)
    paint(img, bez((10, 17), (16, 21), (22, 15), 1.4), [WHITE] * 5, outline=False)


def tr_anklet(img):
    paint(img, ellipse(16, 19, 12, 7.6) & ~ellipse(16, 17.6, 9.2, 5.0), SILVER)
    for s in (-1, 1):
        for (a, b) in (((10, 18), (15, 7)), ((8, 22), (14.6, 13))):
            paint(img, leaf_mask((16 + s * a[0], a[1]), (16 + s * b[0], b[1]), 5), SKY)
    orb(img, 16, 25.4, 2.6, EMER)


def tr_compass(img):
    glow(img, 16, 17, 15, (255, 220, 120), 0.35)
    paint(img, circle(16, 4.6, 3) & ~circle(16, 4.6, 1.4), GOLD)
    paint(img, circle(16, 18, 11.6), GOLD)
    paint(img, circle(16, 18, 9), IVORY)
    paint(img, poly([(21, 11), (17.6, 19.4), (14.6, 16.4)]), CRIM)
    paint(img, poly([(11, 25), (17.6, 19.4), (14.6, 16.4)]), SAPH)
    for x, y in ((16, 10), (16, 25), (8, 18), (23, 18)):
        px(img, x, y, OUTLINE)


def tr_fang(img):
    paint(img, line(5, 3, 13, 9, 1.6) | line(27, 3, 19, 9, 1.6), LEATHER)
    paint(img, poly([(11, 7), (21, 7), (22, 12), (10, 12)]), SILVER)
    paint(img, poly([(11, 12), (21, 12), (21, 19), (16, 30), (12, 21)]), BONE)
    put(img, line(13, 14, 15, 24, 1.2), BONE[0])
    orb(img, 16, 9.5, 1.6, SAPH)


def tr_moonpendant(img):
    glow(img, 16, 20, 13, (170, 210, 255), 0.5)
    flat(img, line(5, 2, 13, 13, 1.6) | line(27, 2, 19, 13, 1.6), SILVER[1])
    paint(img, circle(16, 21, 8.6) & ~circle(19.4, 18.6, 6.8), MOON)
    orb(img, 19.4, 19.6, 2.8, SAPH)


def tr_gloves(img):
    for s, ox in ((-1, -5), (1, 5)):
        cx = 16 + ox
        paint(img, poly([(cx - 5, 28), (cx - 5, 14), (cx + 5, 14), (cx + 5, 28)]), OBSID)
        for i in range(4):
            paint(img, rect(int(cx) - 5 + i * 3, 5 + (1 if i in (0, 3) else 0), 2, 10), OBSID)
        paint(img, rect(int(cx) - 5, 23, 10, 3), GOLD)
    for x in (9, 12, 19, 22):
        px(img, x, 17, GOLD[0])


def tr_hourglass(img):
    glow(img, 16, 16, 15, (255, 220, 150), 0.35)
    paint(img, poly([(9, 5), (23, 5), (17.4, 16), (23, 27), (9, 27), (14.6, 16)]), JELLY)
    paint(img, poly([(11, 9), (21, 9), (16.6, 15), (15.4, 15)]), AMBER, outline=False)
    paint(img, poly([(16, 22), (21, 26), (11, 26)]), AMBER, outline=False)
    paint(img, rect(7, 2, 18, 4), GOLD)
    paint(img, rect(7, 26, 18, 4), GOLD)


def tr_core(img):
    glow(img, 16, 16, 16, (255, 160, 50), 0.5)
    paint(img, regpoly(16, 16, 12.4, 6, math.pi / 6), STONE)
    paint(img, regpoly(16, 16, 8, 6, math.pi / 6), AMBER)
    put(img, line(16, 9, 16, 23, 1.0) | line(10, 13, 22, 19, 1.0) | line(22, 13, 10, 19, 1.0), AMBER[0])
    orb(img, 16, 16, 2.8, MAGMA)


def tr_dawnring(img):
    for i in range(7):
        a = math.pi + i * math.pi / 6
        paint(img, poly([(16 + math.cos(a - 0.2) * 4, 9 + math.sin(a - 0.2) * 4), (16 + math.cos(a) * 8.6, 9 + math.sin(a) * 8.6), (16 + math.cos(a + 0.2) * 4, 9 + math.sin(a + 0.2) * 4)]), AMBER)


def relic(ramp, glyph, shape='hex', glow_col=(255, 120, 80), gc=None):
    """성흔석: 깎인 돌에 빛나는 문양."""
    def draw(img):
        glow(img, 16, 16, 17, glow_col, 0.6)
        m = {
            'hex': lambda: poly([(16, 2), (26, 8), (27, 21), (16, 30), (5, 21), (6, 8)]),
            'shard': lambda: poly([(17, 1), (25, 10), (23, 24), (15, 31), (8, 22), (7, 9)]),
            'egg': lambda: ellipse(16, 17, 10.4, 13),
            'drop': lambda: circle(16, 20, 9.6) | poly([(16, 1), (24.4, 16), (7.6, 16)]),
            'tablet': lambda: poly([(7, 4), (25, 3), (26, 28), (15, 30), (6, 27)]),
            'star': lambda: star_mask(16, 16, 15, 8.4, 6),
        }[shape]()
        paint(img, m, ramp)
        # 깎인 면
        put(img, line(6, 9, 16, 13, 1.0) & m, ramp[1])
        put(img, line(26, 9, 16, 13, 1.0) & m, ramp[3])
        put(img, line(16, 13, 16, 30, 1.0) & m, ramp[3])
        c = gc or ramp[0]
        g = glyph()
        put(img, (shift(g, 1, 1) | g) & m, ramp[4])
        put(img, g & m, c)
        spark(img, 9, 7, WHITE, 1)
    return draw


def g_flame():
    return bez((16, 24), (9, 19), (15, 8), 2.0) | bez((16, 24), (24, 18), (17, 12), 2.0) | line(15, 8, 18, 13, 1.6)


def g_ice():
    m = line(16, 8, 16, 25, 1.6)
    for s in (-1, 1):
        m = m | line(16 - s * 6, 12, 16 + s * 6, 21, 1.6)
    return m


def g_bolt():
    return line(19, 7, 12, 16, 2.0) | line(12, 16, 20, 16, 2.0) | line(20, 16, 13, 26, 2.0)


def g_sun():
    m = circle(16, 16, 4.6) & ~circle(16, 16, 2.6)
    for i in range(8):
        a = i * math.pi / 4
        m = m | line(16 + math.cos(a) * 6, 16 + math.sin(a) * 6, 16 + math.cos(a) * 8.4, 16 + math.sin(a) * 8.4, 1.4)
    return m


def g_moon():
    return circle(16, 16, 7) & ~circle(19, 14, 6.2)


def g_paw():
    return ellipse(16, 19.6, 4.4, 3.6) | circle(10.6, 14, 2) | circle(14.2, 11, 2) | circle(18.4, 11, 2) | circle(21.8, 14, 2)


def g_drop():
    return bez((16, 8), (8, 18), (16, 24), 1.8) | bez((16, 8), (24, 18), (16, 24), 1.8)


def g_pot():
    return (ellipse(16, 18, 6.6, 5.6) & ~ellipse(16, 18, 4.6, 3.6)) | line(9, 12, 23, 12, 1.8) | line(16, 8, 16, 12, 1.6)


def g_fang():
    return poly([(10, 9), (14, 9), (12, 20)]) | poly([(18, 9), (22, 9), (20, 20)]) | line(9, 9, 23, 9, 1.8)


def g_target():
    return (circle(16, 16, 7) & ~circle(16, 16, 5.2)) | line(16, 7, 16, 12, 1.6) | line(16, 20, 16, 25, 1.6) | line(7, 16, 12, 16, 1.6) | line(20, 16, 25, 16, 1.6) | circle(16, 16, 1.6)


def g_wall():
    m = rect(9, 10, 14, 1)
    for y in (14, 18, 22):
        m = m | rect(9, y, 14, 1)
    for x, y in ((13, 11), (19, 11), (10, 15), (16, 15), (22, 15), (13, 19), (19, 19)):
        m = m | rect(x, y, 1, 3)
    return m


def g_mirror():
    return line(10, 16, 16, 8, 1.8) | line(16, 8, 22, 16, 1.8) | line(22, 16, 16, 24, 1.8) | line(16, 24, 10, 16, 1.8) | line(13, 19, 19, 13, 1.4)


def g_wind():
    return bez((8, 12), (18, 6), (22, 12), 1.8) | bez((22, 12), (20, 16), (17, 13), 1.6) | bez((8, 18), (20, 14), (24, 20), 1.8) | bez((9, 23), (15, 20), (19, 24), 1.6)


def g_break():
    return line(9, 8, 14, 15, 2) | line(14, 15, 11, 18, 2) | line(11, 18, 17, 26, 2) | line(22, 8, 18, 14, 1.6) | line(18, 14, 22, 20, 1.6)


def g_link():
    return (circle(12.4, 14, 4.8) & ~circle(12.4, 14, 3)) | (circle(19.6, 18, 4.8) & ~circle(19.6, 18, 3))


def g_phoenix():
    return bez((16, 25), (16, 14), (8, 9), 2) | bez((16, 25), (16, 14), (24, 9), 2) | line(16, 25, 16, 10, 1.8) | circle(16, 9, 2)


def g_sprout():
    return line(16, 25, 16, 14, 1.8) | leaf_mask((16, 16), (8, 9), 5) | leaf_mask((16, 15), (24, 8), 5)


def g_crown():
    return poly([(9, 21), (8, 11), (13, 15), (16, 8), (19, 15), (24, 11), (23, 21)])


def g_eye():
    return bez((7, 16), (16, 7), (25, 16), 1.8) | bez((7, 16), (16, 25), (25, 16), 1.8) | circle(16, 16, 2.8)


# ---------------------------------------------------------------------------
# 소모품 · 재료 · 열쇠
# ---------------------------------------------------------------------------

def bomb(ramp, mark, fuse=AMBER):
    def draw(img):
        paint(img, bez((20, 9), (23, 3), (27, 5), 1.8), LEATHER)
        glow(img, 27, 5, 7, (255, 220, 130), 0.5)
        spark(img, 27, 5, (255, 245, 190), 2)
        paint(img, circle(15, 19, 10), ramp)
        paint(img, rect(16, 7, 6, 4), IRON)
        paint(img, ellipse(11, 14.6, 2.4, 1.8), ramp[:1] * 5, outline=False)
        mark(img)
    return draw


def bm_ice(img):
    for a in range(3):
        an = a * math.pi / 3 + math.pi / 2
        put(img, line(15 - math.cos(an) * 5, 20 - math.sin(an) * 5, 15 + math.cos(an) * 5, 20 + math.sin(an) * 5, 1.3), WHITE)


def bm_bolt(img):
    paint(img, poly([(17, 13), (11, 20), (15, 20), (13, 26), (20, 18), (16, 18)]), AMBER)


def tonic(liquid, mark):
    def draw(img):
        cork(img, 13, 3)
        paint(img, rect(13, 7, 6, 5), SKY)
        paint(img, poly([(13, 11), (19, 11), (24, 17), (23, 28), (9, 28), (8, 17)]), SKY)
        paint(img, poly([(10, 17), (22, 17), (22, 27), (10, 27)]), liquid, outline=False)
        put(img, rect(11, 18, 2, 6), WHITE)
        mark(img)
    return draw


def tn_sword(img):
    paint(img, line(13, 25, 20, 18, 1.8), STEEL)
    paint(img, line(13, 21, 17, 25, 1.6), GOLD)


def tn_shield(img):
    paint(img, poly(sym([(0, 17), (4, 18), (4, 22), (0, 27)], cx=17)), SILVER)


def tn_spirit(img):
    paint(img, poly([(17, 16), (20, 20), (19, 25), (14, 25), (13, 21), (15, 21)]), AMBER)


def k_feast(img):
    paint(img, poly([(3, 14), (29, 14), (27, 28), (5, 28)]), MAHOG)
    paint(img, rect(4, 13, 25, 3), GOLD)
    for x, rp in ((7, CRIM), (13, IVORY), (19, LEAFG), (24, AMBER)):
        paint(img, circle(x + 1, 11, 3.6), rp)
    paint(img, line(8, 4, 24, 8, 1.6), WOOD)
    put(img, rect(8, 20, 17, 1), MAHOG[4])


def k_fish(img):
    glow(img, 16, 16, 14, (255, 190, 110), 0.35)
    paint(img, line(3, 29, 28, 4, 1.8), WOOD)
    paint(img, poly([(5, 20), (9, 27), (12, 20)]), AMBER)
    paint(img, leaf_mask((8, 24), (27, 6), 14), AMBER)
    put(img, line(13, 22, 19, 25, 1.0) | line(16, 18, 22, 21, 1.0) | line(19, 14, 25, 17, 1.0), MAHOG[3])
    paint(img, circle(23, 10, 1.6), IVORY, outline=False)
    px(img, 23, 10, OBSID[4])
    for x, y in ((6, 7), (9, 4), (11, 9)):
        put(img, rect(x, y, 1, 3), (255, 244, 224))


def k_elixir(img):
    glow(img, 16, 18, 16, (255, 220, 140), 0.6)
    for s in (-1, 1):
        paint(img, leaf_mask((16 + s * 6, 14), (16 + s * 15, 6), 5), IVORY)
    flask_round(img, PUDD, glow_col=(255, 230, 150))
    paint(img, star_mask(16, 20, 4, 1.7, 5), IVORY, outline=False)


def k_feather(img):
    glow(img, 16, 16, 15, (160, 220, 255), 0.4)
    paint(img, leaf_mask((8, 27), (27, 3), 11), SKY)
    put(img, line(6, 29, 25, 6, 1.2), WHITE)
    for a, b in (((14, 20), (9, 18)), ((18, 15), (24, 17)), ((20, 12), (15, 10))):
        put(img, line(*a, *b, 1.0), SKY[3])
    spark(img, 26, 24, WHITE, 1)


def m_hide(img):
    paint(img, poly([(6, 5), (11, 8), (16, 6), (21, 8), (26, 5), (25, 13), (29, 18), (24, 22), (25, 29), (16, 26), (7, 29), (8, 22), (3, 18), (7, 13)]), LEATHER)
    paint(img, poly([(11, 12), (21, 12), (22, 20), (16, 23), (10, 20)]), R('#f0c898', '#d8a878', '#b88858', '#8a6038', '#5a3a20'), outline=False)


def m_fang(img):
    for ox, oy, f in ((0, 0, 1), (9, 5, 1)):
        paint(img, poly([(6 + ox, 5 + oy), (13 + ox, 4 + oy), (14 + ox, 11 + oy), (9 + ox, 23 + oy), (7 + ox, 13 + oy)]), BONE)
        put(img, line(8 + ox, 7 + oy, 9 + ox, 17 + oy, 1.0), BONE[0])


def m_jelly(img):
    paint(img, poly(sym([(0, 9), (6, 11), (10, 17), (12, 25), (0, 28)])), JELLY)
    paint(img, ellipse(11.6, 18, 1.8, 3.4), [WHITE] * 5, outline=False)
    paint(img, circle(24, 9, 2.6), JELLY)
    px(img, 23, 8, WHITE)


def ore(rock, vein, glow_col=None, big=False):
    def draw(img):
        if glow_col:
            glow(img, 16, 17, 16, glow_col, 0.5)
        paint(img, poly([(4, 22), (7, 12), (14, 7), (22, 8), (28, 15), (28, 24), (20, 28), (9, 28)]), rock)
        put(img, line(7, 12, 14, 17, 1.0) | line(14, 17, 22, 8, 1.0) | line(14, 17, 13, 28, 1.0), rock[3])
        for pts in (((10, 15), (14, 12), (15, 17), (11, 19)), ((19, 14), (24, 14), (24, 19), (20, 20)), ((14, 22), (19, 22), (18, 26), (14, 25))):
            paint(img, poly(pts), vein, outline=False)
        spark(img, 22, 15, WHITE, 1)
    return draw


def m_shard(img):
    glow(img, 16, 16, 15, (190, 120, 255), 0.5)
    for pts in (((15, 2), (20, 10), (17, 26), (11, 12)), ((22, 12), (27, 18), (22, 29), (19, 20)), ((8, 14), (11, 20), (9, 29), (4, 21))):
        paint(img, poly(pts), PURP)
    put(img, line(15, 4, 15, 20, 1.0), PURP[0])


def m_treeheart(img):
    glow(img, 16, 16, 16, (150, 255, 130), 0.5)
    paint(img, circle(16, 17, 11), WOOD)
    for r in (8.4, 5.6):
        put(img, circle(16, 17, r) & ~circle(16, 17, r - 1), WOOD[3])
    paint(img, poly([(16, 24), (11, 18), (11, 14), (14, 13), (16, 15), (18, 13), (21, 14), (21, 18)]), EMER)
    px(img, 13, 15, WHITE)
    paint(img, leaf_mask((21, 8), (30, 2), 5), LEAFG)


def m_pearl(img):
    glow(img, 16, 15, 16, (190, 220, 255), 0.6)
    paint(img, poly([(3, 20), (9, 27), (16, 29), (23, 27), (29, 20), (16, 23)]), PEARL)
    orb(img, 16, 14, 8.4, MOON)
    paint(img, circle(16, 14, 5) & ~circle(18, 12.6, 4.4), IVORY, outline=False)


def m_golemheart(img):
    glow(img, 16, 16, 16, (255, 150, 50), 0.55)
    paint(img, poly([(16, 29), (4, 17), (5, 8), (11, 5), (16, 9), (21, 5), (27, 8), (28, 17)]), STONE)
    put(img, line(16, 10, 13, 17, 1.6) | line(13, 17, 18, 20, 1.6) | line(18, 20, 16, 27, 1.6) | line(13, 17, 8, 15, 1.4) | line(18, 20, 24, 14, 1.4), AMBER[1])
    put(img, line(16, 11, 13, 17, 1.0), AMBER[0])


def m_kingbone(img):
    glow(img, 16, 16, 15, (180, 130, 255), 0.4)
    paint(img, line(8, 25, 24, 8, 4.0), BONE)
    for x, y in ((6, 23), (9, 27), (22, 6), (26, 9)):
        paint(img, circle(x, y, 3.2), BONE)
    paint(img, line(13, 16, 18, 21, 3.0), GOLD)
    orb(img, 15.6, 18.4, 1.6, PURP)


def m_abyss(img):
    glow(img, 16, 16, 17, (255, 40, 110), 0.6)
    for pts in (((16, 1), (22, 11), (16, 30), (10, 11)), ((25, 9), (29, 17), (23, 26), (21, 16)), ((7, 9), (11, 16), (9, 26), (3, 17))):
        paint(img, poly(pts), OBSID)
    paint(img, poly([(16, 9), (18.6, 14), (16, 22), (13.4, 14)]), CRIM)
    px(img, 15, 11, WHITE)


def k_minekey(img):
    paint(img, circle(9, 9, 6.4) & ~circle(9, 9, 3.4), IRON)
    paint(img, line(13, 13, 26, 26, 3.0), IRON)
    paint(img, poly([(22, 25), (25, 22), (29, 25), (27, 27)]), IRON)
    paint(img, poly([(17, 21), (20, 18), (23, 20), (20, 23)]), IRON)
    px(img, 6, 6, IRON[0])


def k_pudding(img):
    paint(img, ellipse(16, 26, 14, 4), IVORY)
    paint(img, poly([(8, 10), (24, 10), (27, 25), (5, 25)]), PUDD)
    paint(img, poly([(8, 8), (24, 8), (25, 13), (22, 16), (20, 13), (16, 17), (13, 13), (10, 16), (7, 13)]), MAHOG)
    paint(img, circle(16, 6, 2.6), CRIM)
    px(img, 15, 5, WHITE)


def k_locket(img):
    flat(img, line(4, 2, 13, 12, 1.6) | line(28, 2, 19, 12, 1.6), GOLD[2])
    paint(img, poly([(16, 30), (6, 20), (7, 13), (12, 11), (16, 14), (20, 11), (25, 13), (26, 20)]), GOLD)
    paint(img, poly([(16, 26), (9, 19), (10, 15), (13, 14), (16, 17), (19, 14), (22, 15), (23, 19)]), IVORY, outline=False)
    put(img, circle(13.6, 18, 1.6), CRIM[2])
    put(img, circle(18.6, 18, 1.6), SAPH[2])


def k_sheet(img):
    paint(img, poly([(6, 4), (24, 3), (27, 20), (23, 24), (19, 22), (15, 27), (8, 26)]), BONE)
    for y in (9, 13, 17):
        put(img, rect(9, y, 14, 1), BONE[3])
    for x, y in ((11, 12), (16, 9), (20, 15)):
        paint(img, circle(x, y, 1.6), [OUTLINE] * 5, outline=False)
        put(img, rect(x + 1, y - 5, 1, 5), OUTLINE)


def k_starmap(img):
    paint(img, poly([(4, 7), (12, 4), (20, 7), (28, 4), (28, 25), (20, 28), (12, 25), (4, 28)]), INDIGO)
    put(img, rect(12, 5, 1, 20) | rect(20, 8, 1, 20), INDIGO[4])
    pts = [(8, 12), (14, 9), (17, 16), (23, 12), (25, 20)]
    for a, b in zip(pts, pts[1:]):
        put(img, line(*a, *b, 1.0), INDIGO[0])
    for x, y in pts:
        spark(img, x, y, (255, 245, 200), 1)


# ---------------------------------------------------------------------------
# 목록
# ---------------------------------------------------------------------------

PAINTERS = {
    # 검
    'eq_hunter_falchion': sword(FALCHION, STEEL, GRIP, BRONZE, curve=3.0, guard_w=3.6),
    'eq_ember_blade': sword(FLAMB, MAGMA, DARKGRIP, IRON, ember_marks, glow_col=(255, 120, 40), gem=AMBER),
    'eq_moonwater_blade': sword(KATANA, MOON, R('#4a64a8', '#324a86', '#22346a', '#16244c', '#0a122c'), SILVER, curve=4.4, guard_style='disc', glow_col=(130, 180, 255), edge=WHITE),
    'eq_mountain_cleaver': sword(GREAT, STONE, GRIP, IRON, lambda img, P: [paint(img, circle(*P(a), 1.5), IRON) for a in (11, 17, 23)], guard_w=6.4, pommel=2.8),
    'eq_bloodoath': sword(LONG, CRIM, DARKGRIP, OBSID, lambda img, P: [put(img, line(*P(a, -2), *P(a + 2, 2), 1.0), CRIM[4]) for a in (10, 14, 18)], glow_col=(200, 10, 40), guard_style='claw', gem=CRIM),
    'eq_oathkeeper': sword(LONG, SILVER, R('#b81e36', '#941428', '#6e0e1e', '#4a0814', '#26030a'), GOLD, lambda img, P: [put(img, line(*P(8), *P(20), 1.0), GOLD[1])], guard_style='wing', gem=SAPH, glow_col=(255, 230, 160)),
    'eq_dawnsword': sword(SAINT, IVORY, R('#e8b040', '#c88a28', '#96601a', '#64400e', '#362004'), GOLD, lambda img, P: [spark(img, 27, 4, WHITE, 2), spark(img, 12, 8, (255, 240, 190), 1), spark(img, 24, 17, (255, 220, 160), 1)], guard_style='wing', gem=CRIM, glow_col=(255, 225, 120), edge=GOLD[1]),
    # 지팡이
    'eq_willow_wand': staff(st_willow),
    'eq_pilgrim_staff': staff(st_pilgrim, WOOD),
    'eq_frostbell_staff': staff(st_frostbell, SILVER, glow_col=(140, 220, 255)),
    'eq_thornrose_staff': staff(st_rose, MOSS, glow_col=(255, 90, 120)),
    'eq_worldtree_staff': staff(st_worldtree, WOOD, 3.0, (130, 255, 150)),
    'eq_verdict_rod': staff(st_verdict, IVORY, glow_col=(255, 240, 150)),
    'eq_dawnstaff': staff(st_dawn, GOLD, 2.8, (255, 190, 170)),
    # 활
    'eq_short_bow': bow(MAHOG, IRON, extra=bx_short),
    'eq_viper_bow': bow(EMER, BONE, tip_ramp=EMER, fletch=EMER, extra=bx_viper, string=(200, 240, 180)),
    'eq_storm_bow': bow(INDIGO, GOLD, extra=bx_storm, string=(255, 245, 170), glow_col=(150, 140, 255), with_arrow=False),
    'eq_long_watch': bow(STEEL, GOLD, tip_ramp=GOLD, fletch=SAPH, sh=IVORY, extra=bx_watch),
    'eq_harpy_bow': bow(PEARL, GOLD, tip_ramp=SILVER, fletch=SKY, sh=IVORY, extra=bx_harpy, glow_col=(230, 210, 255)),
    'eq_worldtree_bow': bow(WOOD, LEAFG, tip_ramp=EMER, fletch=LEAFG, extra=bx_tree, string=(210, 255, 190), glow_col=(130, 255, 150)),
    'eq_starfall_bow': bow(NIGHT, GOLD, tip_ramp=GOLD, fletch=IVORY, sh=GOLD, extra=bx_star, string=(230, 225, 255), glow_col=(150, 130, 255)),
    # 마도서
    'eq_ember_grimoire': tome(MAHOG, BRONZE, em_flame, (255, 130, 50)),
    'eq_glacier_grimoire': tome(SAPH, SILVER, em_ice, (120, 210, 255)),
    'eq_thunder_grimoire': tome(INDIGO, GOLD, em_bolt, (190, 170, 255)),
    'eq_field_notes': tome(R('#e8cfa0', '#ceb080', '#a88a5c', '#7c6240', '#4a3822'), LEATHER, em_notes),
    'eq_black_pages': tome(OBSID, IRON, em_eye, (160, 20, 60)),
    'eq_tidal_codex': tome(R('#8ad8e8', '#4aa8c8', '#2c7ca4', '#1a5078', '#0c2c48'), SILVER, em_moon, (140, 210, 255)),
    'eq_origin_codex': tome(R('#7c84e8', '#4c50b8', '#30328c', '#1c1c5c', '#0c0c30'), GOLD, em_origin, (255, 230, 160)),
    # 창
    'eq_guard_spear': spear(h_leaf(STEEL), trim=IRON, tassel=CRIM),
    'eq_boar_spear': spear(h_boar(IRON), trim=BRONZE, tassel=LEATHER),
    'eq_tower_lance': spear(h_lance(STEEL, GOLD), sh=MAHOG),
    'eq_frost_glaive': spear(h_glaive(SKY), sh=INDIGO, trim=SILVER, glow_col=(130, 210, 255)),
    'eq_charger_pike': spear(h_trident(STEEL), sh=MAHOG, trim=GOLD, tassel=EMER),
    'eq_bastion_lance': spear(h_lance(SILVER, CRIM), sh=IRON, glow_col=(255, 220, 160)),
    'eq_sunward_spear': spear(h_sun, sh=GOLD, trim=IVORY, glow_col=(255, 220, 110)),
    # 현악기
    'eq_pine_lute': lute(WOOD, MAHOG),
    'eq_swallow_harp': harp(MAHOG, deco=hp_swallow),
    'eq_river_harp': harp(TEAL, glow_col=(110, 230, 220), deco=hp_river, strings=(210, 250, 255)),
    'eq_victory_lute': lute(AMBER, GOLD, glow_col=(255, 200, 100), deco=lu_victory),
    'eq_siren_harp': harp(MOON, glow_col=(170, 190, 255), deco=hp_siren, strings=(225, 235, 255)),
    'eq_endless_song': harp(GOLD, glow_col=(255, 220, 120), deco=hp_endless, strings=(255, 250, 200)),
    # 망치
    'eq_forge_hammer': hammer(hm_block(IRON, STEEL, 6.4, 4.2)),
    'eq_iron_maul': hammer(hm_ball(IRON)),
    'eq_quake_maul': hammer(hm_block(STONE, BRONZE, 8.4, 5.2, spikes=True), sh=IRON),
    'eq_magma_hammer': hammer(hm_block(OBSID, MAGMA, 8.4, 5.2, rune=MAGMA), sh=IRON, glow_col=(255, 110, 30)),
    'eq_golem_fist': hammer(hm_fist, sh=STONE, glow_col=(255, 170, 70)),
    'eq_mountain_heart': hammer(hm_mountain, sh=GOLD, glow_col=(255, 120, 90)),
    # 단검
    'eq_rusty_dirk': dagger(DIRK, BRONZE, GRIP, IRON),
    'eq_twin_fang': twin,
    'eq_venom_stiletto': dagger(STILETTO, EMER, DARKGRIP, OBSID, glow_col=(90, 255, 120), gem=EMER, extra=lambda img, P: [paint(img, circle(26, 15, 1.6), EMER), px(img, 25, 14, WHITE)]),
    'eq_gambler_knife': dagger(DIRK, GOLD, CRIM, SILVER, extra=lambda img, P: [flat(img, rect(21, 19, 8, 8), (250, 244, 230)), put(img, rect(23, 21, 1, 1) | rect(26, 24, 1, 1) | rect(26, 21, 1, 1) | rect(23, 24, 1, 1) | rect(24, 22, 2, 2), CRIM[2])]),
    'eq_phantom_edge': dagger(FANG, NIGHT, OBSID, SILVER, curve=3.6, glow_col=(140, 110, 255), edge=(210, 200, 255), gem=PURP),
    'eq_moonless_fang': dagger([(5.5, 1.6, 2.8), (12, 2.6, 3.0), (19, 2.2, 1.4), (26, 0.1, 0.1)], OBSID, CRIM, GOLD, curve=5.0, guard_style='claw', glow_col=(90, 30, 160), edge=(255, 220, 240), gem=CRIM),
    # 방울
    'eq_jelly_bell': bell(JELLY, None),
    'eq_honey_bell': bell(PUDD, CRIM, be_honey),
    'eq_thunder_bell': bell(INDIGO, AMBER, be_bolt, (190, 170, 255)),
    'eq_royal_bell': bell(ROSE, None, be_crown, (255, 170, 200)),
    'eq_rainbow_bell': bell(IVORY, ROSE, be_rainbow, (255, 250, 220)),
    # 머리
    'eq_iron_cap': hd_cap,
    'eq_visor_helm': helm(STEEL, IRON, visor=True),
    'eq_horned_helm': helm(IRON, BRONZE, horns=BONE),
    'eq_border_helm': helm(SILVER, GOLD, plume=CRIM, glow_col=(255, 220, 160)),
    'eq_leather_hood': hood(LEATHER),
    'eq_feather_hat': hd_feather,
    'eq_wolf_hood': hood(R('#b4c8ec', '#8098c4', '#586e9c', '#384a70', '#1c263e'), deco=hd_wolf),
    'eq_bandit_mask': hd_mask,
    'eq_flower_crown': hd_flowers,
    'eq_witch_hat': hd_witch,
    'eq_silver_circlet': circlet(SILVER, SAPH, glow_col=(150, 200, 255)),
    'eq_sage_mitre': ci_mitre,
    'eq_lucky_ribbon': ha_ribbon,
    'eq_slime_cap': ha_slime,
    'eq_skull_mask': ha_skull,
    'eq_dawn_tiara': ha_tiara,
    # 몸
    'eq_chainmail': ar_chain,
    'eq_thorn_plate': ar_thorn,
    'eq_golem_plate': ar_golem,
    'eq_border_plate': ar_border,
    'eq_bone_mail': ar_bone,
    'eq_wolf_coat': ar_wolf,
    'eq_shadow_garb': ar_shadow,
    'eq_phoenix_robe': robe(CRIM, AMBER, ro_phoenix, (255, 140, 60)),
    'eq_moon_robe': robe(MOON, SAPH, ro_moon, (170, 200, 255)),
    'eq_star_robe': robe(NIGHT, INDIGO, ro_star, (150, 140, 255)),
    'eq_traveler_cloak': cloak(R('#b89868', '#947448', '#705432', '#4c3820', '#281c0e'), GRIP, cl_travel),
    'eq_worldtree_mail': cloak(WOOD, MOSS, cl_tree, (140, 255, 140)),
    'eq_dawn_raiment': cloak(IVORY, ROSE, cl_dawn, (255, 225, 150)),
    # 장신구
    'eq_iron_bracer': tr_bracer,
    'eq_silver_earring': tr_earring,
    'eq_ruby_ring': ring(GOLD, CRIM, 'oval', (255, 90, 90)),
    'eq_ice_ring': ring(SILVER, JELLY, 'diamond', (130, 220, 255)),
    'eq_storm_ring': ring(IRON, AMBER, 'bolt', (255, 220, 110)),
    'eq_antidote_charm': charm(MOSS, ch_leaf, LEATHER),
    'eq_fireproof_charm': charm(SAPH, ch_flame),
    'eq_scholar_lens': tr_lens,
    'eq_vampire_ring': ring(OBSID, CRIM, 'square', (200, 20, 60)),
    'eq_berserk_ring': ring(IRON, BONE, 'skull', (255, 60, 40)),
    'eq_holy_rosary': tr_rosary,
    'eq_night_brooch': tr_brooch,
    'eq_clear_orb': tr_orb,
    'eq_swift_anklet': tr_anklet,
    'eq_treasure_compass': tr_compass,
    'eq_wolf_fang': tr_fang,
    'eq_moon_pendant': tr_moonpendant,
    'eq_thief_gloves': tr_gloves,
    'eq_hourglass': tr_hourglass,
    'eq_golem_core': tr_core,
    'eq_dawn_ring': ring(GOLD, ROSE, 'oval', (255, 220, 140), tr_dawnring),
    # 성흔석
    'eq_relic_ember': relic(MAGMA, g_flame, 'hex', (255, 110, 40)),
    'eq_relic_frost': relic(JELLY, g_ice, 'shard', (120, 220, 255), WHITE),
    'eq_relic_storm': relic(INDIGO, g_bolt, 'shard', (180, 160, 255), (255, 240, 140)),
    'eq_relic_light': relic(PUDD, g_sun, 'egg', (255, 240, 170), WHITE),
    'eq_relic_shadow': relic(NIGHT, g_moon, 'shard', (130, 90, 255)),
    'eq_relic_lion': relic(GOLD, g_paw, 'hex', (255, 210, 90), (120, 50, 10)),
    'eq_relic_spring': relic(TEAL, g_drop, 'drop', (110, 240, 220), WHITE),
    'eq_relic_feast': relic(MAHOG, g_pot, 'egg', (255, 170, 110), (255, 230, 170)),
    'eq_relic_fang': relic(CRIM, g_fang, 'hex', (255, 60, 80), (255, 235, 225)),
    'eq_relic_hunter': relic(FOREST, g_target, 'hex', (150, 220, 110), (240, 255, 180)),
    'eq_relic_wall': relic(STONE, g_wall, 'tablet', (220, 210, 190), (255, 240, 200)),
    'eq_relic_mirror': relic(SILVER, g_mirror, 'hex', (220, 235, 255), (60, 120, 200)),
    'eq_relic_gale': relic(SKY, g_wind, 'egg', (170, 225, 255), WHITE),
    'eq_relic_breaker': relic(IRON, g_break, 'tablet', (255, 190, 100), AMBER[1]),
    'eq_relic_bond': relic(ROSE, g_link, 'egg', (255, 150, 190), WHITE),
    'eq_relic_phoenix': relic(MAGMA, g_phoenix, 'star', (255, 140, 50), (255, 250, 210)),
    'eq_relic_seed': relic(WOOD, g_sprout, 'drop', (140, 255, 140), (190, 255, 150)),
    'eq_relic_tear': relic(MOON, g_moon, 'drop', (170, 210, 255), WHITE),
    'eq_relic_crown': relic(OBSID, g_crown, 'hex', (190, 120, 255), GOLD[1]),
    'eq_relic_abyss': relic(OBSID, g_eye, 'star', (255, 30, 100), (255, 90, 130)),
    # 소모품
    'it_ice_bomb': bomb(SAPH, bm_ice),
    'it_thunder_bomb': bomb(INDIGO, bm_bolt),
    'it_tonic_power': tonic(CRIM, tn_sword),
    'it_tonic_guard': tonic(SAPH, tn_shield),
    'it_spirit_tonic': tonic(MAHOG, tn_spirit),
    'it_feast': k_feast,
    'it_grilled_fish': k_fish,
    'it_elixir': k_elixir,
    'it_return_feather': k_feather,
    # 재료
    'mat_beast_hide': m_hide,
    'mat_beast_fang': m_fang,
    'mat_slime_jelly': m_jelly,
    'mat_iron_ore': ore(STONE, MAHOG),
    'mat_mana_shard': m_shard,
    'mat_star_ore': ore(NIGHT, PUDD, (200, 190, 255)),
    'mat_tree_heart': m_treeheart,
    'mat_moon_pearl': m_pearl,
    'mat_golem_heart': m_golemheart,
    'mat_king_bone': m_kingbone,
    'mat_abyss_crystal': m_abyss,
    # 중요한 물건
    'key_mine_key': k_minekey,
    'key_pudding': k_pudding,
    'key_old_locket': k_locket,
    'key_song_sheet': k_sheet,
    'key_star_map': k_starmap,
}


def paint_icon(item_id):
    img = new_icon()
    PAINTERS[item_id](img)
    return finish(img)


def build_equipment_icons_dict():
    clash = set(PAINTERS) & set(base.PAINTERS)
    if clash:
        raise SystemExit(f'기존 아이콘과 이름이 겹친다: {sorted(clash)}')
    out = {}
    for item_id in PAINTERS:
        png = write_png(os.path.join(base.OUT_DIR, f'{item_id}.png'), paint_icon(item_id))
        out[item_id] = 'data:image/png;base64,' + base64.b64encode(png).decode('ascii')
    return out


def patch_bundle(icons):
    """구워 둔 묶음에 새 아이콘만 더한다. 나머지 바이트는 그대로 둔다."""
    path = os.path.join(ROOT, 'dist', 'assets.bundle.js')
    with open(path, encoding='utf-8') as f:
        src = f.read()
    key = '"itemIcons":'
    start = src.index(key) + len(key)
    old, end = json.JSONDecoder().raw_decode(src, start)
    merged = {k: v for k, v in old.items() if k not in icons}
    merged.update(icons)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(src[:start] + json.dumps(merged, ensure_ascii=True, separators=(',', ':')) + src[end:])
    kept = sum(1 for k in base.PAINTERS if merged.get(k) == old.get(k))
    print(f'[equipment-icons] bundle: {len(old)} -> {len(merged)} icons, {kept}/{len(base.PAINTERS)} originals untouched')


if __name__ == '__main__':
    icons = build_equipment_icons_dict()
    print(f'[equipment-icons] painted {len(icons)} icons -> {base.OUT_DIR}')
    patch_bundle(icons)
    if len(sys.argv) > 1:
        saved = base.PAINTERS
        base.PAINTERS = {k: PAINTERS[k] for k in PAINTERS}
        base.write_contact_sheet(sys.argv[1], scale=3, cols=16)
        base.PAINTERS = saved
        print('[equipment-icons] contact sheet ->', sys.argv[1])
