"""Generate Stockwise's PWA icons as PNG files, using only the Python standard library.

Run from the repo root:  py scripts/make_icons.py
Writes frontend/public/icons/: icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "frontend" / "public" / "icons"

INK = (55, 48, 163)  # deep indigo, the accent
WHITE = (255, 255, 255)

# The "S", as the same four-part curve as the header mark (components/FinnMark.tsx), on its 32-unit square.
START = (21, 11)
CURVES = [
    ((20, 9.2), (18.2, 8.4), (16, 8.4)),
    ((13.2, 8.4), (11.2, 9.9), (11.2, 12.1)),
    ((11.2, 14.4), (13.4, 15.2), (16, 15.9)),
    ((18.8, 16.7), (21, 17.6), (21, 20)),
    ((21, 22.2), (18.9, 23.6), (16, 23.6)),
    ((13.6, 23.6), (11.7, 22.6), (10.8, 20.8)),
]
HALF_WIDTH = 1.6 / 32


def _points(steps: int = 12) -> list[tuple[float, float]]:
    points = [START]
    for c1, c2, end in CURVES:
        p0 = points[-1]
        for i in range(1, steps + 1):
            t = i / steps
            points.append(tuple((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * c1[k] + 3 * (1 - t) * t**2 * c2[k] + t**3 * end[k] for k in (0, 1)))
    return [(x / 32, y / 32) for x, y in points]


POINTS = _points()


def _distance(p, a, b) -> float:
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = dx * dx + dy * dy
    t = 0.0 if length == 0 else max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length))
    return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** 0.5


def _colour_at(u: float, v: float):
    if not (0.25 <= u <= 0.75 and 0.18 <= v <= 0.82):  # outside the letter's box: skip the distance work
        return INK
    return WHITE if any(_distance((u, v), a, b) <= HALF_WIDTH for a, b in zip(POINTS, POINTS[1:])) else INK


def render(size: int, scale: float = 1.0, samples: int = 3) -> bytes:
    """Return PNG bytes. `scale` shrinks the artwork towards the centre (for the maskable safe zone)."""
    rows = []
    for py in range(size):
        row = bytearray([0])  # PNG filter type 0 (none)
        for px in range(size):
            r = g = b = 0
            for sy in range(samples):
                for sx in range(samples):
                    x = (px + (sx + 0.5) / samples) / size
                    y = (py + (sy + 0.5) / samples) / size
                    cr, cg, cb = _colour_at(0.5 + (x - 0.5) / scale, 0.5 + (y - 0.5) / scale)
                    r, g, b = r + cr, g + cg, b + cb
            n = samples * samples
            row += bytes((r // n, g // n, b // n))
        rows.append(bytes(row))
    return _png(size, size, b"".join(rows))


def _png(width: int, height: int, raw: bytes) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)  # 8-bit RGB
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    files = {
        "icon-192.png": (192, 1.0),
        "icon-512.png": (512, 1.0),
        "maskable-512.png": (512, 0.8),  # artwork inside the 80% safe zone
        "apple-touch-icon.png": (180, 1.0),
    }
    for name, (size, scale) in files.items():
        (OUT / name).write_bytes(render(size, scale))
        print(f"wrote {OUT / name}")


if __name__ == "__main__":
    main()
