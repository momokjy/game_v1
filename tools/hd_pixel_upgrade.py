"""
High-Density 32-Bit TrueColor SVGA/HD Pixel Remaster Bakery (hdScale = 2)
for 《홍연의 성흔: 에스텔리아 연대기》.

Upgrades:
- All ground tiles: 32x32 -> 64x64 (4x pixel density) with 3D normal-bevelled stone flagstones,
  submerged-cobble clear canal water + caustics, multi-tuft meadow grass, and 2.5D retaining walls.
- All architectural decors & props: 2x HD density (64x64..128x116) cut from the generated 2x2
  prop sheets (`courtyard_props.png` & `props.png`) + double-rail 3D timber fences & shingled roofs.
- All heroes, NPCs, monsters & bosses: 2x HD density (72x100 heroes/NPCs, 72x84..120x136 enemies/bosses)
  extracted directly from 256x256 source quadrants with 4-direction differentiation (including
  synthesized back-facing `up` sprites!) and lively stride/bounce walk frames.
- All 4 battle arenas: 1280x720 HD resolution with compact 256-color indexed PNG compression.
"""
from __future__ import annotations

import os
import numpy as np

from extract_sprites import (
    read_png_rgba,
    extract_quadrant,
    flood_fill_alpha_extract,
    fit_sprite_canvas,
    flip_horizontal,
    make_battle_poses,
    make_enemy_attack_pose,
    add_crimson_aura,
    composite_rgba,
    resize_rgba_area,
)


def quantize_rgba_256(rgba: np.ndarray) -> np.ndarray:
    """
    Fast high-craft perceptual bit-cut + dithering-free palette quantizer (<= 256 unique RGBA colors)
    so 1280x720 battle arenas and complex HD decors encode as compact 8-bit indexed PNGs
    without visible banding.
    """
    h, w, _ = rgba.shape
    out = rgba.copy()
    alpha = out[:, :, 3]
    trans = alpha < 28
    out[trans] = (0, 0, 0, 0)
    semi = (~trans) & (alpha < 235)
    opaque = alpha >= 235
    out[opaque, 3] = 255

    # Check if already <= 256 unique colors
    packed = (
        (out[:, :, 0].astype(np.uint32) << 24)
        | (out[:, :, 1].astype(np.uint32) << 16)
        | (out[:, :, 2].astype(np.uint32) << 8)
        | out[:, :, 3].astype(np.uint32)
    )
    if len(np.unique(packed)) <= 256:
        return out

    # Iterative K-bucket popularity + nearest-centroid mapping in 5-6-5 RGB space
    # Snap alpha to 4 clean levels (0, 110, 180, 255)
    if np.any(semi):
        out[semi, 3] = np.where(alpha[semi] < 145, 110, 180).astype(np.uint8)

    # Subsample up to 36,000 pixels to pick top 252 color centroids via greedy farthest/popularity
    vis_ys, vis_xs = np.where(~trans)
    if len(vis_ys) == 0:
        return out

    pixels = out[vis_ys, vis_xs]  # (N, 4)
    # Quantize to 4-bit-ish (step 8 -> 32x32x32) bins to find dominant color clusters fast
    q_r = (pixels[:, 0].astype(np.int32) >> 3)
    q_g = (pixels[:, 1].astype(np.int32) >> 3)
    q_b = (pixels[:, 2].astype(np.int32) >> 3)
    q_a = (pixels[:, 3].astype(np.int32) >> 6)
    keys = (q_a << 15) | (q_r << 10) | (q_g << 5) | q_b
    uniq_k, inv_k, counts = np.unique(keys, return_inverse=True, return_counts=True)

    max_pal = 254 if np.any(trans) else 255
    # Compute true mean RGBA for each occupied bin
    n_bins = len(uniq_k)
    bin_rgba = np.zeros((n_bins, 4), dtype=np.float32)
    for ch in range(4):
        bin_rgba[:, ch] = np.bincount(inv_k, weights=pixels[:, ch].astype(np.float32), minlength=n_bins) / counts

    if n_bins <= max_pal:
        centroids = np.clip(np.round(bin_rgba), 0, 255).astype(np.uint8)
        out[vis_ys, vis_xs] = centroids[inv_k]
        return out

    # Take top 190 most populous bins + 64 farthest bins so rare accent highlights (eyes, gems, flowers) stay vivid!
    order = np.argsort(-counts)
    n_pop = min(192, max_pal - 32)
    chosen_idx = list(order[:n_pop])
    chosen_set = set(chosen_idx)

    rem_idx = [int(i) for i in order[n_pop:min(n_bins, 1400)]]
    if rem_idx:
        c_arr = bin_rgba[chosen_idx, :3]  # (M, 3)
        r_arr = bin_rgba[rem_idx, :3]     # (R, 3)
        min_d2 = np.min(((r_arr[:, None, :] - c_arr[None, :, :]) ** 2).sum(axis=2), axis=1)
        while len(chosen_idx) < max_pal and len(rem_idx) > 0:
            # Weight distance slightly by log(count + 1) so single noise pixels don't steal palette slots
            weights = min_d2 * np.log2(counts[rem_idx] + 2.0)
            best_local = int(np.argmax(weights))
            if min_d2[best_local] < 4.0:
                break
            pick_bin = rem_idx[best_local]
            chosen_idx.append(pick_bin)
            chosen_set.add(pick_bin)
            new_c = bin_rgba[pick_bin, :3]
            d2_new = ((r_arr - new_c[None, :]) ** 2).sum(axis=1)
            min_d2 = np.minimum(min_d2, d2_new)
            min_d2[best_local] = -1.0

    centroids_f = bin_rgba[chosen_idx]  # (K, 4)
    # Map every bin (`n_bins`, typically 400..2500) to its nearest centroid -> instant O(n_bins * K)!
    diff_rgb = bin_rgba[:, None, :3] - centroids_f[None, :, :3]
    diff_a = (bin_rgba[:, None, 3] - centroids_f[None, :, 3]) * 2.0
    dist2 = (diff_rgb ** 2).sum(axis=2) + diff_a ** 2
    nearest = np.argmin(dist2, axis=1)
    centroids_u8 = np.clip(np.round(centroids_f), 0, 255).astype(np.uint8)
    mapped_bins = centroids_u8[nearest]
    out[vis_ys, vis_xs] = mapped_bins[inv_k]
    return out


def upscale_2x_crisp_pixel(src32: np.ndarray) -> np.ndarray:
    """
    Scale2x / EPX smart pixel-art upscaler + micro-grain texture pass so fallback 32x32 painters
    become smooth diagonal 64x64 high-color pixel art without raw 2x2 stair-step blocks.
    """
    P = src32
    A = np.pad(P[:-1, :], ((1, 0), (0, 0), (0, 0)), mode='edge')  # up
    B = np.pad(P[:, 1:], ((0, 0), (0, 1), (0, 0)), mode='edge')   # right
    C = np.pad(P[:, :-1], ((0, 0), (1, 0), (0, 0)), mode='edge')  # left
    D = np.pad(P[1:, :], ((0, 1), (0, 0), (0, 0)), mode='edge')   # down

    def eq(x: np.ndarray, y: np.ndarray) -> np.ndarray:
        return np.all(x == y, axis=2)

    not_c_eq_b = ~eq(C, B)
    not_a_eq_d = ~eq(A, D)
    mask = not_c_eq_b & not_a_eq_d

    p1 = np.where((eq(C, A) & mask)[:, :, None], A, P)
    p2 = np.where((eq(A, B) & mask)[:, :, None], B, P)
    p3 = np.where((eq(D, C) & mask)[:, :, None], C, P)
    p4 = np.where((eq(B, D) & mask)[:, :, None], D, P)

    h, w, _ = P.shape
    out = np.zeros((h * 2, w * 2, 4), dtype=np.uint8)
    out[0::2, 0::2] = p1
    out[0::2, 1::2] = p2
    out[1::2, 0::2] = p3
    out[1::2, 1::2] = p4
    return out


