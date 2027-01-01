"""Private UT 442 Cercanias MSTS pack to glTF. Requires NumPy and Pillow."""

import io, json, struct, sys, zipfile, zlib
from pathlib import Path
import numpy as np
from PIL import Image

archive = zipfile.ZipFile(sys.argv[1])
files = {Path(n).name.lower(): n for n in archive.namelist() if "/RENFE-442/" in n}


def read(name):
    raw = archive.read(files[name.lower()])
    return zlib.decompress(raw[16:]) if raw.startswith(b"SIMISA@F") else raw[16:]


def blocks(data, offset=4):
    while offset < len(data):
        tag, size, chars = struct.unpack_from("<IIB", data, offset)
        start = offset + 9
        offset += 8 + size
        if offset > len(data) or size < 1 + chars * 2:
            raise ValueError("Invalid MSTS block")
        yield tag, data[start : start + chars * 2].decode("utf-16le"), data[
            start + chars * 2 : offset
        ]


def children(data, offset=4):
    return [b for _, _, b in blocks(data, offset)]


def integer(data, offset=0):
    return struct.unpack_from("<i", data, offset)[0]


doc = dict(
    asset=dict(
        version="2.0",
        generator="Cabina Madrid / UT442",
        copyright="Sjoerd Lafeber and contributors, repaint KakashiAngel",
    ),
    scenes=[dict(nodes=[])],
    scene=0,
    nodes=[],
    meshes=[],
    materials=[],
    textures=[],
    images=[],
    bufferViews=[],
    accessors=[],
)
blob = bytearray()


def add(key, **entry):
    doc[key].append(entry)
    return len(doc[key]) - 1


def view(data):
    blob.extend(bytes(-len(blob) % 4))
    index = add("bufferViews", buffer=0, byteOffset=len(blob), byteLength=len(data))
    blob.extend(data)
    return index


def accessor(array, kind):
    indices = kind == "SCALAR"
    data = array.astype("<u2" if indices else "<f4")
    bounds = (
        dict(min=data.min(0).tolist(), max=data.max(0).tolist())
        if kind == "VEC3"
        else {}
    )
    return add(
        "accessors",
        bufferView=view(data.tobytes()),
        componentType=5123 if indices else 5126,
        count=len(data),
        type=kind,
        **bounds
    )


textures = {}


