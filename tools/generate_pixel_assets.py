#!/usr/bin/env python3
"""
32-bit Per-Pixel Texture & Chibi SD Sprite Bakery for 《홍연의 성흔: 에스텔리아 연대기》.
Preserves existing portraits/title art in assets/portraits/ and bakes high-craft
LoH4 / Astonishia Story R style ground tiles, architectural props, and 2.2-head
chibi SD sprites into dist/assets.bundle.js as compact indexed/RGBA PNG data URIs.
"""
import base64
import json
import os
import struct
import sys
import zlib
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from extract_sprites import (
    read_png_rgba,
    extract_quadrant,
    flood_fill_alpha_extract,
    fit_sprite_canvas,
    flip_horizontal,
    make_walk_frames,
    make_battle_poses,
    make_enemy_attack_pose,
    add_crimson_aura,
    composite_rgba,
    resize_rgba_area,
)
from generate_item_icons import build_item_icons_dict
from generate_equipment_icons import build_equipment_icons_dict

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PORTRAIT_DIR = os.path.join(ROOT, 'assets', 'portraits')
SHEETS_DIR = os.path.join(ROOT, 'assets', 'sheets')
DIST_DIR = os.path.join(ROOT, 'dist')
BUNDLE_PATH = os.path.join(DIST_DIR, 'assets.bundle.js')

REQUIRED_PORTRAITS = [
    'kaien', 'seria', 'raven', 'aira', 'valen',
    'npc_guild', 'npc_smith', 'npc_merchant', 'npc_priest', 'npc_elder', 'npc_girl',
    'npc_guard', 'npc_bard', 'statue_goddess', 'bandit_scout', 'cult_captain',
    'boss_corrupted_treant',
]

# Battle-only monster bust portraits derived from the monster sheets (sheet, qx, qy, bust-crop ratio, backdrop RGB)
ENEMY_PORTRAIT_SOURCES = {
    'slime_azure': ('monsters_1', 0, 0, 1.0, (18, 40, 66)),
    'wolf_wild': ('monsters_1', 1, 0, 0.95, (26, 36, 52)),
    'goblin_raider': ('monsters_1', 1, 1, 0.7, (26, 44, 34)),
    'treant_wild': ('monsters_2', 0, 0, 0.8, (24, 44, 30)),
    'skeleton_knight': ('monsters_2', 1, 0, 0.72, (30, 34, 54)),
    'cult_mage': ('monsters_2', 0, 1, 0.72, (44, 24, 62)),
    'stone_gargoyle': ('monsters_2', 1, 1, 0.85, (34, 36, 50)),
    'slime_king': ('bosses', 0, 0, 1.0, (18, 40, 66)),
}


def hex_rgba(h: str, a: int = 255) -> tuple[int, int, int, int]:
    s = h.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def ramp_rgba(hex_list: list[str]) -> list[tuple[int, int, int, int]]:
    return [hex_rgba(h) for h in hex_list]


PAL = {
    'skin': ramp_rgba(['#fff2e2', '#fcd6b8', '#eab08a', '#be7c5e', '#592e28']),
    'skinTan': ramp_rgba(['#f8dcc4', '#e3b38c', '#c68963', '#965c3e', '#472318']),
    'skinPale': ramp_rgba(['#fff5f8', '#f0dee4', '#d4bac4', '#a08492', '#462c3b']),
    'blush': hex_rgba('#f59894'),
    'hairHighlight': hex_rgba('#fffef6'),

    'hairAuburn': ramp_rgba(['#ff9c6e', '#e05838', '#ad3324', '#721d1c', '#380c12']),
    'hairBlonde': ramp_rgba(['#fff8ca', '#f8de7a', '#dfb248', '#ae7a26', '#583712']),
    'hairSilver': ramp_rgba(['#f6faff', '#d2def4', '#9aaed0', '#637398', '#2c3450']),
    'hairChestnut': ramp_rgba(['#d28e5c', '#a25e36', '#763e24', '#4e2416', '#28100c']),
    'hairValen': ramp_rgba(['#ffffff', '#e8eaf8', '#bcc2dc', '#7d83a4', '#383652']),
    'hairBrown': ramp_rgba(['#c09262', '#92643e', '#684226', '#452616', '#24120a']),
    'hairDark': ramp_rgba(['#707896', '#4a506c', '#30344c', '#1e2034', '#10101d']),

    'crimson': ramp_rgba(['#ff8690', '#e63c52', '#b81e36', '#7a1026', '#3d0716']),
    'navy': ramp_rgba(['#7eaaff', '#4270d6', '#274494', '#192a62', '#0d1438']),
    'steel': ramp_rgba(['#f2f8ff', '#c4d4ea', '#8a9ebb', '#586886', '#262f42']),
    'emerald': ramp_rgba(['#92f2ac', '#48c274', '#268e52', '#165c36', '#0a2e1d']),
    'gold': ramp_rgba(['#fff8b4', '#f6d458', '#d09e2a', '#966816', '#4a2e08']),
    'ivory': ramp_rgba(['#ffffff', '#f6f1e4', '#d8cfba', '#a89e8c', '#524942']),
    'purple': ramp_rgba(['#e2a2ff', '#a860ea', '#7236b0', '#481c78', '#210a3b']),
    'leather': ramp_rgba(['#dca472', '#ae7044', '#7e4a28', '#542d16', '#2a1409']),
    'goblin': ramp_rgba(['#b8de70', '#7eb244', '#548028', '#345418', '#182b0b']),
    'bone': ramp_rgba(['#fffdf2', '#e4dec6', '#bab195', '#877d64', '#423a2e']),
    'slime': ramp_rgba(['#bcf8ff', '#5ed4ff', '#2a98e6', '#165eb2', '#0a2b62']),
    'abyss': ramp_rgba(['#ffc6e8', '#ff3d80', '#aa1450', '#580834', '#24031c']),

    'grass': ramp_rgba(['#92cc56', '#62aa40', '#458632', '#2c5e24', '#163816']),
    'leaf': ramp_rgba(['#b8ea72', '#7cc848', '#469436', '#286426', '#143818']),
    'leafBright': hex_rgba('#d8f88c'),
    'pine': ramp_rgba(['#76d08e', '#409a64', '#266644', '#16402c', '#0b2218']),
    'dirt': ramp_rgba(['#e0c292', '#c2a26e', '#9e7f4e', '#745934', '#42301a']),
    'cobble': ramp_rgba(['#e6cba4', '#c5a276', '#9e7c54', '#725536', '#3d2c1c']),
    'water': ramp_rgba(['#dcf8ff', '#62d4ff', '#2b94e0', '#1c5ea8', '#10346c']),
    'wood': ramp_rgba(['#e8b67c', '#be844c', '#8e5a2e', '#60381a', '#321b0c']),
    'stone': ramp_rgba(['#d4dce8', '#a0acc0', '#6d7890', '#485068', '#222638']),
    'slate': ramp_rgba(['#78748e', '#4e4a64', '#302c44', '#1c182c', '#0c0a14']),
    'roofRed': ramp_rgba(['#ff947c', '#dc5246', '#a82f2f', '#701b22', '#380b10']),
    'roofBlue': ramp_rgba(['#92beff', '#4a78ce', '#2e4e98', '#1c326a', '#0e183a']),
    'roofGold': ramp_rgba(['#fff29e', '#eab838', '#bd821c', '#824e10', '#442406']),
    'ruinMoss': ramp_rgba(['#96c872', '#64964c', '#426b36', '#284522', '#142412']),
    'carpetRed': ramp_rgba(['#ff8890', '#da384c', '#a61c32', '#6e1022', '#3a0612']),
    'carpetBlue': ramp_rgba(['#8cb4ff', '#4074d6', '#244a9a', '#162d66', '#0b1638']),
    'curbStone': ramp_rgba(['#ffffff', '#ebe7dc', '#c9c2b2', '#948d7e', '#4d463e']),
    'ruinsStone': ramp_rgba(['#a8aebf', '#7d8398', '#545a70', '#383d50', '#1d202e']),
    'sanctumStone': ramp_rgba(['#72688d', '#4c4465', '#302945', '#1d172e', '#0e0a19']),
    'mortarIvory': hex_rgba('#eef2ec'),

    'fire': ramp_rgba(['#fff6c8', '#ffc43d', '#ff6b26', '#cc2418', '#5c080a']),
    'ice': ramp_rgba(['#ffffff', '#b8f4ff', '#58ccff', '#2882d6', '#143b78']),
    'lightning': ramp_rgba(['#ffffff', '#fff27a', '#66e6ff', '#2e90e8', '#1c3c82']),
    'holy': ramp_rgba(['#ffffff', '#fff4b8', '#ffdb58', '#d49a26', '#6b420c']),
    'dark': ramp_rgba(['#f0b8ff', '#b24aff', '#6e16b8', '#3a0866', '#16022e']),
    'heal': ramp_rgba(['#e8fff0', '#8affb8', '#34d878', '#16964c', '#0a4826']),

    'shadow': (12, 10, 26, 108),
    'shadowDeep': (10, 8, 22, 174),
    'outlineDark': hex_rgba('#161424'),
    'white': (255, 255, 255, 255),
}


# ---------- Compact Indexed/RGBA PNG Encoder ----------

def _png_chunk(tag: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(tag + data) & 0xFFFFFFFF
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', crc)


def encode_png_data_uri(rgba: np.ndarray) -> str:
    h, w, c = rgba.shape
    assert c == 4
    flat = rgba.reshape(-1, 4)
    # Pack RGBA into uint32 for ultra-fast unique palette extraction
    packed = (
        (flat[:, 0].astype(np.uint32) << 24)
        | (flat[:, 1].astype(np.uint32) << 16)
        | (flat[:, 2].astype(np.uint32) << 8)
        | flat[:, 3].astype(np.uint32)
    )
    uniq, inv = np.unique(packed, return_inverse=True)

    if len(uniq) <= 256:
        # 8-bit indexed PNG (color_type = 3) with PLTE + optional tRNS
        r = ((uniq >> 24) & 0xFF).astype(np.uint8)
        g = ((uniq >> 16) & 0xFF).astype(np.uint8)
        b = ((uniq >> 8) & 0xFF).astype(np.uint8)
        a = (uniq & 0xFF).astype(np.uint8)
        plte = np.stack([r, g, b], axis=1).tobytes()
        ihdr = struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)
        idx_img = inv.astype(np.uint8).reshape(h, w)
        raw = b''.join(b'\x00' + idx_img[y].tobytes() for y in range(h))
        idat = zlib.compress(raw, level=9)
        chunks = [_png_chunk(b'IHDR', ihdr), _png_chunk(b'PLTE', plte)]
        if np.any(a < 255):
            chunks.append(_png_chunk(b'tRNS', a.tobytes()))
        chunks.append(_png_chunk(b'IDAT', idat))
        chunks.append(_png_chunk(b'IEND', b''))
        png_bytes = b'\x89PNG\r\n\x1a\n' + b''.join(chunks)
    else:
        ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
        raw = b''.join(b'\x00' + rgba[y].tobytes() for y in range(h))
        idat = zlib.compress(raw, level=9)
        png_bytes = (
            b'\x89PNG\r\n\x1a\n'
            + _png_chunk(b'IHDR', ihdr)
            + _png_chunk(b'IDAT', idat)
            + _png_chunk(b'IEND', b'')
        )
    b64 = base64.b64encode(png_bytes).decode('ascii')
    return f'data:image/png;base64,{b64}'


# ---------- Low-level NumPy Pixel Primitives ----------

def new_canvas(w: int, h: int) -> np.ndarray:
    return np.zeros((h, w, 4), dtype=np.uint8)


def _blend_pixel(img: np.ndarray, x: int, y: int, color: tuple[int, int, int, int]) -> None:
    h, w, _ = img.shape
    if x < 0 or y < 0 or x >= w or y >= h:
        return
    a = color[3]
    if a == 0:
        return
    if a == 255:
        img[y, x] = color
        return
    sa = a / 255.0
    da = 1.0 - sa
    dst = img[y, x]
    out_r = int(color[0] * sa + dst[0] * da)
    out_g = int(color[1] * sa + dst[1] * da)
    out_b = int(color[2] * sa + dst[2] * da)
    out_a = min(255, int(a + dst[3] * da))
    img[y, x] = (out_r, out_g, out_b, out_a)


def px(img: np.ndarray, x: int, y: int, color: tuple[int, int, int, int]) -> None:
    _blend_pixel(img, int(round(x)), int(round(y)), color)


def rect(img: np.ndarray, x: int, y: int, rw: int, rh: int, color: tuple[int, int, int, int]) -> None:
    h, w, _ = img.shape
    x0 = max(0, int(round(x)))
    y0 = max(0, int(round(y)))
    x1 = min(w, int(round(x)) + int(round(rw)))
    y1 = min(h, int(round(y)) + int(round(rh)))
    if x1 <= x0 or y1 <= y0:
        return
    a = color[3]
    if a == 255:
        img[y0:y1, x0:x1] = color
    elif a > 0:
        sa = a / 255.0
        da = 1.0 - sa
        sub = img[y0:y1, x0:x1].astype(np.float32)
        sub[:, :, 0] = color[0] * sa + sub[:, :, 0] * da
        sub[:, :, 1] = color[1] * sa + sub[:, :, 1] * da
        sub[:, :, 2] = color[2] * sa + sub[:, :, 2] * da
        sub[:, :, 3] = np.minimum(255.0, a + sub[:, :, 3] * da)
        img[y0:y1, x0:x1] = sub.astype(np.uint8)


def hline(img: np.ndarray, x: int, y: int, length: int, color: tuple[int, int, int, int]) -> None:
    rect(img, x, y, length, 1, color)


def vline(img: np.ndarray, x: int, y: int, length: int, color: tuple[int, int, int, int]) -> None:
    rect(img, x, y, 1, length, color)


def outline_rect(img: np.ndarray, x: int, y: int, w: int, h: int, color: tuple[int, int, int, int]) -> None:
    if w <= 0 or h <= 0:
        return
    hline(img, x, y, w, color)
    hline(img, x, y + h - 1, w, color)
    vline(img, x, y, h, color)
    vline(img, x + w - 1, y, h, color)


def ellipse_fill(img: np.ndarray, cx: float, cy: float, rx: float, ry: float, color: tuple[int, int, int, int]) -> None:
    arx = max(0.5, float(rx))
    ary = max(0.5, float(ry))
    min_y = int(np.floor(cy - ary))
    max_y = int(np.ceil(cy + ary))
    for y in range(min_y, max_y + 1):
        dy = (y + 0.5 - cy) / ary
        inside = 1.0 - dy * dy
        if inside < 0:
            continue
        span = int(np.floor(arx * np.sqrt(inside)))
        sx = int(round(cx - span))
        width = max(1, span * 2 + 1)
        rect(img, sx, y, width, 1, color)


def circle_fill(img: np.ndarray, cx: float, cy: float, r: float, color: tuple[int, int, int, int]) -> None:
    ellipse_fill(img, cx, cy, r, r, color)


def outlined_rect(
    img: np.ndarray, x: int, y: int, w: int, h: int,
    fill: tuple[int, int, int, int], outline: tuple[int, int, int, int],
    hi: tuple[int, int, int, int] | None = None,
    shade: tuple[int, int, int, int] | None = None,
) -> None:
    rect(img, x, y + 1, w, h - 2, outline)
    rect(img, x + 1, y, w - 2, h, outline)
    rect(img, x + 1, y + 1, w - 2, h - 2, fill)
    if hi is not None and w > 3:
        hline(img, x + 1, y + 1, w - 2, hi)
    if shade is not None and h > 3:
        hline(img, x + 1, y + h - 2, w - 2, shade)


