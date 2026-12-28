# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["numpy", "scipy", "scikit-image", "pillow", "trimesh", "pymeshlab"]
# ///
"""Build closed articulated figures using the Blender rig and original artwork.
Run with uv run model/build_figures.py. Images are read as source textures,
never repainted. The geometry, bind poses and weights are baked into figures.glb.
"""

import base64
import gzip
import io
import json
import struct
from pathlib import Path

import numpy as np
import pymeshlab
import scipy.ndimage as nd
import trimesh
from human_figures import bake, make_human
from PIL import Image
from scipy import sparse
from skimage.draw import polygon
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT.parent / "assets"
blob = (ROOT / "pop-up-book.glb").read_bytes()
length = struct.unpack_from("<I", blob, 12)[0]
source = json.loads(blob[20 : 20 + length])
binary = memoryview(blob)[28 + length :]
nodes = source["nodes"]
cast = {
    o["extras"]["puppet"]: o
    for o in nodes
    if o.get("extras", {}).get("puppet") not in (None, "gold", "silver", "Book", "map")
}
dragons = {"Vulcan", "Hema", "Argent", "worm", "worm-coil"}
dst = {
    "asset": {"version": "2.0", "generator": "Dragon Masters • sculpted figures"},
    "extensionsUsed": ["EXT_texture_webp"],
    "extensionsRequired": ["EXT_texture_webp"],
    "scene": 0,
    "scenes": [{"nodes": []}],
    "nodes": [],
    "meshes": [],
    "skins": [],
    "images": [],
    "textures": [],
    "materials": [],
    "bufferViews": [],
    "accessors": [],
}
out = bytearray()


def source_bytes(index):
    view = source["bufferViews"][index]
    start = view.get("byteOffset", 0)
    return binary[start : start + view["byteLength"]]


def read(index):
    a = source["accessors"][index]
    return np.frombuffer(
        source_bytes(a["bufferView"]),
        {5121: "u1", 5126: "<f4", 5123: "<u2", 5125: "<u4"}[a["componentType"]],
        offset=a.get("byteOffset", 0),
    ).reshape(a["count"], -1)


def add(key, value):
    dst[key].append(value)
    return len(dst[key]) - 1


def store(data):
    out.extend(bytes(-len(out) % 4))
    idx = add(
        "bufferViews", {"buffer": 0, "byteOffset": len(out), "byteLength": len(data)}
    )
    out.extend(data)
    return idx


def attribute(a, fmt, kind, normalized=False):
    a = np.ascontiguousarray(a, dtype=fmt)
    acc = {
        "bufferView": store(a.tobytes()),
        "count": len(a),
        "type": kind,
        "componentType": {"<f4": 5126, "<u2": 5123, "<u4": 5125, "u1": 5121}[fmt],
    }
    if kind != "MAT4":
        dst["bufferViews"][acc["bufferView"]]["target"] = (
            34963 if kind == "SCALAR" else 34962
        )
    if normalized:
        acc["normalized"] = True
    if kind == "VEC3":
        acc.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    return add("accessors", acc)


def get_print(k):
    path = ASSETS / (k + ".webp")
    if path.is_file():
        data = path.read_bytes()
        idx = add(
            "images", {"name": k, "bufferView": store(data), "mimeType": "image/webp"}
        )
        tex = add("textures", {"extensions": {"EXT_texture_webp": {"source": idx}}})
    else:
        img = next(i for i in source["images"] if i["name"] in [k, k + "-body"])
        data = source_bytes(img["bufferView"])
        tex = add(
            "textures",
            {
                "source": add(
                    "images",
                    {"name": k, "bufferView": store(data), "mimeType": "image/png"},
                )
            },
        )
    # Same print under diffuse light and a small unlit contribution for clarity.
    material = add(
        "materials",
        {
            "name": k + " • satin",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": tex},
                "metallicFactor": 0,
                "roughnessFactor": 0.82,
            },
            "emissiveTexture": {"index": tex},
            "emissiveFactor": [0.19] * 3,
        },
    )
    return np.asarray(Image.open(io.BytesIO(data))), material


def mesh_data(node):
    prim = source["meshes"][node["mesh"]]["primitives"][0]
    return read(prim["attributes"]["POSITION"]), read(prim["indices"]).reshape(-1, 3)