# ==============================================================================
# Native 64x64 High-Color Ground Tile Painters
# ==============================================================================

def _hash64(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    s = np.uint32((seed * 1442695041) & 0xFFFFFFFF)
    with np.errstate(over='ignore'):
        n = (
            x.astype(np.uint32) * np.uint32(374761393)
            + y.astype(np.uint32) * np.uint32(668265263)
            + s
        )
        n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
    return n ^ (n >> np.uint32(16))


def paint_cobble_hd(v: int) -> np.ndarray:
    """
    64x64 Courtyard Diamond Flagstones:
    Warm ochre-sandstone chamfered diagonal pavers with 3D dome normal shading,
    individual stone color warmth, fine mineral grain, and dark umber mortar grooves.
    """
    yy, xx = np.mgrid[:64, :64]
    # 16-pixel diagonal period -> 4x4 crisp bevelled diamonds per 64x64 tile, seamless at all edges!
    u = (xx + yy) & 15
    w = (xx - yy + 128) & 15
    cu = ((xx + yy) >> 4) & 7
    cw = ((xx - yy + 128) >> 4) & 7
    cell_h = _hash64(cu, cw, 503 + v * 29) & 15
    grain = (_hash64(xx, yy, 911 + v * 17) & 31).astype(np.float32) - 15.5

    # Warm sandstone base RGB per stone block
    base_r = np.full((64, 64), 192.0, dtype=np.float32)
    base_g = np.full((64, 64), 160.0, dtype=np.float32)
    base_b = np.full((64, 64), 118.0, dtype=np.float32)

    warm_shift = (cell_h.astype(np.float32) - 7.5) * 1.9
    base_r += warm_shift
    base_g += warm_shift * 0.82
    base_b += warm_shift * 0.55

    # Normalized coordinates inside diamond [-1..1]
    du = (u.astype(np.float32) - 7.5) / 7.5
    dw = (w.astype(np.float32) - 7.5) / 7.5
    # Directional top-left sunlight relief + soft pillowed bevel
    dome = np.clip(1.0 - 0.35 * (du * du + dw * dw), 0.55, 1.0)
    light = (-0.55 * du - 0.25 * dw) * 20.0 + (dome - 0.82) * 38.0 + grain * 0.45

    rgb_r = base_r + light
    rgb_g = base_g + light * 0.9
    rgb_b = base_b + light * 0.72

    # Crisp chamfer highlight along top-left lip (u==1 or w==1) & shadow along bottom-right (u==14,15 or w==14,15)
    hi_edge = ((u == 1) | (w == 1)) & (u > 0) & (w > 0)
    sh_edge = ((u == 15) | (w == 15)) & (u > 0) & (w > 0)
    rgb_r[hi_edge] += 22.0
    rgb_g[hi_edge] += 19.0
    rgb_b[hi_edge] += 14.0
    rgb_r[sh_edge] -= 28.0
    rgb_g[sh_edge] -= 25.0
    rgb_b[sh_edge] -= 20.0

    # Recessed dark mortar groove (u==0 or w==0) with tiny moss hint
    mortar = (u == 0) | (w == 0)
    moss = mortar & ((_hash64(xx, yy, 77 + v) & 31) == 0)
    rgb_r[mortar] = 68.0
    rgb_g[mortar] = 51.0
    rgb_b[mortar] = 36.0
    rgb_r[moss] = 74.0
    rgb_g[moss] = 98.0
    rgb_b[moss] = 56.0

    img = np.zeros((64, 64, 4), dtype=np.uint8)
    img[:, :, 0] = np.clip(rgb_r, 0, 255).astype(np.uint8)
    img[:, :, 1] = np.clip(rgb_g, 0, 255).astype(np.uint8)
    img[:, :, 2] = np.clip(rgb_b, 0, 255).astype(np.uint8)
    img[:, :, 3] = 255
    return quantize_rgba_256(img)


def paint_grass_hd(v: int, with_flowers: bool = False) -> np.ndarray:
    """
    64x64 Lush High-Color Meadow Turf:
    Seamless undulating sunlit-olive-emerald lawn with fine pixel grass blades & clover tufts.
    """
    yy, xx = np.mgrid[:64, :64]
    wave = (
        np.sin(xx * (2 * np.pi / 64.0)) * 0.42
        + np.cos(yy * (2 * np.pi / 64.0)) * 0.42
        + np.sin((xx + yy) * (2 * np.pi / 32.0)) * 0.30
        + np.cos((xx - yy) * (2 * np.pi / 32.0)) * 0.18
    )
    micro = ((_hash64(xx, yy, 131 + v * 37) & 31).astype(np.float32) - 15.5) * 0.85

    r = 68.0 + wave * 20.0 + micro * 0.7
    g = 136.0 + wave * 26.0 + micro * 0.9
    b = 52.0 + wave * 11.0 + micro * 0.5

    img = np.zeros((64, 64, 4), dtype=np.uint8)
    img[:, :, 0] = np.clip(r, 24, 185).astype(np.uint8)
    img[:, :, 1] = np.clip(g, 60, 226).astype(np.uint8)
    img[:, :, 2] = np.clip(b, 20, 128).astype(np.uint8)
    img[:, :, 3] = 255

    # Paint 18 crisp multi-pixel grass blade tufts per 64x64 tile
    rng_pts = [
        ((i * 19 + v * 11 + 5) % 56 + 4, (i * 29 + v * 7 + 6) % 56 + 5)
        for i in range(18)
    ]
    for bx, by in rng_pts:
        img[by, bx - 1:bx + 2] = (34, 82, 30, 255)
        img[by - 1, bx - 1] = (118, 190, 74, 255)
        img[by - 1, bx + 1] = (98, 170, 62, 255)
        img[by - 2, bx - 2] = (156, 222, 96, 255)
        img[by - 2, bx] = (132, 204, 82, 255)
        if (bx + by) % 2 == 0:
            img[by - 3, bx] = (176, 236, 112, 255)

    if with_flowers:
        petals = [
            (255, 246, 220, 255),
            (255, 132, 148, 255),
            (168, 228, 255, 255),
            (255, 224, 102, 255),
        ]
        centers = [
            (246, 196, 56, 255),
            (255, 246, 190, 255),
            (255, 232, 110, 255),
            (218, 96, 48, 255),
        ]
        for idx in range(9):
            fx = ((idx * 17 + v * 9 + 8) % 52) + 6
            fy = ((idx * 23 + v * 13 + 7) % 52) + 6
            pcol = petals[(idx + v) % 4]
            ccol = centers[(idx + v) % 4]
            # Leaf stem shadow
            img[fy + 2, fx - 1:fx + 2] = (28, 68, 26, 255)
            # 5-petal blossom cluster
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1)]:
                img[fy + dy, fx + dx] = pcol
            img[fy, fx] = ccol
    return quantize_rgba_256(img)


