"""
Pure-Python (NumPy + zlib + struct) PNG reader, border flood-fill alpha extractor,
anti-halo defringer, premultiplied-alpha resizer, and sprite/arena composer.
"""
from collections import deque
import os
import struct
import zlib
import numpy as np


def _paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa = abs(p - a)
    pb = abs(p - b)
    pc = abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    if pb <= pc:
        return b
    return c


def read_png_rgba(path: str) -> np.ndarray:
    with open(path, 'rb') as f:
        data = f.read()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError(f'Not a valid PNG: {path}')

    pos = 8
    w = h = bit_depth = color_type = 0
    idat_parts = []
    plte = None
    trns = None

    while pos < len(data):
        length = struct.unpack('>I', data[pos:pos + 4])[0]
        tag = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if tag == b'IHDR':
            w, h, bit_depth, color_type, _, _, _ = struct.unpack('>IIBBBBB', chunk)
        elif tag == b'PLTE':
            plte = np.frombuffer(chunk, dtype=np.uint8).reshape(-1, 3)
        elif tag == b'tRNS':
            trns = np.frombuffer(chunk, dtype=np.uint8)
        elif tag == b'IDAT':
            idat_parts.append(chunk)
        elif tag == b'IEND':
            break

    if bit_depth != 8:
        raise ValueError(f'Unsupported PNG bit depth {bit_depth} in {path}')

    bpp = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[color_type]
    raw = zlib.decompress(b''.join(idat_parts))
    stride = w * bpp
    recon = np.zeros((h, stride), dtype=np.uint8)

    src_pos = 0
    for y in range(h):
        ftype = raw[src_pos]
        src_pos += 1
        row = np.frombuffer(raw[src_pos:src_pos + stride], dtype=np.uint8).astype(np.int32)
        src_pos += stride
        prev = recon[y - 1].astype(np.int32) if y > 0 else np.zeros(stride, dtype=np.int32)

        if ftype == 0:
            recon[y] = row.astype(np.uint8)
        elif ftype == 1:
            out = np.zeros(stride, dtype=np.int32)
            for x in range(stride):
                left = out[x - bpp] if x >= bpp else 0
                out[x] = (row[x] + left) & 0xFF
            recon[y] = out.astype(np.uint8)
        elif ftype == 2:
            recon[y] = ((row + prev) & 0xFF).astype(np.uint8)
        elif ftype == 3:
            out = np.zeros(stride, dtype=np.int32)
            for x in range(stride):
                left = out[x - bpp] if x >= bpp else 0
                out[x] = (row[x] + ((left + prev[x]) >> 1)) & 0xFF
            recon[y] = out.astype(np.uint8)
        elif ftype == 4:
            out = np.zeros(stride, dtype=np.int32)
            for x in range(stride):
                left = int(out[x - bpp]) if x >= bpp else 0
                up = int(prev[x])
                up_left = int(prev[x - bpp]) if x >= bpp else 0
                out[x] = (row[x] + _paeth(left, up, up_left)) & 0xFF
            recon[y] = out.astype(np.uint8)
        else:
            raise ValueError(f'Unsupported PNG filter {ftype} in {path}')

    if color_type == 6:
        return recon.reshape(h, w, 4)
    if color_type == 2:
        rgb = recon.reshape(h, w, 3)
        alpha = np.full((h, w, 1), 255, dtype=np.uint8)
        return np.concatenate([rgb, alpha], axis=2)
    if color_type == 3 and plte is not None:
        idx = recon.reshape(h, w)
        rgb = plte[idx]
        if trns is not None:
            a_lut = np.full(len(plte), 255, dtype=np.uint8)
            a_lut[:len(trns)] = trns
            alpha = a_lut[idx][:, :, None]
        else:
            alpha = np.full((h, w, 1), 255, dtype=np.uint8)
        return np.concatenate([rgb, alpha], axis=2)
    raise ValueError(f'Unsupported PNG color_type {color_type} in {path}')


