"""Parametric costumes and articulated bodies in Y-up space, one unit tall.
The UV bake uses original turnaround sheets from the supplied cast directory.
Set DRAGON_CAST_DIR to use a different copy of those sheets.
"""

import io
import os
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates

SHEETS = Path(
    os.environ.get("DRAGON_CAST_DIR", Path.home() / "Documents/漫剧资产/驯龙大师/角色")
)
# Art coordinates on a 750-wide drawing board. Faces: centre line, eye line,
# half-width, chin, crown, lateral drift of the nose, eye line slope.
PORTRAITS = {
    "Drake": (583, 83, 24.2, 108, 43, 0, -0.10),
    "Jean": (577, 86, 21.8, 111, 49, 0, -0.13),
    "Darma": (598, 83, 22.3, 109, 49, 2, -0.07),
    "Rori": (592, 82, 26.2, 112, 45, 0, -0.03),
    "Hulda": (553, 95, 30, 136, 44, 0, -0.02),
    "Griffith": (588, 69, 18, 96, 49, -4, 0.02),
    "Maldred": (594, 73, 18, 103, 54, 0, 0.1),
}
# Each profile lists height, front centre, front half-width, source y,
# back centre, back half-width, source y. Fit to the garment, not the arms.
CLOTH = {
    "Drake": [
        (0.33, 263, 25, 208, 469, 24, 208),
        (0.49, 263, 18, 170, 469, 18, 169),
        (0.59, 263, 17, 144, 469, 17, 145),
        (0.69, 263, 16, 121, 469, 16, 122),
        (0.72, 263, 9, 118, 469, 9, 115),
    ],
    "Jean": [
        (0.32, 241, 25, 211, 449, 25, 211),
        (0.49, 241, 15, 169, 449, 14, 169),
        (0.58, 241, 15, 144, 449, 14, 147),
        (0.66, 241, 15, 125, 449, 13, 126),
        (0.70, 241, 7, 119, 449, 8, 120),
    ],
    "Darma": [
        (0.19, 259, 19, 228, 464, 22, 234),
        (0.35, 259, 22, 197, 464, 22, 197),
        (0.5, 258, 18, 161, 464, 18, 160),
        (0.60, 258, 16, 140, 464, 15, 142),
        (0.704, 258, 11, 116, 464, 12, 116),
    ],
    "Rori": [
        (0.17, 263, 41, 246, 468, 41, 246),
        (0.29, 263, 34, 217, 468, 35, 221),
        (0.45, 264, 22, 178, 468, 21, 179),
        (0.525, 264, 16, 157, 468, 16, 157),
        (0.635, 264, 16, 128, 468, 16, 129),
        (0.70, 264, 10, 116, 468, 10, 116),
    ],
    "Hulda": [
        (0.026, 96, 53, 301, 405, 55, 301),
        (0.15, 96, 44, 269, 405, 46, 268),
        (0.45, 96, 32, 181, 405, 30, 184),
        (0.57, 96, 18, 144, 405, 18, 144),
        (0.685, 96, 19, 112, 405, 19, 111),
        (0.782, 96, 19, 90, 405, 19, 92),
    ],
    "Griffith": [
        (0.022, 271, 40, 278, 483, 39, 292),
        (0.25, 269, 23, 224, 483, 30, 236),
        (0.31, 266, 12, 212, 483, 28, 222),
        (0.42, 266, 12, 190, 483, 25, 200),
        (0.49, 268, 15, 176, 483, 22, 179),
        (0.68, 268, 16, 137, 483, 21, 138),
        (0.76, 268, 17, 112, 483, 15, 112),
    ],
    "Maldred": [
        (0.065, 275, 47, 273, 486, 39, 275),
        (0.26, 275, 33, 231, 486, 33, 222),
        (0.5, 275, 23, 159, 485, 22, 164),
        (0.69, 275, 20, 116, 485, 23, 116),
        (0.77, 275, 16, 103, 485, 19, 102),
    ],
}
SKIN = {
    "Drake": "d48a52",
    "Jean": "ecaa77",
    "Rori": "e3a173",
    "Darma": "bb683c",
    "Hulda": "efb695",
    "Griffith": "af7952",
    "Maldred": "aa725c",
}
HAIR = {
    "Drake": "60361d",
    "Jean": "713421",
    "Rori": "8f3615",
    "Darma": "231e25",
    "Hulda": "e3d6c8",
    "Griffith": "cdc2ad",
    "Maldred": "292330",
}
FABRIC = {
    "Drake": "cc842a",
    "Jean": "bdaba2",
    "Rori": "882920",
    "Darma": "e6d3ad",
    "Hulda": "8279cc",
    "Griffith": "334138",
    "Maldred": "771b22",
    "NorthAdept": "47233e",
    "FurAdept": "362343",
}
GOLD = "d8a048"
A = np.array
pi = np.pi


def rgb(h):
    if not isinstance(h, str):
        return np.asarray(h)
    return np.array(list(bytes.fromhex(h)), float)


def sat(t):
    return np.clip(t, 0, 1)


def mix(a, b, t):
    return a + (b - a) * np.asarray(t)[..., None]


def norm(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9)


def bake(k):
    # Cylindrical UV charts. Only the front sector has eyes and a nose.
    # Front and back patterns meet at the side seams, using a narrow facing.
    atlas = np.full((768, 768, 3), 255, np.uint8)
    if k in PORTRAITS:
        im = np.asarray(Image.open(SHEETS / (k + ".png")).convert("RGB"))
        scale = im.shape[1] / 750

        def sample(x, y):
            return np.stack(
                [
                    map_coordinates(ch, [y * scale, x * scale], order=1, mode="nearest")
                    for ch in im.transpose(2, 0, 1)
                ],
                -1,
            ).astype(float)

        a, q = np.meshgrid(np.linspace(-pi, pi, 752), np.linspace(1, -1, 352))
        cx, ey, hw, chin, crown, nose, slant = PORTRAITS[k]
        u = np.sin(np.clip(a * 1.11, -pi / 2, pi / 2))
        dy = np.interp(q, [-1, -0.18, 1], [chin - ey, 0, crown - ey])
        x = (
            hw
            * u
            * np.interp(
                q, [-1, -0.87, -0.63, -0.33, 0.25, 1], [0.12, 0.59, 0.83, 0.96, 1, 0.5]
            )
        )
        face = sample(
            cx + x + nose * np.exp(-(((q + 0.5) / 0.32) ** 2)), ey + dy + x * slant
        )
        skin = rgb(SKIN[k]) * (0.93 + 0.08 * np.cos(5 * q))[..., None]
        hair = rgb(HAIR[k]) * (0.92 + 0.13 * np.cos(12 * a + q))[..., None]
        tint = mix(
            skin,
            hair,
            sat((q - 0.18) * 6)
            + sat((np.abs(a) - 1.23) * 3) * sat((q + 0.44) * 5) * sat((0.18 - q) * 9),
        )
        face = mix(
            tint,
            face,
            sat((1.39 - np.abs(a)) / 0.47) * sat((q + 1.02) * 11) * sat((0.86 - q) * 4),
        )
        atlas[8:360, 8:760] = np.clip(face, 0, 255)
        a, y = np.meshgrid(np.linspace(-pi, pi, 752), np.linspace(1, 0, 384))
        rows = A(CLOTH[k])
        cf, wf, vf, cb, wb, vb = [np.interp(y, rows[:, 0], r) for r in rows.T[1:]]
        s = np.sin(a)
        # Avoid wrapping a hand, braid, or a sword from the front illustration.
        front = sample(cf + wf * s, vf)
        back = sample(cb - wb * s, vb)
        c = mix(back, front, sat(0.5 + np.cos(a) * 3.1))
        c *= (0.975 + 0.026 * np.cos(13 * a + np.sin(5 * y)))[..., None]
        atlas[372:756, 8:760] = np.clip(c, 0, 255)
        for lo, hi in [(8, 360), (372, 756)]:
            atlas[lo:hi, :8] = atlas[lo:hi, 8:9]
            atlas[lo:hi, 760:] = atlas[lo:hi, 759:760]
            atlas[lo - 4 : lo] = atlas[lo]
            atlas[hi : hi + 4] = atlas[hi - 1]
    atlas[0:60, 0:60] = 255
    buf = io.BytesIO()
    Image.fromarray(atlas).save(buf, "WEBP", quality=94, method=4)
    return buf.getvalue()