def hash2d(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    seed_mix = np.uint32((seed * 1442695041) & 0xFFFFFFFF)
    with np.errstate(over='ignore'):
        n = (x.astype(np.uint32) * np.uint32(374761393)
             + y.astype(np.uint32) * np.uint32(668265263)
             + seed_mix)
        n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
    return n ^ (n >> np.uint32(16))


# ---------- Per-Pixel Ground Tile Painters (32x32) ----------

def paint_grass(v: int, with_flowers: bool = False) -> np.ndarray:
    img = new_canvas(32, 32)
    g = PAL['grass']
    yy, xx = np.mgrid[:32, :32]
    # Seamless C1 periodic meadow harmonics (NO variant phase shift -> zero 32x32 grid seams!)
    wave = (
        np.sin(xx * (2 * np.pi / 32.0)) * 0.42
        + np.cos(yy * (2 * np.pi / 32.0)) * 0.42
        + np.sin((xx + yy) * (2 * np.pi / 16.0)) * 0.28
        + np.cos((xx - yy) * (2 * np.pi / 16.0)) * 0.16
    )
    h = hash2d(xx, yy, 100 + v * 31) & 15
    img[:, :] = g[2]
    img[wave > 0.36] = g[1]
    img[wave < -0.44] = g[3]
    img[(h == 0) & (wave > 0.05)] = g[1]
    img[(h == 1) & (wave < 0.05)] = g[3]
    img[h == 2] = PAL['dirt'][3]  # Tiny warm earth speckle

    blade_sets = [
        [(4, 6), (14, 5), (25, 10), (9, 17), (21, 20), (12, 28), (27, 26)],
        [(7, 4), (22, 7), (12, 13), (27, 15), (5, 22), (18, 25), (25, 29)],
        [(3, 10), (17, 6), (26, 12), (11, 20), (22, 23), (6, 28), (15, 27)],
        [(6, 8), (19, 4), (28, 9), (4, 18), (15, 16), (23, 27), (10, 25)],
    ][v]
    for bx, by in blade_sets:
        px(img, bx, by, g[3])
        px(img, bx - 1, by - 1, g[0])
        px(img, bx + 1, by - 1, g[1])
        px(img, bx, by - 2, g[1])

    if with_flowers:
        flowers = [
            (6 + (v % 2), 8, PAL['gold'][0], PAL['ivory'][0]),
            (21, 7 + (v % 2), PAL['crimson'][0], PAL['gold'][0]),
            (14, 19, PAL['ice'][1], PAL['gold'][0]),
            (25, 24, PAL['ivory'][0], PAL['gold'][1]),
            (7, 25, PAL['crimson'][1], PAL['ivory'][0]),
        ]
        for fx, fy, petal, center in flowers:
            px(img, fx, fy + 2, g[4])
            px(img, fx - 1, fy, petal)
            px(img, fx + 1, fy, petal)
            px(img, fx, fy - 1, petal)
            px(img, fx, fy + 1, petal)
            px(img, fx, fy, center)
    return img


def paint_dirt(v: int, is_path: bool = True) -> np.ndarray:
    img = new_canvas(32, 32)
    d = PAL['dirt']
    yy, xx = np.mgrid[:32, :32]
    # Seamless C1 periodic gravel harmonics across tile edges
    wave = (
        np.sin(xx * (2 * np.pi / 32.0)) * np.cos(yy * (2 * np.pi / 32.0)) * 0.75
        + np.sin((xx + yy) * (2 * np.pi / 16.0)) * 0.25
    )
    h = hash2d(xx, yy, 200 + v * 19 + (7 if is_path else 0)) & 31
    img[:, :] = d[1] if is_path else d[2]
    img[wave > 0.36] = d[0] if is_path else d[1]
    img[wave < -0.36] = d[2] if is_path else d[3]
    img[h < 3] = d[0] if is_path else d[1]
    img[(h >= 3) & (h < 6)] = d[3]
    for i in range(8):
        px0 = ((i * 11 + v * 7 + i * v * 3) % 26) + 3
        py0 = ((i * 17 + v * 5 + i * 3) % 26) + 3
        px(img, px0, py0, d[0])
        px(img, px0 + 1, py0 + 1, d[3])
    return img


def paint_cobble(v: int) -> np.ndarray:
    """LoH4 Diamond-Lattice Courtyard Stone (45-degree diagonal pavers with bevels)."""
    img = new_canvas(32, 32)
    c = PAL['cobble']
    yy, xx = np.mgrid[:32, :32]
    u = (xx + yy) & 15
    w = (xx - yy + 64) & 15
    cu = (xx + yy) // 16
    cw = (xx - yy + 64) // 16
    cell_hash = (cu * 7 + cw * 13 + v * 5) & 7
    grain = hash2d(xx, yy, 311 + v * 17) & 31

    img[:, :] = c[2]
    img[cell_hash < 2] = c[1]
    img[cell_hash >= 6] = c[3]
    # Soft directional dome gradient toward top-left of each diamond
    img[(u >= 2) & (u <= 5) & (w >= 2) & (w <= 6)] = c[1]
    img[grain == 0] = c[0]
    img[grain == 1] = c[3]
    # Top-left 1px highlight bevel & bottom-right shadow bevel
    img[(u == 15) | (w == 15)] = c[3]
    img[(u == 1) | (w == 1)] = c[0]
    # Recessed dark mortar lattice
    img[(u == 0) | (w == 0)] = c[4]
    return img


def paint_wall_stone(v: int) -> np.ndarray:
    """LoH4 Ivory-Mortar River-Cobble & Ashlar Parapet Wall."""
    img = new_canvas(32, 32)
    st = PAL['stone']
    img[:, :] = PAL['mortarIvory']

    # Beveled ashlar parapet cap (top 9px)
    rect(img, 0, 0, 32, 9, st[2])
    hline(img, 0, 0, 32, st[0])
    hline(img, 0, 1, 32, st[1])
    hline(img, 0, 7, 32, st[3])
    hline(img, 0, 8, 32, st[4])
    vline(img, (10 + v * 6) % 30, 1, 6, st[3])
    vline(img, (24 + v * 4) % 30, 1, 6, st[3])

    # Rounded 3D river cobbles embedded in bright ivory mortar
    yy, xx = np.mgrid[:32, :32]
    cobble_rows = [
        (13, 0, 4.4, 3.2),
        (20, 5, 4.4, 3.2),
        (27, 1, 4.4, 3.0),
    ]
    for r_idx, (cy, off, rx, ry) in enumerate(cobble_rows):
        for c_idx in range(-1, 4):
            cx = c_idx * 10 + off + 4 + ((r_idx + v + c_idx) % 2)
            dx = (xx - cx) / rx
            dy = (yy - cy) / ry
            dist2 = dx * dx + dy * dy
            inside = (dist2 <= 1.0) & (yy >= 9) & (yy < 31)
            if not np.any(inside):
                continue
            shade_val = -0.6 * dx - 0.7 * dy
            img[inside] = st[2] if (r_idx + c_idx) % 2 == 0 else st[1]
            img[inside & (shade_val > 0.25)] = st[0]
            img[inside & (shade_val < -0.25)] = st[3]
            img[inside & (dist2 > 0.62)] = st[4]
    hline(img, 0, 31, 32, st[4])
    return img


def paint_wall_wood(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    iv = PAL['ivory']
    wd = PAL['wood']
    st = PAL['stone']

    rect(img, 0, 0, 32, 32, iv[1])
    yy, xx = np.mgrid[:32, :32]
    h = hash2d(xx, yy, 405 + v * 13) & 15
    img[(h == 0) & (yy < 26)] = iv[2]
    img[(h == 1) & (yy < 26)] = iv[0]

    # Stone plinth
    rect(img, 0, 26, 32, 6, st[2])
    hline(img, 0, 26, 32, st[1])
    hline(img, 0, 31, 32, st[4])
    vline(img, 10, 27, 4, st[3])
    vline(img, 22, 27, 4, st[3])

    # Dark oak frame beams
    rect(img, 0, 0, 32, 3, wd[3])
    hline(img, 0, 0, 32, wd[2])
    vline(img, 0, 0, 26, wd[3])
    vline(img, 1, 0, 26, wd[2])
    vline(img, 30, 0, 26, wd[2])
    vline(img, 31, 0, 26, wd[3])
    rect(img, 0, 23, 32, 3, wd[3])

    if v % 2 == 1:
        rect(img, 7, 6, 18, 13, wd[4])
        rect(img, 8, 7, 16, 11, PAL['gold'][1])
        rect(img, 9, 8, 6, 4, PAL['gold'][0])
        vline(img, 15, 7, 11, wd[3])
        hline(img, 8, 12, 16, wd[3])
        rect(img, 6, 19, 20, 4, wd[2])
        px(img, 9, 18, PAL['crimson'][1])
        px(img, 15, 18, PAL['gold'][0])
        px(img, 21, 18, PAL['crimson'][0])
    else:
        vline(img, 15, 3, 20, wd[2])
        vline(img, 16, 3, 20, wd[3])
        hline(img, 2, 12, 28, wd[2])
        for i in range(9):
            px(img, 3 + i, 4 + i, wd[2])
            px(img, 28 - i, 4 + i, wd[2])
    return img


def paint_wood_floor(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    wd = PAL['wood']
    rect(img, 0, 0, 32, 32, wd[4])
    for row in range(4):
        y = row * 8
        rect(img, 0, y + 1, 32, 6, wd[1] if (row + v) % 2 == 0 else wd[2])
        hline(img, 0, y + 1, 32, wd[0])
        hline(img, 3, y + 4, 18, wd[1] if (row + v) % 2 != 0 else wd[0])
        seam = ((row * 9 + v * 7 + 12) % 26) + 3
        vline(img, seam, y + 1, 6, wd[4])
        px(img, seam - 2, y + 3, wd[3])
        px(img, seam + 2, y + 4, wd[3])
    return img


def paint_water(f: int) -> np.ndarray:
    img = new_canvas(32, 32)
    w = PAL['water']
    yy, xx = np.mgrid[:32, :32]
    phase = f * (2 * np.pi / 3.0)
    wave = np.sin(yy * (2 * np.pi / 16.0) + phase) + 0.5 * np.cos((xx + yy) * (2 * np.pi / 16.0) - phase)
    img[:, :] = w[3]
    img[wave > 0.1] = w[2]
    img[wave > 0.95] = w[1]
    shift = f * 5
    for row in range(4):
        y = row * 8 + 2
        x = (row * 9 + shift) % 24
        hline(img, x, y, 7, w[1])
        hline(img, x + 2, y, 3, w[0])
        hline(img, (x + 15) % 26, y + 4, 5, w[1])
    px(img, (6 + f * 7) % 30, 12, PAL['white'])
    px(img, (20 + f * 6) % 30, 26, PAL['white'])
    return img


def paint_wood_bridge() -> np.ndarray:
    img = new_canvas(32, 32)
    wd = PAL['wood']
    st = PAL['stone']
    wt = PAL['water']
    rect(img, 0, 0, 32, 32, wt[4])
    hline(img, 0, 1, 32, wt[2])
    hline(img, 0, 30, 32, wt[2])
    rect(img, 0, 3, 32, 26, wd[4])
    for x in range(1, 31, 5):
        rect(img, x, 5, 4, 22, wd[2])
        vline(img, x, 5, 22, wd[1])
        vline(img, x + 3, 5, 22, wd[3])
        px(img, x + 1, 7, st[3])
        px(img, x + 1, 24, st[3])
    hline(img, 0, 4, 32, st[3])
    hline(img, 0, 27, 32, st[3])
    for x in range(2, 30, 4):
        rect(img, x, 3, 2, 2, st[1])
        rect(img, x, 27, 2, 2, st[1])
    for bx, by in [(1, 1), (27, 1), (1, 26), (27, 26)]:
        rect(img, bx, by, 4, 5, st[4])
        rect(img, bx + 1, by + 1, 2, 3, st[1])
        px(img, bx + 1, by + 1, st[0])
    return img


def paint_vine_bridge() -> np.ndarray:
    img = new_canvas(32, 32)
    em = PAL['emerald']
    wt = PAL['water']
    rect(img, 0, 0, 32, 32, wt[4])
    rect(img, 0, 3, 32, 26, em[4])
    for x in range(0, 32, 4):
        rect(img, x, 4, 3, 24, em[2])
        hline(img, x, 7 + (x % 8), 4, em[1])
        hline(img, x, 20 - (x % 8), 4, em[0])
    hline(img, 0, 3, 32, em[0])
    hline(img, 0, 28, 32, em[3])
    px(img, 8, 12, PAL['heal'][0])
    px(img, 22, 18, PAL['heal'][0])
    return img


def paint_stone_floor(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    s = PAL['stone']
    rect(img, 0, 0, 32, 32, s[3])
    for r in range(2):
        for c in range(2):
            sx = c * 16 + 1
            sy = r * 16 + 1
            rect(img, sx, sy, 14, 14, s[2] if (r + c + v) % 2 == 0 else s[1])
            hline(img, sx, sy, 14, s[0])
            vline(img, sx, sy, 14, s[0])
            hline(img, sx, sy + 13, 14, s[4])
            vline(img, sx + 13, sy, 14, s[4])
    px(img, 6 + v * 3, 7, s[4])
    px(img, 7 + v * 3, 8, s[4])
    px(img, 22, 24, PAL['ruinMoss'][2])
    return img


def paint_cathedral_floor() -> np.ndarray:
    img = new_canvas(32, 32)
    iv = PAL['ivory']
    gd = PAL['gold']
    rect(img, 0, 0, 32, 32, iv[3])
    rect(img, 1, 1, 14, 14, iv[0])
    rect(img, 17, 1, 14, 14, iv[1])
    rect(img, 1, 17, 14, 14, iv[1])
    rect(img, 17, 17, 14, 14, iv[0])
    for cx, cy in [(16, 16), (0, 0), (31, 0), (0, 31), (31, 31)]:
        rect(img, max(0, cx - 2), max(0, cy - 2), 4, 4, gd[2])
        px(img, cx, cy, gd[0])
    return img


def paint_carpet(is_red: bool) -> np.ndarray:
    img = new_canvas(32, 32)
    rp = PAL['carpetRed'] if is_red else PAL['carpetBlue']
    gd = PAL['gold']
    rect(img, 0, 0, 32, 32, rp[3])
    rect(img, 1, 1, 30, 30, rp[2])
    outline_rect(img, 2, 2, 28, 28, gd[2])
    outline_rect(img, 3, 3, 26, 26, rp[1])
    rect(img, 12, 12, 8, 8, rp[3])
    rect(img, 13, 13, 6, 6, rp[1])
    px(img, 15, 15, gd[0])
    px(img, 16, 16, gd[0])
    return img


def paint_tree_base(v: int) -> np.ndarray:
    img = paint_grass(v, False)
    wd = PAL['wood']
    ellipse_fill(img, 16, 22, 13, 8, PAL['shadow'])
    rect(img, 9, 0, 14, 24, wd[4])
    rect(img, 10, 0, 12, 23, wd[2])
    vline(img, 12, 0, 22, wd[1])
    vline(img, 19, 0, 23, wd[3])
    rect(img, 6, 20, 6, 6, wd[3])
    rect(img, 20, 20, 6, 6, wd[3])
    px(img, 8, 21, PAL['ruinMoss'][1])
    px(img, 23, 22, PAL['ruinMoss'][1])
    return img


def paint_hedge(v: int) -> np.ndarray:
    img = paint_grass(v, False)
    cb = PAL['curbStone']
    lf = PAL['leaf']
    rect(img, 1, 22, 30, 9, cb[4])
    rect(img, 2, 23, 28, 7, cb[1])
    hline(img, 2, 23, 28, cb[0])
    ellipse_fill(img, 16, 14, 14, 11, lf[4])
    ellipse_fill(img, 16, 13, 13, 10, lf[2])
    ellipse_fill(img, 11, 10, 6, 5, lf[1])
    ellipse_fill(img, 21, 11, 6, 5, lf[1])
    px(img, 10, 8, lf[0])
    px(img, 20, 9, lf[0])
    px(img, 16, 14, PAL['crimson'][0])
    return img


def paint_cliff(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    st = PAL['stone']
    d = PAL['dirt']
    g = PAL['grass']
    # Rugged granite-and-earth escarpment with overhanging grass tufts
    rect(img, 0, 0, 32, 32, d[4])
    rect(img, 0, 0, 32, 8, g[2])
    hline(img, 0, 0, 32, g[0])
    hline(img, 0, 6, 32, g[3])
    for tx in range(2, 30, 5):
        px(img, tx + (v % 2), 7, g[2])
        px(img, tx + 1, 8, g[4])
    # Craggy multi-layer rock ledges
    rect(img, 0, 8, 32, 24, d[3])
    ellipse_fill(img, 8, 16, 7, 6, st[4])
    ellipse_fill(img, 8, 15, 6, 5, d[2])
    hline(img, 4, 11, 7, d[0])
    ellipse_fill(img, 23, 18, 8, 7, st[4])
    ellipse_fill(img, 23, 17, 7, 6, d[2])
    hline(img, 18, 12, 8, d[0])
    ellipse_fill(img, 14, 26, 9, 5, d[4])
    ellipse_fill(img, 14, 25, 8, 4, d[2])
    hline(img, 9, 22, 8, d[1])
    px(img, 16, 15, st[4])
    px(img, 26 + (v % 3), 25, PAL['ruinMoss'][2])
    return img


def paint_ruins_floor(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    rs = PAL['ruinsStone']
    m = PAL['ruinMoss']
    rect(img, 0, 0, 32, 32, rs[4])
    rect(img, 1, 1, 14, 14, rs[2])
    rect(img, 17, 1, 14, 14, rs[3])
    rect(img, 1, 17, 14, 14, rs[3])
    rect(img, 17, 17, 14, 14, rs[2])
    hline(img, 1, 1, 14, rs[1])
    hline(img, 17, 17, 14, rs[1])
    px(img, 6, 8, rs[4])
    px(img, 7, 9, rs[4])
    rect(img, 19 + v, 4, 4, 3, m[2])
    px(img, 20 + v, 4, m[0])
    px(img, 4, 24, m[1])
    return img


def paint_wall_ruins(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    rs = PAL['ruinsStone']
    m = PAL['ruinMoss']
    rect(img, 0, 0, 32, 32, rs[4])
    rect(img, 0, 0, 32, 7, rs[1])
    hline(img, 0, 0, 32, rs[0])
    rect(img, 1, 8, 14, 10, rs[2])
    rect(img, 17, 8, 14, 10, rs[3])
    rect(img, 1, 20, 20, 11, rs[3])
    rect(img, 23, 20, 8, 11, rs[2])
    rect(img, 2, 7, 6, 4, m[2])
    px(img, 3, 8, m[0])
    rect(img, 21, 24, 5, 4, m[2])
    rect(img, 14, 15, 4, 6, PAL['slate'][4])
    rect(img, 14, 11, 4, 4, PAL['fire'][2])
    rect(img, 15, 11, 2, 3, PAL['fire'][0])
    return img


def paint_sanctum_floor(v: int) -> np.ndarray:
    img = new_canvas(32, 32)
    ss = PAL['sanctumStone']
    ab = PAL['abyss']
    rect(img, 0, 0, 32, 32, ss[3])
    rect(img, 1, 1, 30, 30, ss[2])
    outline_rect(img, 2, 2, 28, 28, ss[4])
    outline_rect(img, 5, 5, 22, 22, PAL['purple'][3])
    px(img, 5, 5, ab[1])
    px(img, 26, 5, ab[1])
    px(img, 5, 26, ab[1])
    px(img, 26, 26, ab[1])
    rect(img, 14, 14, 4, 4, PAL['purple'][2])
    px(img, 15, 15, ab[0])
    if v % 2 == 1:
        px(img, 10, 10, ab[2])
        px(img, 21, 21, ab[2])
    return img


def paint_wall_sanctum() -> np.ndarray:
    img = new_canvas(32, 32)
    ss = PAL['sanctumStone']
    ab = PAL['abyss']
    rect(img, 0, 0, 32, 32, ss[4])
    rect(img, 0, 0, 32, 8, ss[1])
    hline(img, 0, 0, 32, ss[0])
    rect(img, 2, 10, 12, 18, ss[2])
    rect(img, 18, 10, 12, 18, ss[2])
    hline(img, 3, 14, 26, ab[3])
    rect(img, 14, 12, 4, 8, ab[2])
    px(img, 15, 15, ab[0])
    hline(img, 0, 30, 32, ss[4])
    return img


def paint_abyss_chasm(f: int) -> np.ndarray:
    img = new_canvas(32, 32)
    ab = PAL['abyss']
    sl = PAL['slate']
    rect(img, 0, 0, 32, 32, sl[4])
    rect(img, 2, 2, 28, 28, (8, 4, 16, 255))
    rc = ab[2] if f == 0 else ab[1] if f == 1 else ab[0]
    hline(img, 4, 8 + f, 10, ab[3])
    hline(img, 7, 9 + f, 5, rc)
    hline(img, 16, 21 - f, 11, ab[3])
    hline(img, 19, 20 - f, 6, rc)
    px(img, 12, 15, ab[1])
    px(img, 24, 11, rc)
    return img


# ---------- Decor & Overhead Painters ----------

def paint_decor(decor_id: str, f: int = 0) -> np.ndarray:
    if decor_id == 'tree_canopy':
        img = new_canvas(56, 48)
        lf = PAL['leaf']
        # 6-tone lush overlapping oak leaf clusters with deep underside shadow
        ellipse_fill(img, 28, 28, 25, 17, lf[4])
        ellipse_fill(img, 16, 28, 13, 12, lf[4])
        ellipse_fill(img, 40, 28, 13, 12, lf[4])
        ellipse_fill(img, 28, 23, 23, 15, lf[3])
        ellipse_fill(img, 15, 22, 11, 10, lf[2])
        ellipse_fill(img, 41, 22, 11, 10, lf[2])
        ellipse_fill(img, 28, 17, 17, 12, lf[2])
        ellipse_fill(img, 20, 14, 10, 8, lf[1])
        ellipse_fill(img, 36, 15, 9, 7, lf[1])
        ellipse_fill(img, 27, 9, 10, 6, lf[0])
        ellipse_fill(img, 17, 11, 5, 3, lf[0])
        # Sunlit leaf pixel clusters
        for lx, ly in [(22, 7), (25, 6), (29, 8), (15, 10), (35, 12), (12, 17), (41, 17)]:
            px(img, lx, ly, PAL['leafBright'])
            px(img, lx + 1, ly + 1, lf[0])
        return img

    if decor_id == 'pine_canopy':
        img = new_canvas(56, 48)
        pn = PAL['pine']
        for y in range(3, 44):
            tier = y % 13
            half = min(25, int(y * 0.45 + tier * 0.75))
            hline(img, 28 - half, y, half * 2, pn[4])
            if half > 2:
                hline(img, 28 - half + 1, y, half * 2 - 2, pn[1] if y < 18 else pn[2])
                hline(img, 28 - half + 2, y, max(1, half - 2), pn[0])
        return img

    if decor_id == 'fountain':
        img = new_canvas(48, 48)
        st = PAL['stone']
        wt = PAL['water']
        ellipse_fill(img, 24, 30, 22, 16, PAL['shadow'])
        ellipse_fill(img, 24, 27, 21, 15, st[4])
        ellipse_fill(img, 24, 26, 20, 14, st[1])
        ellipse_fill(img, 24, 25, 18, 12, st[0])
        ellipse_fill(img, 24, 26, 16, 10, wt[3])
        ellipse_fill(img, 24, 25, 14, 8, wt[2])
        hline(img, 13 + f, 28, 7, wt[1])
        hline(img, 27 - f, 30, 8, wt[1])
        rect(img, 20, 13, 8, 15, st[4])
        rect(img, 21, 13, 6, 14, st[1])
        vline(img, 22, 13, 13, st[0])
        ellipse_fill(img, 24, 15, 9, 4, st[4])
        ellipse_fill(img, 24, 14, 8, 3, st[0])
        ellipse_fill(img, 24, 14, 5, 2, wt[1])
        rect(img, 22, 8, 4, 6, st[2])
        px(img, 23, 4 + (f % 2), PAL['white'])
        px(img, 24, 3 + (f % 2), wt[0])
        px(img, 19, 7 + f, wt[0])
        px(img, 28, 7 + f, wt[0])
        px(img, 16, 11 + ((f + 1) % 3), PAL['white'])
        px(img, 31, 11 + ((f + 1) % 3), PAL['white'])
        px(img, 14, 20 + f, wt[0])
        px(img, 33, 20 + f, wt[0])
        return img

    img = new_canvas(32, 32)
    if decor_id == 'tree_trunk':
        wd = PAL['wood']
        ellipse_fill(img, 16, 28, 10, 3, PAL['shadow'])
        rect(img, 10, 0, 12, 27, wd[4])
        rect(img, 11, 0, 10, 26, wd[2])
        vline(img, 12, 0, 25, wd[1])
        vline(img, 19, 0, 26, wd[3])
        rect(img, 7, 23, 5, 5, wd[3])
        rect(img, 20, 23, 5, 5, wd[3])
        px(img, 9, 23, PAL['ruinMoss'][1])
        px(img, 22, 24, PAL['ruinMoss'][1])
    elif decor_id == 'pine_trunk':
        wd = PAL['wood']
        pn = PAL['pine']
        ellipse_fill(img, 16, 28, 9, 3, PAL['shadow'])
        rect(img, 12, 6, 8, 22, wd[4])
        rect(img, 13, 6, 6, 21, wd[3])
        vline(img, 14, 6, 21, wd[2])
        ellipse_fill(img, 16, 8, 12, 6, pn[4])
        ellipse_fill(img, 16, 7, 10, 5, pn[2])
    elif decor_id == 'house_wall':
        return paint_wall_wood(0)
    elif decor_id == 'house_window':
        return paint_wall_wood(1)
    elif decor_id == 'house_door':
        wd = PAL['wood']
        rect(img, 0, 0, 32, 32, PAL['ivory'][1])
        rect(img, 0, 28, 32, 4, PAL['stone'][3])
        rect(img, 6, 6, 20, 25, wd[4])
        rect(img, 8, 8, 16, 23, wd[2])
        vline(img, 12, 8, 22, wd[3])
        vline(img, 16, 8, 22, wd[3])
        vline(img, 20, 8, 22, wd[3])
        rect(img, 20, 18, 2, 3, PAL['gold'][0])
        hline(img, 7, 30, 18, PAL['stone'][1])
    elif decor_id in ('roof_red', 'roof_blue', 'roof_gold'):
        rf = PAL['roofRed'] if decor_id == 'roof_red' else PAL['roofBlue'] if decor_id == 'roof_blue' else PAL['roofGold']
        rect(img, 0, 0, 32, 32, rf[3])
        for y in range(0, 32, 6):
            hline(img, 0, y, 32, rf[4])
            rect(img, 0, y + 1, 32, 4, rf[2])
            hline(img, 0, y + 1, 32, rf[0])
            hline(img, 0, y + 2, 32, rf[1])
            for x in range(0 if y % 12 == 0 else 4, 32, 8):
                vline(img, x, y + 1, 4, rf[4])
        hline(img, 0, 31, 32, rf[4])
    elif decor_id == 'cathedral_wall':
        iv = PAL['ivory']
        rect(img, 0, 0, 32, 32, iv[2])
        rect(img, 0, 0, 32, 4, PAL['gold'][2])
        hline(img, 0, 1, 32, PAL['gold'][0])
        for x in range(4, 30, 8):
            rect(img, x, 5, 4, 24, iv[1])
            vline(img, x, 5, 24, iv[0])
            vline(img, x + 3, 5, 24, iv[3])
        rect(img, 0, 28, 32, 4, iv[3])
    elif decor_id == 'cathedral_glass':
        rect(img, 0, 0, 32, 32, PAL['ivory'][2])
        rect(img, 5, 3, 22, 26, PAL['navy'][4])
        rect(img, 7, 5, 18, 22, PAL['water'][2])
        rect(img, 13, 6, 6, 20, PAL['gold'][1])
        rect(img, 8, 12, 16, 5, PAL['crimson'][1])
        circle_fill(img, 16, 14, 4, PAL['gold'][0])
        px(img, 16, 14, PAL['white'])
    elif decor_id == 'torch_wall':
        rect(img, 0, 0, 32, 32, PAL['stone'][3])
        rect(img, 13, 15, 6, 10, PAL['slate'][4])
        rect(img, 12, 13, 8, 3, PAL['slate'][2])
        hs = -1 if f == 1 else 1 if f == 2 else 0
        circle_fill(img, 16, 10, 4, PAL['fire'][2])
        circle_fill(img, 16 + hs, 9, 2, PAL['fire'][1])
        px(img, 16 + hs, 8, PAL['fire'][0])
    elif decor_id in ('signpost', 'sign'):
        wd = PAL['wood']
        ellipse_fill(img, 16, 28, 7, 2, PAL['shadow'])
        rect(img, 14, 12, 4, 16, wd[4])
        rect(img, 15, 12, 2, 15, wd[2])
        rect(img, 5, 6, 22, 11, wd[4])
        rect(img, 6, 7, 20, 9, wd[1])
        hline(img, 6, 7, 20, wd[0])
        hline(img, 8, 10, 14, wd[3])
        hline(img, 8, 13, 10, wd[3])
    elif decor_id == 'bush':
        lf = PAL['leaf']
        ellipse_fill(img, 16, 26, 12, 4, PAL['shadow'])
        ellipse_fill(img, 16, 18, 12, 9, lf[4])
        ellipse_fill(img, 16, 17, 11, 8, lf[2])
        ellipse_fill(img, 12, 14, 6, 5, lf[1])
        ellipse_fill(img, 20, 15, 5, 4, lf[1])
        px(img, 11, 12, lf[0])
        px(img, 19, 13, lf[0])
        px(img, 22, 18, PAL['crimson'][0])
    elif decor_id == 'rock':
        st = PAL['stone']
        ellipse_fill(img, 16, 27, 12, 4, PAL['shadow'])
        ellipse_fill(img, 16, 19, 11, 8, st[4])
        ellipse_fill(img, 15, 18, 10, 7, st[2])
        ellipse_fill(img, 13, 15, 6, 4, st[1])
        hline(img, 10, 13, 5, st[0])
        px(img, 20, 22, PAL['ruinMoss'][2])
    elif decor_id in ('pillar', 'pillar_base'):
        st = PAL['stone']
        ellipse_fill(img, 16, 28, 11, 3, PAL['shadow'])
        rect(img, 6, 22, 20, 9, st[4])
        rect(img, 7, 23, 18, 7, st[2])
        hline(img, 7, 23, 18, st[0])
        rect(img, 9, 0, 14, 23, st[4])
        rect(img, 10, 0, 12, 23, st[2])
        vline(img, 12, 0, 23, st[0])
        vline(img, 19, 0, 23, st[3])
    elif decor_id == 'pillar_top':
        st = PAL['stone']
        rect(img, 4, 2, 24, 10, st[4])
        rect(img, 5, 3, 22, 8, st[1])
        hline(img, 5, 3, 22, st[0])
        rect(img, 9, 12, 14, 20, st[4])
        rect(img, 10, 12, 12, 20, st[2])
        vline(img, 12, 12, 20, st[0])
    elif decor_id == 'altar':
        sl = PAL['slate']
        ellipse_fill(img, 16, 28, 13, 3, PAL['shadow'])
        rect(img, 3, 10, 26, 18, sl[4])
        rect(img, 4, 11, 24, 16, sl[2])
        hline(img, 4, 11, 24, sl[0])
        rect(img, 11, 13, 10, 14, PAL['crimson'][2])
        hline(img, 12, 13, 8, PAL['gold'][1])
        circle_fill(img, 16, 19, 2, PAL['abyss'][0])
    elif decor_id == 'barrier_seal':
        ab = PAL['abyss']
        rect(img, 0, 0, 32, 32, (ab[3][0], ab[3][1], ab[3][2], 122))
        outline_rect(img, 2, 2, 28, 28, ab[1])
        circle_fill(img, 16, 16, 7 + (f % 2), (ab[1][0], ab[1][1], ab[1][2], 140))
        circle_fill(img, 16, 16, 4, ab[0])
        px(img, 16, 16, PAL['white'])
    elif decor_id == 'gate_closed':
        st = PAL['stone']
        rect(img, 0, 0, 32, 32, st[4])
        rect(img, 2, 2, 28, 4, st[2])
        hline(img, 2, 2, 28, st[0])
        for x in range(4, 30, 6):
            rect(img, x, 6, 3, 25, st[3])
            vline(img, x, 6, 25, st[1])
        hline(img, 2, 14, 28, st[2])
        hline(img, 2, 24, 28, st[2])
        rect(img, 13, 13, 6, 5, PAL['gold'][2])
        px(img, 15, 15, PAL['crimson'][1])
    elif decor_id == 'gate_open':
        st = PAL['stone']
        rect(img, 0, 0, 6, 32, st[4])
        rect(img, 1, 1, 4, 30, st[2])
        rect(img, 26, 0, 6, 32, st[4])
        rect(img, 27, 1, 4, 30, st[2])
        hline(img, 0, 0, 32, st[3])
    elif decor_id == 'vine_barrier':
        lf = PAL['leaf']
        ab = PAL['abyss']
        ellipse_fill(img, 16, 16, 14, 11, lf[4])
        for i in range(6):
            hline(img, 3, 6 + i * 4, 26, lf[2])
            hline(img, 4, 5 + i * 4, 24, lf[1])
        px(img, 9, 10, ab[1])
        px(img, 21, 16, ab[1])
        px(img, 14, 22, ab[0])
    elif decor_id == 'vine_bridge':
        em = PAL['emerald']
        hline(img, 0, 4, 32, em[0])
        hline(img, 0, 27, 32, em[0])
        for x in range(2, 30, 6):
            px(img, x, 6, PAL['heal'][0])
            px(img, x + 2, 25, PAL['heal'][0])
    elif decor_id in ('fence', 'wooden_fence'):
        wd = PAL['wood']
        ellipse_fill(img, 16, 28, 13, 2, PAL['shadow'])
        rect(img, 0, 12, 32, 4, wd[4])
        rect(img, 0, 13, 32, 2, wd[1])
        rect(img, 0, 20, 32, 4, wd[4])
        rect(img, 0, 21, 32, 2, wd[2])
        rect(img, 3, 5, 5, 24, wd[4])
        rect(img, 4, 6, 3, 22, wd[1])
        px(img, 5, 5, wd[0])
        rect(img, 24, 5, 5, 24, wd[4])
        rect(img, 25, 6, 3, 22, wd[1])
        px(img, 26, 5, wd[0])
    elif decor_id == 'barrel':
        wd = PAL['wood']
        st = PAL['steel']
        ellipse_fill(img, 16, 28, 10, 3, PAL['shadow'])
        ellipse_fill(img, 16, 17, 10, 12, wd[4])
        ellipse_fill(img, 16, 17, 9, 11, wd[2])
        rect(img, 11, 7, 4, 20, wd[1])
        vline(img, 12, 8, 18, wd[0])
        vline(img, 16, 7, 20, wd[3])
        vline(img, 20, 8, 18, wd[3])
        ellipse_fill(img, 16, 9, 7, 3, wd[1])
        ellipse_fill(img, 16, 9, 5, 2, wd[0])
        hline(img, 7, 13, 18, st[4])
        hline(img, 7, 14, 18, st[2])
        hline(img, 7, 22, 18, st[4])
        hline(img, 7, 23, 18, st[2])
    elif decor_id == 'crate':
        wd = PAL['wood']
        ellipse_fill(img, 16, 28, 11, 3, PAL['shadow'])
        rect(img, 5, 7, 22, 21, wd[4])
        rect(img, 6, 8, 20, 19, wd[2])
        hline(img, 6, 8, 20, wd[0])
        outline_rect(img, 8, 10, 16, 15, wd[3])
        for i in range(12):
            px(img, 9 + i, 11 + i, wd[1])
            px(img, 10 + i, 11 + i, wd[3])
        px(img, 7, 9, PAL['steel'][1])
        px(img, 24, 9, PAL['steel'][1])
    elif decor_id == 'shop_counter':
        wd = PAL['wood']
        iv = PAL['ivory']
        ellipse_fill(img, 16, 28, 15, 3, PAL['shadow'])
        rect(img, 1, 9, 30, 19, wd[4])
        rect(img, 2, 10, 28, 5, wd[0])
        rect(img, 2, 15, 28, 12, wd[2])
        rect(img, 6, 10, 9, 6, iv[0])
        hline(img, 7, 12, 3, PAL['slate'][3])
        hline(img, 11, 12, 3, PAL['slate'][3])
        rect(img, 20, 7, 5, 6, PAL['slime'][2])
        px(img, 22, 6, PAL['gold'][0])
    elif decor_id == 'flower_planter':
        st = PAL['stone']
        lf = PAL['leaf']
        ellipse_fill(img, 16, 27, 13, 3, PAL['shadow'])
        # Carved shaded stone planter box with recessed soil bed
        rect(img, 3, 16, 26, 12, st[4])
        rect(img, 4, 17, 24, 10, st[2])
        hline(img, 4, 17, 24, st[0])
        hline(img, 4, 26, 24, st[3])
        rect(img, 5, 19, 22, 3, PAL['dirt'][4])
        # Multi-tone forest shrub clusters (rich deep olive-emerald, never neon)
        ellipse_fill(img, 16, 14, 11, 7, lf[4])
        ellipse_fill(img, 11, 14, 6, 5, lf[3])
        ellipse_fill(img, 21, 14, 6, 5, lf[3])
        ellipse_fill(img, 16, 12, 8, 5, lf[2])
        ellipse_fill(img, 13, 10, 4, 3, lf[1])
        ellipse_fill(img, 19, 11, 4, 3, lf[1])
        px(img, 13, 9, lf[0])
        px(img, 20, 10, lf[0])
        for fx, fy, col in [(9, 13, PAL['crimson'][0]), (16, 10, PAL['gold'][0]), (23, 13, PAL['ice'][1])]:
            px(img, fx, fy, col)
            px(img, fx + 1, fy, col)
            px(img, fx, fy - 1, PAL['white'])
    elif decor_id == 'lamp':
        st = PAL['slate']
        gd = PAL['gold']
        ellipse_fill(img, 16, 29, 7, 2, PAL['shadow'])
        rect(img, 12, 24, 8, 5, PAL['stone'][3])
        rect(img, 15, 11, 2, 14, st[3])
        rect(img, 12, 4, 8, 8, st[4])
        rect(img, 13, 5, 6, 6, gd[1])
        rect(img, 14, 6, 4, 4, gd[0])
        px(img, 15, 7, PAL['white'])
        hline(img, 11, 3, 10, st[2])
    elif decor_id == 'statue':
        iv = PAL['ivory']
        st = PAL['stone']
        ellipse_fill(img, 16, 28, 11, 3, PAL['shadow'])
        rect(img, 6, 21, 20, 8, st[4])
        rect(img, 7, 22, 18, 6, st[1])
        hline(img, 8, 23, 16, PAL['gold'][1])
        rect(img, 7, 8, 5, 10, iv[2])
        rect(img, 20, 8, 5, 10, iv[2])
        rect(img, 12, 9, 8, 13, iv[0])
        circle_fill(img, 16, 6, 3, iv[0])
        px(img, 16, 2, PAL['gold'][0])
    elif decor_id == 'brazier':
        gd = PAL['gold']
        fr = PAL['fire']
        ellipse_fill(img, 16, 28, 10, 3, PAL['shadow'])
        rect(img, 9, 21, 3, 7, PAL['slate'][4])
        rect(img, 20, 21, 3, 7, PAL['slate'][4])
        rect(img, 7, 15, 18, 7, gd[4])
        rect(img, 8, 16, 16, 5, gd[2])
        hline(img, 8, 16, 16, gd[0])
        shift = -1 if f == 1 else 1 if f == 2 else 0
        circle_fill(img, 16, 12, 5, fr[2])
        circle_fill(img, 16 + shift, 10, 3, fr[1])
        px(img, 16 + shift, 7, fr[0])
        px(img, 13 - shift, 6, fr[0])
    elif decor_id in ('stairs_up', 'stairs_down'):
        st = PAL['stone']
        up = decor_id == 'stairs_up'
        rect(img, 0, 0, 32, 32, st[4])
        for step in range(5):
            y = step * 6 + 1
            s_idx = min(3, step) if up else max(0, 3 - step)
            rect(img, 2, y, 28, 5, st[s_idx])
            hline(img, 2, y, 28, st[0] if up else st[2])
    return img


# ---------- 2.2-Head Chibi SD Character Painters ----------

BLACKSMITH_CFG = {
    'skin': PAL['skinTan'], 'hair': PAL['hairDark'], 'hairStyle': 'bandana',
    'headband': PAL['crimson'], 'eyeColor': hex_rgba('#362418'),
    'tunic': PAL['stone'], 'trim': PAL['leather'], 'apron': PAL['leather'],
    'pants': PAL['slate'], 'boots': PAL['leather'],
    'weapon': 'hammer', 'weaponColor': PAL['steel'], 'castElement': 'fire',
}

HUMANOIDS = {
    'kaien': {
        'skin': PAL['skin'], 'hair': PAL['hairAuburn'], 'hairStyle': 'spiky',
        'eyeColor': hex_rgba('#b85c18'), 'rosyCheeks': True,
        'tunic': PAL['navy'], 'trim': PAL['gold'], 'pants': PAL['slate'],
        'boots': PAL['leather'], 'armor': PAL['steel'], 'scarf': PAL['crimson'],
        'weapon': 'sword', 'weaponColor': PAL['steel'], 'castElement': 'fire',
    },
    'seria': {
        'skin': PAL['skin'], 'hair': PAL['hairBlonde'], 'hairStyle': 'long_braid',
        'eyeColor': hex_rgba('#2ea86e'), 'rosyCheeks': True,
        'tunic': PAL['ivory'], 'trim': PAL['gold'], 'pants': PAL['ivory'],
        'boots': PAL['leather'], 'sash': PAL['navy'], 'brooch': PAL['crimson'],
        'robe': True, 'weapon': 'staff', 'weaponColor': PAL['ice'], 'castElement': 'holy',
    },
    'raven': {
        'skin': PAL['skinPale'], 'hair': PAL['hairSilver'], 'hairStyle': 'swept',
        'eyeColor': hex_rgba('#7e48d8'),
        'tunic': PAL['navy'], 'trim': PAL['gold'], 'pants': PAL['slate'],
        'boots': PAL['slate'], 'cape': PAL['navy'], 'collar': True, 'quiver': True,
        'weapon': 'bow', 'weaponColor': PAL['wood'], 'castElement': 'dark',
    },
    'aira': {
        'skin': PAL['skin'], 'hair': PAL['hairChestnut'], 'hairStyle': 'bob_feather',
        'eyeColor': hex_rgba('#c48622'), 'rosyCheeks': True,
        'tunic': PAL['emerald'], 'trim': PAL['leather'], 'armor': PAL['leather'],
        'pants': PAL['slate'], 'boots': PAL['leather'], 'featherClip': PAL['emerald'],
        'weapon': 'rod', 'weaponColor': PAL['lightning'], 'castElement': 'lightning',
    },
    'npc_guild': {
        'skin': PAL['skinTan'], 'hair': PAL['hairBrown'], 'hairStyle': 'short',
        'beard': PAL['hairBrown'], 'eyeColor': hex_rgba('#483020'),
        'tunic': PAL['crimson'], 'trim': PAL['gold'], 'pants': PAL['leather'],
        'boots': PAL['leather'], 'cape': PAL['leather'], 'weapon': 'none', 'castElement': 'fire',
    },
    'npc_blacksmith': BLACKSMITH_CFG,
    'npc_smith': BLACKSMITH_CFG,
    'npc_merchant': {
        'skin': PAL['skin'], 'hair': PAL['hairBrown'], 'hairStyle': 'beret',
        'headband': PAL['emerald'], 'eyeColor': hex_rgba('#3e5e2e'), 'rosyCheeks': True,
        'tunic': PAL['emerald'], 'trim': PAL['gold'], 'pants': PAL['dirt'],
        'boots': PAL['leather'], 'pack': True, 'weapon': 'none', 'castElement': 'heal',
    },
    'npc_priest': {
        'skin': PAL['skin'], 'hair': PAL['hairSilver'], 'hairStyle': 'short',
        'eyeColor': hex_rgba('#3d72b8'), 'tunic': PAL['ivory'], 'trim': PAL['gold'],
        'sash': PAL['gold'], 'pants': PAL['ivory'], 'boots': PAL['wood'],
        'robe': True, 'weapon': 'staff', 'weaponColor': PAL['gold'], 'castElement': 'holy',
    },
    'npc_guard': {
        'skin': PAL['skin'], 'hair': PAL['hairBrown'], 'hairStyle': 'helmet',
        'eyeColor': hex_rgba('#283858'), 'tunic': PAL['navy'], 'trim': PAL['steel'],
        'armor': PAL['steel'], 'pants': PAL['slate'], 'boots': PAL['steel'],
        'weapon': 'spear', 'weaponColor': PAL['steel'], 'castElement': 'holy',
    },
    'npc_villager_m': {
        'skin': PAL['skin'], 'hair': PAL['hairBrown'], 'hairStyle': 'spiky',
        'eyeColor': hex_rgba('#483424'), 'tunic': PAL['wood'], 'trim': PAL['ivory'],
        'pants': PAL['slate'], 'boots': PAL['leather'], 'weapon': 'none', 'castElement': 'heal',
    },
    'npc_villager_f': {
        'skin': PAL['skin'], 'hair': PAL['hairAuburn'], 'hairStyle': 'long_braid',
        'eyeColor': hex_rgba('#3c789c'), 'rosyCheeks': True,
        'tunic': PAL['roofBlue'], 'trim': PAL['ivory'], 'apron': PAL['ivory'],
        'pants': PAL['roofBlue'], 'boots': PAL['leather'], 'robe': True, 'weapon': 'none', 'castElement': 'heal',
    },
    'npc_girl': {
        'skin': PAL['skin'], 'hair': PAL['hairChestnut'], 'hairStyle': 'twintails',
        'eyeColor': hex_rgba('#3e8e68'), 'rosyCheeks': True,
        'tunic': PAL['crimson'], 'trim': PAL['ivory'], 'apron': PAL['ivory'],
        'pants': PAL['ivory'], 'boots': PAL['leather'], 'robe': True, 'basket': True,
        'weapon': 'none', 'castElement': 'heal',
    },
    'npc_elder': {
        'skin': PAL['skinPale'], 'hair': PAL['hairValen'], 'hairStyle': 'bald_side',
        'beard': PAL['hairValen'], 'eyeColor': hex_rgba('#485878'),
        'tunic': PAL['emerald'], 'trim': PAL['gold'], 'pants': PAL['emerald'],
        'boots': PAL['leather'], 'robe': True, 'weapon': 'cane',
        'weaponColor': PAL['wood'], 'castElement': 'holy',
    },
    'npc_bard': {
        'skin': PAL['skin'], 'hair': PAL['hairBlonde'], 'hairStyle': 'beret',
        'eyeColor': hex_rgba('#4b68c8'), 'rosyCheeks': True,
        'tunic': PAL['purple'], 'trim': PAL['gold'], 'cape': PAL['navy'],
        'pants': PAL['slate'], 'boots': PAL['leather'],
        'weapon': 'lute', 'weaponColor': PAL['wood'], 'castElement': 'holy',
    },
    'bandit_scout': {
        'skin': PAL['skinTan'], 'hair': PAL['hairDark'], 'hairStyle': 'hood',
        'mask': PAL['crimson'], 'eyeColor': hex_rgba('#e85838'),
        'tunic': PAL['leather'], 'trim': PAL['crimson'], 'pants': PAL['slate'],
        'boots': PAL['leather'], 'cape': PAL['slate'],
        'weapon': 'dagger', 'weaponColor': PAL['steel'], 'castElement': 'dark', 'isEnemy': True,
    },
    'cult_mage': {
        'skin': PAL['skinPale'], 'hair': PAL['hairDark'], 'hairStyle': 'hood_deep',
        'eyeColor': hex_rgba('#ff3b7d'), 'tunic': PAL['purple'], 'trim': PAL['crimson'],
        'pants': PAL['slate'], 'boots': PAL['slate'], 'robe': True, 'stigma': True,
        'weapon': 'staff', 'weaponColor': PAL['abyss'], 'castElement': 'dark', 'isEnemy': True,
    },
    'cult_captain': {
        'skin': PAL['skinPale'], 'hair': PAL['hairValen'], 'hairStyle': 'horned_helm',
        'eyeColor': hex_rgba('#ff2b4a'), 'tunic': PAL['slate'], 'trim': PAL['crimson'],
        'armor': PAL['slate'], 'cape': PAL['crimson'], 'pants': PAL['slate'],
        'boots': PAL['steel'], 'stigma': True,
        'weapon': 'greatsword', 'weaponColor': PAL['crimson'], 'castElement': 'dark', 'isEnemy': True,
    },
}


def draw_shadow(img: np.ndarray, cx: int, cy: int, rx: int = 8, ry: int = 3) -> None:
    ellipse_fill(img, cx, cy, rx, ry, PAL['shadow'])
    ellipse_fill(img, cx, cy, max(2, rx - 3), max(1, ry - 1), PAL['shadowDeep'])


def draw_weapon(img: np.ndarray, cfg: dict, x: int, y: int, mode: str = 'idle', facing: str = 'right') -> None:
    d = -1 if facing == 'left' else 1
    col = cfg.get('weaponColor', PAL['steel'])
    wt = cfg.get('weapon', 'none')
    if wt == 'none':
        return
    if wt in ('sword', 'greatsword', 'dagger'):
        length = 14 if wt == 'greatsword' else 7 if wt == 'dagger' else 11
        px(img, x, y, PAL['gold'][4])
        rect(img, x - d, y - 1, 2, 2, PAL['gold'][2])
        rect(img, x - 1, y - 2, 3, 2, PAL['gold'][1])
        if mode == 'attack':
            for i in range(1, length + 1):
                bx = x + d * i
                by = y - int(i * 0.45)
                px(img, bx, by - 1, col[4])
                px(img, bx, by + 1, col[4])
                px(img, bx, by, col[0] if i > length - 3 else col[1])
            for a in range(-5, 6):
                sx = x + d * int(length - abs(a) * 0.6 + 2)
                sy = y - 3 + a
                px(img, sx, sy, PAL['white'] if abs(a) < 2 else col[0])
                px(img, sx - d, sy, col[2])
        elif mode == 'cast':
            vline(img, x, y - length - 2, length, col[1])
            vline(img, x - d, y - length - 1, length - 1, col[4])
            px(img, x, y - length - 2, PAL['white'])
        else:
            for i in range(1, length + 1):
                bx = x + d * int(i * 0.7)
                by = y - i
                px(img, bx + d, by, col[4])
                px(img, bx, by - 1, col[4])
                px(img, bx, by, col[0] if i % 3 == 0 else col[1])
    elif wt in ('staff', 'rod', 'spear', 'cane'):
        slen = 12 if wt == 'cane' else 18
        top_y = y - slen - 3 if mode == 'cast' else y - slen + 2
        vline(img, x - 1, top_y + 2, slen, PAL['wood'][4])
        vline(img, x, top_y + 2, slen, PAL['wood'][2] if wt == 'spear' else PAL['wood'][1])
        if wt == 'spear':
            rect(img, x - 1, top_y - 4, 3, 5, PAL['steel'][4])
            vline(img, x, top_y - 5, 6, PAL['steel'][0])
        elif wt != 'cane':
            rect(img, x - 2, top_y - 2, 5, 5, col[4])
            rect(img, x - 1, top_y - 1, 3, 3, col[2])
            px(img, x, top_y - 1, col[0])
            px(img, x, top_y, PAL['white'])
        else:
            hline(img, x - 1, top_y + 1, 3, PAL['gold'][2])
    elif wt == 'bow':
        bx = x + d * 2
        by = y - 6
        px(img, bx - d, by - 6, PAL['wood'][4])
        px(img, bx, by - 5, PAL['wood'][1])
        vline(img, bx + d, by - 4, 9, PAL['wood'][2])
        px(img, bx, by + 5, PAL['wood'][1])
        px(img, bx - d, by + 6, PAL['wood'][4])
        vline(img, bx - d, by - 5, 11, PAL['ivory'][1])
        if mode == 'attack':
            hline(img, bx - d, by, 7, PAL['ivory'][0])
            px(img, bx + d * 5, by, PAL['gold'][0])
    elif wt == 'hammer':
        vline(img, x, y - 10, 12, PAL['wood'][2])
        rect(img, x - 3, y - 14, 7, 5, PAL['steel'][4])
        rect(img, x - 2, y - 13, 5, 3, PAL['steel'][1])
        hline(img, x - 2, y - 13, 5, PAL['steel'][0])
    elif wt == 'lute':
        ellipse_fill(img, x + d, y - 3, 3, 4, PAL['wood'][4])
        ellipse_fill(img, x + d, y - 3, 2, 3, PAL['wood'][1])
        px(img, x + d, y - 3, PAL['wood'][4])
        vline(img, x + d, y - 10, 5, PAL['wood'][3])


def paint_humanoid(cfg: dict, direction: str, frame_idx: int, battle_mode: str | None = None) -> np.ndarray:
    img = new_canvas(32, 48)
    is_battle = battle_mode is not None
    stride = -1 if frame_idx == 0 else 1 if frame_idx == 2 else 0
    bob = 0 if frame_idx == 1 else -1
    lunge = 3 if battle_mode == 'attack' else -2 if battle_mode == 'hit' else 0
    fdir = -1 if direction == 'left' else 1

    if battle_mode == 'down':
        draw_shadow(img, 16, 42, 11, 3)
        outlined_rect(img, 5, 34, 12, 8, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
        outlined_rect(img, 15, 30, 12, 12, cfg['skin'][2], cfg['skin'][4], cfg['skin'][1], cfg['skin'][3])
        outlined_rect(img, 16, 29, 11, 7, cfg['hair'][2], cfg['hair'][4], cfg['hair'][0], cfg['hair'][3])
        if cfg.get('scarf'):
            rect(img, 11, 35, 6, 3, cfg['scarf'][2])
            hline(img, 11, 35, 5, cfg['scarf'][0])
        rect(img, 3, 37, 5, 4, cfg['boots'][3])
        return img

    cx = 16 + (fdir * lunge if is_battle else 0)
    head_y = 6 + bob + (1 if battle_mode == 'hit' else 0)
    torso_y = 23 + bob
    leg_y = 35 + bob

    draw_shadow(img, cx, 45, 7, 2)

    cape_sway = -stride
    if cfg.get('cape') and direction != 'up':
        cape_x = cx - 6 if direction == 'down' else cx - fdir * 6 + cape_sway
        outlined_rect(img, cape_x, torso_y + 1, 11, 15, cfg['cape'][2], cfg['cape'][4], cfg['cape'][1], cfg['cape'][3])
    if cfg.get('scarf') and direction != 'up':
        tail_x = cx + 4 if direction == 'down' else cx - fdir * 7 + cape_sway
        rect(img, tail_x, torso_y + 1, 4, 8, cfg['scarf'][4])
        rect(img, tail_x + 1, torso_y + 2, 2, 6, cfg['scarf'][2])
        px(img, tail_x + 1, torso_y + 2, cfg['scarf'][0])

    # Legs & boots
    if direction in ('down', 'up'):
        ll = -2 if frame_idx == 0 else 0
        rl = -2 if frame_idx == 2 else 0
        if not cfg.get('robe'):
            rect(img, cx - 5, leg_y, 4, 5 + ll, cfg['pants'][2])
            vline(img, cx - 5, leg_y, 5 + ll, cfg['pants'][4])
            outlined_rect(img, cx - 6, leg_y + 4 + ll, 5, 5, cfg['boots'][2], cfg['boots'][4], cfg['boots'][1], cfg['boots'][3])
            rect(img, cx + 1, leg_y, 4, 5 + rl, cfg['pants'][2])
            vline(img, cx + 4, leg_y, 5 + rl, cfg['pants'][4])
            outlined_rect(img, cx + 1, leg_y + 4 + rl, 5, 5, cfg['boots'][2], cfg['boots'][4], cfg['boots'][1], cfg['boots'][3])
        else:
            outlined_rect(img, cx - 6, leg_y - 1, 12, 9, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
            if cfg.get('trim'):
                hline(img, cx - 5, leg_y + 6, 10, cfg['trim'][1])
            if frame_idx != 1:
                rect(img, cx + (-4 if frame_idx == 0 else 1), leg_y + 7, 3, 3, cfg['boots'][3])
    else:
        bo = -stride * 2
        fo = stride * 2
        if not cfg.get('robe'):
            rect(img, cx - 2 + bo, leg_y, 4, 5, cfg['pants'][3])
            outlined_rect(img, cx - 2 + bo, leg_y + 4, 5, 5, cfg['boots'][3], cfg['boots'][4], cfg['boots'][2], cfg['boots'][4])
            rect(img, cx - 2 + fo, leg_y, 4, 5, cfg['pants'][1])
            outlined_rect(img, cx - 2 + fo, leg_y + 4, 5, 5, cfg['boots'][2], cfg['boots'][4], cfg['boots'][0], cfg['boots'][3])
        else:
            outlined_rect(img, cx - 5, leg_y - 1, 10, 9, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
            if cfg.get('trim'):
                hline(img, cx - 4, leg_y + 6, 8, cfg['trim'][1])
            rect(img, cx - 1 + fo, leg_y + 7, 3, 3, cfg['boots'][3])

    # Torso
    tw = 12 if direction in ('down', 'up') else 10
    tx = cx - tw // 2
    outlined_rect(img, tx, torso_y, tw, 13, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
    if direction in ('down', 'left', 'right'):
        rect(img, tx + 2, torso_y + 2, tw - 5, 7, cfg['tunic'][1])
        vline(img, tx + 3, torso_y + 2, 6, cfg['tunic'][0])
        if cfg.get('apron'):
            rect(img, tx + 2, torso_y + 3, tw - 4, 9, cfg['apron'][1])
            hline(img, tx + 2, torso_y + 3, tw - 4, cfg['apron'][0])
        if cfg.get('sash'):
            rect(img, tx + 1, torso_y + 9, tw - 2, 2, cfg['sash'][2])
        if cfg.get('brooch'):
            rect(img, cx - 1, torso_y + 3, 2, 3, cfg['brooch'][1])
            px(img, cx - 1, torso_y + 3, PAL['white'])
        if cfg.get('stigma'):
            px(img, cx, torso_y + 5, PAL['crimson'][0])
            px(img, cx - 1, torso_y + 6, PAL['crimson'][1])
            px(img, cx + 1, torso_y + 6, PAL['crimson'][1])
            px(img, cx, torso_y + 7, PAL['crimson'][2])
        hline(img, tx + 1, torso_y + 10, tw - 2, PAL['leather'][4])
        rect(img, cx - 1, torso_y + 10, 2, 2, cfg['trim'][1] if cfg.get('trim') else PAL['gold'][1])

    if cfg.get('armor'):
        rect(img, tx + 1, torso_y + 1, tw - 2, 7, cfg['armor'][2])
        hline(img, tx + 2, torso_y + 2, tw - 4, cfg['armor'][0])
        outlined_rect(img, tx - 2, torso_y, 4, 5, cfg['armor'][1], cfg['armor'][4], cfg['armor'][0], cfg['armor'][3])
        outlined_rect(img, tx + tw - 2, torso_y, 4, 5, cfg['armor'][1], cfg['armor'][4], cfg['armor'][0], cfg['armor'][3])
    if cfg.get('collar'):
        rect(img, tx - 1, torso_y - 2, 3, 4, cfg['tunic'][1])
        rect(img, tx + tw - 2, torso_y - 2, 3, 4, cfg['tunic'][1])
        px(img, tx, torso_y - 2, PAL['gold'][0])
        px(img, tx + tw - 1, torso_y - 2, PAL['gold'][0])
    if cfg.get('trim') and not cfg.get('armor'):
        hline(img, tx + 1, torso_y + 1, tw - 2, cfg['trim'][1])
    if cfg.get('scarf'):
        rect(img, tx + 1, torso_y - 1, tw - 2, 4, cfg['scarf'][4])
        rect(img, tx + 2, torso_y, tw - 4, 2, cfg['scarf'][1])
        hline(img, tx + 2, torso_y, max(2, tw - 5), cfg['scarf'][0])

    if direction == 'up':
        if cfg.get('quiver'):
            outlined_rect(img, cx + 1, torso_y + 1, 4, 9, PAL['leather'][2], PAL['leather'][4], PAL['leather'][0], PAL['leather'][3])
            px(img, cx + 2, torso_y, PAL['ivory'][0])
            px(img, cx + 4, torso_y, PAL['crimson'][1])
        if cfg.get('pack'):
            outlined_rect(img, cx - 4, torso_y + 1, 8, 9, PAL['leather'][2], PAL['leather'][4], PAL['leather'][1], PAL['leather'][3])
        if cfg.get('cape'):
            outlined_rect(img, cx - 6 + cape_sway, torso_y + 1, 12, 16, cfg['cape'][2], cfg['cape'][4], cfg['cape'][1], cfg['cape'][3])
        if cfg.get('scarf'):
            outlined_rect(img, cx - 3 + cape_sway, torso_y + 1, 6, 10, cfg['scarf'][2], cfg['scarf'][4], cfg['scarf'][0], cfg['scarf'][3])

    # Arms + weapon
    arm_swing = stride if direction in ('down', 'up') else stride * fdir
    if direction in ('down', 'up'):
        la_y = torso_y + 2 + arm_swing
        ra_y = torso_y + 2 - arm_swing
        outlined_rect(img, tx - 3, la_y, 4, 7, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
        rect(img, tx - 2, la_y + 5, 2, 2, cfg['skin'][2])
        outlined_rect(img, tx + tw - 1, ra_y, 4, 7, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][1], cfg['tunic'][3])
        rect(img, tx + tw, ra_y + 5, 2, 2, cfg['skin'][2])
        if cfg.get('basket') and direction == 'down':
            outlined_rect(img, tx - 5, la_y + 4, 5, 4, PAL['wood'][2], PAL['wood'][4])
            px(img, tx - 4, la_y + 3, PAL['crimson'][0])
            px(img, tx - 2, la_y + 3, PAL['gold'][0])
        if direction == 'down' and cfg.get('weapon') != 'none':
            draw_weapon(img, cfg, tx + tw + 1, ra_y + 5, 'idle', 'right')
    else:
        ay = torso_y - 3 if battle_mode == 'cast' else torso_y + 3
        hx = cx + fdir * (6 if battle_mode == 'attack' else 4) + arm_swing
        outlined_rect(img, cx - 2, ay, 5, 7, cfg['tunic'][1], cfg['tunic'][4], cfg['tunic'][0], cfg['tunic'][3])
        rect(img, hx, ay + 4, 3, 3, cfg['skin'][1])
        if cfg.get('weapon') != 'none':
            draw_weapon(img, cfg, hx + fdir, ay + 5, battle_mode or 'idle', direction)

    # 2.2-head SD Head (rounded dome crown + tapered chin + 2x4 eyes + crown highlight halo)
    hx = cx - 9
    fx = cx - 7
    # Rounded tapered face silhouette (narrower chin)
    rect(img, fx + 2, head_y + 3, 10, 12, cfg['skin'][4])
    rect(img, fx, head_y + 5, 14, 8, cfg['skin'][4])
    rect(img, fx + 1, head_y + 4, 12, 10, cfg['skin'][2])
    rect(img, fx + 2, head_y + 13, 10, 2, cfg['skin'][2])
    rect(img, fx + 3, head_y + 14, 8, 1, cfg['skin'][3])
    rect(img, fx + 2, head_y + 5, 10, 8, cfg['skin'][1])
    hline(img, fx + 3, head_y + 4, 8, cfg['skin'][0])

    if direction == 'down':
        ey = head_y + 8
        hline(img, cx - 5, ey, 3, cfg['hair'][4])
        rect(img, cx - 5, ey + 1, 2, 3, PAL['ivory'][0])
        rect(img, cx - 4, ey + 1, 2, 3, cfg['eyeColor'])
        px(img, cx - 5, ey + 1, PAL['white'])
        px(img, cx - 4, ey + 3, PAL['outlineDark'])

        hline(img, cx + 2, ey, 3, cfg['hair'][4])
        rect(img, cx + 3, ey + 1, 2, 3, PAL['ivory'][0])
        rect(img, cx + 2, ey + 1, 2, 3, cfg['eyeColor'])
        px(img, cx + 4, ey + 1, PAL['white'])
        px(img, cx + 3, ey + 3, PAL['outlineDark'])

        if cfg.get('rosyCheeks'):
            px(img, cx - 6, ey + 4, PAL['blush'])
            px(img, cx + 5, ey + 4, PAL['blush'])
        px(img, cx, ey + 5, cfg['skin'][3])
        if cfg.get('mask'):
            rect(img, fx + 1, ey + 3, 12, 4, cfg['mask'][2])
            hline(img, fx + 2, ey + 3, 10, cfg['mask'][0])
        if cfg.get('beard'):
            rect(img, cx - 4, ey + 4, 8, 4, cfg['beard'][2])
            hline(img, cx - 3, ey + 7, 6, cfg['beard'][4])
    elif direction in ('left', 'right'):
        ex = cx + fdir * 2
        ey = head_y + 8
        hline(img, ex - 1, ey, 3, cfg['hair'][4])
        rect(img, ex, ey + 1, 2, 3, PAL['ivory'][0])
        rect(img, ex, ey + 1, 2, 3, cfg['eyeColor'])
        px(img, ex + (1 if fdir > 0 else 0), ey + 1, PAL['white'])
        px(img, ex + (0 if fdir > 0 else 1), ey + 3, PAL['outlineDark'])
        if cfg.get('rosyCheeks'):
            px(img, ex - fdir * 2, ey + 4, PAL['blush'])
        px(img, cx - fdir * 4, ey + 2, cfg['skin'][3])
        if cfg.get('mask'):
            rect(img, fx + 1, ey + 3, 12, 4, cfg['mask'][2])
        if cfg.get('beard'):
            rect(img, cx - 2 + fdir * 2, ey + 4, 5, 4, cfg['beard'][2])

    hr = cfg['hair']
    hs = cfg['hairStyle']
    if hs in ('helmet', 'horned_helm'):
        outlined_rect(img, hx + 1, head_y, 16, 10, PAL['steel'][2], PAL['steel'][4], PAL['steel'][0], PAL['steel'][3])
        hline(img, hx + 4, head_y + 2, 10, PAL['white'])
        if hs == 'helmet':
            rect(img, cx - 2, head_y - 3, 4, 4, PAL['navy'][1])
            px(img, cx - 1, head_y - 3, PAL['navy'][0])
        else:
            rect(img, hx - 1, head_y - 3, 4, 6, PAL['crimson'][1])
            rect(img, hx + 15, head_y - 3, 4, 6, PAL['crimson'][1])
            hline(img, hx + 4, head_y + 7, 10, PAL['crimson'][2])
    elif hs in ('hood', 'hood_deep'):
        hood = cfg['tunic']
        outlined_rect(img, hx, head_y, 18, 12, hood[2], hood[4], hood[1], hood[3])
        if direction == 'up':
            outlined_rect(img, hx, head_y, 18, 16, hood[2], hood[4], hood[1], hood[3])
        elif hs == 'hood_deep':
            rect(img, hx + 3, head_y + 5, 12, 5, PAL['slate'][4])
            px(img, cx - 3, head_y + 9, cfg['eyeColor'])
            px(img, cx + 2, head_y + 9, cfg['eyeColor'])
    else:
        # Rounded curved dome crown (10 -> 14 -> 16 -> 18) instead of flat box
        hline(img, hx + 4, head_y - 1, 10, hr[4])
        hline(img, hx + 3, head_y, 12, hr[4])
        hline(img, hx + 4, head_y, 10, hr[1])
        hline(img, hx + 2, head_y + 1, 14, hr[4])
        hline(img, hx + 3, head_y + 1, 12, hr[2])
        rect(img, hx + 1, head_y + 2, 16, 5, hr[2])
        rect(img, hx, head_y + 3, 18, 4, hr[2])
        vline(img, hx + 1, head_y + 2, 1, hr[4])
        vline(img, hx + 16, head_y + 2, 1, hr[4])
        vline(img, hx, head_y + 3, 4, hr[4])
        vline(img, hx + 17, head_y + 3, 4, hr[4])
        # Curved bright Falcom highlight halo across crown
        hline(img, hx + 4, head_y + 2, 10, hr[0])
        px(img, hx + 3, head_y + 3, hr[0])
        px(img, hx + 14, head_y + 3, hr[0])
        hline(img, hx + 6, head_y + 2, 4, PAL['hairHighlight'])

        if direction == 'up':
            outlined_rect(img, hx + 1, head_y, 16, 16, hr[2], hr[4], hr[1], hr[3])
            hline(img, hx + 4, head_y + 2, 10, hr[0])
            hline(img, hx + 6, head_y + 2, 4, PAL['hairHighlight'])
            if hs == 'long_braid':
                outlined_rect(img, cx - 4, head_y + 11, 8, 11, hr[2], hr[4], hr[1], hr[3])
            elif hs == 'twintails':
                outlined_rect(img, hx - 1, head_y + 8, 4, 10, hr[2], hr[4], hr[0], hr[3])
                outlined_rect(img, hx + 15, head_y + 8, 4, 10, hr[2], hr[4], hr[0], hr[3])
        elif direction == 'down':
            rect(img, hx + 1, head_y + 5, 3, 9, hr[2])
            vline(img, hx, head_y + 5, 8, hr[4])
            rect(img, hx + 14, head_y + 5, 3, 9, hr[2])
            vline(img, hx + 17, head_y + 5, 8, hr[4])
            rect(img, cx - 5, head_y + 6, 3, 3, hr[1])
            rect(img, cx + 2, head_y + 6, 3, 3, hr[1])
            px(img, cx - 1, head_y + 7, hr[2])
            px(img, cx + 1, head_y + 7, hr[2])
            if hs in ('spiky', 'swept'):
                px(img, hx + 2, head_y - 1, hr[2])
                px(img, cx, head_y - 2, hr[1])
                px(img, cx + 1, head_y - 1, hr[2])
                px(img, hx + 14, head_y - 1, hr[2])
            if hs == 'long_braid':
                rect(img, hx + 1, head_y + 9, 3, 11, hr[3])
                rect(img, hx + 14, head_y + 9, 3, 11, hr[3])
            if hs == 'twintails':
                outlined_rect(img, hx - 1, head_y + 8, 3, 9, hr[2], hr[4], hr[0], hr[3])
                outlined_rect(img, hx + 16, head_y + 8, 3, 9, hr[2], hr[4], hr[0], hr[3])
                px(img, hx, head_y + 7, PAL['crimson'][1])
                px(img, hx + 17, head_y + 7, PAL['crimson'][1])
        else:
            bhx = hx + 1 if direction == 'right' else hx + 11
            rect(img, bhx, head_y + 5, 6, 10, hr[2])
            px(img, cx + fdir * 4, head_y + 7, hr[1])
            if hs in ('twintails', 'long_braid'):
                pt_x = cx - fdir * 8 + cape_sway
                outlined_rect(img, pt_x, head_y + 7, 4, 11, hr[2], hr[4], hr[0], hr[3])

        if cfg.get('featherClip'):
            fc = cfg['featherClip']
            px(img, hx + 13, head_y + 2, fc[0])
            px(img, hx + 14, head_y + 1, fc[1])
            px(img, hx + 15, head_y, fc[0])
        if cfg.get('headband'):
            hb = cfg['headband']
            hline(img, hx + 2, head_y + 4, 14, hb[1])
            hline(img, hx + 4, head_y + 4, 10, hb[0])
        if hs == 'beret':
            outlined_rect(img, hx + 1, head_y - 2, 15, 5, cfg['tunic'][2], cfg['tunic'][4], cfg['tunic'][0], cfg['tunic'][3])
            px(img, hx + 14, head_y - 3, PAL['gold'][0])

    if battle_mode == 'cast':
        elem = PAL[cfg.get('castElement', 'holy')]
        px(img, cx - 10, head_y + 3, elem[0])
        px(img, cx + 10, head_y + 5, elem[1])
        px(img, cx - 9, torso_y + 7, elem[2])
        px(img, cx + 9, torso_y + 1, elem[0])
        hline(img, cx - 8, 44, 16, elem[1])
    elif battle_mode == 'hit':
        px(img, cx - 8, torso_y + 2, PAL['white'])
        px(img, cx + 8, torso_y + 5, PAL['crimson'][0])
        px(img, cx - 6, head_y + 5, PAL['white'])
    return img


def paint_statue(is_fairy: bool = False) -> np.ndarray:
    img = new_canvas(32, 48)
    draw_shadow(img, 16, 45, 11, 3)
    if is_fairy:
        outlined_rect(img, 5, 37, 22, 9, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        rect(img, 7, 38, 6, 3, PAL['ruinMoss'][1])
        rect(img, 19, 41, 6, 3, PAL['ruinMoss'][2])
        outlined_rect(img, 3, 14, 8, 15, PAL['heal'][1], PAL['emerald'][4], PAL['heal'][0], PAL['emerald'][2])
        outlined_rect(img, 21, 14, 8, 15, PAL['heal'][1], PAL['emerald'][4], PAL['heal'][0], PAL['emerald'][2])
        outlined_rect(img, 10, 17, 12, 20, PAL['ivory'][1], PAL['emerald'][4], PAL['ivory'][0], PAL['ivory'][2])
        circle_fill(img, 16, 23, 3, PAL['heal'][0])
        px(img, 16, 23, PAL['white'])
        outlined_rect(img, 11, 7, 10, 10, PAL['ivory'][0], PAL['emerald'][4], PAL['white'], PAL['ivory'][2])
        px(img, 13, 12, PAL['emerald'][3])
        px(img, 18, 12, PAL['emerald'][3])
        px(img, 7, 8, PAL['heal'][0])
        px(img, 25, 9, PAL['heal'][0])
    else:
        outlined_rect(img, 5, 38, 22, 8, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        outlined_rect(img, 7, 34, 18, 5, PAL['ivory'][2], PAL['ivory'][4], PAL['ivory'][0], PAL['ivory'][3])
        hline(img, 9, 36, 14, PAL['gold'][1])
        outlined_rect(img, 3, 17, 7, 13, PAL['ivory'][2], PAL['ivory'][4], PAL['ivory'][0], PAL['ivory'][3])
        outlined_rect(img, 22, 17, 7, 13, PAL['ivory'][2], PAL['ivory'][4], PAL['ivory'][0], PAL['ivory'][3])
        outlined_rect(img, 10, 17, 12, 18, PAL['ivory'][1], PAL['ivory'][4], PAL['ivory'][0], PAL['ivory'][3])
        rect(img, 14, 21, 4, 3, PAL['ivory'][0])
        vline(img, 15, 24, 9, PAL['gold'][1])
        ellipse_fill(img, 16, 9, 7, 6, PAL['gold'][1])
        ellipse_fill(img, 16, 9, 5, 4, PAL['ice'][1])
        outlined_rect(img, 11, 7, 10, 10, PAL['ivory'][1], PAL['ivory'][4], PAL['ivory'][0], PAL['ivory'][2])
        hline(img, 13, 12, 2, PAL['stone'][3])
        hline(img, 17, 12, 2, PAL['stone'][3])
        px(img, 8, 6, PAL['ice'][0])
        px(img, 23, 5, PAL['gold'][0])
    return img


def paint_monster(sprite_id: str, direction: str, frame_idx: int, battle_mode: str | None = None) -> np.ndarray:
    is_boss = sprite_id in ('boss_corrupted_treant', 'boss_valen', 'boss_valen_p2')
    w = 48 if is_boss else 32
    h = 64 if is_boss else 48
    img = new_canvas(w, h)

    if sprite_id in ('slime_azure', 'slime_king'):
        is_king = sprite_id == 'slime_king'
        ramp = PAL['navy'] if is_king else PAL['slime']
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        squish = 5 if battle_mode == 'down' else 1 if frame_idx == 1 else 0
        lift = -2 if frame_idx in (0, 2) else 0
        cy = (40 if battle_mode == 'down' else 35) + lift
        draw_shadow(img, cx, 45, 10, 3)
        if battle_mode == 'down':
            ellipse_fill(img, cx, 41, 12, 4, ramp[4])
            ellipse_fill(img, cx, 40, 11, 3, ramp[2])
            ellipse_fill(img, cx - 3, 39, 4, 1, ramp[0])
            return img
        rx = 10 + squish
        ry = max(5, 9 - squish)
        ellipse_fill(img, cx, cy, rx + 1, ry + 1, ramp[4])
        ellipse_fill(img, cx, cy, rx, ry, ramp[2])
        ellipse_fill(img, cx, cy - 1, rx - 2, ry - 2, ramp[1])
        rect(img, cx - 5, cy - ry + 2, 4, 2, ramp[0])
        px(img, cx - 6, cy - ry + 3, PAL['white'])
        if direction != 'up':
            off = -2 if direction == 'left' else 2 if direction == 'right' else 0
            ec = PAL['gold'][0] if is_king else PAL['white']
            rect(img, cx - 4 + off, cy - 1, 2, 3, PAL['outlineDark'])
            rect(img, cx + 2 + off, cy - 1, 2, 3, PAL['outlineDark'])
            px(img, cx - 4 + off, cy - 1, ec)
            px(img, cx + 2 + off, cy - 1, ec)
        if is_king:
            cry = cy - ry - 4
            rect(img, cx - 6, cry, 12, 5, PAL['gold'][4])
            rect(img, cx - 5, cry + 2, 10, 2, PAL['gold'][1])
            px(img, cx - 5, cry, PAL['gold'][0])
            px(img, cx, cry - 1, PAL['gold'][0])
            px(img, cx + 4, cry, PAL['gold'][0])
            px(img, cx, cry + 2, PAL['crimson'][1])
        return img

    if sprite_id == 'wolf_wild':
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        bob = 1 if frame_idx == 1 else 0
        f = 1 if direction == 'right' else -1
        draw_shadow(img, cx, 45, 11, 3)
        if battle_mode == 'down':
            ellipse_fill(img, cx, 40, 11, 5, PAL['stone'][4])
            ellipse_fill(img, cx, 39, 9, 4, PAL['stone'][2])
            return img
        by = 29 + bob
        st = -1 if frame_idx == 0 else 1 if frame_idx == 2 else 0
        rect(img, cx - 7 + st, by + 7, 3, 7, PAL['stone'][3])
        rect(img, cx + 4 - st, by + 7, 3, 7, PAL['stone'][3])
        rect(img, cx - 4 - st, by + 7, 3, 8, PAL['stone'][2])
        rect(img, cx + 1 + st, by + 7, 3, 8, PAL['stone'][2])
        outlined_rect(img, cx - 9, by, 18, 9, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        outlined_rect(img, cx - f * 10, by + 1, 5, 4, PAL['stone'][3], PAL['stone'][4], PAL['stone'][1], PAL['stone'][3])
        hx = cx - 5 if direction in ('down', 'up') else cx + f * 4 - 4
        outlined_rect(img, hx, by - 7, 10, 9, PAL['stone'][1], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        rect(img, hx + 1, by - 10, 3, 4, PAL['stone'][4])
        px(img, hx + 2, by - 9, PAL['stone'][0])
        rect(img, hx + 6, by - 10, 3, 4, PAL['stone'][4])
        px(img, hx + 7, by - 9, PAL['stone'][0])
        if direction != 'up':
            px(img, hx + (7 if f > 0 else 2), by - 4, PAL['gold'][0])
            if direction == 'down':
                px(img, hx + 7, by - 4, PAL['gold'][0])
        return img

    if sprite_id == 'goblin_raider':
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        bob = 0 if frame_idx == 1 else -1
        f = 1 if direction == 'right' else -1
        draw_shadow(img, cx, 45, 8, 2)
        if battle_mode == 'down':
            outlined_rect(img, 8, 36, 15, 7, PAL['goblin'][2], PAL['goblin'][4])
            return img
        hy = 12 + bob
        ty = 26 + bob
        st = -1 if frame_idx == 0 else 1 if frame_idx == 2 else 0
        rect(img, cx - 5, ty + 9, 4, 7 + st, PAL['goblin'][3])
        rect(img, cx + 1, ty + 9, 4, 7 - st, PAL['goblin'][3])
        outlined_rect(img, cx - 6, ty, 12, 10, PAL['leather'][2], PAL['leather'][4], PAL['leather'][1], PAL['leather'][3])
        club_x = cx + f * 7
        vline(img, club_x, ty - 5, 11, PAL['wood'][2])
        rect(img, club_x - 2, ty - 8, 5, 5, PAL['wood'][4])
        rect(img, club_x - 1, ty - 7, 3, 3, PAL['wood'][1])
        px(img, club_x - 2, ty - 6, PAL['steel'][0])
        outlined_rect(img, cx - 7, hy, 14, 13, PAL['goblin'][2], PAL['goblin'][4], PAL['goblin'][0], PAL['goblin'][3])
        rect(img, cx - 11, hy + 4, 4, 3, PAL['goblin'][1])
        rect(img, cx + 7, hy + 4, 4, 3, PAL['goblin'][1])
        if direction != 'up':
            px(img, cx - 3, hy + 6, PAL['gold'][0])
            px(img, cx + 2, hy + 6, PAL['gold'][0])
            hline(img, cx - 2, hy + 10, 5, PAL['ivory'][0])
        return img

    if sprite_id == 'skeleton_knight':
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        bob = 0 if frame_idx == 1 else -1
        draw_shadow(img, cx, 45, 8, 2)
        if battle_mode == 'down':
            outlined_rect(img, 7, 37, 16, 6, PAL['bone'][2], PAL['bone'][4])
            rect(img, 18, 34, 7, 7, PAL['bone'][1])
            return img
        hy = 8 + bob
        ty = 23 + bob
        st = -1 if frame_idx == 0 else 1 if frame_idx == 2 else 0
        outlined_rect(img, cx - 6, ty + 1, 12, 15, PAL['crimson'][3], PAL['crimson'][4], PAL['crimson'][2], PAL['crimson'][4])
        rect(img, cx - 4, ty + 11, 3, 9 + st, PAL['bone'][2])
        rect(img, cx + 1, ty + 11, 3, 9 - st, PAL['bone'][2])
        rect(img, cx - 5, ty + 17, 4, 5, PAL['steel'][3])
        rect(img, cx + 1, ty + 17, 4, 5, PAL['steel'][3])
        outlined_rect(img, cx - 5, ty, 10, 12, PAL['steel'][3], PAL['steel'][4], PAL['steel'][1], PAL['steel'][4])
        hline(img, cx - 3, ty + 3, 6, PAL['bone'][1])
        hline(img, cx - 3, ty + 6, 6, PAL['bone'][1])
        outlined_rect(img, cx - 8, ty, 4, 5, PAL['steel'][2], PAL['steel'][4], PAL['steel'][0], PAL['steel'][3])
        outlined_rect(img, cx + 4, ty, 4, 5, PAL['steel'][2], PAL['steel'][4], PAL['steel'][0], PAL['steel'][3])
        outlined_rect(img, cx - 6, hy, 12, 14, PAL['bone'][1], PAL['bone'][4], PAL['bone'][0], PAL['bone'][3])
        if direction != 'up':
            rect(img, cx - 4, hy + 6, 3, 3, PAL['outlineDark'])
            rect(img, cx + 1, hy + 6, 3, 3, PAL['outlineDark'])
            px(img, cx - 3, hy + 7, PAL['ice'][1])
            px(img, cx + 2, hy + 7, PAL['ice'][1])
            hline(img, cx - 2, hy + 11, 5, PAL['bone'][3])
        draw_weapon(img, {'weapon': 'sword', 'weaponColor': PAL['steel']}, cx - 7, ty + 6, battle_mode or 'idle', 'left')
        return img

    if sprite_id == 'treant_wild':
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        bob = 1 if frame_idx == 1 else 0
        draw_shadow(img, cx, 45, 10, 3)
        if battle_mode == 'down':
            outlined_rect(img, 5, 34, 22, 10, PAL['wood'][3], PAL['wood'][4])
            return img
        outlined_rect(img, cx - 7, 17 + bob, 14, 24, PAL['wood'][2], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
        rect(img, cx - 9, 36 + bob, 5, 7, PAL['wood'][3])
        rect(img, cx + 4, 36 + bob, 5, 7, PAL['wood'][3])
        outlined_rect(img, cx - 12, 22 + bob, 5, 9, PAL['wood'][3], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
        outlined_rect(img, cx + 7, 22 + bob, 5, 9, PAL['wood'][3], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
        ellipse_fill(img, cx, 13 + bob, 11, 7, PAL['leaf'][4])
        ellipse_fill(img, cx, 12 + bob, 10, 6, PAL['leaf'][2])
        ellipse_fill(img, cx - 2, 10 + bob, 6, 3, PAL['leaf'][0])
        if direction != 'up':
            rect(img, cx - 4, 23 + bob, 2, 2, PAL['gold'][0])
            rect(img, cx + 2, 23 + bob, 2, 2, PAL['gold'][0])
            rect(img, cx - 2, 27 + bob, 4, 3, PAL['wood'][4])
        return img

    if sprite_id == 'stone_gargoyle':
        cx = 16 + (-3 if battle_mode == 'attack' else 2 if battle_mode == 'hit' else 0)
        hov = -1 if frame_idx == 1 else 1
        draw_shadow(img, cx, 45, 9, 2)
        if battle_mode == 'down':
            outlined_rect(img, 6, 36, 20, 8, PAL['stone'][3], PAL['stone'][4])
            return img
        cy = 22 + hov
        outlined_rect(img, cx - 14, cy - 6, 8, 12, PAL['stone'][3], PAL['stone'][4], PAL['stone'][1], PAL['stone'][4])
        outlined_rect(img, cx + 6, cy - 6, 8, 12, PAL['stone'][3], PAL['stone'][4], PAL['stone'][1], PAL['stone'][4])
        outlined_rect(img, cx - 6, cy - 2, 12, 15, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        rect(img, cx - 5, cy + 12, 4, 7, PAL['stone'][3])
        rect(img, cx + 1, cy + 12, 4, 7, PAL['stone'][3])
        outlined_rect(img, cx - 5, cy - 12, 10, 10, PAL['stone'][1], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        rect(img, cx - 6, cy - 16, 3, 5, PAL['stone'][4])
        rect(img, cx + 3, cy - 16, 3, 5, PAL['stone'][4])
        if direction != 'up':
            px(img, cx - 3, cy - 8, PAL['crimson'][0])
            px(img, cx + 2, cy - 8, PAL['crimson'][0])
        return img

    if sprite_id == 'abyssal_crystal':
        cx = 16
        fy = -2 if frame_idx == 1 else 0
        draw_shadow(img, cx, 44, 8, 2)
        if battle_mode == 'down':
            rect(img, 10, 39, 12, 4, PAL['abyss'][3])
            px(img, 13, 38, PAL['abyss'][1])
            return img
        ty = 10 + fy
        for row in range(26):
            hw = int((row + 2) * 0.7) if row < 13 else int((26 - row + 1) * 0.7)
            hline(img, cx - hw - 1, ty + row, hw * 2 + 2, PAL['abyss'][4])
            hline(img, cx - hw, ty + row, hw * 2, PAL['abyss'][2] if row % 2 == 0 else PAL['abyss'][3])
            if hw > 2:
                hline(img, cx - hw + 1, ty + row, max(1, hw - 1), PAL['abyss'][1])
        circle_fill(img, cx, ty + 13, 3, PAL['abyss'][0])
        px(img, cx, ty + 13, PAL['white'])
        px(img, cx - 10, ty + 9 + (frame_idx % 2), PAL['abyss'][0])
        px(img, cx + 10, ty + 16 - (frame_idx % 2), PAL['abyss'][0])
        return img

    if sprite_id == 'boss_corrupted_treant':
        cx = 24 + (-4 if battle_mode == 'attack' else 3 if battle_mode == 'hit' else 0)
        bob = 1 if frame_idx == 1 else 0
        draw_shadow(img, cx, 59, 17, 4)
        if battle_mode == 'down':
            outlined_rect(img, 8, 44, 32, 14, PAL['wood'][3], PAL['wood'][4])
            ellipse_fill(img, cx, 46, 14, 6, PAL['abyss'][3])
            return img
        outlined_rect(img, cx - 12, 24 + bob, 24, 33, PAL['wood'][2], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
        outlined_rect(img, cx - 16, 48 + bob, 8, 10, PAL['wood'][3], PAL['wood'][4], PAL['wood'][2], PAL['wood'][4])
        outlined_rect(img, cx + 8, 48 + bob, 8, 10, PAL['wood'][3], PAL['wood'][4], PAL['wood'][2], PAL['wood'][4])
        outlined_rect(img, cx - 21, 26 + bob, 9, 18, PAL['wood'][3], PAL['wood'][4], PAL['wood'][1], PAL['wood'][4])
        outlined_rect(img, cx + 12, 26 + bob, 9, 18, PAL['wood'][3], PAL['wood'][4], PAL['wood'][1], PAL['wood'][4])
        vline(img, cx - 16, 29 + bob, 10, PAL['abyss'][1])
        vline(img, cx + 16, 29 + bob, 10, PAL['abyss'][1])
        ellipse_fill(img, cx, 16 + bob, 18, 11, PAL['leaf'][4])
        ellipse_fill(img, cx, 15 + bob, 16, 9, PAL['leaf'][3])
        ellipse_fill(img, cx - 4, 12 + bob, 10, 5, PAL['leaf'][2])
        circle_fill(img, cx - 8, 14 + bob, 2, PAL['abyss'][1])
        circle_fill(img, cx + 8, 16 + bob, 2, PAL['abyss'][1])
        circle_fill(img, cx + 1, 10 + bob, 2, PAL['abyss'][0])
        if direction != 'up':
            rect(img, cx - 6, 30 + bob, 3, 3, PAL['abyss'][0])
            rect(img, cx + 3, 30 + bob, 3, 3, PAL['abyss'][0])
            rect(img, cx - 1, 26 + bob, 3, 3, PAL['crimson'][0])
            rect(img, cx - 4, 37 + bob, 8, 5, PAL['abyss'][4])
            hline(img, cx - 3, 38 + bob, 6, PAL['abyss'][1])
        return img

    # boss_valen / boss_valen_p2
    phase2 = sprite_id == 'boss_valen_p2'
    cx = 24 + (-4 if battle_mode == 'attack' else 3 if battle_mode == 'hit' else 0)
    bob = 0 if frame_idx == 1 else -1
    stride = -1 if frame_idx == 0 else 1 if frame_idx == 2 else 0
    f = 1 if direction == 'right' else -1
    draw_shadow(img, cx, 60, 13, 3)
    if battle_mode == 'down':
        outlined_rect(img, 10, 48, 26, 10, PAL['slate'][2], PAL['slate'][4])
        outlined_rect(img, 28, 45, 10, 10, PAL['hairValen'][2], PAL['hairValen'][4])
        return img
    if phase2:
        ash = frame_idx % 2
        ellipse_fill(img, cx, 36 + bob, 19 + ash, 22, (PAL['abyss'][2][0], PAL['abyss'][2][1], PAL['abyss'][2][2], 108))
        ellipse_fill(img, cx, 34 + bob, 14, 18, (PAL['crimson'][1][0], PAL['crimson'][1][1], PAL['crimson'][1][2], 90))
        for i in range(-14, 15, 7):
            vline(img, cx + i, 12 + abs(i % 3) + bob, 8, PAL['abyss'][1])
            px(img, cx + i, 10 + bob, PAL['abyss'][0])
    hy = 8 + bob
    ty = 27 + bob
    ly = 43 + bob
    outlined_rect(img, cx - 11 + stride, ty + 1, 22, 25, PAL['crimson'][2], PAL['crimson'][4], PAL['crimson'][1], PAL['crimson'][3])
    rect(img, cx - 10, ty - 3, 4, 6, PAL['crimson'][2])
    rect(img, cx + 6, ty - 3, 4, 6, PAL['crimson'][2])
    rect(img, cx - 6, ly, 4, 11 + stride, PAL['slate'][3])
    rect(img, cx + 2, ly, 4, 11 - stride, PAL['slate'][3])
    outlined_rect(img, cx - 7, ly + 9 + stride, 5, 7, PAL['steel'][3], PAL['steel'][4], PAL['steel'][1], PAL['steel'][4])
    outlined_rect(img, cx + 2, ly + 9 - stride, 5, 7, PAL['steel'][3], PAL['steel'][4], PAL['steel'][1], PAL['steel'][4])
    outlined_rect(img, cx - 8, ty, 16, 17, PAL['slate'][2], PAL['slate'][4], PAL['slate'][0], PAL['slate'][3])
    vline(img, cx - 1, ty + 2, 14, PAL['gold'][1])
    vline(img, cx, ty + 2, 14, PAL['crimson'][1])
    outlined_rect(img, cx - 12, ty, 6, 7, PAL['steel'][2], PAL['steel'][4], PAL['steel'][0], PAL['steel'][3])
    outlined_rect(img, cx + 6, ty, 6, 7, PAL['steel'][2], PAL['steel'][4], PAL['steel'][0], PAL['steel'][3])
    if phase2:
        circle_fill(img, cx, ty + 7, 2, PAL['abyss'][0])
        px(img, cx, ty + 7, PAL['white'])
    sx = cx + 11 if direction == 'right' else cx - 11
    draw_weapon(
        img,
        {'weapon': 'greatsword', 'weaponColor': PAL['abyss'] if phase2 else PAL['crimson']},
        sx, ty + 9, battle_mode or 'idle', 'right' if direction == 'right' else 'left',
    )
    outlined_rect(img, cx - 8, hy + 2, 16, 16, PAL['skinPale'][2], PAL['skinPale'][4], PAL['skinPale'][1], PAL['skinPale'][3])
    outlined_rect(img, cx - 9, hy - 1, 18, 8, PAL['hairValen'][2], PAL['hairValen'][4], PAL['hairValen'][0], PAL['hairValen'][3])
    hline(img, cx - 5, hy + 1, 10, PAL['white'])
    outlined_rect(img, cx - 9, hy + 3, 18, 4, PAL['slate'][2], PAL['slate'][4], PAL['steel'][1], PAL['slate'][4])
    px(img, cx - 10, hy + 1, PAL['steel'][2])
    px(img, cx + 9, hy + 1, PAL['steel'][2])
    px(img, cx, hy + 4, PAL['crimson'][1])
    if direction == 'up':
        outlined_rect(img, cx - 9, hy - 1, 18, 19, PAL['hairValen'][2], PAL['hairValen'][4], PAL['hairValen'][0], PAL['hairValen'][3])
    else:
        rect(img, cx - 9, hy + 6, 3, 13, PAL['hairValen'][2])
        rect(img, cx + 6, hy + 6, 3, 13, PAL['hairValen'][2])
        eo = -1 if direction == 'left' else 1 if direction == 'right' else 0
        rect(img, cx - 4 + eo, hy + 10, 2, 3, PAL['crimson'][0])
        rect(img, cx + 2 + eo, hy + 10, 2, 3, PAL['crimson'][0])
        px(img, cx - 4 + eo, hy + 10, PAL['white'])
        px(img, cx + 2 + eo, hy + 10, PAL['white'])
    if battle_mode == 'cast' or phase2:
        px(img, cx - 14 + f, hy + 4, PAL['abyss'][0])
        px(img, cx + 14 + f, hy + 9, PAL['abyss'][1])
    return img


def paint_prop(sprite_id: str) -> np.ndarray:
    img = new_canvas(32, 48 if sprite_id == 'tablet_node' else 32)
    if sprite_id in ('chest_closed', 'chest_open'):
        draw_shadow(img, 16, 28, 11, 3)
        outlined_rect(img, 5, 13, 22, 15, PAL['wood'][2], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
        vline(img, 8, 14, 13, PAL['gold'][2])
        vline(img, 23, 14, 13, PAL['gold'][2])
        hline(img, 6, 19, 20, PAL['gold'][1])
        if sprite_id == 'chest_closed':
            hline(img, 7, 15, 18, PAL['wood'][0])
            rect(img, 14, 18, 4, 4, PAL['gold'][0])
            px(img, 15, 20, PAL['outlineDark'])
        else:
            outlined_rect(img, 5, 7, 22, 8, PAL['wood'][3], PAL['wood'][4], PAL['wood'][1], PAL['wood'][3])
            rect(img, 7, 14, 18, 5, PAL['slate'][4])
            hline(img, 7, 19, 18, PAL['gold'][0])
    elif sprite_id in ('switch_off', 'switch_on'):
        on = sprite_id == 'switch_on'
        orb = PAL['emerald'] if on else PAL['stone']
        draw_shadow(img, 16, 28, 10, 3)
        outlined_rect(img, 7, 18, 18, 11, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        outlined_rect(img, 10, 10, 12, 10, PAL['slate'][2], PAL['slate'][4], PAL['slate'][0], PAL['slate'][3])
        circle_fill(img, 16, 14, 4, orb[4])
        circle_fill(img, 16, 14, 3, orb[1])
        px(img, 15, 13, PAL['white'] if on else orb[0])
        if on:
            px(img, 9, 8, PAL['emerald'][0])
            px(img, 22, 8, PAL['emerald'][0])
            px(img, 16, 5, PAL['white'])
    elif sprite_id == 'herb_node':
        draw_shadow(img, 16, 27, 9, 3)
        outlined_rect(img, 8, 16, 7, 10, PAL['emerald'][2], PAL['emerald'][4], PAL['emerald'][0], PAL['emerald'][3])
        outlined_rect(img, 17, 16, 7, 10, PAL['emerald'][2], PAL['emerald'][4], PAL['emerald'][0], PAL['emerald'][3])
        outlined_rect(img, 12, 13, 8, 13, PAL['heal'][2], PAL['heal'][4], PAL['heal'][0], PAL['heal'][3])
        circle_fill(img, 11, 13, 2, PAL['ice'][1])
        circle_fill(img, 20, 14, 2, PAL['ice'][1])
        circle_fill(img, 16, 10, 2, PAL['white'])
    elif sprite_id == 'tablet_node':
        draw_shadow(img, 16, 44, 11, 3)
        outlined_rect(img, 6, 34, 20, 11, PAL['stone'][3], PAL['stone'][4], PAL['stone'][1], PAL['stone'][4])
        outlined_rect(img, 8, 8, 16, 28, PAL['stone'][2], PAL['stone'][4], PAL['stone'][0], PAL['stone'][3])
        hline(img, 11, 14, 10, PAL['ice'][1])
        hline(img, 11, 19, 8, PAL['ice'][0])
        hline(img, 12, 24, 9, PAL['ice'][1])
        hline(img, 11, 29, 7, PAL['gold'][1])
    elif sprite_id == 'lockbox_node':
        draw_shadow(img, 16, 28, 10, 3)
        outlined_rect(img, 6, 12, 20, 16, PAL['navy'][2], PAL['navy'][4], PAL['navy'][1], PAL['navy'][3])
        hline(img, 7, 14, 18, PAL['gold'][1])
        hline(img, 7, 25, 18, PAL['gold'][2])
        rect(img, 13, 18, 6, 5, PAL['gold'][0])
        px(img, 16, 20, PAL['crimson'][1])
    return img


# ---------- Asset Registry & Bundle Builder ----------

GROUND_IDS = [
    'grass', 'grass_flower', 'dirt', 'dirt_path', 'cobble', 'stone_floor',
    'cathedral_floor', 'carpet_red', 'carpet_blue', 'wood_floor', 'water',
    'bridge', 'wood_bridge', 'vine_bridge', 'wall_stone', 'stone_wall',
    'wall_wood', 'tree_base', 'hedge', 'cliff', 'ruins_floor', 'wall_ruins',
    'ruin_wall', 'sanctum_floor', 'wall_sanctum', 'abyss_chasm',
]

DECOR_IDS = [
    'tree_trunk', 'tree_canopy', 'pine_trunk', 'pine_canopy', 'house_wall',
    'house_door', 'house_window', 'roof_red', 'roof_blue', 'roof_gold',
    'cathedral_wall', 'cathedral_glass', 'fountain', 'torch_wall', 'signpost',
    'sign', 'bush', 'rock', 'pillar', 'pillar_base', 'pillar_top', 'altar',
    'barrier_seal', 'gate_closed', 'gate_open', 'vine_barrier', 'vine_bridge',
    'fence', 'wooden_fence', 'barrel', 'crate', 'shop_counter',
    'flower_planter', 'lamp', 'statue', 'brazier', 'stairs_up', 'stairs_down',
]

ANIMATED_DECORS = {'torch_wall', 'fountain', 'barrier_seal', 'brazier'}

PROP_SPRITES = [
    'chest_closed', 'chest_open', 'switch_off', 'switch_on',
    'herb_node', 'tablet_node', 'lockbox_node',
]

STATUE_SPRITES = ['goddess_statue', 'statue_goddess', 'statue_fairy']

MONSTER_SPRITES = [
    'slime_azure', 'slime_king', 'wolf_wild', 'goblin_raider',
    'treant_wild', 'skeleton_knight', 'stone_gargoyle', 'abyssal_crystal',
    'boss_corrupted_treant', 'boss_valen', 'boss_valen_p2',
]

ENEMY_SPRITE_SET = set(MONSTER_SPRITES) | {'bandit_scout', 'cult_mage', 'cult_captain'}
DIRS = ['down', 'left', 'right', 'up']
BATTLE_POSES = ['idle', 'attack', 'cast', 'hit', 'down']


def build_tiles_dict() -> dict[str, str]:
    out = {}
    for gid in GROUND_IDS:
        if gid in ('water', 'abyss_chasm'):
            for f in range(3):
                arr = paint_water(f) if gid == 'water' else paint_abyss_chasm(f)
                out[f'{gid}_{f}'] = encode_png_data_uri(arr)
            continue

        for v in range(4):
            if gid == 'grass':
                arr = paint_grass(v, False)
            elif gid == 'grass_flower':
                arr = paint_grass(v, True)
            elif gid == 'dirt':
                arr = paint_dirt(v, False)
            elif gid == 'dirt_path':
                arr = paint_dirt(v, True)
            elif gid == 'cobble':
                arr = paint_cobble(v)
            elif gid == 'stone_floor':
                arr = paint_stone_floor(v)
            elif gid == 'cathedral_floor':
                arr = paint_cathedral_floor()
            elif gid == 'carpet_red':
                arr = paint_carpet(True)
            elif gid == 'carpet_blue':
                arr = paint_carpet(False)
            elif gid == 'wood_floor':
                arr = paint_wood_floor(v)
            elif gid in ('bridge', 'wood_bridge'):
                arr = paint_wood_bridge()
            elif gid == 'vine_bridge':
                arr = paint_vine_bridge()
            elif gid in ('wall_stone', 'stone_wall'):
                arr = paint_wall_stone(v)
            elif gid == 'wall_wood':
                arr = paint_wall_wood(v)
            elif gid == 'tree_base':
                arr = paint_tree_base(v)
            elif gid == 'hedge':
                arr = paint_hedge(v)
            elif gid == 'cliff':
                arr = paint_cliff(v)
            elif gid == 'ruins_floor':
                arr = paint_ruins_floor(v)
            elif gid in ('wall_ruins', 'ruin_wall'):
                arr = paint_wall_ruins(v)
            elif gid == 'sanctum_floor':
                arr = paint_sanctum_floor(v)
            elif gid == 'wall_sanctum':
                arr = paint_wall_sanctum()
            else:
                arr = paint_grass(v, False)
            out[f'{gid}_{v}'] = encode_png_data_uri(arr)
    return out


def _load_sheet_quad(sheet_name: str, qx: int, qy: int) -> np.ndarray | None:
    path = os.path.join(SHEETS_DIR, f'{sheet_name}.png')
    if not os.path.exists(path):
        return None
    sheet = read_png_rgba(path)
    quad = extract_quadrant(sheet, qx, qy, margin=6)
    extracted = flood_fill_alpha_extract(quad)
    if extracted.shape[0] < 8 or extracted.shape[1] < 8:
        return None
    return extracted


def _studio_backdrop(size: int, base: tuple[int, int, int]) -> np.ndarray:
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.sqrt((xx - size * 0.5) ** 2 + (yy - size * 0.42) ** 2) / (size * 0.75)
    k = np.clip(1.0 - d, 0.0, 1.0)[:, :, None]
    base_a = np.array(base, dtype=np.float32)[None, None, :]
    rgb = base_a * (0.55 + 0.9 * k)
    out = np.zeros((size, size, 4), dtype=np.uint8)
    out[:, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[:, :, 3] = 255
    return out


def build_enemy_portraits() -> dict[str, np.ndarray]:
    size = 224
    out = {}
    for pid, (sheet, qx, qy, ratio, base) in ENEMY_PORTRAIT_SOURCES.items():
        if os.path.exists(os.path.join(PORTRAIT_DIR, f'{pid}.png')):
            continue
        quad = _load_sheet_quad(sheet, qx, qy)
        if quad is None:
            continue
        h = max(8, int(quad.shape[0] * ratio))
        bust = quad[:h]
        sh, sw = bust.shape[:2]
        scale = min(200.0 / sw, 200.0 / sh)
        tw, th = max(8, int(sw * scale)), max(8, int(sh * scale))
        res = resize_rgba_area(bust, tw, th)
        canvas = _studio_backdrop(size, base)
        composite_rgba(canvas, res, (size - tw) // 2, size - th - 8)
        out[pid] = canvas
    # Abyssal crystal: upscaled in-game sprite on a dark crimson backdrop
    if not os.path.exists(os.path.join(PORTRAIT_DIR, 'abyssal_crystal.png')):
        spr = paint_monster('abyssal_crystal', 'down', 0, None)
        big = np.repeat(np.repeat(spr, 4, axis=0), 4, axis=1)
        canvas = _studio_backdrop(size, (56, 18, 48))
        bh, bw = big.shape[:2]
        if bh > size - 8:
            big = big[:size - 8]
            bh = big.shape[0]
        composite_rgba(canvas, big, (size - bw) // 2, max(0, (size - bh) // 2))
        out['abyssal_crystal'] = canvas
    return out


def build_decors_dict() -> dict[str, str]:
    out = {}
    for did in DECOR_IDS:
        if did in ANIMATED_DECORS:
            for f in range(3):
                uri = encode_png_data_uri(paint_decor(did, f))
                out[f'{did}_{f}'] = uri
                if f == 0:
                    out[did] = uri
        else:
            out[did] = encode_png_data_uri(paint_decor(did, 0))

    # Override key environmental decors with alpha-matted 32-bit pixel props from props.png
    prop_specs = [
        ('tree_canopy', 0, 0, 62, 58, False),
        ('fountain', 1, 0, 56, 50, False),
        ('shop_counter', 0, 1, 38, 34, True),
        ('barrel', 1, 1, 28, 32, True),
    ]
    for did, qx, qy, cw, ch, shadow in prop_specs:
        raw_q = _load_sheet_quad('props', qx, qy)
        if raw_q is None:
            continue
        fitted = fit_sprite_canvas(raw_q, cw, ch, cw - 2, ch - 2, bottom_pad=2, with_shadow=shadow)
        if did == 'fountain':
            for f in range(3):
                anim_f = fitted.copy()
                # Subtle animated water glints on fountain jets
                px(anim_f, 27 + (f - 1), 10 + f, PAL['white'])
                px(anim_f, 20 + f, 18 - (f % 2), PAL['ice'][0])
                px(anim_f, 35 - f, 18 - (f % 2), PAL['ice'][0])
                uri = encode_png_data_uri(anim_f)
                out[f'fountain_{f}'] = uri
                if f == 0:
                    out['fountain'] = uri
        else:
            out[did] = encode_png_data_uri(fitted)
    return out


def build_sprites_dict() -> dict[str, dict]:
    out = {}

    for sid in PROP_SPRITES:
        arr = paint_prop(sid)
        h, w, _ = arr.shape
        uri = encode_png_data_uri(arr)
        out[sid] = {
            'width': int(w),
            'height': int(h),
            'battleFacing': 'right',
            'frames': {'down': [uri]},
            'battle': {'idle': uri},
        }

    for sid in STATUE_SPRITES:
        uri = encode_png_data_uri(paint_statue(sid == 'statue_fairy'))
        out[sid] = {
            'width': 32,
            'height': 48,
            'battleFacing': 'right',
            'frames': {'down': [uri]},
            'battle': {'idle': uri},
        }

    all_actors = list(HUMANOIDS.keys()) + MONSTER_SPRITES
    for sid in all_actors:
        is_boss = sid in ('boss_corrupted_treant', 'boss_valen', 'boss_valen_p2')
        w = 48 if is_boss else 32
        h = 64 if is_boss else 48
        bf = 'left' if sid in ENEMY_SPRITE_SET else 'right'
        is_humanoid = sid in HUMANOIDS

        frames = {}
        for d in DIRS:
            frames[d] = [
                encode_png_data_uri(
                    paint_humanoid(HUMANOIDS[sid], d, fi, None)
                    if is_humanoid
                    else paint_monster(sid, d, fi, None)
                )
                for fi in range(3)
            ]

        battle = {}
        for pose in BATTLE_POSES:
            fi = 0 if pose == 'attack' else 1
            battle[pose] = encode_png_data_uri(
                paint_humanoid(HUMANOIDS[sid], bf, fi, pose)
                if is_humanoid
                else paint_monster(sid, bf, fi, pose)
            )

        out[sid] = {
            'width': w,
            'height': h,
            'battleFacing': bf,
            'frames': frames,
            'battle': battle,
        }

    # --- Override with extracted high-craft 32-bit pixel sprites from image-generator sheets ---
    hero_cast_colors = {
        'kaien': (255, 160, 64),
        'seria': (255, 236, 140),
        'raven': (130, 180, 255),
        'aira': (120, 255, 168),
    }
    for hid in ('kaien', 'seria', 'raven', 'aira'):
        q_down = _load_sheet_quad(hid, 0, 0)
        q_up = _load_sheet_quad(hid, 1, 0)
        q_right = _load_sheet_quad(hid, 0, 1)
        q_atk = _load_sheet_quad(hid, 1, 1)
        if q_down is None or q_up is None or q_right is None or q_atk is None:
            continue
        cw, ch = 36, 50
        f_down = fit_sprite_canvas(q_down, cw, ch, 32, 46, bottom_pad=2, with_shadow=True)
        f_up = fit_sprite_canvas(q_up, cw, ch, 32, 46, bottom_pad=2, with_shadow=True)
        f_right = fit_sprite_canvas(q_right, cw, ch, 32, 46, bottom_pad=2, with_shadow=True)
        f_left = flip_horizontal(f_right)
        b_atk = fit_sprite_canvas(q_atk, 48, 50, 46, 46, bottom_pad=2, with_shadow=True)
        b_idle_w = fit_sprite_canvas(q_right, 48, 50, 34, 46, bottom_pad=2, with_shadow=True)
        b_poses = make_battle_poses(b_idle_w, b_atk, hero_cast_colors[hid])
        out[hid] = {
            'width': cw,
            'height': ch,
            'battleFacing': 'right',
            'frames': {
                'down': [encode_png_data_uri(a) for a in make_walk_frames(f_down)],
                'up': [encode_png_data_uri(a) for a in make_walk_frames(f_up)],
                'right': [encode_png_data_uri(a) for a in make_walk_frames(f_right)],
                'left': [encode_png_data_uri(a) for a in make_walk_frames(f_left)],
            },
            'battle': {k: encode_png_data_uri(v) for k, v in b_poses.items()},
        }

    # NPCs & Goddess Statue
    npc_mappings = [
        ('npc_guild', 'npcs_1', 0, 0, 36, 50),
        ('npc_blacksmith', 'npcs_1', 1, 0, 36, 50),
        ('npc_smith', 'npcs_1', 1, 0, 36, 50),
        ('npc_merchant', 'npcs_1', 0, 1, 36, 50),
        ('npc_priest', 'npcs_1', 1, 1, 36, 50),
        ('npc_guard', 'npcs_2', 0, 0, 36, 50),
        ('npc_villager_f', 'npcs_2', 1, 0, 36, 50),
        ('npc_girl', 'npcs_2', 1, 0, 36, 50),
        ('npc_bard', 'npcs_2', 0, 1, 36, 50),
        ('goddess_statue', 'npcs_2', 1, 1, 40, 56),
        ('statue_goddess', 'npcs_2', 1, 1, 40, 56),
    ]
    for sid, sheet_name, qx, qy, cw, ch in npc_mappings:
        raw_q = _load_sheet_quad(sheet_name, qx, qy)
        if raw_q is None:
            continue
        f_down = fit_sprite_canvas(raw_q, cw, ch, cw - 4, ch - 4, bottom_pad=2, with_shadow=True)
        walk = [encode_png_data_uri(a) for a in make_walk_frames(f_down)] if 'statue' not in sid else [encode_png_data_uri(f_down)]
        idle_uri = encode_png_data_uri(f_down)
        out[sid] = {
            'width': cw,
            'height': ch,
            'battleFacing': 'right',
            'frames': {
                'down': walk,
                'left': walk,
                'right': walk,
                'up': walk,
            },
            'battle': {'idle': idle_uri},
        }
        if sid == 'npc_priest':
            # Also derive emerald-robed Village Elder Howard from the extracted priest chibi sprite
            elder = f_down.copy()
            opaque = elder[:, :, 3] > 60
            r = elder[:, :, 0].astype(np.int32)
            g = elder[:, :, 1].astype(np.int32)
            b = elder[:, :, 2].astype(np.int32)
            # Shift lower half white/gold vestments into warm forest-emerald elder tunic
            lower = np.zeros_like(opaque)
            lower[int(ch * 0.44):int(ch * 0.88), :] = True
            robe_mask = opaque & lower & (r > 130) & (g > 120) & (b > 95)
            elder[robe_mask, 0] = np.clip(r[robe_mask] * 0.34, 0, 255).astype(np.uint8)
            elder[robe_mask, 1] = np.clip(g[robe_mask] * 0.72, 0, 255).astype(np.uint8)
            elder[robe_mask, 2] = np.clip(b[robe_mask] * 0.42, 0, 255).astype(np.uint8)
            elder_walk = [encode_png_data_uri(a) for a in make_walk_frames(elder)]
            out['npc_elder'] = {
                'width': cw,
                'height': ch,
                'battleFacing': 'right',
                'frames': {
                    'down': elder_walk,
                    'left': elder_walk,
                    'right': elder_walk,
                    'up': elder_walk,
                },
                'battle': {'idle': encode_png_data_uri(elder)},
            }

    # Monsters & Bosses (left-facing side 3/4 battle sprites)
    enemy_mappings = [
        ('slime_azure', 'monsters_1', 0, 0, 36, 42, (120, 220, 255)),
        ('wolf_wild', 'monsters_1', 1, 0, 44, 46, (220, 220, 235)),
        ('bandit_scout', 'monsters_1', 0, 1, 40, 50, (255, 110, 110)),
        ('goblin_raider', 'monsters_1', 1, 1, 42, 48, (160, 240, 110)),
        ('treant_wild', 'monsters_2', 0, 0, 44, 52, (140, 245, 140)),
        ('skeleton_knight', 'monsters_2', 1, 0, 44, 50, (220, 230, 255)),
        ('cult_mage', 'monsters_2', 0, 1, 42, 50, (210, 120, 255)),
        ('stone_gargoyle', 'monsters_2', 1, 1, 46, 52, (200, 200, 220)),
        ('slime_king', 'bosses', 0, 0, 54, 56, (100, 190, 255)),
        ('cult_captain', 'bosses', 1, 0, 54, 62, (255, 84, 110)),
        ('boss_corrupted_treant', 'bosses', 0, 1, 60, 68, (235, 96, 210)),
        ('boss_valen', 'bosses', 1, 1, 58, 68, (255, 68, 96)),
    ]
    for sid, sheet_name, qx, qy, cw, ch, cast_col in enemy_mappings:
        raw_q = _load_sheet_quad(sheet_name, qx, qy)
        if raw_q is None:
            continue
        f_left = fit_sprite_canvas(raw_q, cw, ch, cw - 4, ch - 4, bottom_pad=2, with_shadow=True)
        f_right = flip_horizontal(f_left)
        atk_left = make_enemy_attack_pose(f_left, cast_col)
        b_poses = make_battle_poses(f_left, atk_left, cast_col)
        left_walk = [encode_png_data_uri(a) for a in make_walk_frames(f_left)]
        right_walk = [encode_png_data_uri(a) for a in make_walk_frames(f_right)]
        out[sid] = {
            'width': cw,
            'height': ch,
            'battleFacing': 'left',
            'frames': {
                'down': left_walk,
                'left': left_walk,
                'right': right_walk,
                'up': left_walk,
            },
            'battle': {k: encode_png_data_uri(v) for k, v in b_poses.items()},
        }
        if sid == 'boss_valen':
            p2_left = add_crimson_aura(f_left)
            p2_right = flip_horizontal(p2_left)
            p2_atk = make_enemy_attack_pose(p2_left, (255, 48, 88))
            p2_poses = make_battle_poses(p2_left, p2_atk, (255, 48, 88))
            p2_lw = [encode_png_data_uri(a) for a in make_walk_frames(p2_left)]
            p2_rw = [encode_png_data_uri(a) for a in make_walk_frames(p2_right)]
            out['boss_valen_p2'] = {
                'width': cw,
                'height': ch,
                'battleFacing': 'left',
                'frames': {'down': p2_lw, 'left': p2_lw, 'right': p2_rw, 'up': p2_lw},
                'battle': {k: encode_png_data_uri(v) for k, v in p2_poses.items()},
            }

    return out


def build_battle_bgs_dict() -> dict[str, str]:
    out = {}
    road_path = os.path.join(ROOT, 'assets', 'battle_road.png')
    if os.path.exists(road_path):
        road_arr = read_png_rgba(road_path)
        out['road'] = encode_png_data_uri(road_arr)
    else:
        road_arr = None

    # Paint lush Sylphid Woods, torch-lit Ashen Ruins, and crimson Ashen Sanctum 640x360 arenas
    tree_raw = _load_sheet_quad('props', 0, 0)
    tree_big = fit_sprite_canvas(tree_raw, 88, 92, 84, 88, bottom_pad=4, with_shadow=True) if tree_raw is not None else None
    treant_rock = paint_decor('rock', 0)
    brazier_spr = paint_decor('brazier', 1)

    # 1. Woods arena (640x360)
    woods = np.zeros((360, 640, 4), dtype=np.uint8)
    g_tile = paint_grass(0, True)
    d_tile = paint_dirt(0, True)
    for ty in range(0, 360, 32):
        for tx in range(0, 640, 32):
            src_t = paint_dirt((tx + ty) & 3, True) if 140 <= ty < 228 else paint_grass((tx // 32 + ty // 32) & 3, (tx + ty) % 64 == 0)
            h_c = min(32, 360 - ty)
            w_c = min(32, 640 - tx)
            woods[ty:ty + h_c, tx:tx + w_c] = src_t[:h_c, :w_c]
    # Deep forest shade horizon + lush canopy silhouettes
    rect(woods, 0, 0, 640, 64, (18, 38, 22, 255))
    rect(woods, 0, 46, 640, 22, (28, 56, 30, 210))
    if tree_big is not None:
        for tx in (-12, 68, 160, 260, 360, 460, 556):
            composite_rgba(woods, tree_big, tx, -10)
        for tx, ty in ((-18, 120), (570, 124), (-14, 240), (566, 244)):
            composite_rgba(woods, tree_big, tx, ty)
    composite_rgba(woods, treant_rock, 44, 88)
    composite_rgba(woods, treant_rock, 568, 92)
    # Dappled diagonal sunbeams
    yy, xx = np.mgrid[:360, :640]
    beam = ((xx - yy * 0.45 > 110) & (xx - yy * 0.45 < 165)) | ((xx - yy * 0.45 > 350) & (xx - yy * 0.45 < 420))
    woods[beam, :3] = np.clip(woods[beam, :3].astype(np.int32) + np.array([22, 28, 12]), 0, 255).astype(np.uint8)
    out['woods'] = encode_png_data_uri(woods)

    # 2. Ruins arena (640x360)
    ruins = np.zeros((360, 640, 4), dtype=np.uint8)
    for ty in range(0, 360, 32):
        for tx in range(0, 640, 32):
            v = (tx // 32 + ty // 32) & 3
            if ty < 64:
                src_t = paint_wall_ruins(v)
            elif 144 <= ty < 224 and 64 <= tx < 576:
                src_t = paint_carpet(True)
            else:
                src_t = paint_ruins_floor(v)
            h_c = min(32, 360 - ty)
            w_c = min(32, 640 - tx)
            ruins[ty:ty + h_c, tx:tx + w_c] = src_t[:h_c, :w_c]
    p_base = paint_decor('pillar_base', 0)
    p_top = paint_decor('pillar_top', 0)
    for px0 in (24, 152, 296, 440, 568):
        composite_rgba(ruins, p_base, px0, 34)
        composite_rgba(ruins, p_top, px0, 2)
    for bx in (88, 224, 376, 512):
        composite_rgba(ruins, brazier_spr, bx, 46)
    out['ruins'] = encode_png_data_uri(ruins)

    # 3. Sanctum arena (640x360)
    sanctum = np.zeros((360, 640, 4), dtype=np.uint8)
    for ty in range(0, 360, 32):
        for tx in range(0, 640, 32):
            v = (tx // 32 + ty // 32) & 3
            if ty < 64:
                src_t = paint_abyss_chasm((tx // 32) % 3) if 192 <= tx < 448 else paint_wall_sanctum()
            elif 144 <= ty < 224 and 64 <= tx < 576:
                src_t = paint_carpet(True)
            else:
                src_t = paint_sanctum_floor(v)
            h_c = min(32, 360 - ty)
            w_c = min(32, 640 - tx)
            sanctum[ty:ty + h_c, tx:tx + w_c] = src_t[:h_c, :w_c]
    for bx in (40, 150, 458, 568):
        composite_rgba(sanctum, brazier_spr, bx, 44)
    out['sanctum'] = encode_png_data_uri(sanctum)

    return out


def main() -> None:
    os.makedirs(PORTRAIT_DIR, exist_ok=True)
    os.makedirs(DIST_DIR, exist_ok=True)

    # Preserve existing portraits & title_bg.png
    portraits_map = {}
    for name in REQUIRED_PORTRAITS:
        path = os.path.join(PORTRAIT_DIR, f'{name}.png')
        if not os.path.exists(path) or os.path.getsize(path) < 128:
            raise FileNotFoundError(f'Missing required portrait asset: {path}')
        with open(path, 'rb') as f:
            b64 = base64.b64encode(f.read()).decode('ascii')
        portraits_map[name] = f'data:image/png;base64,{b64}'

    for name in sorted(os.listdir(PORTRAIT_DIR)):
        stem, ext = os.path.splitext(name)
        if ext.lower() == '.png' and stem != 'title_bg' and stem not in portraits_map:
            with open(os.path.join(PORTRAIT_DIR, name), 'rb') as f:
                portraits_map[stem] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode('ascii')
    for pid, arr in build_enemy_portraits().items():
        portraits_map[pid] = encode_png_data_uri(arr)

    title_path = os.path.join(PORTRAIT_DIR, 'title_bg.png')
    if not os.path.exists(title_path) or os.path.getsize(title_path) < 128:
        raise FileNotFoundError(f'Missing required title background asset: {title_path}')
    with open(title_path, 'rb') as f:
        title_bg_uri = 'data:image/png;base64,' + base64.b64encode(f.read()).decode('ascii')

    from hd_pixel_upgrade import (
        build_hd_tiles_dict,
        build_hd_decors_dict,
        build_hd_sprites_dict,
        build_hd_battle_bgs_dict,
    )

    tiles = build_hd_tiles_dict(build_tiles_dict, encode_png_data_uri)
    decors = build_hd_decors_dict(SHEETS_DIR, encode_png_data_uri)
    sprites = build_hd_sprites_dict(SHEETS_DIR, encode_png_data_uri)
    battle_bgs = build_hd_battle_bgs_dict(ROOT, SHEETS_DIR, encode_png_data_uri)
    item_icons = {**build_item_icons_dict(), **build_equipment_icons_dict()}

    payload = {
        'hdScale': 2,
        'portraits': portraits_map,
        'titleBg': title_bg_uri,
        'tiles': tiles,
        'decors': decors,
        'sprites': sprites,
        'battleBgs': battle_bgs,
        'itemIcons': item_icons,
    }
    js = (
        '// Auto-generated offline Base64 asset bundle for 《홍연의 성흔: 에스텔리아 연대기》\n'
        '(function(root){\n'
        '  root.__GAME_ASSETS__ = ' + json.dumps(payload, ensure_ascii=True, separators=(',', ':')) + ';\n'
        '})(typeof globalThis !== "undefined" ? globalThis : window);\n'
    )
    with open(BUNDLE_PATH, 'w', encoding='utf-8') as f:
        f.write(js)

    size_kb = os.path.getsize(BUNDLE_PATH) / 1024.0
    print(
        f'[pixel-bakery] Baked {len(tiles)} tile PNGs, {len(decors)} decor PNGs, '
        f'{len(sprites)} sprite sheets, {len(battle_bgs)} battle arenas, {len(portraits_map)} portraits, '
        f'{len(item_icons)} item icons -> {BUNDLE_PATH} ({size_kb:.1f} KB)'
    )


if __name__ == '__main__':
    main()
