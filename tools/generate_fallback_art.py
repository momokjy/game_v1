#!/usr/bin/env python3
"""
Post-process generated character portraits and title art (or synthesize high-craft
retro pixel-art fallback PNGs via NumPy + zlib if any asset is missing), then pack
all assets into dist/assets.bundle.js as Base64 data URIs for zero-CORS file:// play.
"""
import base64
import glob
import json
import os
import struct
import zlib
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PORTRAIT_DIR = os.path.join(ROOT, 'assets', 'portraits')
DIST_DIR = os.path.join(ROOT, 'dist')
BUNDLE_PATH = os.path.join(DIST_DIR, 'assets.bundle.js')

REQUIRED_ASSETS = {
    'kaien': (128, 128),
    'seria': (128, 128),
    'raven': (128, 128),
    'aira': (128, 128),
    'valen': (128, 128),
    'title_bg': (640, 360),
}


def write_png_rgba(path: str, rgba: np.ndarray) -> None:
    h, w, c = rgba.shape
    assert c == 4
    raw = b''.join(b'\x00' + rgba[y].tobytes() for y in range(h))

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', crc)

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(raw, level=9)
    png_bytes = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png_bytes)


def _draw_circle(img, cx, cy, r, color):
    yy, xx = np.ogrid[:img.shape[0], :img.shape[1]]
    mask = (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    img[mask] = color


def _draw_ellipse(img, cx, cy, rx, ry, color):
    yy, xx = np.ogrid[:img.shape[0], :img.shape[1]]
    mask = ((xx - cx) / max(1, rx)) ** 2 + ((yy - cy) / max(1, ry)) ** 2 <= 1.0
    img[mask] = color


def synthesize_portrait(name: str, w: int = 128, h: int = 128) -> np.ndarray:
    img = np.zeros((h, w, 4), dtype=np.uint8)
    # Deep JRPG backdrop gradient
    themes = {
        'kaien': ((18, 28, 68), (48, 72, 136), (178, 56, 38), (242, 206, 178), (212, 46, 56), (185, 198, 224)),
        'seria': ((22, 34, 72), (62, 88, 146), (228, 196, 108), (250, 218, 194), (240, 236, 228), (214, 176, 82)),
        'raven': ((16, 18, 52), (46, 48, 108), (196, 204, 226), (235, 208, 192), (42, 46, 98), (138, 96, 214)),
        'aira': ((16, 44, 38), (42, 96, 74), (134, 78, 48), (246, 212, 184), (48, 128, 72), (176, 134, 74)),
        'valen': ((34, 12, 22), (82, 20, 38), (214, 216, 226), (218, 192, 188), (38, 34, 48), (178, 28, 48)),
    }
    bg_top, bg_bot, hair, skin, outfit, accent = themes[name]
    for y in range(h):
        t = y / (h - 1)
        r = int(bg_top[0] * (1 - t) + bg_bot[0] * t)
        g = int(bg_top[1] * (1 - t) + bg_bot[1] * t)
        b = int(bg_top[2] * (1 - t) + bg_bot[2] * t)
        img[y, :, 0] = r
        img[y, :, 1] = g
        img[y, :, 2] = b
        img[y, :, 3] = 255

    # Subtle aura halo
    _draw_circle(img, 64, 58, 46, (bg_bot[0] + 18, bg_bot[1] + 18, min(255, bg_bot[2] + 24), 255))

    # Shoulders & Outfit
    _draw_ellipse(img, 64, 122, 48, 34, (*outfit, 255))
    _draw_ellipse(img, 64, 118, 36, 26, (*accent, 255))
    # Inner collar / chest
    _draw_ellipse(img, 64, 124, 20, 22, (*outfit, 255))

    # Neck & Head
    img[76:96, 54:74] = (*skin, 255)
    img[76:82, 54:74] = (max(0, skin[0] - 28), max(0, skin[1] - 28), max(0, skin[2] - 28), 255)
    # Back hair
    _draw_ellipse(img, 64, 54, 30, 34, (*hair, 255))
    if name in ('seria', 'aira'):
        img[56:104, 34:48] = (*hair, 255)
        img[56:104, 80:94] = (*hair, 255)

    # Face
    _draw_ellipse(img, 64, 58, 22, 25, (*skin, 255))
    # Eyes (classic JRPG anime eyes)
    eye_color = (96, 56, 30) if name == 'kaien' else (42, 146, 98) if name == 'aira' else (128, 72, 210) if name == 'raven' else (210, 36, 58) if name == 'valen' else (52, 138, 122)
    for ex in (53, 75):
        img[54:62, ex - 4:ex + 4] = (248, 248, 252, 255)
        img[55:62, ex - 2:ex + 3] = (*eye_color, 255)
        img[56:58, ex - 2:ex] = (255, 255, 255, 255)
        img[52:54, ex - 5:ex + 5] = (36, 24, 24, 255)
    # Nose & mouth
    img[66:69, 63:65] = (max(0, skin[0] - 42), max(0, skin[1] - 45), max(0, skin[2] - 45), 255)
    img[73:75, 59:69] = (176, 96, 96, 255)

    # Bangs & hair highlight
    _draw_ellipse(img, 64, 34, 25, 14, (*hair, 255))
    for bx in range(42, 86, 7):
        img[36:49, bx:bx + 4] = (*hair, 255)
    hl = (min(255, hair[0] + 40), min(255, hair[1] + 40), min(255, hair[2] + 40), 255)
    img[34:38, 46:82] = hl

    # Character signature props
    if name == 'kaien':
        # Crimson scarf around neck
        _draw_ellipse(img, 64, 93, 24, 9, (206, 38, 52, 255))
    elif name == 'seria':
        # Crimson Tear pendant
        _draw_circle(img, 64, 98, 5, (238, 44, 68, 255))
        _draw_circle(img, 63, 97, 2, (255, 198, 208, 255))
    elif name == 'raven':
        # High coat collar
        img[78:106, 34:44] = (*outfit, 255)
        img[78:106, 84:94] = (*outfit, 255)
    elif name == 'aira':
        # Emerald feather hair clip
        _draw_ellipse(img, 84, 34, 8, 4, (64, 212, 128, 255))
    elif name == 'valen':
        # Dark half-visor brow
        img[42:52, 42:86] = (44, 40, 56, 255)
        img[48:50, 44:84] = (196, 36, 56, 255)

    return img


def synthesize_title_bg(w: int = 640, h: int = 360) -> np.ndarray:
    img = np.zeros((h, w, 4), dtype=np.uint8)
    # Dawn sky gradient (midnight indigo -> crimson horizon -> warm gold)
    for y in range(h):
        t = y / (h - 1)
        if t < 0.55:
            u = t / 0.55
            r = int(16 + u * 124)
            g = int(18 + u * 36)
            b = int(58 + u * 44)
        else:
            u = (t - 0.55) / 0.45
            r = int(140 - u * 112)
            g = int(54 - u * 26)
            b = int(102 - u * 66)
        img[y, :, 0] = max(0, min(255, r))
        img[y, :, 1] = max(0, min(255, g))
        img[y, :, 2] = max(0, min(255, b))
        img[y, :, 3] = 255

    # Distant crimson sun / moon glow
    _draw_circle(img, 460, 165, 58, (236, 98, 72, 255))
    _draw_circle(img, 460, 165, 36, (252, 182, 118, 255))

    # Floating Crimson Crystal Spire on horizon
    pts = [(460, 58), (474, 96), (460, 140), (446, 96)]
    yy, xx = np.mgrid[:h, :w]
    diamond = (np.abs(xx - 460) / 15.0 + np.abs(yy - 98) / 42.0) <= 1.0
    img[diamond] = (232, 46, 78, 255)
    diamond_hi = (np.abs(xx - 456) / 6.0 + np.abs(yy - 92) / 22.0) <= 1.0
    img[diamond_hi] = (255, 168, 182, 255)

    # Distant mountains
    for x in range(w):
        mh = int(195 - 38 * np.sin(x * 0.011) - 18 * np.cos(x * 0.027))
        img[mh:h, x] = (36, 30, 58, 255)
        fh = int(235 - 16 * np.sin(x * 0.02 + 1.2) - 8 * np.cos(x * 0.07))
        img[fh:h, x] = (22, 44, 46, 255)

    # Elmheart Cathedral silhouette on left ridge
    img[145:255, 92:168] = (26, 24, 44, 255)
    img[115:155, 118:142] = (26, 24, 44, 255)
    for dy in range(28):
        span = max(1, (28 - dy) // 2)
        img[88 + dy, 130 - span:130 + span] = (32, 28, 52, 255)
    # Warm glowing cathedral windows
    img[170:194, 112:122] = (252, 198, 92, 255)
    img[170:194, 138:148] = (252, 198, 92, 255)

    # Foreground forest silhouettes & crimson embers
    for x in range(w):
        gh = int(285 - 10 * np.sin(x * 0.03))
        img[gh:h, x] = (14, 20, 32, 255)
    rng = np.random.default_rng(42)
    for _ in range(95):
        ex = int(rng.integers(10, w - 10))
        ey = int(rng.integers(20, h - 20))
        _draw_circle(img, ex, ey, int(rng.integers(1, 3)), (255, int(rng.integers(110, 210)), 90, 255))

    return img


def main():
    os.makedirs(PORTRAIT_DIR, exist_ok=True)
    os.makedirs(DIST_DIR, exist_ok=True)

    # Check existing PNGs in assets/portraits; synthesize fallback for any missing
    for name, (w, h) in REQUIRED_ASSETS.items():
        target = os.path.join(PORTRAIT_DIR, f'{name}.png')
        if not os.path.exists(target) or os.path.getsize(target) < 512:
            if name == 'title_bg':
                arr = synthesize_title_bg(w, h)
            else:
                arr = synthesize_portrait(name, w, h)
            write_png_rgba(target, arr)
            print(f'[art] Synthesized {name}.png ({w}x{h})')
        else:
            print(f'[art] Found existing {name}.png ({os.path.getsize(target)} bytes)')

    # Pack into dist/assets.bundle.js
    portraits_map = {}
    title_bg_uri = ''
    for name in REQUIRED_ASSETS:
        path = os.path.join(PORTRAIT_DIR, f'{name}.png')
        with open(path, 'rb') as f:
            b64 = base64.b64encode(f.read()).decode('ascii')
        uri = f'data:image/png;base64,{b64}'
        if name == 'title_bg':
            title_bg_uri = uri
        else:
            portraits_map[name] = uri

    payload = {
        'portraits': portraits_map,
        'titleBg': title_bg_uri,
    }
    js = (
        '// Auto-generated offline Base64 asset bundle for 《홍연의 성흔: 에스텔리아 연대기》\n'
        '(function(root){\n'
        '  root.__GAME_ASSETS__ = ' + json.dumps(payload, ensure_ascii=True) + ';\n'
        '})(typeof globalThis !== "undefined" ? globalThis : window);\n'
    )
    with open(BUNDLE_PATH, 'w', encoding='utf-8') as f:
        f.write(js)
    print(f'[art] Wrote {BUNDLE_PATH} ({os.path.getsize(BUNDLE_PATH)} bytes)')


if __name__ == '__main__':
    main()