class Figure:
    def __init__(self, k):
        self.k = k
        self.parts = []
        self.joints = [("root", np.zeros(3))]
        self.skin = SKIN.get(k, "c58560")
        self.hair = HAIR.get(k, "382334")
        self.fabric = FABRIC[k]
        self.child = k in ("Drake", "Rori", "Jean", "Darma")
        self.adept = k.endswith("Adept")

    def grid(self, p, color, weight=0, chart=None):
        # Closed section with a common normal at the UV seam.
        nr, n = p.shape[:2]
        dim = nr * n
        pp = np.concatenate([p.reshape(-1, 3), p[[0, -1]].mean(1)])
        i = np.arange(dim).reshape(nr, n)
        a = i[:-1].ravel()
        b = np.roll(i[:-1], -1, axis=1).ravel()
        f = np.concatenate(
            [
                np.stack([a, b, b + n], 1),
                np.stack([a, b + n, a + n], 1),
                np.stack([i[0], np.full(n, dim), np.roll(i[0], -1)], 1),
                np.stack([i[-1], np.roll(i[-1], -1), np.full(n, dim + 1)], 1),
            ]
        )
        m = trimesh.Trimesh(pp, f, process=False)
        if m.volume < 0:
            m.invert()
        assert m.is_volume and m.is_watertight
        normals = m.vertex_normals.copy()
        f = m.faces.copy()
        if isinstance(weight, (int, np.integer)):
            w = np.zeros((nr, n, 9))
            w[..., weight] = 1
        else:
            w = np.broadcast_to(weight[:, None, :], (nr, n, 9))
        c = np.broadcast_to(rgb(color), (nr, n, 3))

        def cap(v):
            return np.concatenate([v.reshape(dim, -1), v[[0, -1]].mean(1)])

        col, ww = cap(c), cap(w)
        uv = np.full((dim + 2, 2), 0.033)
        if chart is not None:
            u = np.tile(np.arange(n) / n, (nr, 1))
            v = (
                (8.5 + 351 * (1 - chart) * 0.5)
                if self.chart == "face"
                else (372.5 + 383 * (1 - chart))
            )
            uv = cap(np.stack([8.5 + 751 * u, v], 2)) / 768
            # Duplicate just the UV seam for interpolation. Shared positions
            # and normals keep the physical surface closed.
            extra = i[:, 0]
            ix = np.r_[np.arange(dim + 2), extra]
            low = (f < dim) & (f % n == 0)
            wrap = low & ((f < dim) & (f % n == n - 1)).any(1)[:, None]
            f[wrap] = dim + 2 + f[wrap] // n
            pp, normals, col, uv, ww = [q[ix] for q in (pp, normals, col, uv, ww)]
            uv[-nr:, 0] = 759.5 / 768
        self.parts.append((pp, f, normals, col, uv, ww))

    def loft(self, rows, c, weight=0, n=24, fold=0, chart=None, shape=None):
        # Section rows contain height, transverse and sagittal radii, then
        # optional forward and lateral offsets.
        rows = np.array([list(r) + [0] * (5 - len(r)) for r in rows])
        y, w, d, z, x = rows.T[:, :, None]
        a = np.arange(n)[None, :] * 2 * pi / n - pi
        relief = 1 + fold * (np.cos(11 * a + 3 * y) + 0.45 * np.cos(17 * a - 2 * y))
        p = np.stack(
            [
                x + np.sin(a) * w * relief,
                np.broadcast_to(y, (len(y), n)),
                z + np.cos(a) * d * relief,
            ],
            -1,
        )
        if shape is not None:
            shape(p, a, y)
        self.chart = chart
        self.grid(p, c, weight, p[:, :, 1] if chart else None)

    def oval(self, center, r, c, weight=0, n=12, m=8, rotate=0):
        a = np.linspace(-1.46, 1.46, m)[:, None]
        b = np.arange(n)[None, :] * 2 * pi / n
        p = (
            np.stack(
                [np.cos(a) * np.sin(b), np.sin(a) + 0 * b, np.cos(a) * np.cos(b)], -1
            )
            * r
        )
        if rotate:
            cs, sn = np.cos(rotate), np.sin(rotate)
            p[..., :2] = p[..., :2] @ A([[cs, sn], [-sn, cs]])
        self.grid(p + center, c, weight)

    def tube(self, path, r, c, weight=0, n=12, density=1, ribs=0):
        # Parallel transport keeps cuffs perpendicular even on a bent limb.
        path = np.asarray(path)
        r = np.broadcast_to(np.array(r), (len(path),))
        if density > 1:
            t = np.arange(len(path))
            v = np.linspace(0, t[-1], 1 + t[-1] * density)
            path = CubicSpline(t, path, bc_type="natural")(v)
            r = np.interp(v, t, r)
        axis = norm(np.gradient(path, axis=0))
        ref = np.eye(3)[np.argmin(abs(axis[0]))]
        vectors = []
        for direction in axis:
            ref = norm(ref - direction * np.dot(ref, direction))
            vectors.append(ref)
        u = A(vectors)
        v = np.cross(axis, u)
        a = np.arange(n) * 2 * pi / n
        delta = (
            u[:, None, :] * np.cos(a)[None, :, None]
            + v[:, None, :] * np.sin(a)[None, :, None]
        )
        profile = r[:, None] * (1 + ribs * np.sin(5 * a))
        self.grid(path[:, None, :] + profile[:, :, None] * delta, c, weight)

    def joint(self, name, p):
        self.joints.extend(
            [(name + suffix, a) for suffix, a in zip(("Upper", "Lower", ""), p)]
        )
        return 2 * ((len(self.joints) - 1) // 3) - 1

    def finish(self):
        # The figure in the glass globe stays completely still.
        if self.k == "Maldred":
            self.joints = self.joints[:1]
        pts, fs, normals, cols, uv, weights = zip(*self.parts)
        offset = np.cumsum([0] + list(map(len, pts)))
        faces = np.concatenate([f + o for f, o in zip(fs, offset)])
        p = np.concatenate(pts)
        # Each piece stays closed and has its own material boundary. Skin
        # weights follow limb ownership rather than a nearest-pixel guess.
        colors = np.clip(np.concatenate(cols) / 255, 0, 1)
        linear = np.where(
            colors <= 0.04045, colors / 12.92, ((colors + 0.055) / 1.055) ** 2.4
        )
        w = np.concatenate(weights)
        ids = np.argsort(-w, axis=1)[:, :4]
        weights = np.take_along_axis(w, ids, axis=1)
        quant = np.rint(weights * 255).astype(int)
        quant[:, 0] += 255 - quant.sum(1)
        ids[quant == 0] = 0
        assert quant.min() >= 0 and quant.max() <= 255
        # Match the book's height convention, preserving the rigid rest pose.
        low = p[:, 1].min()
        scale = np.ptp(p[:, 1])
        p = (p - [0, low, 0]) / scale
        joints = [(name, (xyz - [0, low, 0]) / scale) for name, xyz in self.joints]
        return (
            p,
            faces,
            np.concatenate(normals),
            np.concatenate(uv),
            np.round(linear * 255),
            joints,
            (ids, quant) if len(joints) > 1 else None,
        )

    def head(self):
        k = self.k
        lady = k == "Hulda"
        old = k in ("Griffith", "Maldred")
        if self.adept:
            self.hood()
            return
        # An anatomical jaw, chin, ocular planes, cheeks, brow and nose.
        # Positive Z points out of the face. The neck joins behind the jaw.
        cy, ry, rx = (
            (0.821, 0.133, 0.113)
            if self.child
            else ((0.843, 0.087, 0.071) if lady else (0.738, 0.078, 0.064))
        )
        if k == "Jean":
            rx = 0.109
        if k == "Darma":
            rx = 0.107
        n = 64
        a, q = np.meshgrid(
            np.arange(n) * 2 * pi / n - pi, np.linspace(-0.993, 0.995, 36)
        )
        u = np.sin(a)
        width = np.interp(
            q,
            [-1, -0.95, -0.8, -0.56, -0.19, 0.1, 0.45, 0.73, 0.91, 1],
            [0.09, 0.39, 0.7, 0.9, 0.987, 1, 0.93, 0.72, 0.42, 0.07],
        )
        x = u * rx * width
        y = cy + ry * q
        z0 = (
            np.interp(
                q,
                [-1, -0.84, -0.56, -0.1, 0.5, 1],
                [0.047, 0.04, 0.017, 0, -0.01, -0.02],
            )
            * ry
            / 0.133
        )
        depth = np.interp(
            q,
            [-1, -0.92, -0.78, -0.42, 0.02, 0.4, 0.72, 0.92, 1],
            [0.13, 0.42, 0.65, 0.93, 1.04, 1, 0.76, 0.39, 0.05],
        )
        z = z0 + np.cos(a) * rx * depth

        def bump(cx, cy, w, h):
            return np.exp(-(((u - cx) / w) ** 2) - ((q - cy) / h) ** 2)

        delta = (
            0.172 * bump(0, -0.444, 0.146, 0.13)
            + 0.08 * bump(0, -0.31, 0.118, 0.25)
            + 0.058 * bump(0, -0.72, 0.33, 0.115)
        )
        for side in (-1, 1):
            delta += (
                0.057 * bump(side * 0.47, -0.40, 0.26, 0.205)
                - 0.038 * bump(side * 0.44, -0.183, 0.225, 0.1)
                + 0.039 * bump(side * 0.37, 0.02, 0.24, 0.065)
            )
        z += delta * rx * sat(np.cos(a) * 3) * (1.45 if old else 1)
        self.chart = "face"
        self.grid(np.stack([x, y, z], 2), "ffffff", chart=q)
        self.loft(
            [
                (cy - ry * 1.6, 0.42 * rx, 0.42 * rx),
                (cy - 0.92 * ry, 0.35 * rx, 0.39 * rx),
                (cy - 0.52 * ry, 0.49 * rx, 0.5 * rx),
            ],
            self.skin,
        )
        for side in (-1, 1):
            self.oval(
                [side * rx * 0.94, cy - 0.325 * ry, 0],
                [rx * 0.195, ry * 0.216, rx * 0.143],
                self.skin,
                rotate=-side * 0.2,
            )
            self.oval(
                [side * rx, cy - 0.32 * ry, 0.115 * rx],
                [rx * 0.084, ry * 0.123, rx * 0.041],
                rgb(self.skin) * [0.83, 0.64, 0.67],
            )
        # A separate hair cap, high at the brow and curved around the nape.
        n = 40
        a, t = np.meshgrid(np.arange(n) * 2 * pi / n - pi, np.linspace(0, 1, 16))
        hairline = 0.15 if self.child else 0.25
        low = -0.87 + (hairline + 0.87) * sat((np.cos(a) + 0.34) * 1.025)
        low += 0.048 * np.sin(7 * a) * np.cos(a)
        h = low + (1.12 - low) * t
        r = np.sqrt(np.maximum(0.003, 1 - ((h - 0.076) / 1.05) ** 2)) * (
            1.10 + 0.03 * np.cos(11 * a + 2 * t)
        )
        p = np.stack(
            [rx * r * np.sin(a), cy + ry * h, rx * (r * np.cos(a) * 1.06 - 0.14)], 2
        )
        self.grid(p, rgb(self.hair) * (1 + 0.14 * np.sin(18 * a + 2 * t))[..., None])

        def local(rows):
            return A(rows) * [rx, ry, rx] + [0, cy, 0]

        def lock(path, r, shade=1):
            self.tube(
                local(path),
                np.asarray(r) * rx,
                rgb(self.hair) * shade,
                n=10,
                density=3,
                ribs=0.055,
            )

        for i, a in enumerate(np.linspace(0.92, 2 * pi - 0.92, 15)):

            def arc(r, y, angle):
                return [r * np.sin(angle), y, r * np.cos(angle) - 0.14]

            if k in ("Jean", "Hulda"):
                continue
            length = -0.73 if not old else -1.36
            lock(
                [
                    arc(0.37, 0.92, a - 0.37),
                    arc(1.035, 0.45, a - 0.17),
                    arc(1.065, -0.1, a),
                    arc(0.95, length * 0.7, a + 0.06),
                    arc(0.86, length + 0.095 * np.cos(6 * a), a - 0.05),
                ],
                [0.025, 0.155, 0.145, 0.128, 0.015],
                0.82 + 0.32 * (i % 3) / 2,
            )
        if k == "Drake":
            for j in range(6):
                s = (-1) ** j
                lock(
                    [
                        [s * 0.4, 0.78, 0.09],
                        [s * 0.81, 0.67, 0.19],
                        [s * 1.07, 0.38 + 0.09 * j, 0.15 - 0.15 * j],
                        [s * (1.32 - 0.027 * j), 0.37 - 0.14 * j, -0.15 * j],
                    ],
                    [0.105, 0.178, 0.119, 0.009],
                    0.89 + 0.1 * j,
                )
            for i in range(9):
                x = -0.82 + i * 0.20
                s = -1 if i < 3 else 1
                lock(
                    [
                        [x * 0.46 - 0.27, 0.87, 0.11],
                        [x * 0.77 - 0.18, 0.83 + 0.12 * np.sin(i * 3), 0.53],
                        [x, 0.57 + 0.15 * np.cos(i * 2), 0.91 - 0.52 * x * x],
                        [
                            x + 0.36 * s,
                            0.19 + 0.13 * np.sin(i * 3),
                            1.03 - 0.65 * (x + 0.36 * s) ** 2,
                        ],
                    ],
                    [0.053, 0.195, 0.157, 0.011],
                    0.92 + 0.2 * (i % 3),
                )
            for j in range(5):
                lock(
                    [
                        [-0.72 + 0.25 * j, 0.81, -0.19],
                        [-0.47 + 0.22 * j, 1.077, 0.05],
                        [-0.15 + 0.24 * j, 1.04 + 0.1 * np.sin(j), 0.21],
                    ],
                    [0.15, 0.155, 0.009],
                    1.15 + j * 0.03,
                )
        if k == "Jean":
            for level, (count, w, h, r) in enumerate(
                [
                    (14, 1.03, -0.38, 0.293),
                    (16, 1.126, 0.09, 0.33),
                    (14, 0.97, 0.59, 0.322),
                    (9, 0.59, 0.97, 0.30),
                    (3, 0.16, 1.09, 0.258),
                ]
            ):
                for i in range(count):
                    a = (i + level * 0.48) * 2 * pi / count
                    if level < 2 and np.cos(a) > 0.6:
                        continue
                    z = w * np.cos(a) - 0.115
                    self.oval(
                        local([w * np.sin(a), h + 0.093 * np.sin(i * 4), z]),
                        A([r, r * 1.15, r]) * rx,
                        rgb(self.hair) * (0.86 + 0.41 * (i % 4) / 3),
                        rotate=np.cos(i),
                    )
            for i in range(4):
                lock(
                    [
                        [-0.63 + 0.22 * i, 0.75, 0.6],
                        [-0.32 + 0.22 * i, 0.71, 0.94],
                        [-0.53 + 0.27 * i, 0.45, 1.02],
                        [-0.77 + 0.23 * i, 0.40, 1.0],
                    ],
                    [0.1, 0.26, 0.18, 0.012],
                    1.18 + i * 0.07,
                )
        if k == "Darma":
            # Blue headcloth with a folded knot.
            for j, c in enumerate(["14558e", "1e7fc2", "185984"]):
                a, t = np.meshgrid(
                    np.arange(40) * 2 * pi / 40, np.linspace(-1.52, 1.52, 8)
                )
                x = 1.212 + 0.067 * np.cos(t)
                p = np.stack(
                    [
                        x * np.sin(a),
                        0.412 + 0.337 * np.cos(a) + 0.111 * (j - 1) + 0.067 * np.sin(t),
                        x * np.cos(a) - 0.135,
                    ],
                    2,
                )
                # Closed annular strip with a recessed inner wall.
                p = np.concatenate([p, p[[-1, 0]] * [0.75, 1, 0.75]])
                self.ring(local(p), c)
            for side in (-1, 1):
                self.oval(
                    local([side * 0.24, 1.053, 0.55]),
                    [0.026, 0.053, 0.024],
                    "1875b8",
                    rotate=-side * 0.65,
                )
            self.oval(local([0, 0.866, 0.83]), [0.03, 0.035, 0.03], "215793")
        if k == "Rori" or lady:
            for d in (-1, 1):
                for j in range(4):
                    lock(
                        [
                            [d * 0.04, 0.66, 0.745 - j * 0.157],
                            [d * 0.63, 0.6 + 0.084 * j, 0.715 - j * 0.12],
                            [d * 0.94, 0.26 + 0.11 * j, 0.31 - j * 0.085],
                            [d * 0.95, -0.16, -0.3 - j * 0.1],
                        ],
                        [0.044, 0.145, 0.124, 0.026],
                        0.96 + 0.065 * j,
                    )
                if k == "Rori":
                    self.tube(
                        [
                            [d * 0.089, 0.807, -0.02],
                            [d * 0.10, 0.746, 0.008],
                            [d * 0.077, 0.702, 0.062],
                            [d * 0.065, 0.649, 0.084],
                            [d * 0.061, 0.506, 0.081],
                        ],
                        [0.026, 0.03, 0.021, 0.021, 0.014],
                        self.hair,
                        density=2,
                    )
                    for i in range(9):
                        self.oval(
                            [d * (0.064 + 0.006 * (-1) ** i), 0.675 - 0.019 * i, 0.087],
                            [0.014, 0.019, 0.014],
                            rgb(self.hair) * (1 + 0.25 * (i % 2)),
                            rotate=(-1) ** i * 0.48,
                        )
                    self.oval([d * 0.063, 0.524, 0.09], [0.017, 0.014, 0.017], GOLD)
                else:
                    for j in range(7):
                        a = j * pi / 7
                        self.oval(
                            [d * 0.046 * np.sin(a), 0.935 + 0.036 * np.cos(a), -0.065],
                            [0.022, 0.026, 0.032],
                            rgb(self.hair) * (0.93 + 0.09 * (j % 2)),
                            rotate=-d * a,
                        )
        if old:
            self.wizard()

    def look_up(self):
        # Aim the face slightly up at the elevated reading camera. Fade the
        # rotation toward the collar so the ends of the braids stay in place.
        if self.adept:
            return
        pivot = 0.809 if self.child else (0.84 if self.k == "Hulda" else 0.739)
        angle = -0.21 if self.child else -0.135
        for pts, _, normals, *_ in self.parts:
            t = sat((pts[:, 1] - pivot + 0.159) / 0.106)
            a = angle * t * t * (3 - 2 * t)
            for data, center in [(pts, pivot), (normals, 0)]:
                y, z = data[:, 1] - center, data[:, 2].copy()
                data[:, 1] = center + np.cos(a) * y - np.sin(a) * z
                data[:, 2] = np.sin(a) * y + np.cos(a) * z

    def ring(self, p, c):
        # A closed wrap about Y, including the wall hidden under the cloth.
        rows, n = p.shape[:2]
        a = np.arange(rows * n).reshape(rows, n)
        b = np.roll(a, -1, axis=1)
        d = np.roll(a, -1, axis=0)
        e = np.roll(b, -1, axis=0)
        faces = np.concatenate(
            (np.stack([a, b, e], 2), np.stack([a, e, d], 2))
        ).reshape(-1, 3)
        m = trimesh.Trimesh(p.reshape(-1, 3), faces, process=False)
        if m.volume < 0:
            m.invert()
        assert m.is_volume
        w = np.zeros((rows * n, 9))
        w[:, 0] = 1
        self.parts.append(
            (
                m.vertices.copy(),
                m.faces,
                m.vertex_normals.copy(),
                np.tile(rgb(c), (rows * n, 1)),
                np.full((rows * n, 2), 0.033),
                w,
            )
        )

    def wizard(self):
        light = self.k == "Griffith"
        c = "374438" if light else "891b21"
        self.loft(
            [
                (0.76, 0.069, 0.067),
                (0.774, 0.122, 0.114),
                (0.79, 0.124, 0.116),
                (0.795, 0.082, 0.084),
                (0.838, 0.073, 0.068, -0.009, 0.007),
                (0.924, 0.042, 0.047, -0.029, 0.039),
                (0.965, 0.026, 0.028, -0.052, 0.063),
                (0.993, 0.002, 0.003, -0.059, 0.06),
            ]
            if light
            else [
                (0.76, 0.066, 0.067),
                (0.774, 0.136, 0.127),
                (0.787, 0.135, 0.129),
                (0.802, 0.088, 0.09),
                (0.87, 0.072, 0.069, -0.009, 0.015),
                (0.896, 0.055, 0.055, -0.02, 0.022),
                (0.92, 0.049, 0.049, -0.02, 0.012),
                (0.971, 0.025, 0.025, -0.025, -0.025),
                (0.988, 0.009, 0.008, -0.026, -0.045),
            ],
            c,
            n=30,
            fold=0.028,
        )
        if not light:
            self.tube(
                [
                    [-0.024, 0.968, -0.023],
                    [-0.058, 0.982, -0.023],
                    [-0.082, 0.952, -0.014],
                    [-0.075, 0.941, 0],
                    [-0.061, 0.954, 0.009],
                ],
                [0.017, 0.014, 0.01, 0.008, 0.003],
                c,
                density=3,
            )
        for y in (0.807, 0.826):
            radius = 0.088 if light else 0.096
            self.loft(
                [
                    (y, radius, radius, -0.003, 0.003),
                    (y + 0.006, radius, radius, -0.003, 0.003),
                ],
                "b39150" if light else "422327",
            )
        for d in [-1, 1]:
            self.tube(
                [
                    [0.003 * d, 0.705, 0.08],
                    [0.023 * d, 0.699, 0.097],
                    [0.046 * d, 0.686, 0.098],
                    [0.06 * d, 0.69 if light else 0.636, 0.089],
                ],
                [0.01, 0.012, 0.008, 0.002],
                rgb(self.hair) * 1.07,
                n=10,
                density=3,
            )
            for j in range(5):
                x = d * (0.01 + j * 0.009)
                self.tube(
                    [
                        [x, 0.704, 0.066],
                        [x * 1.12, 0.663, 0.092],
                        [x * 0.97 - 0.009, 0.602, 0.12],
                        [x * 0.82, 0.54, 0.125],
                        [x * 0.42 - 0.016, 0.469 + j * 0.012, 0.129],
                    ],
                    [0.012, 0.024, 0.020, 0.012, 0.001],
                    rgb(self.hair) * (1.13 - j * 0.055)
                    if light or j != 0
                    else "b0a8a4",
                    density=3,
                    n=10,
                    ribs=0.1,
                )
                a = d * (1.12 + j * 0.467)
                path = [
                    [
                        np.sin(a) * r + 0.01 * np.cos(j + y * 70),
                        y,
                        np.cos(a) * r - 0.019,
                    ]
                    for y, r in [
                        (0.774, 0.044),
                        (0.726, 0.065),
                        (0.685, 0.078),
                        (0.62, 0.096),
                        (0.577, 0.107),
                        (0.52, 0.104),
                    ]
                ]
                self.tube(
                    path,
                    [0.016, 0.024, 0.026, 0.019, 0.016, 0.001],
                    rgb(self.hair) * (0.9 + 0.17 * (j % 2)),
                    density=2,
                    ribs=0.09,
                )
        if not light:
            self.oval([0.028, 0.721, 0.066], [0.025, 0.023, 0.009], "292126")
            self.tube(
                [[0.031, 0.734, 0.068], [0.061, 0.748, 0.037], [0.07, 0.756, 0]],
                0.004,
                "2d2120",
            )
        else:
            for s in (-1, 1):
                self.tube(
                    [
                        [0.006 * s, 0.741, 0.07],
                        [0.028 * s, 0.749, 0.066],
                        [0.058 * s, 0.739, 0.045],
                    ],
                    [0.005, 0.008, 0.001],
                    "e0daca",
                    density=3,
                )

    def hood(self):
        c = self.fabric
        self.loft(
            [
                (0.57, 0.155, 0.105),
                (0.71, 0.128, 0.093),
                (0.791, 0.115, 0.105, -0.021),
                (0.862, 0.105, 0.115, -0.03),
                (0.915, 0.08, 0.077, -0.072, 0.02),
                (0.957, 0.045, 0.039, -0.132, 0.04),
                (0.969, 0.016, 0.02, -0.186, 0.02),
            ],
            c,
            n=36,
            fold=0.038,
        )
        self.oval([0, 0.795, 0.072], [0.077, 0.092, 0.044], "221528")
        self.oval([0, 0.768, 0.092], [0.054, 0.054, 0.029], "875d48")
        self.oval([0, 0.767, 0.119], [0.013, 0.015, 0.012], "b77856")
        for d in (-1, 1):
            self.oval([d * 0.021, 0.785, 0.119], [0.007, 0.004, 0.002], "311f27")
            for j in range(3):
                self.tube(
                    [
                        [0.016 * d * j, 0.756, 0.109],
                        [0.018 * d * j, 0.727, 0.125],
                        [0.009 * d * j, 0.672 + 0.012 * j, 0.139],
                    ],
                    [0.014, 0.02, 0.003],
                    "918076" if self.k == "FurAdept" else "472834",
                    density=2,
                )
        for s in (-1, 1):
            self.tube(
                [
                    [0, 0.88, 0.077],
                    [s * 0.068, 0.842, 0.076],
                    [s * 0.078, 0.76, 0.074],
                    [s * 0.042, 0.694, 0.094],
                    [0, 0.681, 0.095],
                ],
                0.013,
                "88565c",
                density=3,
            )
        if self.k == "FurAdept":
            for i in range(26):
                a = i * 2 * pi / 26
                self.oval(
                    [0.125 * np.sin(a), 0.661 + 0.01 * np.sin(i * 3), 0.12 * np.cos(a)],
                    [0.038, 0.045, 0.036],
                    rgb("cc9e87") * (0.89 + 0.12 * (i % 2)),
                    n=8,
                    m=6,
                )
        else:
            self.loft(
                [(0.628, 0.182, 0.129), (0.64, 0.18, 0.13), (0.678, 0.123, 0.11)],
                "73334a",
                fold=0.044,
            )
        self.oval([0, 0.66, 0.132], [0.019, 0.024, 0.012], GOLD)

    def body(self):
        k = self.k
        if self.child:
            self.loft(
                [(0.638, 0.049, 0.05), (0.681, 0.039, 0.042), (0.73, 0.035, 0.036)],
                self.skin,
            )
        elif k == "Hulda":
            self.loft([(0.72, 0.044, 0.041), (0.81, 0.028, 0.032)], self.skin)
        profiles = {
            "Drake": [
                (0.326, 0.12, 0.091),
                (0.339, 0.12, 0.09),
                (0.447, 0.094, 0.078),
                (0.484, 0.091, 0.072),
                (0.507, 0.1, 0.074),
                (0.553, 0.097, 0.078),
                (0.617, 0.106, 0.075),
                (0.66, 0.109, 0.068),
                (0.678, 0.072, 0.053),
                (0.688, 0.042, 0.042),
            ],
            "Jean": [
                (0.316, 0.13, 0.096),
                (0.354, 0.119, 0.092),
                (0.4, 0.116, 0.092),
                (0.49, 0.085, 0.074),
                (0.537, 0.089, 0.075),
                (0.614, 0.106, 0.08),
                (0.646, 0.105, 0.069),
                (0.67, 0.067, 0.048),
                (0.679, 0.044, 0.042),
            ],
            "Rori": [
                (0.174, 0.177, 0.149),
                (0.192, 0.178, 0.149),
                (0.313, 0.141, 0.125),
                (0.436, 0.099, 0.085),
                (0.488, 0.079, 0.067),
                (0.532, 0.074, 0.061),
                (0.605, 0.092, 0.076),
                (0.651, 0.109, 0.071),
                (0.687, 0.043, 0.044),
            ],
            "Darma": [
                (0.184, 0.111, 0.102),
                (0.243, 0.113, 0.103),
                (0.421, 0.104, 0.092),
                (0.484, 0.091, 0.079),
                (0.507, 0.1, 0.081),
                (0.55, 0.09, 0.071),
                (0.616, 0.095, 0.073),
                (0.671, 0.096, 0.058),
                (0.688, 0.038, 0.042),
            ],
            "Hulda": [
                (0.026, 0.186, 0.165),
                (0.069, 0.178, 0.159),
                (0.36, 0.121, 0.117),
                (0.525, 0.079, 0.078),
                (0.575, 0.069, 0.06),
                (0.685, 0.088, 0.076),
                (0.727, 0.102, 0.062),
                (0.756, 0.044, 0.046),
            ],
            "Griffith": [
                (0.008, 0.188, 0.163),
                (0.036, 0.189, 0.164),
                (0.21, 0.153, 0.144),
                (0.48, 0.103, 0.091),
                (0.576, 0.116, 0.099),
                (0.64, 0.128, 0.089),
                (0.69, 0.063, 0.067),
            ],
            "Maldred": [
                (0.062, 0.202, 0.174),
                (0.183, 0.184, 0.161),
                (0.447, 0.128, 0.106),
                (0.499, 0.106, 0.092),
                (0.612, 0.145, 0.112),
                (0.683, 0.13, 0.091),
                (0.699, 0.062, 0.065),
            ],
        }
        if self.adept:
            self.loft(
                [
                    (0.011, 0.275, 0.205, -0.05),
                    (0.039, 0.264, 0.201, -0.05),
                    (0.262, 0.191, 0.161, -0.02),
                    (0.486, 0.123, 0.119),
                    (0.607, 0.154, 0.118),
                    (0.671, 0.105, 0.092),
                ],
                self.fabric,
                fold=0.049,
                n=44,
            )
            for h in [0.032, 0.053]:
                self.loft(
                    [
                        (h, 0.284 - h * 0.31, 0.217 - h * 0.24, -0.05),
                        (h + 0.009, 0.282 - h * 0.31, 0.215 - h * 0.24, -0.05),
                    ],
                    GOLD,
                    n=44,
                    fold=0.049,
                )
            self.loft(
                [(0.409, 0.16, 0.147, -0.009), (0.468, 0.145, 0.135, -0.003)], "74433b"
            )
        else:
            rows = np.array(profiles[k])
            levels = np.unique(
                np.r_[rows[:, 0], np.linspace(rows[0, 0], rows[-1, 0], 22)]
            )
            radii = [np.interp(levels, rows[:, 0], a) for a in rows.T[1:]]

            def hem(p, a, h):
                if k == "Darma":
                    p[:, :, 1] += (0.027 + 0.024 * np.sin(a * 2)) * sat((0.36 - h) * 8)
                elif k == "Maldred":
                    p[:, :, 1] += 0.013 * np.sin(6 * a) * sat((0.17 - h) * 14)

            self.loft(
                np.stack([levels, *radii], 1),
                "ffffff",
                n=48,
                fold=0.019 if self.child else 0.036,
                chart="cloth",
                shape=hem,
            )
        if k == "Griffith":
            for d in (-1, 1):
                self.tube(
                    [
                        [0.072 * d, 0.658, 0.055],
                        [0.068 * d, 0.58, 0.081],
                        [0.05 * d, 0.484, 0.079],
                        [0.065 * d, 0.265, 0.124],
                        [0.071 * d, 0.045, 0.155],
                    ],
                    [0.006, 0.004, 0.004, 0.004, 0.005],
                    "aa8a4a",
                    density=4,
                    n=8,
                )
                for j in range(3):
                    self.oval(
                        [d * (0.077 + 0.015 * j), 0.202 - 0.06 * j, 0.117 + 0.011 * j],
                        [0.006, 0.013, 0.006],
                        "ad9255",
                        n=6,
                        m=5,
                    )
        if k == "Hulda":
            self.loft(
                [
                    (0.021, 0.186, 0.165),
                    (0.032, 0.194, 0.173),
                    (0.072, 0.184, 0.166),
                    (0.08, 0.172, 0.15),
                ],
                "e7dcea",
                n=42,
                fold=0.021,
            )
            self.loft([(0.528, 0.085, 0.084), (0.566, 0.079, 0.074)], "ab8abc")
            for s in (-1, 1):
                self.tube(
                    [
                        [0.035 * s, 0.761, 0.021],
                        [0.074 * s, 0.739, 0.041],
                        [0.045 * s, 0.682, 0.07],
                        [0.008 * s, 0.592, 0.068],
                    ],
                    [0.012, 0.026, 0.022, 0.005],
                    "eee4ec",
                    density=3,
                    ribs=0.1,
                )
        if k == "Jean":
            for y, w, d in [
                (0.455, 0.103, 0.086),
                (0.418, 0.116, 0.094),
                (0.377, 0.128, 0.1),
            ]:
                self.loft(
                    [
                        (y, w, d),
                        (y + 0.009, w + 0.002, d + 0.001),
                        (y + 0.039, w - 0.008, d - 0.004),
                    ],
                    "aa9b96",
                    n=24,
                )
                self.loft(
                    [(y, w + 0.002, d + 0.002), (y + 0.005, w + 0.002, d + 0.002)],
                    "d1bda0",
                    n=24,
                )
            self.loft([(0.478, 0.102, 0.085), (0.507, 0.099, 0.083)], "64402e")
            self.oval([0.004, 0.491, 0.085], [0.022, 0.018, 0.006], GOLD)
            self.tube(
                [
                    [0.109, 0.485, 0.065],
                    [0.126, 0.422, 0.049],
                    [0.174, 0.219, 0.006],
                    [0.175, 0.21, 0.001],
                ],
                [0.022, 0.019, 0.014, 0.002],
                "55443b",
            )
            self.tube([[0.104, 0.497, 0.064], [0.083, 0.569, 0.075]], 0.012, "77502f")
            self.tube([[0.065, 0.48, 0.081], [0.147, 0.507, 0.053]], 0.008, GOLD)
            self.oval([0.084, 0.568, 0.074], [0.016, 0.017, 0.016], GOLD)
        if k == "Drake":
            for i in range(2):
                self.loft(
                    [
                        (0.466 + 0.012 * i, 0.097, 0.077),
                        (0.475 + 0.012 * i, 0.098, 0.078),
                    ],
                    "92552d",
                    fold=0.032,
                    n=32,
                )
            for s in (-1, 1):
                self.tube(
                    [
                        [0.004, 0.478, 0.076],
                        [0.012 * s, 0.444, 0.088],
                        [0.024 * s, 0.398, 0.087],
                    ],
                    [0.007, 0.005, 0.003],
                    "7c4524",
                    density=2,
                )
        if self.child:
            # Solid emerald on the chest, with a chain under the collar.
            y = 0.59 if k != "Rori" else 0.578
            for d in (-1, 1):
                self.tube(
                    [
                        [d * 0.048, 0.675, 0.031],
                        [d * 0.039, 0.636, 0.072],
                        [0, y, 0.085],
                    ],
                    0.0036,
                    GOLD,
                    n=7,
                    density=3,
                )
            self.oval([0, y, 0.081], [0.04, 0.022, 0.013], GOLD, n=10, m=6)
            self.oval([0, y, 0.089], [0.035, 0.017, 0.013], "357753", n=8, m=5)
            self.oval(
                [-0.012, y + 0.006, 0.101], [0.009, 0.004, 0.002], "a3e3a3", n=7, m=4
            )

    def legs(self):
        k = self.k
        if self.adept or k in ("Griffith", "Hulda"):
            return
        for d in (-1, 1):
            x = 0.071 * d if self.child else 0.122 * d
            hip = A([x * 0.74, 0.421, 0])
            knee = A([x * 0.9, 0.226, 0.006])
            ankle = A([x, 0.064, 0])
            j = self.joint("legL" if d < 0 else "legR", [hip, knee, ankle])
            shoe = {
                "Jean": "82655d",
                "Drake": "83502e",
                "Rori": "603b29",
                "Maldred": "542324",
                "Darma": "9d401c",
            }[k]
            cloth = {
                "Jean": "75435a",
                "Drake": "593729",
                "Rori": "c6a377",
                "Maldred": "332632",
                "Darma": self.skin,
            }[k]
            heights = [0.032, 0.097, 0.151, 0.198, 0.226, 0.256, 0.295, 0.375, 0.435]
            radii = [
                0.022,
                0.022,
                0.024 if k == "Jean" else 0.032,
                0.026 if k == "Jean" else 0.03,
                0.032,
                0.035,
                0.039,
                0.046,
                0.043,
            ]
            weights = np.zeros((len(heights), 9))
            weights[:, j] = sat((np.array(heights) - 0.191) / 0.068)
            weights[:, j + 1] = 1 - weights[:, j]
            self.loft(
                [
                    (y, r, r * 1.05, 0.006, x * (1 - 0.26 * y / 0.435))
                    for y, r in zip(heights, radii)
                ],
                cloth,
                weights,
                n=14,
                fold=0.016,
            )
            self.loft(
                [
                    (0.002, 0.041, 0.068, 0.024, x),
                    (0.012, 0.044, 0.073, 0.024, x),
                    (0.02, 0.042, 0.068, 0.024, x),
                ],
                "462e26",
                j + 1,
                n=16,
            )
            if k == "Darma":
                self.oval([x, 0.032, 0.025], [0.038, 0.022, 0.067], self.skin, j + 1)
                self.oval([x, 0.046, 0.036], [0.039, 0.018, 0.024], shoe, j + 1)
                continue
            top = {"Jean": 0.205, "Drake": 0.127, "Rori": 0.094, "Maldred": 0.119}[k]
            self.loft(
                [
                    (0.016, 0.041, 0.069, 0.025, x),
                    (0.036, 0.043, 0.069, 0.026, x),
                    (0.05, 0.039, 0.055, 0.017, x),
                    (0.067, 0.033, 0.035, 0, x),
                    (0.08, 0.034, 0.035, 0, x),
                    (top, 0.039, 0.041, 0, x * 0.94),
                ],
                shoe,
                j + 1,
                n=18,
            )
            for s in (
                [top - 0.015, top - 0.038] if k in ("Jean", "Drake") else [top - 0.009]
            ):
                self.loft(
                    [
                        (s, 0.04, 0.04, 0, x * 0.96),
                        (s + 0.012, 0.045, 0.045, 0, x * 0.96),
                        (s + 0.017, 0.041, 0.043, 0, x * 0.96),
                    ],
                    rgb(shoe) * 1.38,
                    j + 1,
                    n=18,
                )
            if k == "Maldred":
                self.tube(
                    [
                        [x, 0.036, 0.069],
                        [1.16 * x, 0.036, 0.103],
                        [x * 1.27, 0.071, 0.111],
                    ],
                    [0.023, 0.015, 0.002],
                    shoe,
                    j + 1,
                    density=3,
                )

    def arms(self):
        for direction in (-1, 1):
            self.arm(direction)

    def arm(self, d):
        k = self.k
        side = "armL" if d < 0 else "armR"
        # Rest poses leave room for the elbow to swing past the ribcage.
        x, e, h, z, ez, hy = {
            "Drake": (0.097, 0.146, 0.144, 0.058, 0.007, 0.315),
            "Rori": (0.095, 0.171, 0.144, 0.096, 0.0, 0.404),
            "Jean": (0.105, 0.158, 0.173, 0.111, 0.022, 0.361),
            "Darma": (0.087, 0.132, 0.137, 0.056, 0.015, 0.322),
            "Hulda": (0.085, 0.144, 0.19, 0.069, 0.019, 0.401),
            "Griffith": (0.107, 0.169, 0.192, 0.136, 0.036, 0.341),
            "Maldred": (0.12, 0.205, 0.304, 0.157, 0.045, 0.431),
        }.get(k, (0.123, 0.212, 0.254, 0.15, 0.062, 0.404))
        if k == "Drake" and d < 0:
            h, hy, z = 0.116, 0.43, 0.135
        if k == "Jean" and d < 0:
            h, hy, z = 0.116, 0.478, 0.131
        sy = 0.633 if self.child else (0.713 if k == "Hulda" else 0.613)
        top = A([x * d, sy, 0.0])
        elbow = A([e * d, sy - (0.149 if self.child else 0.139), ez])
        hand = A([h * d, hy, z])
        rest = [top, elbow, hand]
        j = self.joint(side, rest) if k != "Maldred" else 0
        end = j + 1 if j else 0

        def path(q):
            t = np.array(q)[:, None]
            return (
                top
                + np.minimum(t, 1) * (elbow - top)
                + np.maximum(t - 1, 0) * (hand - elbow)
            )

        def sleeve(levels, r, c, bands=0):
            weights = np.zeros((len(levels), 9))
            lower = sat((A(levels) - 0.76) / 0.47) if j else 0
            weights[:, j] = 1 - lower
            if j:
                weights[:, end] = lower
            p = path(levels)
            if len(p) > 4:
                p[1:-1] = p[1:-1] * 0.62 + 0.19 * (p[:-2] + p[2:])
            self.tube(p, r, c, weights, n=18, ribs=bands)

        # Round the shoulder in the same sweep as the sleeve, so that
        # there is no separate ball with a visible seam during a reach.
        if k == "Rori":
            sleeve(
                [-0.25, -0.19, -0.08, 0.06, 0.23],
                [0.01, 0.03, 0.044, 0.046, 0.042],
                self.fabric,
            )
        sleeve(
            [0, 0.45, 0.75, 0.9, 1, 1.15, 1.55, 1.9, 2],
            [0.029, 0.028, 0.023, 0.022, 0.022, 0.026, 0.022, 0.016, 0.015],
            self.skin,
        )
        if k == "Rori":
            sleeve(
                [-0.08, 0.15, 0.41, 0.69, 0.86, 1, 1.18, 1.39, 1.54, 1.65, 1.71],
                [
                    0.029,
                    0.047,
                    0.051,
                    0.053,
                    0.047,
                    0.045,
                    0.05,
                    0.043,
                    0.049,
                    0.037,
                    0.024,
                ],
                "eddbc0",
                0.063,
            )
            sleeve([1.66, 1.81], 0.027, "bd8741")
        elif k == "Darma":
            sleeve(
                [-0.24, -0.18, -0.09, 0.08, 0.33, 0.66, 0.9, 1, 1.08],
                [0.01, 0.028, 0.036, 0.04, 0.039, 0.041, 0.041, 0.046, 0.037],
                self.fabric,
                0.035,
            )
            sleeve([0.94, 1.04, 1.12], [0.043, 0.049, 0.042], "d6b285")
        elif k == "Jean":
            sleeve(
                [-0.09, 0.12, 0.32, 0.63, 0.93, 1.08],
                [0.022, 0.038, 0.035, 0.033, 0.036, 0.036],
                "d89526",
            )
            sleeve([0.92, 1.04], 0.038, "b46c21")
            sleeve(
                [-0.29, -0.16, 0.05, 0.18, 0.3],
                [0.014, 0.044, 0.057, 0.062, 0.060],
                "aba4a6",
            )
            sleeve([0.27, 0.335], 0.063, "816547")
            sleeve([0.316, 0.35], 0.063, "ddba81")
            for q in [1.46, 1.69]:
                sleeve([q, q + 0.07], 0.024, "775234")
        elif k == "Drake":
            sleeve(
                [
                    -0.25,
                    -0.19,
                    -0.1,
                    0.06,
                    0.23,
                    0.52,
                    0.74,
                    0.93,
                    1,
                    1.16,
                    1.32,
                    1.65,
                    1.79,
                ],
                [
                    0.012,
                    0.029,
                    0.038,
                    0.042,
                    0.041,
                    0.038,
                    0.038,
                    0.036,
                    0.04,
                    0.038,
                    0.04,
                    0.045,
                    0.044,
                ],
                self.fabric,
                0.034,
            )
            sleeve([1.72, 1.81], 0.048, "a46127")
        else:
            sleeve(
                [
                    -0.33,
                    -0.27,
                    -0.18,
                    -0.06,
                    0.05,
                    0.26,
                    0.55,
                    0.74,
                    0.9,
                    1,
                    1.2,
                    1.56,
                    1.72,
                ],
                [
                    0.013,
                    0.033,
                    0.046,
                    0.052,
                    0.053,
                    0.051,
                    0.057,
                    0.054,
                    0.056,
                    0.056,
                    0.061,
                    0.069,
                    0.078,
                ],
                self.fabric,
                0.044,
            )
            col = (
                "e1d6e2" if k == "Hulda" else ("56312a" if k == "Maldred" else "a77d4f")
            )
            sleeve([1.625, 1.755, 1.79], [0.079, 0.085, 0.081], col, 0.026)
            sleeve([1.515, 1.56], 0.074, col)
            # Inset the dark lining inside the contrasting hem.
            sleeve([1.79, 1.798], [0.07, 0.068], rgb(self.fabric) * 0.65)
            sleeve([1.78, 1.908], [0.031, 0.024], self.fabric)
        axis = norm(hand - elbow)
        across = norm(np.cross(axis, [1.0, 0, 0]))
        thumb = norm(np.cross(across, axis)) * d
        self.oval(hand, [0.024, 0.029, 0.025], self.skin, end)
        for i in range(4):
            base = hand + (i - 1.5) * 0.01 * across
            tip = base + axis * (0.045 - 0.004 * abs(i - 1.5))
            if k == "Jean" and d > 0 and i == 0:
                tip += axis * 0.032
            self.tube(
                [base, base + axis * 0.024, tip, tip - thumb * 0.005],
                [0.008, 0.007, 0.005, 0.003],
                self.skin,
                end,
                n=7,
            )
        self.tube(
            [
                hand - axis * 0.012,
                hand - thumb * 0.022,
                hand - thumb * 0.021 + axis * 0.023,
            ],
            [0.011, 0.009, 0.005],
            self.skin,
            end,
            n=8,
        )


def make_human(k):
    person = Figure(k)
    person.head()
    person.look_up()
    person.body()
    person.arms()
    person.legs()
    return person.finish()