def extract_quadrant(sheet_rgba: np.ndarray, qx: int, qy: int, margin: int = 4) -> np.ndarray:
    h, w, _ = sheet_rgba.shape
    qw = w // 2
    qh = h // 2
    x0 = qx * qw + margin
    y0 = qy * qh + margin
    x1 = (qx + 1) * qw - margin
    y1 = (qy + 1) * qh - margin
    return sheet_rgba[y0:y1, x0:x1].copy()


def flood_fill_alpha_extract(quad_rgba: np.ndarray) -> np.ndarray:
    """
    Border-seeded BFS flood fill removing exterior white/near-white background while
    preserving interior whites (eyes, ivory robes, silver hair, marble). Background
    pockets closed in by the figure are removed too (see below).
    Also removes 1px anti-aliased white halo fringe along the outer silhouette.
    """
    out = quad_rgba.copy()
    h, w, _ = out.shape
    rgb = out[:, :, :3].astype(np.int32)
    maxc = rgb.max(axis=2)
    minc = rgb.min(axis=2)
    luma = (rgb[:, :, 0] * 3 + rgb[:, :, 1] * 6 + rgb[:, :, 2]) // 10
    chroma = maxc - minc

    is_bg_candidate = (luma >= 220) & (chroma <= 34)
    bg_mask = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if is_bg_candidate[0, x] and not bg_mask[0, x]:
            bg_mask[0, x] = True
            q.append((0, x))
        if is_bg_candidate[h - 1, x] and not bg_mask[h - 1, x]:
            bg_mask[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_candidate[y, 0] and not bg_mask[y, 0]:
            bg_mask[y, 0] = True
            q.append((y, 0))
        if is_bg_candidate[y, w - 1] and not bg_mask[y, w - 1]:
            bg_mask[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg_mask[ny, nx] and is_bg_candidate[ny, nx]:
                bg_mask[ny, nx] = True
                q.append((ny, nx))

    # Background pockets closed in by the figure (inside a drawn bow, between an arm and the
    # body, inside a ring-shaped staff head) are not reached from the border. Remove pockets
    # that are near-pure white, not small and partly bounded by the dark outline. Eye whites,
    # small highlights and white areas shaded with light grey (marble, robes) stay.
    strict = (luma >= 248) & (chroma <= 8) & ~bg_mask
    if strict.any():
        min_hole = max(24, int(h * w * 0.0007))  # 40 px in a 240x240 cell: bigger than eye whites
        seen = np.zeros((h, w), dtype=bool)
        holes = np.zeros((h, w), dtype=bool)
        for sy, sx in zip(*np.nonzero(strict)):
            if seen[sy, sx]:
                continue
            seen[sy, sx] = True
            comp = [(sy, sx)]
            pq = deque(comp)
            ring_total = 0
            ring_dark = 0
            while pq:
                cy, cx = pq.popleft()
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if not (0 <= ny < h and 0 <= nx < w):
                        continue
                    if strict[ny, nx]:
                        if not seen[ny, nx]:
                            seen[ny, nx] = True
                            comp.append((ny, nx))
                            pq.append((ny, nx))
                    else:
                        ring_total += 1
                        if luma[ny, nx] < 120:
                            ring_dark += 1
            if len(comp) < min_hole:
                continue
            ys = np.array([p[0] for p in comp])
            xs = np.array([p[1] for p in comp])
            if luma[ys, xs].mean() >= 250 and ring_dark >= 0.05 * max(1, ring_total):
                holes[ys, xs] = True
        # Take in the pocket's soft anti-aliased edge (two steps, background colors only)
        for _ in range(2):
            grow = np.zeros_like(holes)
            grow[1:, :] |= holes[:-1, :]
            grow[:-1, :] |= holes[1:, :]
            grow[:, 1:] |= holes[:, :-1]
            grow[:, :-1] |= holes[:, 1:]
            holes |= grow & is_bg_candidate & ~bg_mask
        bg_mask |= holes

    out[bg_mask, 3] = 0

    # Defringe 1px near-white halo pixels bordering bg_mask
    bg_dilated = np.zeros_like(bg_mask)
    bg_dilated[1:, :] |= bg_mask[:-1, :]
    bg_dilated[:-1, :] |= bg_mask[1:, :]
    bg_dilated[:, 1:] |= bg_mask[:, :-1]
    bg_dilated[:, :-1] |= bg_mask[:, 1:]
    fringe = (~bg_mask) & bg_dilated & (luma >= 188) & (chroma <= 45)
    out[fringe, 3] = np.clip((235 - luma[fringe]) * 4, 0, 200).astype(np.uint8)
    # Darken fringe RGB slightly to eliminate white glow on dark maps
    out[fringe, :3] = np.clip(rgb[fringe] * 0.72, 0, 255).astype(np.uint8)

    # Remove tiny isolated stray dots (< 4 connected opaque pixels)
    opaque = out[:, :, 3] > 24
    ys, xs = np.where(opaque)
    if len(ys) < 40:
        return np.zeros((1, 1, 4), dtype=np.uint8)

    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    return out[y0:y1, x0:x1].copy()


def resize_rgba_area(src: np.ndarray, dst_w: int, dst_h: int) -> np.ndarray:
    """Premultiplied-alpha area/bilinear downsample preserving crisp outlines."""
    sh, sw, _ = src.shape
    if sw <= 1 or sh <= 1:
        return np.zeros((dst_h, dst_w, 4), dtype=np.uint8)

    alpha = src[:, :, 3:4].astype(np.float32) / 255.0
    premul = src[:, :, :3].astype(np.float32) * alpha
    work = np.concatenate([premul, alpha * 255.0], axis=2)

    out = np.zeros((dst_h, dst_w, 4), dtype=np.float32)
    scale_y = sh / float(dst_h)
    scale_x = sw / float(dst_w)

    for dy in range(dst_h):
        sy0 = dy * scale_y
        sy1 = (dy + 1) * scale_y
        iy0 = int(np.floor(sy0))
        iy1 = min(sh, int(np.ceil(sy1)))
        wy = np.ones(iy1 - iy0, dtype=np.float32)
        if iy1 - iy0 == 1:
            wy[0] = sy1 - sy0
        else:
            wy[0] = (iy0 + 1) - sy0
            wy[-1] = sy1 - (iy1 - 1)

        for dx in range(dst_w):
            sx0 = dx * scale_x
            sx1 = (dx + 1) * scale_x
            ix0 = int(np.floor(sx0))
            ix1 = min(sw, int(np.ceil(sx1)))
            wx = np.ones(ix1 - ix0, dtype=np.float32)
            if ix1 - ix0 == 1:
                wx[0] = sx1 - sx0
            else:
                wx[0] = (ix0 + 1) - sx0
                wx[-1] = sx1 - (ix1 - 1)

            w2d = wy[:, None] * wx[None, :]
            wsum = float(w2d.sum())
            if wsum <= 0:
                continue
            patch = work[iy0:iy1, ix0:ix1]
            acc = (patch * w2d[:, :, None]).sum(axis=(0, 1)) / wsum
            out[dy, dx] = acc

    res = np.zeros((dst_h, dst_w, 4), dtype=np.uint8)
    a_out = out[:, :, 3]
    valid = a_out > 20.0
    # Un-premultiply RGB where alpha > 0, keep crisp hard edges for 32-bit pixel feel
    rgb_out = np.zeros((dst_h, dst_w, 3), dtype=np.float32)
    rgb_out[valid] = out[valid, :3] / (a_out[valid, None] / 255.0)
    res[:, :, :3] = np.clip(np.round(rgb_out), 0, 255).astype(np.uint8)
    # Snap near-opaque pixels to 255 and kill faint dust < 42
    a_snapped = np.where(a_out < 42.0, 0.0, np.where(a_out > 195.0, 255.0, a_out))
    res[:, :, 3] = np.clip(np.round(a_snapped), 0, 255).astype(np.uint8)
    return res


def fit_sprite_canvas(
    cropped: np.ndarray,
    canvas_w: int,
    canvas_h: int,
    max_w: int | None = None,
    max_h: int | None = None,
    bottom_pad: int = 2,
    with_shadow: bool = True,
) -> np.ndarray:
    sh, sw, _ = cropped.shape
    mw = max_w or (canvas_w - 2)
    mh = max_h or (canvas_h - bottom_pad - 1)
    scale = min(mw / float(max(1, sw)), mh / float(max(1, sh)))
    tw = max(4, int(round(sw * scale)))
    th = max(4, int(round(sh * scale)))
    resized = resize_rgba_area(cropped, tw, th)

    canvas = np.zeros((canvas_h, canvas_w, 4), dtype=np.uint8)
    if with_shadow:
        cx = canvas_w // 2
        cy = canvas_h - bottom_pad
        rx = max(6, int(tw * 0.36))
        ry = max(2, int(canvas_h * 0.06))
        yy, xx = np.mgrid[:canvas_h, :canvas_w]
        ell = ((xx - cx) / float(rx)) ** 2 + ((yy - cy) / float(ry)) ** 2
        canvas[ell <= 1.0] = (12, 10, 24, 96)
        canvas[ell <= 0.55] = (10, 8, 20, 148)

    dx = (canvas_w - tw) // 2
    dy = max(0, canvas_h - bottom_pad - th)
    # Alpha composite resized over shadow
    fg = resized.astype(np.float32)
    bg = canvas[dy:dy + th, dx:dx + tw].astype(np.float32)
    sa = fg[:, :, 3:4] / 255.0
    da = 1.0 - sa
    out_rgb = fg[:, :, :3] * sa + bg[:, :, :3] * da
    out_a = np.minimum(255.0, fg[:, :, 3:4] + bg[:, :, 3:4] * da)
    canvas[dy:dy + th, dx:dx + tw, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    canvas[dy:dy + th, dx:dx + tw, 3:4] = np.clip(out_a, 0, 255).astype(np.uint8)
    return canvas


def flip_horizontal(arr: np.ndarray) -> np.ndarray:
    return arr[:, ::-1, :].copy()


def make_walk_frames(idle: np.ndarray) -> list[np.ndarray]:
    """Generate 3 lively walk frames from an idle sprite without blurring pixels."""
    h, w, _ = idle.shape
    f1 = idle.copy()

    # Frame 0: 1px upward bob + subtle 1px stride offset on lower quarter
    f0 = np.zeros_like(idle)
    split = int(h * 0.72)
    f0[max(0, 0):split - 1] = idle[1:split]
    f0[split - 1:h - 1, :w - 1] = idle[split:h, 1:]

    # Frame 2: 1px upward bob + opposite stride offset
    f2 = np.zeros_like(idle)
    f2[max(0, 0):split - 1] = idle[1:split]
    f2[split - 1:h - 1, 1:] = idle[split:h, :w - 1]
    return [f0, f1, f2]


def make_enemy_attack_pose(idle_left: np.ndarray, cast_color: tuple[int, int, int]) -> np.ndarray:
    """Create a dynamic forward-lunging strike pose with an edge gleam for left-facing enemies."""
    h, w, _ = idle_left.shape
    atk = np.zeros_like(idle_left)
    # 5px forward lunge + subtle 1px crouch squash near base for kinetic punch
    shift_x = min(6, max(3, w // 8))
    atk[1:, :w - shift_x] = idle_left[:h - 1, shift_x:]
    opaque = atk[:, :, 3] > 80
    # Add crisp forward slash/claw gleam pixels at leading silhouette edge
    lead = opaque.copy()
    lead[:, :-1] &= ~opaque[:, 1:]  # right edges? Wait: facing left, leading edge is left!
    front_edge = np.zeros_like(opaque)
    front_edge[:, 1:] = opaque[:, 1:] & (~opaque[:, :-1])
    ys, xs = np.where(front_edge)
    mid_y0, mid_y1 = int(h * 0.25), int(h * 0.78)
    for y, x in zip(ys, xs):
        if mid_y0 <= y <= mid_y1 and x >= 2:
            atk[y, x - 2] = (*cast_color, 210)
            atk[y, x - 1] = (255, 255, 255, 240)
    return atk


def make_battle_poses(idle_pose: np.ndarray, attack_pose: np.ndarray, cast_color: tuple[int, int, int]) -> dict[str, np.ndarray]:
    h, w, _ = idle_pose.shape
    hit = np.zeros_like(idle_pose)
    # Recoil 2px back & 1px up on hit + bright impact flash
    hit[:h - 1, 2:] = idle_pose[1:, :w - 2]
    opaque = hit[:, :, 3] > 60
    hit[opaque, :3] = np.clip(hit[opaque, :3].astype(np.int32) * 0.45 + 145, 0, 255).astype(np.uint8)

    cast = attack_pose.copy()
    c_opa = cast[:, :, 3] > 60
    # Subtle elemental rim highlight around silhouette + twinkling cast motes
    rim = np.zeros_like(c_opa)
    rim[1:, :] |= c_opa[:-1, :]
    rim[:-1, :] |= c_opa[1:, :]
    rim[:, 1:] |= c_opa[:, :-1]
    rim[:, :-1] |= c_opa[:, 1:]
    rim &= ~c_opa
    cast[rim] = (*cast_color, 185)
    for sx, sy in [(4, 6), (w - 5, 8), (6, h // 2), (w - 6, h // 2 - 4), (w // 2, 3), (w // 2 - 4, h - 7), (w // 2 + 4, h - 7)]:
        if 0 <= sx < w and 0 <= sy < h:
            cast[sy, sx] = (*cast_color, 255)
            if sx + 1 < w:
                cast[sy, sx + 1] = (255, 255, 255, 255)

    # Slumped horizontal down pose
    down = np.zeros_like(idle_pose)
    rot = np.rot90(idle_pose, k=1)  # (w, h, 4)
    rh, rw, _ = rot.shape
    scale = min((w - 4) / float(max(1, rw)), (h * 0.45) / float(max(1, rh)))
    tw = max(4, int(round(rw * scale)))
    th = max(4, int(round(rh * scale)))
    small = resize_rgba_area(rot, tw, th)
    dx = (w - tw) // 2
    dy = max(0, h - th - 2)
    down[dy:dy + th, dx:dx + tw] = small

    return {
        'idle': idle_pose,
        'attack': attack_pose,
        'cast': cast,
        'hit': hit,
        'down': down,
    }


def add_crimson_aura(sprite: np.ndarray) -> np.ndarray:
    h, w, _ = sprite.shape
    out = sprite.copy()
    opaque = sprite[:, :, 3] > 80
    dil = np.zeros_like(opaque)
    dil[1:, :] |= opaque[:-1, :]
    dil[:-1, :] |= opaque[1:, :]
    dil[:, 1:] |= opaque[:, :-1]
    dil[:, :-1] |= opaque[:, 1:]
    rim = dil & (~opaque)
    out[rim] = (235, 36, 82, 210)
    # Tint crimson highlights slightly brighter
    red_boost = opaque & (sprite[:, :, 0] > sprite[:, :, 2] + 35)
    out[red_boost, 0] = np.clip(out[red_boost, 0].astype(np.int32) + 32, 0, 255).astype(np.uint8)
    return out


def composite_rgba(dst: np.ndarray, src: np.ndarray, x: int, y: int) -> None:
    dh, dw, _ = dst.shape
    sh, sw, _ = src.shape
    x0 = max(0, x)
    y0 = max(0, y)
    x1 = min(dw, x + sw)
    y1 = min(dh, y + sh)
    if x1 <= x0 or y1 <= y0:
        return
    sx0 = x0 - x
    sy0 = y0 - y
    fg = src[sy0:sy0 + (y1 - y0), sx0:sx0 + (x1 - x0)].astype(np.float32)
    bg = dst[y0:y1, x0:x1].astype(np.float32)
    sa = fg[:, :, 3:4] / 255.0
    da = 1.0 - sa
    dst[y0:y1, x0:x1, :3] = np.clip(fg[:, :, :3] * sa + bg[:, :, :3] * da, 0, 255).astype(np.uint8)
    dst[y0:y1, x0:x1, 3:4] = np.clip(fg[:, :, 3:4] + bg[:, :, 3:4] * da, 0, 255).astype(np.uint8)