def project(node, origin, x, y):
    # Orthographic coverage of each original cutting pattern on the voxel grid.
    p, f = mesh_data(node)
    mask = np.zeros(x.shape, bool)
    u = (p[:, 0] + origin[0] - x[0, 0]) / (x[0, 1] - x[0, 0])
    v = (p[:, 1] + origin[1] - y[0, 0]) / (y[1, 0] - y[0, 0])
    for t in f:
        rr, cc = polygon(v[t], u[t], shape=mask.shape)
        mask[rr, cc] = True
    return mask


def bones(o):
    for j in o["children"]:
        upper = nodes[j]
        if not upper.get("extras", {}).get("paper_joint"):
            continue
        lower = next(nodes[i] for i in upper["children"] if "children" in nodes[i])
        tip = next(
            nodes[i]
            for i in lower["children"]
            if "paper_tip" in nodes[i].get("extras", {})
        )
        yield upper, lower, tip


def smooth(a, b, t):
    u = np.clip((t - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def largest(mask):
    labels, n = nd.label(mask)
    if not n:
        raise ValueError("empty projection")
    return labels == np.bincount(labels.ravel())[1:].argmax() + 1


def sculpt(k, o, art):
    # A common metric grid for all the blended solids. Z points at the reader.
    res = 178
    h, w = art.shape[:2]
    width = w / h
    nx = int(np.ceil(width * res / 2)) + 4
    x, y = np.meshgrid(np.arange(-nx, nx + 1) / res, np.arange(-4, res + 5) / res)
    u = x / width + 0.5
    v = 1 - y
    segments = []
    for upper, lower, tip in bones(o):
        origin = np.zeros(3)
        masks = []
        for joint in (upper, lower):
            origin += joint["translation"]
            seg = next(nodes[i] for i in joint["children"] if "mesh" in nodes[i])
            masks.append(project(seg, origin, x, y))
        segments.append((upper, lower, tip, *masks))
    alpha = art[:, :, 3] > 110
    mask = nd.map_coordinates(
        alpha, [v * h - 0.5, u * w - 0.5], order=0, mode="constant"
    )
    mask = largest(nd.binary_closing(mask, iterations=1))
    d = nd.distance_transform_edt(mask)
    silhouette = (d - nd.distance_transform_edt(~mask)) / res

    # Build a rounded section from the local medial radius and edge distance.
    # A sphere at a skeletal centre becomes a tube as the centre moves.
    def section(region, radius):
        dist = nd.distance_transform_edt(region) / res
        r = nd.maximum_filter(dist, size=round(radius * res) * 2 + 1)
        r = nd.gaussian_filter(r, res * radius * 0.45)
        r = np.maximum(dist, np.minimum(r, radius * 1.6))
        return np.sqrt(np.maximum(0, dist * (2 * r - dist)))

    def bump(cx, cy, rx, ry):
        return np.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

    half = section(mask, 0.105)
    center = np.zeros_like(x)
    if k in ("worm", "Hema"):
        center += 0.12 * np.sin(3.8 * x + 0.4) + 0.065 * np.sin(6 * x + 1.6 * y)
        if k == "worm":
            wing = smooth(-0.8, -0.64, x) * smooth(0.34, 0.56, y)
            half *= 1 - 0.69 * wing
            center -= 0.19 * wing
        if k == "Hema":
            center += 0.09 * bump(-0.76, 0.73, 0.18, 0.16)
    elif k == "worm-coil":
        # Sweep the far side of the coil back behind the neck.
        center += 0.125 * bump(0, 0.52, 0.144, 0.38) - 0.145 * bump(0, 0.28, 0.4, 0.083)
        wing = smooth(0.08, 0.20, abs(x)) * smooth(0.31, 0.46, y)
        center -= 0.14 * wing
        half *= 1 - 0.53 * wing
    else:
        if k == "Vulcan":
            wing = smooth(0.11, 0.34, abs(x - 0.04)) * smooth(0.36, 0.60, y)
            center += 0.14 * bump(0.05, 0.63, 0.19, 0.25) - 0.08 * smooth(0.27, 0.06, y)
            center -= wing * (0.065 + 0.37 * abs(x))
        else:
            wing = smooth(-0.72, -0.39, x) * smooth(0.31, 0.58, y)
            center += 0.084 * np.sin(4 * x + 1.4) * (1 - wing)
            center -= wing * (0.20 + 0.19 * x)
        half *= 1 - 0.76 * wing
    # Fuse rounded limbs to the chest, with depth separating the two sets of
    # dragon legs. Joint masks also seed skinning.
    zstep = 1 / 114
    z = (np.arange(-60, 61) * zstep).astype("f")
    half = nd.gaussian_filter(half, 1.15)
    center = nd.gaussian_filter(center, 1.2)
    field = half[:, :, None].astype("f") - np.abs(z - center[:, :, None].astype("f"))
    labels = np.zeros(field.shape, np.uint8)
    masks = []
    for upper, lower, tip, up, lo in segments:
        name = tip["extras"]["paper_tip"]
        if k == "Hema" and name == "armR":
            # The original cut line gives the overlapping toes to the far leg.
            # Restore the near paw in its own depth plane and bind it to the wrist.
            lo |= mask & (((x + 0.745) / 0.086) ** 2 + ((y - 0.034) / 0.043) ** 2 < 1)
        limb = nd.binary_closing(up | lo, iterations=2) & mask
        masks.append(limb)
        if k in ("Hema", "Argent"):
            trim = smooth(0.29, 0.20, y) * limb
            field -= 0.31 * trim[:, :, None].astype("f")

    joints = [("root", np.zeros(3))]
    for (upper, lower, tip, up, lo), limb in zip(segments, masks):
        name = tip["extras"]["paper_tip"]
        start = np.array(upper["translation"])
        elbow = start + lower["translation"]
        end = elbow + tip["translation"]
        far = name in ("armL", "legL") if k != "Vulcan" else name in ("armR", "legR")
        depth = (-1 if far else 1) * (0.118 if k != "Hema" else 0.106)
        # Establish the joint origins inside the volume, not on a vertical plane.
        a, b, c = start.copy(), elbow.copy(), end.copy()
        a[2] = depth * 0.37
        b[2] = depth * 0.82
        c[2] = depth
        joints.extend([(name + "Upper", a), (name + "Lower", b), (name, c)])
        if not np.any(limb):
            continue
        rows, cols = nd.find_objects(limb.astype(np.uint8))[0]
        # The complementary torso continues underneath the joint.
        radius = 0.058
        reach = np.hypot(x - start[0], y - start[1])
        along = smooth(0.008, 0.142, reach)
        attach = depth * (0.37 + 0.63 * along)
        tube = section(limb, radius)
        tube = np.minimum(tube, radius * 1.32)
        if k in ("Argent", "Hema"):
            tube = nd.gaussian_filter(np.minimum(0.062, tube * 1.16), 1)
        sub = field[rows, cols]
        shell = tube[rows, cols, None].astype("f") - np.abs(
            z - attach[rows, cols, None].astype("f")
        )
        shell[~limb[rows, cols]] = -0.08
        j = (len(joints) - 1) // 3
        jointzone = (lo & ~up)[rows, cols]
        active = (shell > sub - 0.014) & limb[rows, cols, None]
        labels[rows, cols][active] = np.broadcast_to(
            (2 * j - 1 + jointzone[:, :, None]), sub.shape
        )[active]
        np.maximum(sub, shell, out=sub)
    np.minimum(field, silhouette[:, :, None].astype("f"), out=field)
    field = nd.gaussian_filter(field, (0.94, 0.94, 0.59))
    for axis in range(3):
        border = np.swapaxes(field, axis, 0)
        if border[0].max() >= 0 or border[-1].max() >= 0:
            raise ValueError((k, "clipped", axis))
    p, f, _, _ = marching_cubes(field, 0, allow_degenerate=False)
    p = np.column_stack(
        ((p[:, 1] - nx) / res, (p[:, 0] - 4) / res, (p[:, 2] - 60) * zstep)
    )
    mesh = trimesh.Trimesh(p, f, process=True)
    pieces = mesh.split(only_watertight=False)
    mesh = max(pieces, key=lambda m: len(m.faces))
    if mesh.volume < 0:
        mesh.invert()
    decimator = pymeshlab.MeshSet()
    decimator.add_mesh(
        pymeshlab.Mesh(vertex_matrix=mesh.vertices, face_matrix=mesh.faces)
    )
    decimator.meshing_decimation_quadric_edge_collapse(
        targetfacenum=19000,
        preservetopology=True,
        preservenormal=True,
        qualitythr=0.25,
        autoclean=True,
    )
    m = decimator.current_mesh()
    mesh = trimesh.Trimesh(m.vertex_matrix(), m.face_matrix(), process=False)
    assert mesh.is_volume and mesh.body_count == 1, (k, mesh.is_watertight, mesh.volume)
    p = mesh.vertices.copy()
    p[:, 1] -= p[:, 1].min()
    p /= p[:, 1].max()
    mesh.vertices = p
    coords = np.vstack((p[:, 1] * res + 4, p[:, 0] * res + nx, p[:, 2] / zstep + 60))
    # The UV projection is continuous through all creases. Clamp samples near
    # the silhouette to the closest opaque texel to avoid white edge fringes.
    uv = np.column_stack(
        [nd.map_coordinates(m, coords[:2], order=1, mode="nearest") for m in (u, v)]
    )
    _, inside = nd.distance_transform_edt(
        ~nd.binary_erosion(alpha, iterations=2), return_indices=True
    )
    iu = np.clip((uv[:, 0] * w).astype(int), 0, w - 1)
    iv = np.clip((uv[:, 1] * h).astype(int), 0, h - 1)
    near = inside[:, iv, iu].T[:, ::-1]
    keep = np.linalg.norm(near - np.column_stack((iu, iv)), axis=1) < 0.5
    uv[~keep] = (near[~keep] + 0.5) / [w, h]
    assert mesh.is_volume and np.isfinite(mesh.vertex_normals).all()
    weights = None
    if segments:
        lab = nd.map_coordinates(labels, coords, order=0, mode="nearest")
        weights = skin(mesh, joints, lab)
    print(
        k,
        len(mesh.faces),
        "faces",
        len(pieces),
        "components before cleanup",
        np.round(mesh.extents, 3),
        flush=True,
    )
    return mesh, uv, joints, weights


def skin(mesh, joints, lab):
    # Diffuse joint weights along the surface, not across nearby limbs.
    count = len(mesh.vertices)
    raw = np.eye(1 + 2 * (len(joints) // 3))[lab]
    pos = mesh.vertices
    for i, (_, joint) in enumerate(joints[1::3]):
        end = joints[3 * i + 2][1]
        tip = joints[3 * i + 3][1]
        dist = np.linalg.norm(pos - joint, axis=1)
        amount = smooth(0.012, 0.094, dist)
        arm = raw[:, i * 2 + 1] + raw[:, i * 2 + 2]
        elbow = (tip - joint) / np.linalg.norm(tip - joint)
        bend = smooth(-0.04, 0.04, (pos - end) @ elbow)
        # Bend classification follows the original elbow even for hands
        # resting back on the hip, where projected distances are ambiguous.
        bend = 0.45 * bend + 0.55 * raw[:, i * 2 + 2]
        raw[:, 0] += arm * (1 - amount)
        raw[:, i * 2 + 1] = arm * amount * (1 - bend)
        raw[:, i * 2 + 2] = arm * amount * bend
    src, dest = mesh.edges.T
    edge = np.linalg.norm(pos[src] - pos[dest], axis=1)
    adjacency = sparse.csr_matrix(
        (1 / (edge + 0.002), (src, dest)), shape=(count, count)
    )
    adjacency = sparse.diags(1 / np.asarray(adjacency.sum(1)).ravel()) @ adjacency
    weights = raw
    for _ in range(16):
        weights = 0.035 * raw + 0.965 * (adjacency @ weights)
    if weights.shape[1] < 4:
        weights = np.pad(weights, ((0, 0), (0, 4 - weights.shape[1])))
    idx = np.argsort(-weights, axis=1)[:, :4]
    w = np.take_along_axis(weights, idx, axis=1)
    w /= w.sum(1, keepdims=True)
    # Quantize with an exact sum of 255.
    quant = np.diff(np.rint(np.cumsum(w, axis=1) * 255), axis=1, prepend=0)
    idx[quant == 0] = 0
    assert np.all(quant.sum(1) == 255) and idx.max() <= 2 * (len(joints) // 3)
    return idx, quant


def write_figure(k, o, at):
    if k in dragons:
        art, mat = get_print(k)
        mesh, uv, joints, weights = sculpt(k, o, art)
        positions, normals, faces = mesh.vertices, mesh.vertex_normals, mesh.faces
    else:
        positions, faces, normals, uv, colors, joints, weights = make_human(k)
        idx = add(
            "images",
            {"name": k, "bufferView": store(bake(k)), "mimeType": "image/webp"},
        )
        tex = add("textures", {"extensions": {"EXT_texture_webp": {"source": idx}}})
        mat = add(
            "materials",
            {
                "name": k + " painted wood",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": tex},
                    "metallicFactor": 0,
                    "roughnessFactor": 0.79,
                },
            },
        )
        print(k, len(faces), "faces", flush=True)
    attr = {
        "POSITION": attribute(positions, "<f4", "VEC3"),
        "NORMAL": attribute(normals, "<f4", "VEC3"),
        "TEXCOORD_0": attribute(uv, "<f4", "VEC2"),
    }
    if k not in dragons:
        attr["COLOR_0"] = attribute(
            np.column_stack([colors, np.full(len(colors), 255)]), "u1", "VEC4", True
        )
    root = {"name": k, "extras": {"sculpt": k}, "translation": at, "children": []}
    dst["scenes"][0]["nodes"].append(add("nodes", root))
    surface = {"name": k + "_continuous", "extras": {"paper_body": True}}
    if weights is None:
        root["children"].append(add("nodes", surface))
    else:
        surface["extras"]["bodyOf"] = k
        dst["scenes"][0]["nodes"].append(add("nodes", surface))
    if weights is not None:
        attr.update(
            JOINTS_0=attribute(weights[0], "u1", "VEC4"),
            WEIGHTS_0=attribute(weights[1], "u1", "VEC4", True),
        )
        base = {"name": k + "_spine", "children": []}
        joint_indices = [add("nodes", base)]
        root["children"].append(joint_indices[0])
        ibm = [np.eye(4)]
        last = base
        for i, (name, xyz) in enumerate(joints[1:]):
            is_tip = i % 3 == 2
            parent = base if i % 3 == 0 else last
            rel = xyz if i % 3 == 0 else xyz - joints[i][1]
            last = {
                "name": k + "_" + name,
                "translation": rel.tolist(),
                "extras": {"paper_tip" if is_tip else "paper_joint": name},
            }
            idx = add("nodes", last)
            parent.setdefault("children", []).append(idx)
            if not is_tip:
                joint_indices.append(idx)
                mat4 = np.eye(4)
                mat4[3, :3] = -xyz
                ibm.append(mat4)
        surface["skin"] = add(
            "skins",
            {
                "name": k + " rig",
                "skeleton": joint_indices[0],
                "joints": joint_indices,
                "inverseBindMatrices": attribute(ibm, "<f4", "MAT4"),
            },
        )
    indices = attribute(
        faces.flatten(), "<u2" if len(positions) < 65536 else "<u4", "SCALAR"
    )
    prim = {"attributes": attr, "indices": indices, "material": mat}
    surface["mesh"] = add("meshes", {"name": k, "primitives": [prim]})


def build():
    for i, (k, o) in enumerate(cast.items()):
        write_figure(k, o, [3 * (i % 4), 1.24 * (i // 4), 0])
    out.extend(bytes(-len(out) % 4))
    dst["buffers"] = [{"byteLength": len(out)}]
    js = json.dumps(dst, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    glb = (
        struct.pack("<4sIII4s", b"glTF", 2, len(js) + len(out) + 28, len(js), b"JSON")
        + js
        + struct.pack("<I4s", len(out), b"BIN\0")
        + out
    )
    (ROOT / "figures.glb").write_bytes(glb)
    payload = base64.b64encode(gzip.compress(glb, mtime=0)).decode()
    (ROOT / "offline-figures.js").write_text(
        'window.packedFigures="' + payload + '";\n'
    )


if __name__ == "__main__":
    build()