def paint_dirt_hd(v: int, is_path: bool = True) -> np.ndarray:
    """64x64 Warm Sandstone Gravel Path with fine pebbles and seamless edges."""
    yy, xx = np.mgrid[:64, :64]
    wave = (
        np.sin(xx * (2 * np.pi / 64.0)) * np.cos(yy * (2 * np.pi / 64.0)) * 0.7
        + np.sin((xx + yy) * (2 * np.pi / 32.0)) * 0.28
    )
    grain = ((_hash64(xx, yy, 241 + v * 23 + (9 if is_path else 0)) & 31).astype(np.float32) - 15.5)
    base = (196.0, 163.0, 112.0) if is_path else (164.0, 131.0, 84.0)

    r = base[0] + wave * 17.0 + grain * 0.8
    g = base[1] + wave * 14.0 + grain * 0.68
    b = base[2] + wave * 10.0 + grain * 0.5

    img = np.zeros((64, 64, 4), dtype=np.uint8)
    img[:, :, 0] = np.clip(r, 40, 242).astype(np.uint8)
    img[:, :, 1] = np.clip(g, 30, 214).astype(np.uint8)
    img[:, :, 2] = np.clip(b, 18, 168).astype(np.uint8)
    img[:, :, 3] = 255

    # Small sunlit pebbles with 1px drop shadow
    for i in range(18):
        px0 = ((i * 23 + v * 11 + 5) % 56) + 3
        py0 = ((i * 19 + v * 7 + 4) % 56) + 3
        img[py0:py0 + 2, px0:px0 + 2] = (226, 198, 150, 255) if is_path else (196, 164, 114, 255)
        img[py0 + 1, px0 + 1] = (118, 90, 54, 255)
    return quantize_rgba_256(img)


def paint_water_hd(f: int) -> np.ndarray:
    """
    64x64 Deep Flowing Canal & River Water:
    Calm, rich slate-cerulean-sapphire canal water,
    with subtle longitudinal current streaks, gentle dark depth modulation, and fine
    horizontal ripple glints (zero polka-dot interference!).
    """
    yy, xx = np.mgrid[:64, :64]
    phase = f * (2.0 * np.pi / 3.0)

    # Smooth longitudinal current bands + gentle diagonal swell (all periods divide 64 -> seamless!)
    current = (
        np.sin(xx * (2.0 * np.pi / 64.0) * 2.0 + np.sin(yy * (2.0 * np.pi / 64.0) + phase) * 0.6) * 0.55
        + np.cos(yy * (2.0 * np.pi / 64.0) * 2.0 - phase) * 0.30
        + np.sin((xx + yy * 2) * (2.0 * np.pi / 64.0) + phase) * 0.22
    )
    grain = ((_hash64(xx, yy, 613 + f * 19) & 15).astype(np.float32) - 7.5) * 0.55

    # Deep slate-sapphire palette (#234b73 .. #4c82ad)
    r = 38.0 + current * 14.0 + grain * 0.5
    g = 86.0 + current * 24.0 + grain * 0.8
    b = 134.0 + current * 28.0 + grain * 0.9

    img = np.zeros((64, 64, 4), dtype=np.uint8)
    img[:, :, 0] = np.clip(r, 18, 128).astype(np.uint8)
    img[:, :, 1] = np.clip(g, 46, 178).astype(np.uint8)
    img[:, :, 2] = np.clip(b, 82, 216).astype(np.uint8)
    img[:, :, 3] = 255

    # Delicate horizontal/curved water ripple streaks animated across 3 frames
    shift = f * 7
    ripple_rows = [5, 13, 22, 31, 39, 48, 57]
    for idx, ry in enumerate(ripple_rows):
        sx0 = (idx * 19 + shift * (1 if idx % 2 == 0 else -1) + 64) % 52 + 3
        length = 7 + (idx % 3) * 3
        y_wobble = ry + ((idx + f) % 2)
        if 1 <= y_wobble < 63:
            x_end = min(62, sx0 + length)
            img[y_wobble, sx0:x_end] = (112, 172, 214, 255)
            if x_end - sx0 >= 5:
                img[y_wobble, sx0 + 2:x_end - 2] = (168, 216, 244, 255)
            if y_wobble + 1 < 63:
                img[y_wobble + 1, sx0 + 1:x_end] = (26, 62, 104, 255)

    return quantize_rgba_256(img)


def paint_wall_stone_hd(v: int) -> np.ndarray:
    """64x64 2.5D Dressed Stone Parapet & Ivory-Mortar River-Cobble Retaining Wall."""
    img = np.zeros((64, 64, 4), dtype=np.uint8)
    img[:, :] = (232, 234, 224, 255)  # Warm ivory mortar

    # Top bevelled ashlar parapet cap (top 18px)
    img[0:18, :] = (132, 144, 166, 255)
    img[0:2, :] = (224, 232, 244, 255)
    img[2:5, :] = (182, 194, 212, 255)
    img[14:16, :] = (82, 92, 112, 255)
    img[16:18, :] = (40, 44, 62, 255)
    for jx in ((20 + v * 12) % 58 + 2, (48 + v * 8) % 58 + 2):
        img[2:15, jx:jx + 2] = (76, 86, 106, 255)
        img[2:15, min(63, jx + 2)] = (198, 208, 224, 255)

    # 3 staggered courses of 3D rounded ashlar/river stones (y = 18..62)
    yy, xx = np.mgrid[:64, :64]
    rows = [
        (26, 0, 8.8, 6.4),
        (40, 10, 8.8, 6.4),
        (54, 3, 8.8, 6.0),
    ]
    for r_i, (cy, off, rx, ry) in enumerate(rows):
        for c_i in range(-1, 4):
            cx = c_i * 20 + off + 8 + ((r_i + v + c_i) % 3)
            dx = (xx - cx) / rx
            dy = (yy - cy) / ry
            d2 = dx * dx + dy * dy
            inside = (d2 <= 1.0) & (yy >= 18) & (yy < 62)
            if not np.any(inside):
                continue
            nz = np.sqrt(np.clip(1.0 - d2, 0.0, 1.0))
            dot = np.clip(-0.48 * dx - 0.58 * dy + 0.65 * nz, -0.4, 1.2)
            tone = 110.0 + ((r_i + c_i) % 2) * 14.0 + dot * 72.0
            rim = inside & (d2 > 0.74)
            tone_in = tone[inside]
            img[inside, 0] = np.clip(tone_in * 0.92, 34, 232).astype(np.uint8)
            img[inside, 1] = np.clip(tone_in * 0.97, 38, 238).astype(np.uint8)
            img[inside, 2] = np.clip(tone_in * 1.08, 48, 248).astype(np.uint8)
            img[rim] = (46, 52, 70, 255)

    img[62:64, :] = (34, 38, 54, 255)
    return quantize_rgba_256(img)


