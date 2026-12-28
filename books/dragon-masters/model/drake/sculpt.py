"""Drake turnaround study for Blender 4.5. Coordinates follow Drake.png front view.
Run with Blender's Python (bpy), also works in background mode with Blender.
"""

import os
from math import cos, pi, sin
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).resolve().parent
SOURCE = (
    Path(os.getenv("DRAGON_CAST_DIR", Path.home() / "Documents/漫剧资产/驯龙大师/角色"))
    / "Drake.png"
)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
sheet = bpy.data.images.load(str(SOURCE))
sheet.pack()
assert tuple(sheet.size) == (1672, 941)
rng = np.random.default_rng(712)
A = np.array


def norm(x):
    return x / np.maximum(1e-8, np.linalg.norm(x, axis=-1, keepdims=True))


def smooth(rows, m):
    rows = np.array(rows, float)
    q = np.linspace(0, len(rows) - 1, (len(rows) - 1) * m + 1)
    i = q.astype(int)
    t = (q - i)[:, None]
    a, b, c, d = rows[np.clip(i[:, None] + [-1, 0, 1, 2], 0, len(rows) - 1)].transpose(
        1, 0, 2
    )
    return b + 0.5 * t * (
        (c - a) + t * ((2 * a - 5 * b + 4 * c - d) + t * (-a + 3 * b - 3 * c + d))
    )


def world(p):
    x, y, z = np.asarray(p).T
    return np.stack([x, -z, 628 - y], -1) / 516