def texture(name):
    if name in textures:
        return textures[name]
    # Planar ACE with RGB, a 1-bit mask and 8-bit alpha. Read the largest mip only.
    a = read(name)
    version, flags, w, h, fmt, channels = struct.unpack_from("<6I", a)
    if (version, flags, fmt, channels) != (1, 5, 17, 5):
        raise ValueError((name, version, flags, fmt, channels))
    pixels = np.empty((h, w, 4), np.uint8)
    for y in range(h):
        start = integer(a, 232 + 4 * y)
        pixels[y, :, :3] = np.frombuffer(a, "u1", 3 * w, start).reshape(3, w).T
        pixels[y, :, 3] = np.frombuffer(a, "u1", w, start + 3 * w + w // 8)
    img = Image.fromarray(pixels)
    print(name, img.size, img.getextrema()[3])
    img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    f = io.BytesIO()
    img.save(f, "PNG")
    textures[name] = add(
        "textures",
        source=add("images", bufferView=view(f.getvalue()), mimeType="image/png"),
    )
    return textures[name]


materials = {}


def material(name, alpha):
    key = name, alpha
    if key not in materials:
        pbr = dict(
            baseColorTexture=dict(index=texture(name)),
            metallicFactor=0,
            roughnessFactor=0.75,
        )
        materials[key] = add(
            "materials",
            name=name,
            pbrMetallicRoughness=pbr,
            doubleSided=True,
            **(dict(alphaMode="MASK", alphaCutoff=0.55) if alpha else {})
        )
    return materials[key]


def cut_doors(vertices, direction):
    """Clip the two vestibule openings on each side, retaining UVs and normals."""
    faces = vertices.reshape(-1, 3, 8)
    for centre in (-5.7, 6.78):
        z = centre * direction
        for sign in (-1, 1):
            planes = [
                (2, 1, z - 0.49),
                (2, -1, -z - 0.49),
                (1, 1, 0.923),
                (1, -1, -2.91),
                (0, sign, 1.03),
            ]
            mask = np.ones(len(faces), dtype=bool)
            for axis, scale, limit in planes:
                mask &= (faces[:, :, axis] * scale).max(axis=1) > limit
            if not mask.any():
                continue
            kept = list(faces[~mask])
            for tri in faces[mask]:
                polygon = list(tri)
                for axis, scale, limit in planes:
                    if not polygon:
                        break
                    inside, outside = [], []
                    a = polygon[-1]
                    for b in polygon:
                        da, db = a[axis] * scale - limit, b[axis] * scale - limit
                        if (da > 0) != (db > 0):
                            mid = a + (b - a) * da / (da - db)
                            inside.append(mid)
                            outside.append(mid)
                        (inside if db > 0 else outside).append(b)
                        a = b
                    for k in range(2, len(outside)):
                        kept.append([outside[0], outside[k - 1], outside[k]])
                    polygon = inside
            faces = np.array(kept).reshape(-1, 3, 8)
    return faces.reshape(-1, 8)


def car(letter, interior=False):
    source = (
        "ABe44II_interior-stm" + ("-MU" if letter == "C" else "")
        if interior
        else "442-001-" + letter
    )
    raw = read(source + ".s")
    if not raw.startswith(b"JINX0s1b"):
        raise ValueError("Expected binary .s")
    data = {t: a for t, _, a in blocks(raw, 25)}

    def vectors(tag):
        return np.array([np.frombuffer(a, "<f4") for a in children(data[tag])])

    points, normals, uv = vectors(7), vectors(5), vectors(9)
    images = [a[2:].decode("utf-16le").lower() for a in children(data[14])]
    if interior:
        # The trailer refers to a missing destinations2.ace. Omit Swiss destination boards on both cars.
        images = [None if name.startswith("destinations") else name for name in images]
    states, vstates, tex = map(children, (data[55], data[47], data[16]))
    # First LOD. Compose child transforms in MSTS row-vector order.
    levels = children(children(data[31])[0], 13)[0]
    header, objects = children(children(levels)[0], 0)
    parents = np.frombuffer(children(header, 0)[1], "<i4", offset=4)
    transforms = []
    parts = []
    for i, (_, name, a) in enumerate(blocks(data[66])):
        m = np.eye(4)
        m[:, :3] = np.frombuffer(a, "<f4").reshape(4, 3)
        parent = parents[i]
        transforms.append(m @ transforms[parent] if parent >= 0 else m)
        part = parts[parent] if parent >= 0 else "body"
        if name.startswith(("BOGIE", "DOOR_", "PANTOGRAPHBOTTOM")):
            part = name
        parts.append(part)
    groups = {}
    for obj in children(objects):
        _, vertices, _, primitives = children(obj, 0)
        refs = np.array(
            [(integer(v, 4), integer(v, 8), integer(v, 33)) for v in children(vertices)]
        )
        for tag, _, b in blocks(primitives):
            if tag == 56:
                state = states[integer(b)]
                if images[integer(tex[integer(state, 21)])] is None:
                    mat = None
                    continue
                mat = material(
                    images[integer(tex[integer(state, 21)])], integer(state, 4) >= 2
                )
                idx = integer(vstates[integer(state, 29)], 4)
                transform = transforms[idx]
                continue
            if tag != 60:
                raise ValueError(tag)
            if mat is None:
                continue
            faces = np.frombuffer(children(b, 0)[0], "<i4", offset=4).reshape(-1, 3)
            p, n, u = refs[faces.ravel()].T
            xyz = points[p] @ transform[:3, :3] + transform[3, :3]
            normal = normals[n] @ transform[:3, :3]
            # Reflect MSTS coordinates into glTF, with the motor facing -Z.
            axis = [-1, 1, 1] if letter == "M" else [1, 1, -1]
            xyz *= axis
            normal *= axis
            groups.setdefault((parts[idx], mat), []).append(
                np.column_stack((xyz, normal, uv[u]))
            )
    meshes = {}
    for (part, mat), chunks in groups.items():
        vertices = np.vstack(chunks)
        if interior:
            # FreightAnim also includes the original Swiss end caps. Those
            # protrude through the repainted Spanish nose and obscure its lights.
            faces = vertices.reshape(-1, 3, 8)
            vertices = faces[np.abs(faces[:, :, 2]).max(axis=1) < 7.55].reshape(-1, 8)
            if not len(vertices):
                continue
        if "--interior" in sys.argv and part == "body":
            vertices = cut_doors(vertices, 1 if letter == "M" else -1)
            if not len(vertices):
                continue
        v, ind = np.unique(vertices.astype("f"), axis=0, return_inverse=True)
        if len(v) > 65535:
            raise ValueError("16-bit index overflow")
        v[:, 3:6] /= np.maximum(1e-8, np.linalg.norm(v[:, 3:6], axis=1, keepdims=True))
        tri = ind.reshape(-1, 3)
        a, b, c = v[tri, :3].transpose(1, 0, 2)
        flip = (np.cross(b - a, c - a) * v[tri, 3:6].mean(1)).sum(1) < 0
        tri[flip] = tri[flip, ::-1]
        attrs = dict(
            POSITION=accessor(v[:, :3], "VEC3"),
            NORMAL=accessor(v[:, 3:6], "VEC3"),
            TEXCOORD_0=accessor(v[:, 6:], "VEC2"),
        )
        meshes.setdefault(part, []).append(
            dict(
                attributes=attrs, indices=accessor(tri.ravel(), "SCALAR"), material=mat
            )
        )
        print(letter, part, len(tri), "triangles")
    nodes = [
        add("nodes", name=letter + "_" + k, mesh=add("meshes", primitives=v))
        for k, v in meshes.items()
    ]
    if interior:
        parent = next(node for node in doc["nodes"] if node["name"] == letter)
        for node in nodes:
            doc["nodes"][node]["name"] += "_saloon"
        parent["children"].extend(nodes)
        parent["extras"] = {"vestibules": [-5.7, 6.78]}
        return
    doc["scenes"][0]["nodes"].append(
        add(
            "nodes",
            name=letter,
            children=nodes,
            translation=[0, 0, -8.32 if letter == "M" else 8.32],
        )
    )


car("M")
car("C")
if "--interior" in sys.argv:
    car("M", True)
    car("C", True)
blob.extend(bytes(-len(blob) % 4))
doc["buffers"] = [dict(byteLength=len(blob))]
meta = json.dumps(doc, separators=(",", ":")).encode()
meta += b" " * (-len(meta) % 4)
with open(sys.argv[2], "wb") as out:
    out.write(
        struct.pack(
            "<4s4I", b"glTF", 2, 28 + len(meta) + len(blob), len(meta), 0x4E4F534A
        )
    )
    out.write(meta)
    out.write(struct.pack("<II", len(blob), 0x004E4942))
    out.write(blob)