def paint_wooden_fence_hd() -> np.ndarray:
    """
    64x64 Double-Rail 3D Timber Courtyard Balustrade:
    Two turned square oak posts with bevelled pyramid caps, two thick horizontal
    grained rails, iron bolt studs, and soft ground shadow.
    """
    img = np.zeros((64, 64, 4), dtype=np.uint8)
    yy, xx = np.mgrid[:64, :64]

    # Soft ground shadow
    ell = ((xx - 32.0) / 28.0) ** 2 + ((yy - 57.0) / 4.5) ** 2
    img[ell <= 1.0] = (12, 10, 24, 108)

    def box(x0: int, y0: int, bw: int, bh: int, base_rgb: tuple[int, int, int]) -> None:
        img[y0:y0 + bh, x0:x0 + bw] = (44, 24, 12, 255)  # crisp dark-umber outline
        if bw > 2 and bh > 2:
            r0, g0, b0 = base_rgb
            img[y0 + 1:y0 + bh - 1, x0 + 1:x0 + bw - 1] = (r0, g0, b0, 255)
            # Top-left sunlit bevel & wood grain lines
            img[y0 + 1:y0 + 3, x0 + 1:x0 + bw - 1] = (min(255, r0 + 42), min(255, g0 + 34), min(255, b0 + 24), 255)
            img[y0 + bh - 3:y0 + bh - 1, x0 + 1:x0 + bw - 1] = (max(0, r0 - 44), max(0, g0 - 34), max(0, b0 - 22), 255)

    # Upper & lower horizontal rails spanning full 64px width so adjacent fence tiles join seamlessly!
    box(0, 24, 64, 9, (182, 124, 70))
    box(0, 40, 64, 9, (164, 108, 58))
    # Subtle wood-grain streaks along rails
    img[28, 2:62] = (142, 92, 48, 255)
    img[44, 2:62] = (128, 80, 40, 255)

    # Left & right vertical posts with chamfered pyramid caps
    for px0 in (6, 48):
        box(px0, 11, 10, 47, (194, 134, 78))
        # Vertical highlight & shade on post
        img[13:56, px0 + 2:px0 + 4] = (228, 174, 116, 255)
        img[13:56, px0 + 7:px0 + 9] = (122, 76, 38, 255)
        # Cap molding
        box(px0 - 1, 8, 12, 5, (218, 162, 102))
        # Iron bracket rivets where rails meet posts
        for ry in (28, 44):
            img[ry - 1:ry + 1, px0 + 4:px0 + 6] = (72, 82, 104, 255)
            img[ry - 1, px0 + 4] = (210, 224, 242, 255)

    return img


# ==============================================================================
# Multi-Directional HD Character, NPC & Monster Sprite Synthesis
# ==============================================================================

