"""C-9 alignment and IGN terrain. Run in the source cache described in README.md."""

import numpy as np, json, math, base64, os
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from pathlib import Path
import sys
from PIL import Image

D = Path(os.environ.get("C9_DATA", Path(__file__).resolve().parents[3] / "public/data"))
K = 111319.49
C = math.cos(math.radians(40.44))


def xy(a):
    return (np.array(a) - [-3.70, 40.44]) * [K * C, K]


ways = {i: c for i, t, c in json.load(open("rails.json"))}
order = [
    1226036547,
    1226044347,
    46273470,
    863098210,
    863098211,
    863098212,
    863098213,
    863098215,
    863098214,
    1078859592,
    660252236,
    1078859591,
    660252235,
    200773698,
    200773691,
    1213808420,
    1213808415,
    362225900,
    362225902,
    1241152027,
    1241152026,
]
coords = xy(sum([ways[k] for k in order], []))
steps = np.linalg.norm(np.diff(coords, axis=0), axis=1)
dist = np.r_[0, steps.cumsum()]
N = int(dist[-1] // 5 * 5)
s = np.arange(0, N + 1, 5)
path = nd.gaussian_filter1d(
    np.array([np.interp(s, dist, col) for col in coords.T]).T,
    1.35,
    axis=0,
    mode="nearest",
)
tree = cKDTree(path)


def pk(pos):
    return int(tree.query(xy(pos))[1] * 5)


T0, T1 = [pk(c) for c in (ways[200773698][0], ways[200773698][-1])]

assert np.max(np.linalg.norm(np.diff(path, axis=0), axis=1)) < 5.1
old = set(map(tuple, json.load(open(D / "world.json"))["tiles"]))
tiles = {
    tuple(np.floor((p + [a, b]) / 512).astype(int))
    for p in path[::10]
    for a in range(-1024, 1025, 512)
    for b in range(-1024, 1025, 512)
}
packs = sorted(set((int(x // 4), int(y // 4)) for x, y in tiles - old))

dem = []
for f in sorted(Path(".").glob("[0-3]-[0-3].tif")):
    im = Image.open(f)
    dx, dy, _ = im.tag_v2[33550]
    x, y = im.tag_v2[33922][3:5]
    dem.append(
        (np.array(im, dtype=float), xy([x + dx / 2, y - dy / 2]), [K * C * dx, -K * dy])
    )


def ground(p):
    z = np.zeros(len(p))
    err = np.full(len(p), 1e8)
    for a, corner, scale in dem:
        uv = (p - corner) / scale
        r = np.maximum(-uv, uv - np.array(a.shape[::-1]) + 1).max(1)
        mask = r < err
        if mask.any():
            z[mask] = nd.map_coordinates(a, uv[mask, ::-1].T, order=1, mode="nearest")
            err[mask] = r[mask]
    assert err.max() < 4, err.max()
    return z


raw = ground(path)

# Stations on the alignment. Stop before the disused extension beyond Cotos.
nav = 11090
N = 18275
s = s[: N // 5 + 1]
path = path[: len(s)].copy()
# Preserve a tangent through the straight modelled platform faces.
for pk0 in (80, nav, 18195):
    i = pk0 // 5
    u = (path[i + 8] - path[i - 8]) / 80
    z = path[i] + np.outer(s - pk0, u)
    w = np.clip((np.abs(s - pk0) - 40) / 35, 0, 1)
    path += (z - path) * (0.5 + 0.5 * np.cos(w * np.pi))[:, None]
tree = cKDTree(path)
g = raw[: len(s)].copy()
rail = g + 0.23
rail[(s > T0 - 35) & (s < T1 + 60)] = 1763.5
rail[s < 190] = 1156.57
rail[s > 18040] = 1819.2
rail[abs(s - nav) < 90] = 1763.5
rail = nd.gaussian_filter1d(nd.median_filter(rail, 11), 9)
# Constrain gradients on the adhesion line; preserve broad changes of grade.
for i in range(1, len(s)):
    rail[i] = min(rail[i], rail[i - 1] + 0.345)
for i in range(len(s) - 2, -1, -1):
    rail[i] = max(rail[i], rail[i + 1] - 0.345)
rail = nd.gaussian_filter1d(rail, 6)
print("grade", np.diff(rail).min() / 5, np.diff(rail).max() / 5, rail[-1])


def save_route(rev):
    at = lambda s: N - s if rev else s
    id = "C9R" if rev else "C9F"
    xyz = []
    heights = []
    speeds = []
    flags = []
    for d in range(0, N + 1, 5):
        s = at(d)
        x, y = path[s // 5]
        z = rail[s // 5]
        xyz.extend(round(v * 100) for v in (x, y, z))
        if d % 25 == 0:
            heights.append(round((g[s // 5] if T0 < s < T1 else z - 0.55) * 10))
        for arr, v in [
            (flags, int(T0 <= s <= T1)),
            (
                speeds,
                20 if min(s, N - s, abs(s - nav)) < 230 else 30 if s < 11500 else 40,
            ),
        ]:
            if not arr or arr[-1][1] != v:
                arr.append([d, v])
    stations = []
    for name, s, side in [
        ("Cercedilla", 80, 1),
        ("Puerto de Navacerrada", nav, -1),
        ("Cotos", 18195, 1),
    ]:
        sign = side * (-1 if rev else 1)
        stations.append(
            dict(
                name=name,
                s=at(s),
                ug=False,
                plats=[[at(s) - 39, at(s) + 39, *sorted([1.37 * sign, 5 * sign])]],
            )
        )
    if rev:
        stations.reverse()
    tracks = []
    for st in stations:
        a, b, l, h = st["plats"][0]
        p = []
        for d in range(a - 21, b + 22, 5):
            i = d // 5
            x, y, z = xyz[i * 3 : i * 3 + 3]
            dx = xyz[3 * i + 3] - x
            dy = xyz[3 * i + 4] - y
            dist = (
                (-1 if l > 0 else 1)
                * 4.3
                * min(1, (d - a + 21) / 20, (b + 21 - d) / 20)
            )
            p.extend([round(x + dy * dist / 5), round(y - dx * dist / 5), z])
        tracks.append(dict(s=[a - 21, b + 21], t=0, g=1, p=p))
    (D / (id + ".json")).write_text(
        json.dumps(
            dict(
                id=id,
                line="C-9",
                from_=stations[0]["name"],
                to=stations[-1]["name"],
                xyz=xyz,
                step=5,
                ground=heights,
                flags=flags,
                speeds=speeds,
                stations=stations,
                tracks=tracks,
                over=[],
                walks=[],
            ),
            separators=(",", ":"),
        )
    )


save_route(False)
save_route(True)
if "--tiles" not in sys.argv:
    sys.exit()
if not packs:
    raise SystemExit(
        "Use the pre-C9 world.json and original packs as the tile baseline."
    )
json.dump(packs, open("packs.json", "w"))


import shapely
from shapely.geometry import LineString, Polygon, box
from collections import defaultdict

features = defaultdict(list)
line = LineString(path)
for tags, c in json.load(open("features.json")):
    b = "building" in tags
    if len(c) < (4 if b else 2):
        continue
    points = xy(c)
    a = Polygon(points) if b else LineString(points)
    if not a.is_valid or a.distance(line) < (6 if b else 3):
        continue
    if b:
        p = a.centroid
        if (
            min(p.distance(shapely.Point(path[k // 5])) for k in (80, nav, 18195, 3520))
            < 45
        ):
            continue
        t = tuple((np.array(p.coords[0]) // 512).astype(int))
        try:
            h = float(tags.get("building:levels", "2")) * 3
        except ValueError:
            h = 6
        features[t].append(
            (
                "b",
                [int(min(240, h * 10)), 0]
                + np.rint((points[:-1] - np.array(t) * 512) * 10)
                .astype(int)
                .flatten()
                .tolist(),
            )
        )
    else:
        kind = tags["highway"]
        w = (
            4
            if kind in ("primary", "secondary", "trunk")
            else (
                6
                if kind in ("residential", "tertiary")
                else 10 if kind in ("track", "service", "unclassified") else 13
            )
        )
        for t in set(map(tuple, (points // 512).astype(int))):
            x, y = np.array(t) * 512
            for g in shapely.get_parts(a.intersection(box(x, y, x + 512, y + 512))):
                if g.geom_type == "LineString" and g.length > 2:
                    features[t].append(
                        (
                            "r",
                            [w]
                            + np.rint((np.array(g.coords) - [x, y]) * 10)
                            .astype(int)
                            .flatten()
                            .tolist(),
                        )
                    )
for x, y in packs:
    f = Path(f"public/data/packs/{x}_{y}.json")
    f.parent.mkdir(parents=True, exist_ok=True)
    d = {}
    for i, j in sorted(tiles - old):
        if i // 4 != x or j // 4 != y:
            continue
        a = dict(b=[], r=[], t=[], a=[], w=[], v=2)
        for k, v in features[i, j]:
            a[k].append(v)
        d[f"{i}_{j}"] = a
    f.write_text(json.dumps(d))

import subprocess
from shutil import copyfile

root = Path(__file__).resolve().parents[1]
Path("jpg").mkdir(exist_ok=True)
subprocess.run([sys.executable, root / "c8b/oall.py"], check=True)
copyfile(D / "C9F.json", "public/data/C9F.json")
subprocess.run(
    [
        sys.executable,
        root / "orto/pack.py",
        ".",
        "jpg",
        *[f"{x}_{y}" for x, y in packs],
    ],
    env={**os.environ, "Q": "20", "C9_ONLY": "1"},
    check=True,
)

import struct

# Predict the rail plane at each 8 m grid vertex from the nearest track tangent.
zz = np.gradient(rail) / 5
directions = np.gradient(path, axis=0) / 5


def patch(p, h):
    d, k = tree.query(p)
    along = np.sum((p - path[k]) * directions[k], axis=1)
    level = rail[k] + along * zz[k] - 0.55
    station = (abs(s[k] - nav) < 60) | (s[k] > 18120)
    width = np.where(station, 14, 9)
    w = np.clip((width + 10 - d) / 10, 0, 1)
    w *= np.clip(np.maximum(T0 + 20 - s[k], s[k] - T1 + 20) / 15, 0, 1)
    w *= np.clip((s[k] - 160) / 60, 0, 1)
    w *= np.clip((N - s[k] + 20 - np.maximum(along, 0)) / 10, 0, 1)
    # ease distant slopes into the cut
    return np.round((h + (level - h) * w - 500) * 20).clip(0, 65535).astype("<u2")


def load(p):
    return json.loads(p.read_bytes()) if p.exists() else {}


def dump(p, a):
    p.write_text(json.dumps(a, separators=(",", ":")))


def merge(name):
    # Keep existing C-8b photographs and append just the new tiles.
    dst = D / "orto" / name
    new = Path("public/data/orto") / name
    if not dst.exists():
        dst.write_bytes(new.read_bytes())
        return

    def split(f):
        b = f.read_bytes()
        k = struct.unpack_from("<I", b)[0] + 4
        return json.loads(b[4:k]), b[k:]

    a, b = split(dst)
    c, e = split(new)
    for key, r in c["t"].items():
        r["i"][0] += len(b)
        a["t"][key] = r
    meta = json.dumps(a, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    dst.write_bytes(struct.pack("<I", len(meta)) + meta + b + e)


def build():
    for x, y in sorted(set((int(i // 4), int(j // 4)) for i, j in tiles)):
        name = f"{x}_{y}.json"
        dst = D / "packs" / name
        pack = load(dst)
        src = Path("public/data/packs") / name
        if src.exists():
            pack.update(load(src))
        for key, a in pack.items():
            i, j = map(int, key.split("_"))
            if (i, j) not in tiles:
                continue
            p = np.indices((65, 65))[::-1].reshape(2, -1).T * 8 + [i * 512, j * 512]
            if "h" in a:
                if tree.query(p)[0].min() > 26:
                    continue
                h = np.frombuffer(base64.b64decode(a["h"]), "<u2") / 20 + 500
            else:
                h = ground(p)
            a["h"] = base64.b64encode(patch(p, h)).decode()
        dump(dst, pack)
    for x, y in packs:
        merge(f"{x}_{y}.bin")
    world = load(D / "world.json")
    world["tiles"] += sorted([int(x), int(y)] for x, y in tiles - old)
    dump(D / "world.json", world)


if __name__ == "__main__":
    build()