def material(name, color=None, rough=0.72, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    if color is None:
        im = tree.nodes.new("ShaderNodeTexImage")
        im.image = sheet
        im.location = (-420, 330)
        tree.links.new(im.outputs[0], shader.inputs[0])
    else:
        shader.inputs[0].default_value = (
            *[(c / 255) ** 2.2 for c in bytes.fromhex(color)],
            1,
        )
    return mat


art = material("Original character sheet")
hair = material("Chestnut | strand study", rough=0.55)
gold = material("Antique brass", "ce9142", 0.39, 0.36)
seam = material("Linen piping", "c17b27")
sole = material("Sole leather", "613615")
tie = material("Russet leather", "7d4518")
dark = material("Stitch holes", "432517")
root = bpy.data.objects.new("Drake | turnaround", None)
scene.collection.objects.link(root)


def group(title):
    global part
    part = bpy.data.objects.new(title, None)
    scene.collection.objects.link(part)
    part.parent = root


# Retain separate, named components for editing in Blender. Each transverse
# section has shared normals and per-corner UVs, including both sides of seams.
def mesh(title, p, tex, mat=art, closed=True):
    r, n, _ = p.shape
    i = np.arange(r * n).reshape(r, n)
    j = np.roll(i, -1, axis=1)
    f = np.stack([i[:-1], j[:-1], j[1:], i[1:]], 2).reshape(-1, 4)
    xyz = world(p.reshape(-1, 3))
    if part.name.startswith("08"):
        # Ease the toes outward and round the instep.
        xyz[:, 0] *= 1 + np.clip((0.075 - xyz[:, 2]) / 0.075, 0, 1) * 0.096
        xyz[:, 1] *= 1 + np.clip((0.075 - xyz[:, 2]) / 0.075, 0, 1) * 0.14
    a, b, c = xyz[f[:, :3]].transpose(1, 0, 2)
    if np.sum((a - xyz.mean(axis=0)) * np.cross(b - a, c - a)) < 0:
        f = f[:, ::-1]
    faces = f.tolist()
    if closed:
        cap = i[0] if f[0, 0] == 0 else i[0, ::-1]
        faces.extend([cap[::-1].tolist(), (cap + (r - 1) * n).tolist()])
    geo = bpy.data.meshes.new(title)
    geo.from_pydata(xyz.tolist(), [], faces)
    geo.materials.append(mat)
    if mat in (art, hair):
        idx = np.empty(len(geo.loops), np.int32)
        geo.loops.foreach_get("vertex_index", idx)
        if callable(tex):
            front = np.broadcast_to(
                np.cos((np.arange(n) + 0.5) * 2 * pi / n) >= 0, (r - 1, n)
            ).ravel()
            mask = np.r_[front.repeat(4), np.ones(len(idx) - 4 * len(f), bool)]
            coords = p.reshape(-1, 3)[idx]
            u, v = tex(*coords.T, mask)
            if title in (
                "Bell sleeve",
                "Gathered tunic",
                "Raised split collar",
                "Trouser leg",
            ):
                # Separate side panels pick up folds that the front camera cannot see.
                side = np.tile(
                    abs(np.sin((np.arange(n) + 0.5) * 2 * pi / n)) > 0.84, r - 1
                )
                side = np.r_[side.repeat(4), np.zeros(len(idx) - 4 * len(f), bool)]
                _x, y, z = coords.T
                if title == "Bell sleeve":
                    su = 815 - (z - 5) * 0.84
                    sv = np.clip(y, 287, 409)
                elif title == "Trouser leg":
                    su = 819 - z * 0.72
                    sv = np.clip(y, 480, 565)
                elif title == "Raised split collar":
                    su = 244 - z * 0.44
                    sv = 322 + y * 0.34
                else:
                    high = y.reshape(-1, 4).mean(1).repeat(4) > 399
                    su = np.where(high, 254 - z * 0.31, 790 - z * 0.17)
                    sv = np.where(high, 415 + (y - 400) * 0.85, np.clip(y, 285, 398))
                u, v = np.where(side, su, u), np.where(side, sv, v)
            uv = np.stack(np.broadcast_arrays(u, v), 1)
        else:
            uv = np.broadcast_to(tex, (r, n, 2)).reshape(-1, 2)[idx]
        layer = geo.uv_layers.new(name="Turnaround")
        layer.data.foreach_set("uv", (uv / [1672, -941] + [0, 1]).astype("f").ravel())
    geo.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    geo.update()
    obj = bpy.data.objects.new(title, geo)
    scene.collection.objects.link(obj)
    obj.parent = part


def lathe(title, rows, tex, mat=art, n=40, m=3, detail=None):
    # y, half-width, depth radius, forward offset, lateral offset
    y, w, r, z, x = smooth([list(t) + [0] * (5 - len(t)) for t in rows], m).T[
        :, :, None
    ]
    a = 2 * pi * np.arange(n)[None, :] / n
    xx = x + np.sin(a) * w
    zz = z + np.cos(a) * r
    yy = y + 0 * xx
    if detail:
        xx, yy, zz = detail(xx, yy, zz, a)
    shape = np.stack([xx, yy, zz], -1)
    if title == "Raised split collar":
        # Fold the cloth back inside the neck opening.
        inner = shape[::-1].copy()
        inner[:, :, [0, 2]] *= 0.92
        inner[:, :, 1] += 0.5
        shape = np.concatenate([shape, inner, shape[:1]])
        mesh(title, shape, tex, mat, closed=False)
    else:
        mesh(title, shape, tex, mat)


def tube(title, rows, r, tex, mat=art, n=10, m=3, orient=None, ratio=1, rib=0):
    points = smooth(rows, m)
    t = np.linspace(0, 1, len(points))[:, None]
    radius = np.interp(t, np.linspace(0, 1, np.size(r)), np.atleast_1d(r))
    axis = norm(np.gradient(points, axis=0))
    v = A(orient, float) if orient is not None else np.eye(3)[np.argmin(abs(axis[0]))]
    normals = []
    for direction in axis:
        v = norm(v - np.dot(v, direction) * direction)
        normals.append(v)
    h = A(normals)
    w = np.cross(axis, h)
    a = 2 * pi * np.arange(n)[None, :] / n
    wid = np.sin(a)
    thickness = np.cos(a) * ratio * (1 + rib * np.sin(5 * a + 0.3 * t))
    p = points[:, None, :] + radius[:, :, None] * (
        wid[:, :, None] * w[:, None, :] + thickness[:, :, None] * h[:, None, :]
    )
    if mat == hair:
        s = rng.uniform(0, 23)
        tex = np.stack([1578 + s + 14 * wid + 3 * t, 775 + 81 * t + 0 * wid], 2)
    mesh(title, p, tex, mat)


def sphere(name, c, r, tex, mat=art, n=24):
    x, y, z = c
    u, v, w = r
    lathe(
        name,
        [
            (y + v * sin(t), u * cos(t), w * cos(t), z, x)
            for t in np.linspace(-1.52, 1.52, 15)
        ],
        tex,
        mat,
        n=n,
        m=1,
    )


group("01 • Portrait")


def cheeks(x, y, z, a):
    def bump(s, t, h, v):
        return np.exp(-(((x - s) / h) ** 2) - ((y - t) / v) ** 2)

    f = (
        8.65 * bump(0, 219, 6.95, 5.25)
        + 4.4 * bump(0, 212, 5, 10)
        + 1.4 * bump(0, 234, 13, 2.8)
    )
    for d in (-1, 1):
        f += (
            2.2 * bump(d * 25, 220, 12, 9)
            - 2.3 * bump(d * 19, 204, 14, 9)
            + 3.5 * bump(d * 19, 205, 8.3, 6.9)
            + 1.8 * bump(d * 19, 192, 13, 4)
        )
        # Eyelid follows the portrait, with a recessed crease above the rim.
        radius = np.hypot((x - d * 19.45) / 10.1, (y - 205) / 9.05)
        f += (
            2.35 * np.sqrt(np.clip(1 - radius**2, 0, 1))
            + 0.64 * np.exp(-(((radius - 1.01) / 0.102) ** 2))
            - 0.5 * np.exp(-(((radius - 1.19) / 0.17) ** 2))
        )
        f -= 0.84 * bump(d * 4.6, 221.3, 1.4, 1.05)
        f -= 0.77 * bump(d * 16, 228, 2, 2.7)
    lip = y - 231 + 0.014 * x * x
    f += (
        0.64 * np.exp(-(((lip - 1.5) / 1.3) ** 2)) - 0.62 * np.exp(-((lip / 0.78) ** 2))
    ) * np.exp(-((x / 15) ** 6))
    return x, y, z + f * np.clip(np.cos(a) * 4, 0, 1)


def portrait(x, y, z, front):
    xx = x * np.interp(y, [146, 205, 225, 243, 251], [1.1, 1.234, 1.21, 1.16, 0.95])
    xx = np.clip(xx, -47.5, 47.5)
    v = 164.5 + 1.248 * (y - 205) - 0.081 * x
    # Continue cheek color far enough around the jaw to hide the seam at the nape.
    side = np.clip(
        (np.interp(y, [146, 205, 220, 232, 251], [26, 27, 25, 33, 44]) - z) / 19, 0, 1
    )
    return 229.4 + xx * (1 - 0.24 * side), np.minimum(217, v) * (1 - side) + 188 * side


lathe(
    "Face | brow, cheek, nose, chin",
    [
        (136, 9, 9, 5),
        (147, 29, 34, 6),
        (167, 40, 48, 7),
        (184, 43, 50, 10),
        (202, 42, 46, 11),
        (216, 41, 44, 13),
        (224, 39.8, 40, 18),
        (232, 36, 33, 25.5),
        (239, 29, 25, 32),
        (245, 20, 16, 40),
        (249, 11, 8, 44),
        (251, 2.5, 2, 45),
    ],
    portrait,
    n=144,
    m=9,
    detail=cheeks,
)
lathe(
    "Neck",
    [
        (212, 19, 19, 13),
        (239, 15, 18, 14),
        (255, 14.2, 16, 11),
        (287, 19, 21, 9),
        (294, 14, 12, 9),
    ],
    lambda x, y, z, f: (587 + np.clip(x, -10, 10), np.clip(y, 251, 272)),
)
for d in (-1, 1):

    def ear(x, y, z, f, d=d):
        return 228 + d * (55 + 1.06 * (abs(x) - 45)), 173 + 0.94 * (y - 214) - d * 4

    sphere("Ear", [44 * d, 214, 0], [10.7, 13.9, 8.6], ear)
    sphere(
        "Ear recess",
        [d * 52, 213, 1],
        [2, 6, 4.8],
        lambda x, y, z, f: (164 + z * 0.53, 176 + (y - 213) * 0.64),
    )
    tube(
        "Ear rim",
        [
            [40 * d, 205, 6],
            [46 * d, 201, 6],
            [52 * d, 204, 5],
            [53 * d, 213, 5],
            [48 * d, 222, 5],
        ],
        [1, 1.6, 1.8, 1.4, 0.3],
        ear,
    )
# Layer the locks in the same direction as the whorl above the left brow.
group("02 • Hair | crown and fringe")


def scalp(x, y, z, a):
    rim = np.clip((190 - y) / 48, 0, 1)
    behind = np.clip((0.77 - np.cos(a)) * 0.69, 0, 1)
    # The back narrows towards the neck.
    taper = 1 - 0.5 * behind * (1 - rim) ** 2
    return x * taper, y + behind * (1 - rim) * 36, z * taper - 4 * (1 - rim)


lathe(
    "Crown",
    [
        (125, 3, 3, 0),
        (131, 23, 21, 0),
        (143, 41, 42, 0),
        (159, 46, 45, 0),
        (177, 44, 46, 0),
        (187, 40, 40, -1),
        (191, 29, 34, -3),
    ],
    (1575, 793),
    hair,
    n=60,
    m=4,
    detail=scalp,
)


def lock(pts, w, normal=(0, -0.25, 1), flat=0.55):
    tube(
        "Swept lock",
        pts,
        [w * 0.26, w * 0.8, w, w * 0.81, w * 0.46, 0.32],
        None,
        hair,
        n=16,
        m=4,
        orient=normal,
        ratio=flat,
        rib=0.125,
    )


locks = [
    ([(-26, 143, 37), (-22, 155, 53), (-9, 172, 64), (11, 190, 62)], 9),
    ([(-27, 142, 39), (-13, 153, 56), (17, 165, 60), (33, 186, 46)], 8.5),
    ([(-24, 146, 42), (-7, 154, 57), (15, 152, 56), (36, 163, 47), (47, 184, 35)], 8),
    ([(-25, 144, 41), (-14, 152, 59), (2, 155, 62), (19, 150, 59)], 7),
    ([(-27, 144, 40), (-8, 140, 55), (17, 143, 52), (34, 152, 49), (48, 171, 29)], 8.5),
    ([(-25, 145, 45), (-9, 135, 53), (16, 136, 51), (41, 141, 33), (56, 138, 18)], 8),
    ([(-27, 145, 42), (-15, 135, 48), (7, 127, 39), (35, 124, 6)], 8.8),
    ([(-29, 144, 38), (-22, 130, 40), (-11, 119, 28), (-2, 112, 12)], 5.5),
    ([(-27, 144, 42), (-36, 136, 36), (-36, 121, 24)], 3.6),
    (
        [
            (-27, 144, 45),
            (-39, 150, 50),
            (-44, 170, 40),
            (-47, 187, 26),
            (-55, 194, 12),
        ],
        7.6,
    ),
    ([(-26, 144, 47), (-33, 158, 56), (-37, 182, 45), (-40, 193, 40)], 5.3),
    ([(-26, 144, 43), (-43, 144, 40), (-54, 151, 34), (-64, 165, 19)], 6.2),
    ([(-25, 144, 42), (-41, 139, 37), (-52, 140, 31), (-60, 146, 27)], 4),
    ([(-22, 145, 39), (-2, 137, 48), (20, 126, 33), (31, 121, 20)], 4.7),
]
for curve, w in locks:
    lock(curve, w)
for d in (-1, 1):
    for i in range(5):
        y = 133 + i * 8 + 2 * sin(i * 3.8 + d)
        lock(
            [
                (d * (11 + i * 3), y, 37),
                (d * 40, y + 8, 38),
                (d * 51, y + 19, 25),
                (d * (57 + 3 * sin(i)), y + 23 + 5 * sin(i), 10),
                (d * (60 + 6 * cos(i)), y + 23 + 8 * sin(i * 2 + 1), 6 - 4 * i),
            ],
            7.3,
            (d, 0, 1),
        )
    lock(
        [(d * 42, 164, 36), (d * 46, 185, 24), (d * 44, 198, 17), (d * 42, 213, 14)],
        6.1,
        (d, 0, 0.2),
    )
# Overlapping shingled locks continue past the ears to the nape.
for layer in range(3):
    for a in np.linspace(1.16, 2 * pi - 1.16, 19):
        a += rng.uniform(-0.08, 0.08) + 0.065 * layer
        base = 121 + layer * 29 + rng.uniform(-4, 4)
        end = base + 51 + rng.uniform(-7, 9) + layer * 5
        if layer == 2:
            end = 223 + 21 * max(0, -cos(a)) + rng.uniform(-5, 6)
        radii = [[11, 36, 53, 58, 68], [41, 54, 58, 55, 59], [47, 54, 50, 41, 34]][
            layer
        ]
        path = []
        for i, r in enumerate(radii):
            ang = a + (i - 2) * 0.085 * (-1 if layer == 1 else 1)
            path.append(
                [
                    r * sin(ang),
                    base + (end - base) * [0, 0.24, 0.56, 0.83, 1][i],
                    r * cos(ang) - 5,
                ]
            )
        lock(path, rng.uniform(6.5, 11.5), (sin(a), -0.22, cos(a)), 0.66)

for i in range(11):
    a = 1.54 + i * 0.312
    lock(
        [
            [r * sin(a + t), y, r * cos(a + t) - 6]
            for r, t, y in [
                (50, -0.12, 186),
                (47, 0, 205),
                (41, 0.03, 220),
                (34, 0.15, 230),
                (29, 0.28, 234 + 8 * max(0, -cos(a))),
            ]
        ],
        8.2,
        (sin(a), 0, cos(a)),
    )
for j in range(6):
    lock(
        [
            (-28, 144, 40 - j * 2),
            (-13, 127 + j * 0.8, 36 - j * 5),
            (13, 122 + j * 1.2, 22 - j * 6),
            (38, 134 + j * 2, 3 - j * 6),
        ],
        7.5,
        (0, -1, 0.25),
    )

for i in range(7):
    lock(
        [
            (-31, 142, 37),
            (0, 125, 24 - i * 3),
            (29, 127 + 1.7 * i, 14 - i * 4),
            (50, 147 + 2 * i, -5 - i * 3),
            (53, 153 + 3 * i, -28 - i * 2),
        ],
        7.2,
        (0.5, -1, 0.4),
    )
for d in (-1, 1):
    lock(
        [(d * 44, 156, 24), (d * 54, 172, 14), (d * 55, 188, 9), (d * 66, 185, 8)],
        5.6,
        (d, 0, 1),
    )
    lock(
        [(d * 47, 162, 27), (d * 55, 183, 18), (d * 59, 193, 9), (d * 64, 194, 7)],
        3.3,
        (d, 0, 1),
    )
for d in (-1, 1):
    for i in range(5):
        lock(
            [
                (d * 38, 179, 21),
                (d * 44, 191, 17),
                (d * 44, 200, 14),
                (d * 41, 209 + i * 0.7, 14),
            ],
            3,
            (d, 0, 0.4),
        )
    for i in range(5):
        lock(
            [
                (d * 39, 202, -8),
                (d * 34, 219, -9),
                (d * 29, 230, -6),
                (d * (32 + i * 2), 236 - i * 1.5, -4),
            ],
            4.4,
            (d, 0, 0.55),
        )
group("03 • Linen | collar, tunic and sleeves")


def tunic(x, y, z, front):
    width = np.interp(
        y,
        [252, 262, 266, 278, 300, 360, 380, 398, 444, 464, 475],
        [14, 20, 21, 34, 38, 41, 39, 44, 53, 57, 57],
    )
    u = np.clip(x, -width, width)
    v = np.clip(y, 258, 466 - abs(x) * 0.095)
    return np.where(front, 587 + u, 1046 - u), np.where(front, v, v - 2)


def drape(x, y, z, a):
    folds = (
        1.27 * np.cos(13 * a + 0.013 * y)
        + 0.91 * np.cos(19 * a - y * 0.021)
        + 0.66 * np.cos(29 * a + 0.007 * y)
    )
    strength = (
        0.28
        + 0.44 * np.exp(-(((y - 379) / 21) ** 2))
        + 0.6 * np.clip((y - 396) / 72, 0, 1)
    )
    bias = 1 + 0.011 * np.sin(y * 0.14 + 3 * a) + 0.019 * folds * strength
    slit = np.exp(-((a / 0.044) ** 2)) + np.exp(-(((a - 2 * pi) / 0.044) ** 2))
    hem = np.clip((y - 446) / 25, 0, 1) ** 2
    return (
        x * bias,
        y
        + (1.4 * np.cos(11 * a) + 0.8 * np.sin(7 * a) - 15 * slit - 4 * np.sin(a) ** 2)
        * hem,
        z * bias,
    )


lathe(
    "Gathered tunic",
    [
        (255, 14, 17, 8),
        (262, 20, 21, 7),
        (269, 34, 25, 6),
        (278, 47, 27, 5),
        (292, 48, 29, 4),
        (310, 44, 32, 3),
        (338, 44, 34, 2),
        (360, 44, 35, 2),
        (369, 45, 36, 2),
        (377, 42, 33, 2),
        (384, 40, 31, 2),
        (392, 43, 34, 2),
        (402, 47, 36, 2),
        (425, 53, 42, 1),
        (448, 58, 47),
        (469, 62, 51),
        (471, 61, 50),
    ],
    tunic,
    n=96,
    detail=drape,
)


def collar(x, y, z, a):
    notch = np.maximum(0, np.cos(a)) ** 4
    return x, y + notch * (283 - y) * 0.96, z + notch * 5


lathe(
    "Raised split collar",
    [(249, 23, 22, 7), (251, 23, 22, 7), (266, 20, 22, 8), (272, 25, 24, 7)],
    lambda x, y, z, f: (np.where(f, 587 + x, 1046 - x * 0.83), np.maximum(257, y)),
    detail=collar,
    n=64,
)
for d in [-1, 1]:
    tube(
        "Neck binding",
        [(d * 21, 255, 13), (d * 18, 264, 23), (d * 13, 276, 30), (d * 5, 291, 33)],
        [0.85, 1.15, 1, 0.6],
        None,
        seam,
        n=7,
    )
    tube(
        "Collar piping",
        [
            (0, 250, -14),
            (d * 17, 250, -8),
            (d * 22, 250, 7),
            (d * 20, 253, 18),
            (d * 16, 260, 23),
            (d * 11, 267, 29),
            (d * 5, 279, 33),
        ],
        1.15,
        None,
        seam,
        n=7,
    )
    tube(
        "Pendant chain",
        [(d * 17, 264, 25), (d * 14, 278, 31), (d * 9, 292, 34), (0, 314, 37)],
        0.81,
        None,
        gold,
        n=7,
    )
    for i in range(3):
        y = 279 + 8 * i
        tube(
            "Placket lacing",
            [(d * (9 - i * 2), y, 33), (-d * (8 - i * 2), y + 7, 34)],
            0.68,
            None,
            tie,
            n=6,
        )

    def sleeve(x, y, z, a, d=d):
        amt = 0.65 + 0.82 * np.exp(-(((y - 359) / 23) ** 2))
        fold = amt * (
            0.78 * np.cos((y + x * 0.57) * 0.418)
            + 0.38 * np.sin(7 * a + y * 0.13)
            + 0.57 * np.cos(5 * a - y * 0.08)
        )
        return x + fold * np.sin(a), y + np.sin(a) * 2 * d, z + fold * np.cos(a)

    path = [
        (271, 4, 7, 2, 36),
        (276, 11, 15, 2, 40),
        (286, 15, 19, 2, 42),
        (302, 15, 19, 1, 44),
        (324, 14, 18, 1, 49),
        (341, 14, 16, 2, 53),
        (352, 15, 17, 3, 55),
        (358, 14, 16, 4, 56),
        (365, 16, 18, 5, 58),
        (374, 15, 17, 5, 60),
        (389, 16, 18, 6, 64),
        (402, 17, 19, 6, 67),
        (411, 18, 20, 6, 69),
        (414, 18, 19, 6, 69),
    ]

    def armtex(x, y, z, f, d=d):
        radius = np.interp(
            y, [271, 282, 311, 347, 366, 397, 412], [2, 8, 11, 11, 12, 14, 15]
        )
        mid = np.interp(
            y, [271, 286, 310, 345, 369, 393, 412], [37, 42, 45, 54, 59, 65, 70]
        )
        u = mid + np.clip(abs(x) - mid, -radius, radius)
        return np.where(f, 587 + d * u, 1046 - d * u), np.clip(y, 281, 409)

    lathe(
        "Bell sleeve",
        [(y, w, r, z, d * x) for y, w, r, z, x in path],
        armtex,
        n=40,
        detail=sleeve,
    )
    t = 411
    lathe(
        "Turned hem",
        [
            (t - 1, 17.8, 19.6, 6, d * (66 + (t - 399) / 4)),
            (t, 18.35, 20.2, 6, d * (66 + (t - 399) / 4)),
            (t + 1, 18, 19.8, 6, d * (66 + (t - 399) / 4)),
        ],
        (328, 390),
        n=32,
        detail=sleeve,
    )
    lathe(
        "Cuff interior",
        [(413, 17.8, 19.5, 6, 69 * d), (414, 17.4, 19, 6, 69 * d)],
        None,
        tie,
        n=32,
        detail=sleeve,
    )
group("04 • Hands")
for d in [-1, 1]:

    def handuv(x, y, z, f, d=d):
        return 306 + np.clip((d * x - 69) * 0.8, -8, 8), np.clip(
            430 + (y - 419) * 0.67, 426, 450
        )

    lathe(
        "Palm",
        [
            (405, 9, 10, 6, 68 * d),
            (416, 10, 10, 6, 69 * d),
            (427, 11.8, 10.8, 7, 70 * d),
            (437, 12.2, 10, 8, 71 * d),
            (444, 9, 7, 9, 71 * d),
        ],
        handuv,
        n=24,
    )
    for i in range(4):
        x = d * (63.8 + i * 5.2)
        t = 453 - abs(1 - i) * 2.2
        tube(
            "Curled finger",
            [
                (x, 434, 14),
                (x + d, 443, 15),
                (x - d, t, 11),
                (x - 2 * d, t + 1, 5),
                (x - 2 * d, t - 3, 1),
            ],
            [3.5, 3.4, 3, 2.5, 0.9],
            handuv,
            n=10,
        )
    tube(
        "Thumb",
        [(64 * d, 422, 8), (61 * d, 429, 11), (59 * d, 437, 15), (60 * d, 442, 15)],
        [5, 4.8, 4, 1.4],
        handuv,
    )
group("05 • Belt | three twisted cords")
for j in range(3):
    a = np.linspace(0, 2 * pi, 152)
    q = 19 * a + 2 * pi * j / 3
    r = 2.64 * np.cos(q)
    pts = np.stack(
        [
            (43.7 + r) * np.sin(a),
            384.3 + 2.55 * np.sin(q) + 1.8 * np.cos(a),
            2 + (34.6 + r) * np.cos(a),
        ],
        -1,
    )
    tube("Rope ply", pts, 2.0, (1394 + j * 7, 826 + j * 4), n=7, m=1)
for d in [-1, 1]:
    tube(
        "Loop of knot",
        [
            (0, 386, 39),
            (7 * d, 383, 41),
            (11 * d, 387, 43),
            (5 * d, 393, 42),
            (0, 390, 42),
        ],
        3.45,
        (1390, 819),
    )
    for j in range(2):
        t = np.linspace(0, 1, 33)
        x = d * (1.5 + 11 * t + 1.15 * np.cos(t * 18 + j * pi))
        y = 389 + t * (28 if d < 0 else 37)
        z = 41 + 6 * t + 1.2 * np.sin(t * 18 + j * pi)
        tube("Belt ends", np.stack([x, y, z], -1), 1.85, (1395 + j * 10, 825), m=1, n=7)
    sphere("Stop knot", [d * 13, y[-1], z[-1]], [4, 4, 4], (1394, 826))
    for i in range(-2, 3):
        tube(
            "Fringe",
            [
                (13 * d, y[-1] + 1, z[-1]),
                (13 * d + i, y[-1] + 5, z[-1] + 1),
                (13 * d + i * 1.8, y[-1] + 9, z[-1] + 2),
            ],
            [1.2, 1, 0.55],
            (1395 + 2 * i, 827),
            n=6,
        )
group("06 • Dragon Stone")
tube(
    "Bail",
    [(4 * cos(a), 313 + 4 * sin(a), 39) for a in np.linspace(0, 2 * pi, 18)],
    1.18,
    None,
    gold,
    n=8,
    m=1,
)
lathe(
    "Cut green crystal",
    [
        (315, 13, 5, 38),
        (318, 18, 8, 38),
        (322, 22, 10, 38),
        (324, 22, 10, 38),
        (330, 14, 5, 38),
        (331, 10, 4, 38),
    ],
    lambda x, y, z, f: (1303 + 2.17 * x, 404 + 2.48 * (y - 323)),
    n=8,
    m=1,
)

group("07 • Trousers and ankle wraps")
for d in (-1, 1):

    def creases(x, y, z, a, d=d):
        f = (
            np.cos(a * 6 + y * 0.09) * 0.62
            + 0.52 * np.sin(9 * a + 0.17 * y)
            + 0.42 * np.sin(3 * a + 1.2)
        ) * np.clip((y - 445) / 60, 0, 1)
        ripple = np.clip((y - 517) * 0.04, 0, 1)
        return (
            x + np.sin(a) * f,
            y + ripple * (3.1 * np.sin(a + d * 0.8) + 2.3 * np.cos(a * 2 + y * 0.16)),
            z + f * np.cos(a),
        )

    def pants(x, y, z, f, d=d):
        mid = np.interp(y, [450, 490, 538, 563, 587], [30, 32, 36, 39, 40])
        u = mid + np.clip(abs(x) - mid, -15, 15)
        return np.where(f, 587 + d * u, 1046 - d * u), np.clip(y, 476, 563)

    lathe(
        "Trouser leg",
        [
            (y, w, r, z, d * x)
            for y, w, r, z, x in [
                (425, 21, 22, 0, 24),
                (445, 25, 25, 1, 26),
                (472, 23, 24, 2, 30),
                (490, 22, 22, 3, 32),
                (504, 21, 21, 3, 33),
                (514, 21, 21, 4, 34),
                (520, 20, 20, 3, 35),
                (527, 19.5, 19, 2, 36),
                (535, 20, 20, 1, 36),
                (541, 19.6, 19, 1, 37),
                (548, 23, 21, 1, 37),
                (553, 21, 20, 0, 38),
                (557, 18, 19, 0, 38),
                (562, 21, 20, 0, 39),
                (567, 19, 18, 0, 39),
                (570, 17, 16, 0, 39),
                (580, 14, 15, 0, 39),
            ]
        ],
        pants,
        n=40,
        detail=creases,
    )
    for i in range(3):
        h = 568 + 6 * i
        lathe(
            "Linen ankle wrap",
            [
                (h - 3, 17, 16, 0, 39 * d),
                (h, 19, 19, 0, 39 * d),
                (h + 4, 19.1, 19, 0, 39 * d),
                (h + 8, 17, 16, 0, 39 * d),
            ],
            lambda x, y, z, f, i=i, h=h: (
                550 + z * 0.51,
                572 + 2 * i + np.clip(y - h, -2, 4) * 0.8,
            ),
            n=32,
            detail=lambda x, y, z, a, i=i: (x, y + 3.5 * np.sin(a + i * 2.43), z),
        )
group("08 • Boots | leather and stitching")
for d in (-1, 1):

    def boot(p, d=d):
        x, y, z = p
        return [d * (39 + 0.767 * x + 0.642 * z), y, 0.767 * z - 0.642 * x]

    def foot(x, y, z, a, d=d):
        return d * (39 + 0.767 * x + 0.642 * z), y, 0.767 * z - 0.642 * x

    def leather(x, y, z, f, d=d):
        xx = (d * x - 39) * 0.767 - z * 0.642
        zz = (d * x - 39) * 0.642 + z * 0.767
        return 1347 + zz * 0.46 + xx * 0.55, 623 + (y - 600) * 0.51

    def soleuv(x, y, z, f):
        return 1337 + 0.71 * z, 646 + (y - 622) * 0.72

    lathe(
        "Welted sole",
        [
            (617, 21, 37, 15),
            (619, 22, 38, 15),
            (622, 22, 38, 15),
            (624.5, 21.8, 37, 15),
            (626, 20.7, 36, 15),
        ],
        soleuv,
        n=48,
        m=2,
        detail=foot,
    )
    lathe(
        "Shoe | vamp and toe",
        [
            (579, 15.6, 15.7, 0),
            (586, 17, 18, 1),
            (592, 17.5, 22, 3),
            (598, 18, 26, 7),
            (601, 18.4, 30, 10),
            (605, 19, 34, 13),
            (610, 20, 36, 14),
            (617, 21, 37, 15),
            (620, 20.5, 37, 15),
        ],
        leather,
        n=44,
        detail=foot,
    )
    lathe(
        "Stacked heel",
        [(622, 16, 13, -7), (627, 16, 13, -7), (628, 15, 12, -7)],
        None,
        sole,
        n=32,
        detail=foot,
    )
    for h, rad, mat in [(620, 1.1, tie), (624.5, 1.12, sole)]:
        tube(
            "Welt",
            [
                boot((21.3 * sin(t), h, 15 + 37.3 * cos(t)))
                for t in np.linspace(0, 2 * pi, 51)
            ],
            rad,
            None,
            mat,
            m=1,
            n=7,
        )
    lathe(
        "Rolled top",
        [
            (578, 16, 16, 1),
            (582, 17, 17, 1),
            (584, 19.3, 19.4, 1),
            (587, 18.7, 19, 1),
            (589, 17, 18, 1),
        ],
        None,
        tie,
        n=28,
        detail=foot,
    )
    for i in range(3):
        y = 589 + i * 6
        z = 19 + 9 * i
        for q in [-1, 1]:
            a = boot((q * 11, y + 2, z - 2))
            sphere("Eyelet", a, [2, 1.8, 1.9], None, tie, n=9)
            tube(
                "Boot lace",
                [a, boot((3 * q, y - 2, z + 3)), boot((-11 * q, y + 6, z + 5))],
                1.05,
                None,
                tie,
                n=7,
            )
            if i == 1:
                tube(
                    "Toe seam",
                    [
                        boot((13 * q, 598, 23)),
                        boot((16 * q, 606, 32)),
                        boot((18 * q, 616, 34)),
                    ],
                    0.75,
                    None,
                    tie,
                    n=6,
                )
    for q in [-1, 1]:
        tube(
            "Lace bow",
            [
                boot(p)
                for p in [
                    (0, 590, 25),
                    (7 * q, 584, 21),
                    (11 * q, 586, 19),
                    (10 * q, 589, 21),
                    (0, 590, 25),
                    (13 * q, 596, 27),
                ]
            ],
            1.18,
            None,
            tie,
            n=8,
        )