def make_walk_frames_hd(idle: np.ndarray) -> list[np.ndarray]:
    """
    Generate 3 crisp HD walk frames (72x100..120x136) with real 2px gait bob,
    alternating left/right leg stride split, and subtle upper-torso/arm counter-swing!
    """
    h, w, _ = idle.shape
    f1 = idle.copy()
    waist = int(h * 0.62)
    mid_x = w // 2
    bob = max(1, h // 42)     # 2px bob on 72x100
    stride = max(1, w // 28)  # 2-3px stride on 72x100

    def build_stride(sign: int) -> np.ndarray:
        fr = np.zeros_like(idle)
        # Upper body bobs upward by `bob` pixels + 1px counter-lean
        lean = sign
        if lean > 0:
            fr[:waist - bob, lean:] = idle[bob:waist, :w - lean]
        else:
            fr[:waist - bob, :w + lean] = idle[bob:waist, -lean:]

        # Left half of legs shifts vertically/horizontally opposite to right half of legs!
        leg_h = h - waist - bob
        if leg_h > 4:
            # Left leg
            ly_off = bob if sign > 0 else 0
            fr[waist - bob:waist - bob + leg_h - ly_off, :mid_x] = idle[waist + ly_off:waist + leg_h, :mid_x]
            # Right leg
            ry_off = 0 if sign > 0 else bob
            sx_r = min(stride, max(0, w - mid_x - 2))
            if sign > 0:
                fr[waist - bob:waist - bob + leg_h - ry_off, mid_x + sx_r:] = idle[waist + ry_off:waist + leg_h, mid_x:w - sx_r]
            else:
                fr[waist - bob:waist - bob + leg_h - ry_off, mid_x:w - sx_r] = idle[waist + ry_off:waist + leg_h, mid_x + sx_r:]
        return fr

    return [build_stride(-1), f1, build_stride(1)]


def _skin_like(px: np.ndarray) -> np.ndarray:
    """밝고 붉은 기가 도는 살갗 색인지(RGB 0~255 배열). 흰머리·회색 머리는 색 차이가 작아 걸리지 않는다."""
    p = px.astype(np.float32) / 255.0
    r, g, b = p[:, 0], p[:, 1], p[:, 2]
    mx = p.max(axis=1)
    mn = p.min(axis=1)
    chroma = mx - mn
    light = (mx + mn) / 2
    hue = 60.0 * (g - b) / np.maximum(chroma, 1e-6)
    return (r >= g) & (g >= b) & (light > 0.55) & (chroma > 0.1) & (hue >= 5) & (hue <= 45)


def synthesize_back_sprite_hd(front_sprite: np.ndarray, exclude_skin: bool = False) -> np.ndarray:
    """
    Synthesizes a clean, organic back-facing (`up`) sprite for NPCs and Monsters:
    - Never draws hard rectangles over outfits or lower bodies!
    - Inside the elliptical head region (`14%..45%` height), replaces front facial skin,
      eye-whites, and pupils with shaded crown hair/hood/mane color + fine vertical strands
      so the character clearly faces away from the camera, while preserving their natural
      garments, braids, shoulders, and silhouette with subtle back-side shading.
    - exclude_skin: 정수리 표본에서 이마 살갗을 뺀다(주민용). 흰머리 주민은 표본의 절반 넘게
      이마라서, 빼지 않으면 뒤통수가 살색으로 칠해진다.
    """
    h, w, _ = front_sprite.shape
    back = front_sprite.copy()
    opaque = back[:, :, 3] > 120

    # 2px interior mask so outer dark outlines stay 100% crisp
    eroded = opaque.copy()
    for _ in range(2):
        nxt = eroded.copy()
        nxt[1:, :] &= eroded[:-1, :]
        nxt[:-1, :] &= eroded[1:, :]
        nxt[:, 1:] &= eroded[:, :-1]
        nxt[:, :-1] &= eroded[:, 1:]
        eroded = nxt

    yy, xx = np.mgrid[:h, :w]
    cx = w * 0.5

    # Sample crown hair / hood / helmet color from top of head (8%..22% height)
    crown_mask = eroded & (yy >= int(h * 0.08)) & (yy < int(h * 0.22)) & (np.abs(xx - cx) <= w * 0.22)
    crown_px = back[crown_mask, :3]
    if exclude_skin:
        hair_px = crown_px[~_skin_like(crown_px)]
        if len(hair_px) >= 6:
            crown_px = hair_px
    if len(crown_px) >= 6:
        hair_rgb = np.median(crown_px.astype(np.float32), axis=0)
    else:
        all_px = back[eroded, :3]
        hair_rgb = np.median(all_px.astype(np.float32), axis=0) if len(all_px) > 0 else np.array([92.0, 68.0, 52.0])

    # Soft elliptical head zone covering face/eyes (y = 16%..45%, rx = 23% width)
    head_cy = h * 0.30
    head_ry = max(4.0, h * 0.15)
    head_rx = max(4.0, w * 0.23)
    ell_d2 = ((xx - cx) / head_rx) ** 2 + ((yy - head_cy) / head_ry) ** 2
    in_head = eroded & (ell_d2 <= 1.0)

    if np.any(in_head):
        nx = (xx - cx) / head_rx
        ny = (yy - head_cy) / head_ry
        # Rounded 3D back-of-head hair/hood dome + subtle vertical hair strand texture
        dome = np.clip(1.06 - 0.24 * (nx * nx) - 0.16 * ny, 0.66, 1.14)
        strand = 1.0 + 0.065 * np.sin(xx * 1.15 + yy * 0.15)
        for ch in range(3):
            back[in_head, ch] = np.clip(hair_rgb[ch] * dome[in_head] * strand[in_head], 16, 245).astype(np.uint8)

    # Gentle 8% back-shadow tint on torso/body below head so back orientation reads naturally
    body_mask = eroded & (~in_head) & (yy >= int(h * 0.40)) & (yy < int(h * 0.90))
    if np.any(body_mask):
        back[body_mask, :3] = np.clip(back[body_mask, :3].astype(np.float32) * 0.91, 0, 255).astype(np.uint8)

    return back


def load_sheet_quad_clean(sheets_dir: str, sheet_name: str, qx: int, qy: int, margin: int = 8) -> np.ndarray | None:
    path = os.path.join(sheets_dir, f'{sheet_name}.png')
    if not os.path.exists(path):
        return None
    sheet = read_png_rgba(path)
    quad = extract_quadrant(sheet, qx, qy, margin=margin)
    extracted = flood_fill_alpha_extract(quad)
    if extracted.shape[0] < 12 or extracted.shape[1] < 12:
        return None
    return extracted


# ==============================================================================
# Top-Level HD Bundle Builders (hdScale = 2)
# ==============================================================================

def build_hd_tiles_dict(legacy_builder_fn, encode_fn) -> dict[str, str]:
    """
    Builds 64x64 HD tiles for every ground ID:
    - Uses dedicated 64x64 normal-shaded painters for the main terrains
      (`cobble`, `grass`, `grass_flower`, `dirt`, `dirt_path`, `water`, `wall_stone`, `stone_wall`).
    - Applies crisp Scale2x/EPX diagonal smoothing + subtle micro-relief grain to all remaining
      ground tiles so every single tile in the game is native 64x64 with zero blocky seams!
    """
    out: dict[str, str] = {}

    # 1. Start from legacy 32x32 tiles upscaled via Scale2x/EPX to 64x64
    from generate_pixel_assets import (
        GROUND_IDS,
        paint_abyss_chasm,
        paint_stone_floor,
        paint_cathedral_floor,
        paint_carpet,
        paint_wood_floor,
        paint_wood_bridge,
        paint_vine_bridge,
        paint_wall_wood,
        paint_tree_base,
        paint_hedge,
        paint_cliff,
        paint_ruins_floor,
        paint_wall_ruins,
        paint_sanctum_floor,
        paint_wall_sanctum,
    )

    yy, xx = np.mgrid[:64, :64]

    def enrich_epx(src32: np.ndarray, seed: int, grain_amp: float = 4.5) -> np.ndarray:
        epx = upscale_2x_crisp_pixel(src32)
        g = ((_hash64(xx, yy, seed) & 15).astype(np.float32) - 7.5) * (grain_amp / 7.5)
        opa = epx[:, :, 3] > 0
        rgb = epx[:, :, :3].astype(np.float32)
        rgb[opa] += g[opa, None]
        epx[:, :, :3] = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
        return quantize_rgba_256(epx)

    for gid in GROUND_IDS:
        if gid == 'water':
            for f in range(3):
                out[f'water_{f}'] = encode_fn(paint_water_hd(f))
            continue
        if gid == 'abyss_chasm':
            for f in range(3):
                out[f'abyss_chasm_{f}'] = encode_fn(enrich_epx(paint_abyss_chasm(f), 800 + f, 5.0))
            continue

        for v in range(4):
            if gid == 'grass':
                arr = paint_grass_hd(v, False)
            elif gid == 'grass_flower':
                arr = paint_grass_hd(v, True)
            elif gid == 'dirt':
                arr = paint_dirt_hd(v, False)
            elif gid == 'dirt_path':
                arr = paint_dirt_hd(v, True)
            elif gid == 'cobble':
                arr = paint_cobble_hd(v)
            elif gid in ('wall_stone', 'stone_wall'):
                arr = paint_wall_stone_hd(v)
            elif gid == 'stone_floor':
                arr = enrich_epx(paint_stone_floor(v), 310 + v, 4.0)
            elif gid == 'cathedral_floor':
                arr = enrich_epx(paint_cathedral_floor(), 330 + v, 3.0)
            elif gid == 'carpet_red':
                arr = enrich_epx(paint_carpet(True), 350 + v, 3.5)
            elif gid == 'carpet_blue':
                arr = enrich_epx(paint_carpet(False), 370 + v, 3.5)
            elif gid == 'wood_floor':
                arr = enrich_epx(paint_wood_floor(v), 390 + v, 4.5)
            elif gid in ('bridge', 'wood_bridge'):
                arr = enrich_epx(paint_wood_bridge(), 410 + v, 4.0)
            elif gid == 'vine_bridge':
                arr = enrich_epx(paint_vine_bridge(), 430 + v, 4.0)
            elif gid == 'wall_wood':
                arr = enrich_epx(paint_wall_wood(v), 450 + v, 3.5)
            elif gid == 'tree_base':
                # Composite crisp HD tree trunk over 64x64 HD grass!
                base_g = paint_grass_hd(v, False)
                trunk = enrich_epx(paint_tree_base(v), 470 + v, 3.5)
                # Keep trunk center columns from EPX over true HD grass border
                mask = ((xx - 32) ** 2 / (22.0 ** 2) + (yy - 28) ** 2 / (28.0 ** 2)) <= 1.0
                base_g[mask] = trunk[mask]
                arr = quantize_rgba_256(base_g)
            elif gid == 'hedge':
                base_g = paint_grass_hd(v, False)
                hdg = enrich_epx(paint_hedge(v), 490 + v, 3.5)
                mask = (yy >= 8) & (yy <= 62) & (xx >= 2) & (xx <= 62)
                base_g[mask] = hdg[mask]
                arr = quantize_rgba_256(base_g)
            elif gid == 'cliff':
                arr = enrich_epx(paint_cliff(v), 510 + v, 5.5)
            elif gid == 'ruins_floor':
                arr = enrich_epx(paint_ruins_floor(v), 530 + v, 5.0)
            elif gid in ('wall_ruins', 'ruin_wall'):
                arr = enrich_epx(paint_wall_ruins(v), 550 + v, 4.5)
            elif gid == 'sanctum_floor':
                arr = enrich_epx(paint_sanctum_floor(v), 570 + v, 4.0)
            elif gid == 'wall_sanctum':
                arr = enrich_epx(paint_wall_sanctum(), 590 + v, 4.0)
            else:
                arr = paint_grass_hd(v, False)
            out[f'{gid}_{v}'] = encode_fn(arr)

    return out


def build_hd_decors_dict(sheets_dir: str, encode_fn) -> dict[str, str]:
    """
    Builds 2x HD decors (64x64..124x116):
    - Cuts architectural props out of the generated sheets `courtyard_props.png` and `props.png`
      at full 2x HD resolution (`flower_planter`, `barrel`, `shop_counter`, `tree_canopy`, `fountain`).
    - Paints crisp 64x64 double-rail 3D `wooden_fence` / `fence`.
    - Upscales all remaining decors cleanly via Scale2x/EPX to 2x HD density.
    """
    from generate_pixel_assets import DECOR_IDS, ANIMATED_DECORS, paint_decor

    out: dict[str, str] = {}
    for did in DECOR_IDS:
        if did in ('fence', 'wooden_fence'):
            out[did] = encode_fn(paint_wooden_fence_hd())
            continue
        if did in ANIMATED_DECORS:
            for f in range(3):
                hd_arr = quantize_rgba_256(upscale_2x_crisp_pixel(paint_decor(did, f)))
                uri = encode_fn(hd_arr)
                out[f'{did}_{f}'] = uri
                if f == 0:
                    out[did] = uri
        else:
            hd_arr = quantize_rgba_256(upscale_2x_crisp_pixel(paint_decor(did, 0)))
            out[did] = encode_fn(hd_arr)

    # 1. Extract 2x HD tree canopy & 2x2 plaza fountain from `props.png`
    tree_q = load_sheet_quad_clean(sheets_dir, 'props', 0, 0)
    if tree_q is not None:
        tree_hd = quantize_rgba_256(fit_sprite_canvas(tree_q, 124, 116, 120, 112, bottom_pad=3, with_shadow=False))
        out['tree_canopy'] = encode_fn(tree_hd)

    fount_q = load_sheet_quad_clean(sheets_dir, 'props', 1, 0)
    if fount_q is not None:
        fount_base = fit_sprite_canvas(fount_q, 112, 100, 108, 96, bottom_pad=4, with_shadow=False)
        for f in range(3):
            af = fount_base.copy()
            # Animated sparkling water spray droplets at 2x HD
            for dx, dy in [(-2 + f, 18 + f * 2), (-16 + f * 2, 34 - (f % 2) * 2), (16 - f * 2, 34 - (f % 2) * 2)]:
                cx, cy = 56 + dx, dy
                if 0 <= cx < 110 and 0 <= cy < 98:
                    af[cy:cy + 2, cx:cx + 2] = (255, 255, 255, 255)
            uri = encode_fn(quantize_rgba_256(af))
            out[f'fountain_{f}'] = uri
            if f == 0:
                out['fountain'] = uri

    # 2. Cut courtyard props from the `courtyard_props.png` sheet (with fallback to `props.png`)
    courtyard_specs = [
        ('flower_planter', 'courtyard_props', 0, 0, 68, 68, True),
        ('barrel', 'courtyard_props', 1, 0, 56, 66, True),
        ('shop_counter', 'courtyard_props', 0, 1, 76, 68, True),
    ]
    for did, sname, qx, qy, cw, ch, shadow in courtyard_specs:
        raw_q = load_sheet_quad_clean(sheets_dir, sname, qx, qy, margin=10)
        if raw_q is None and did in ('shop_counter', 'barrel'):
            raw_q = load_sheet_quad_clean(sheets_dir, 'props', 0 if did == 'shop_counter' else 1, 1)
        if raw_q is not None:
            fitted = quantize_rgba_256(fit_sprite_canvas(raw_q, cw, ch, cw - 4, ch - 4, bottom_pad=3, with_shadow=shadow))
            out[did] = encode_fn(fitted)

    return out


def build_hd_sprites_dict(sheets_dir: str, encode_fn) -> dict[str, dict]:
    """
    Builds 2x HD sprites (72x100 heroes/NPCs, 72x84..120x136 monsters/bosses, 64x64..64x96 props):
    NOTE: `width` and `height` stored in each sprite metadata entry are kept in LOGICAL units
    (`36x50`, `44x46`, `60x68`, etc.) so world/battle layout math stays 100% consistent, while
    the PNG images themselves have exact 2x physical pixel dimensions (`72x100`, `88x92`, `120x136`)!
    """
    from generate_pixel_assets import (
        PROP_SPRITES,
        STATUE_SPRITES,
        HUMANOIDS,
        MONSTER_SPRITES,
        ENEMY_SPRITE_SET,
        DIRS,
        BATTLE_POSES,
        paint_prop,
        paint_statue,
        paint_humanoid,
        paint_monster,
    )

    out: dict[str, dict] = {}

    # 1. Interactive Props (`chest`, `switch`, `herb`, `tablet`, `lockbox`) at 2x HD
    monolith_q = load_sheet_quad_clean(sheets_dir, 'courtyard_props', 1, 1, margin=10)
    for sid in PROP_SPRITES:
        if sid in ('switch_off', 'switch_on') and monolith_q is not None:
            # Carved rune pedestal monolith from the sheet (36x46 logical -> 72x92 physical HD!)
            ped = fit_sprite_canvas(monolith_q, 72, 92, 66, 86, bottom_pad=4, with_shadow=True)
            if sid == 'switch_off':
                # Dim cyan orb glow into dormant cool slate stone
                opa = ped[:, :, 3] > 80
                yy, _ = np.mgrid[:92, :72]
                orb = opa & (yy < 36) & (ped[:, :, 1].astype(np.int32) > ped[:, :, 0].astype(np.int32) + 18)
                lum = (0.3 * ped[orb, 0] + 0.5 * ped[orb, 1] + 0.2 * ped[orb, 2]).astype(np.float32) * 0.62
                ped[orb, 0] = np.clip(lum * 0.88, 20, 180).astype(np.uint8)
                ped[orb, 1] = np.clip(lum * 0.95, 24, 190).astype(np.uint8)
                ped[orb, 2] = np.clip(lum * 1.12, 30, 210).astype(np.uint8)
            else:
                # Active radiant emerald-cyan aura + floating light motes
                for mx, my in [(18, 16), (53, 18), (35, 6), (22, 30), (50, 28)]:
                    ped[my:my + 2, mx:mx + 2] = (180, 255, 230, 255)
            uri = encode_fn(quantize_rgba_256(ped))
            out[sid] = {
                'width': 36,
                'height': 46,
                'battleFacing': 'right',
                'frames': {'down': [uri]},
                'battle': {'idle': uri},
            }
            continue

        arr32 = paint_prop(sid)
        lh, lw, _ = arr32.shape
        uri = encode_fn(quantize_rgba_256(upscale_2x_crisp_pixel(arr32)))
        out[sid] = {
            'width': int(lw),
            'height': int(lh),
            'battleFacing': 'right',
            'frames': {'down': [uri]},
            'battle': {'idle': uri},
        }

    # 2. Fallback procedural actors upscaled 2x first (before overriding with 256x256 sheet extractions)
    for sid in STATUE_SPRITES:
        uri = encode_fn(quantize_rgba_256(upscale_2x_crisp_pixel(paint_statue(sid == 'statue_fairy'))))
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
        lw = 48 if is_boss else 32
        lh = 64 if is_boss else 48
        bf = 'left' if sid in ENEMY_SPRITE_SET else 'right'
        is_hum = sid in HUMANOIDS

        frames = {}
        for d in DIRS:
            frames[d] = [
                encode_fn(
                    quantize_rgba_256(
                        upscale_2x_crisp_pixel(
                            paint_humanoid(HUMANOIDS[sid], d, fi, None)
                            if is_hum
                            else paint_monster(sid, d, fi, None)
                        )
                    )
                )
                for fi in range(3)
            ]

        battle = {}
        for pose in BATTLE_POSES:
            fi = 0 if pose == 'attack' else 1
            battle[pose] = encode_fn(
                quantize_rgba_256(
                    upscale_2x_crisp_pixel(
                        paint_humanoid(HUMANOIDS[sid], bf, fi, pose)
                        if is_hum
                        else paint_monster(sid, bf, fi, pose)
                    )
                )
            )

        out[sid] = {
            'width': lw,
            'height': lh,
            'battleFacing': bf,
            'frames': frames,
            'battle': battle,
        }

    # 3. Heroes extracted directly from 256x256 quadrants at TRUE 2x HD (72x100 field, 96x100 battle)!
    hero_cast_colors = {
        'kaien': (255, 160, 64),
        'seria': (255, 236, 140),
        'raven': (130, 180, 255),
        'aira': (120, 255, 168),
    }
    for hid in ('kaien', 'seria', 'raven', 'aira'):
        q_down = load_sheet_quad_clean(sheets_dir, hid, 0, 0)
        q_up = load_sheet_quad_clean(sheets_dir, hid, 1, 0)
        q_right = load_sheet_quad_clean(sheets_dir, hid, 0, 1)
        q_atk = load_sheet_quad_clean(sheets_dir, hid, 1, 1)
        if q_down is None or q_up is None or q_right is None or q_atk is None:
            continue
        lw, lh = 36, 50
        pw, ph = lw * 2, lh * 2  # 72 x 100 physical HD pixels!
        f_down = fit_sprite_canvas(q_down, pw, ph, 64, 92, bottom_pad=4, with_shadow=True)
        f_up = fit_sprite_canvas(q_up, pw, ph, 64, 92, bottom_pad=4, with_shadow=True)
        f_right = fit_sprite_canvas(q_right, pw, ph, 64, 92, bottom_pad=4, with_shadow=True)
        f_left = flip_horizontal(f_right)

        b_atk = fit_sprite_canvas(q_atk, 96, 100, 92, 92, bottom_pad=4, with_shadow=True)
        b_idle = fit_sprite_canvas(q_right, 96, 100, 68, 92, bottom_pad=4, with_shadow=True)
        b_poses = make_battle_poses(b_idle, b_atk, hero_cast_colors[hid])

        out[hid] = {
            'width': lw,
            'height': lh,
            'battleFacing': 'right',
            'frames': {
                'down': [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_down)],
                'up': [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_up)],
                'right': [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_right)],
                'left': [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_left)],
            },
            'battle': {k: encode_fn(quantize_rgba_256(v)) for k, v in b_poses.items()},
        }

    # 4. NPCs & Goddess Statue extracted at TRUE 2x HD (72x100 / 80x112) with 4-direction differentiation!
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
    for sid, sheet_name, qx, qy, lw, lh in npc_mappings:
        raw_q = load_sheet_quad_clean(sheets_dir, sheet_name, qx, qy)
        if raw_q is None:
            continue
        pw, ph = lw * 2, lh * 2
        f_down = fit_sprite_canvas(raw_q, pw, ph, pw - 8, ph - 8, bottom_pad=4, with_shadow=True)
        if 'statue' in sid:
            uri = encode_fn(quantize_rgba_256(f_down))
            out[sid] = {
                'width': lw,
                'height': lh,
                'battleFacing': 'right',
                'frames': {'down': [uri], 'left': [uri], 'right': [uri], 'up': [uri]},
                'battle': {'idle': uri},
            }
            continue

        f_right = f_down.copy()
        f_left = flip_horizontal(f_right)
        f_up = synthesize_back_sprite_hd(f_down, exclude_skin=True)

        w_down = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_down)]
        w_left = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_left)]
        w_right = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_right)]
        w_up = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_up)]

        out[sid] = {
            'width': lw,
            'height': lh,
            'battleFacing': 'right',
            'frames': {'down': w_down, 'left': w_left, 'right': w_right, 'up': w_up},
            'battle': {'idle': w_down[1]},
        }

        if sid == 'npc_priest':
            elder = f_down.copy()
            opa = elder[:, :, 3] > 60
            r = elder[:, :, 0].astype(np.int32)
            g = elder[:, :, 1].astype(np.int32)
            b = elder[:, :, 2].astype(np.int32)
            lower = np.zeros_like(opa)
            lower[int(ph * 0.44):int(ph * 0.88), :] = True
            robe = opa & lower & (r > 130) & (g > 120) & (b > 95)
            elder[robe, 0] = np.clip(r[robe] * 0.34, 0, 255).astype(np.uint8)
            elder[robe, 1] = np.clip(g[robe] * 0.74, 0, 255).astype(np.uint8)
            elder[robe, 2] = np.clip(b[robe] * 0.42, 0, 255).astype(np.uint8)
            elder_left = flip_horizontal(elder)
            elder_up = synthesize_back_sprite_hd(elder, exclude_skin=True)
            ew_d = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(elder)]
            ew_l = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(elder_left)]
            ew_u = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(elder_up)]
            out['npc_elder'] = {
                'width': lw,
                'height': lh,
                'battleFacing': 'right',
                'frames': {'down': ew_d, 'left': ew_l, 'right': ew_d, 'up': ew_u},
                'battle': {'idle': ew_d[1]},
            }

    # 5. Monsters & Bosses extracted at TRUE 2x HD (72x84..120x136) with left/right/down + back-facing `up`!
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
    # Cells drawn turned toward the right; mirror them so every enemy faces left like the rest.
    mirrored_cells = {'cult_mage'}
    for sid, sheet_name, qx, qy, lw, lh, cast_col in enemy_mappings:
        raw_q = load_sheet_quad_clean(sheets_dir, sheet_name, qx, qy)
        if raw_q is None:
            continue
        if sid in mirrored_cells:
            raw_q = flip_horizontal(raw_q)
        pw, ph = lw * 2, lh * 2
        f_left = fit_sprite_canvas(raw_q, pw, ph, pw - 8, ph - 8, bottom_pad=4, with_shadow=True)
        f_right = flip_horizontal(f_left)
        f_up = synthesize_back_sprite_hd(f_left)

        atk_left = make_enemy_attack_pose(f_left, cast_col)
        b_poses = make_battle_poses(f_left, atk_left, cast_col)

        w_left = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_left)]
        w_right = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_right)]
        w_up = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(f_up)]

        out[sid] = {
            'width': lw,
            'height': lh,
            'battleFacing': 'left',
            'frames': {
                'down': w_left,
                'left': w_left,
                'right': w_right,
                'up': w_up,
            },
            'battle': {k: encode_fn(quantize_rgba_256(v)) for k, v in b_poses.items()},
        }

        if sid == 'boss_valen':
            p2_left = add_crimson_aura(f_left)
            p2_right = flip_horizontal(p2_left)
            p2_up = synthesize_back_sprite_hd(p2_left)
            p2_atk = make_enemy_attack_pose(p2_left, (255, 48, 88))
            p2_poses = make_battle_poses(p2_left, p2_atk, (255, 48, 88))
            p2_lw = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(p2_left)]
            p2_rw = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(p2_right)]
            p2_uw = [encode_fn(quantize_rgba_256(a)) for a in make_walk_frames_hd(p2_up)]
            out['boss_valen_p2'] = {
                'width': lw,
                'height': lh,
                'battleFacing': 'left',
                'frames': {'down': p2_lw, 'left': p2_lw, 'right': p2_rw, 'up': p2_uw},
                'battle': {k: encode_fn(quantize_rgba_256(v)) for k, v in p2_poses.items()},
            }

    return out


def build_hd_battle_bgs_dict(root_dir: str, sheets_dir: str, encode_fn) -> dict[str, str]:
    """
    Builds 4 native 1280x720 HD Battle Arenas (`road`, `woods`, `ruins`, `sanctum`),
    using external painted `assets/battle_<theme>.png` when available (resized/sharpened to 1280x720
    and quantized to 256 rich colors so each arena is only ~200KB), or compositing lush 64x64 HD
    tiles + 2x HD trees/pillars/braziers at full 1280x720 resolution!
    """
    from generate_pixel_assets import (
        paint_decor,
        paint_carpet,
        paint_ruins_floor,
        paint_wall_ruins,
        paint_sanctum_floor,
        paint_wall_sanctum,
        paint_abyss_chasm,
    )

    out: dict[str, str] = {}

    def load_external_arena(theme_key: str) -> np.ndarray | None:
        p = os.path.join(root_dir, 'assets', f'battle_{theme_key}.png')
        if not os.path.exists(p):
            return None
        arr = read_png_rgba(p)
        ah, aw, _ = arr.shape
        if (aw, ah) == (1280, 720):
            return quantize_rgba_256(arr)
        if (aw, ah) == (640, 360):
            return quantize_rgba_256(upscale_2x_crisp_pixel(arr))
        return quantize_rgba_256(resize_rgba_area(arr, 1280, 720))

    for theme_key in ('road', 'woods', 'ruins', 'sanctum'):
        ext = load_external_arena(theme_key)
        if ext is not None:
            out[theme_key] = encode_fn(ext)

    # High-craft 1280x720 procedural HD composition for any arena without an external PNG
    tree_q = load_sheet_quad_clean(sheets_dir, 'props', 0, 0)
    tree_hd = fit_sprite_canvas(tree_q, 176, 184, 168, 176, bottom_pad=6, with_shadow=True) if tree_q is not None else None
    rock_hd = upscale_2x_crisp_pixel(paint_decor('rock', 0))
    brazier_hd = upscale_2x_crisp_pixel(paint_decor('brazier', 1))

    if 'woods' not in out:
        woods = np.zeros((720, 1280, 4), dtype=np.uint8)
        g_tiles = [paint_grass_hd(v, v % 2 == 0) for v in range(4)]
        d_tiles = [paint_dirt_hd(v, True) for v in range(4)]
        for ty in range(0, 720, 64):
            for tx in range(0, 1280, 64):
                v = ((tx // 64) * 3 + (ty // 64) * 5) & 3
                src_t = d_tiles[v] if 280 <= ty < 456 else g_tiles[v]
                hc, wc = min(64, 720 - ty), min(64, 1280 - tx)
                woods[ty:ty + hc, tx:tx + wc] = src_t[:hc, :wc]
        woods[0:128, :] = (18, 40, 24, 255)
        woods[92:136, :] = (28, 60, 32, 235)
        if tree_hd is not None:
            for tx in (-24, 136, 320, 520, 720, 920, 1112):
                composite_rgba(woods, tree_hd, tx, -20)
            for tx, ty in ((-36, 240), (1140, 248), (-28, 480), (1132, 488)):
                composite_rgba(woods, tree_hd, tx, ty)
        composite_rgba(woods, rock_hd, 88, 176)
        composite_rgba(woods, rock_hd, 1136, 184)
        yy, xx = np.mgrid[:720, :1280]
        beam = ((xx - yy * 0.45 > 220) & (xx - yy * 0.45 < 330)) | ((xx - yy * 0.45 > 700) & (xx - yy * 0.45 < 840))
        woods[beam, :3] = np.clip(woods[beam, :3].astype(np.int32) + np.array([24, 30, 14]), 0, 255).astype(np.uint8)
        out['woods'] = encode_fn(quantize_rgba_256(woods))

    if 'ruins' not in out:
        ruins = np.zeros((720, 1280, 4), dtype=np.uint8)
        w_tiles = [upscale_2x_crisp_pixel(paint_wall_ruins(v)) for v in range(4)]
        f_tiles = [upscale_2x_crisp_pixel(paint_ruins_floor(v)) for v in range(4)]
        c_tile = upscale_2x_crisp_pixel(paint_carpet(True))
        for ty in range(0, 720, 64):
            for tx in range(0, 1280, 64):
                v = ((tx // 64) + (ty // 64)) & 3
                src_t = w_tiles[v] if ty < 128 else (c_tile if 288 <= ty < 448 and 128 <= tx < 1152 else f_tiles[v])
                hc, wc = min(64, 720 - ty), min(64, 1280 - tx)
                ruins[ty:ty + hc, tx:tx + wc] = src_t[:hc, :wc]
        p_base = upscale_2x_crisp_pixel(paint_decor('pillar_base', 0))
        p_top = upscale_2x_crisp_pixel(paint_decor('pillar_top', 0))
        for px0 in (48, 304, 592, 880, 1136):
            composite_rgba(ruins, p_base, px0, 68)
            composite_rgba(ruins, p_top, px0, 4)
        for bx in (176, 448, 752, 1024):
            composite_rgba(ruins, brazier_hd, bx, 92)
        out['ruins'] = encode_fn(quantize_rgba_256(ruins))

    if 'sanctum' not in out:
        sanctum = np.zeros((720, 1280, 4), dtype=np.uint8)
        chasm = [upscale_2x_crisp_pixel(paint_abyss_chasm(i)) for i in range(3)]
        swall = upscale_2x_crisp_pixel(paint_wall_sanctum())
        sfloor = [upscale_2x_crisp_pixel(paint_sanctum_floor(v)) for v in range(4)]
        c_tile = upscale_2x_crisp_pixel(paint_carpet(True))
        for ty in range(0, 720, 64):
            for tx in range(0, 1280, 64):
                v = ((tx // 64) + (ty // 64)) & 3
                if ty < 128:
                    src_t = chasm[(tx // 64) % 3] if 384 <= tx < 896 else swall
                elif 288 <= ty < 448 and 128 <= tx < 1152:
                    src_t = c_tile
                else:
                    src_t = sfloor[v]
                hc, wc = min(64, 720 - ty), min(64, 1280 - tx)
                sanctum[ty:ty + hc, tx:tx + wc] = src_t[:hc, :wc]
        for bx in (80, 300, 916, 1136):
            composite_rgba(sanctum, brazier_hd, bx, 88)
        out['sanctum'] = encode_fn(quantize_rgba_256(sanctum))

    return out
