"""Recompute C-9 overlap with both Sierra meshes, as in c8/sierra9.py."""

import base64, json, os
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

data = Path(
    os.environ.get("C9_DATA", Path(__file__).resolve().parents[3] / "public/data")
)
axis = np.array(json.loads((data / "C9F.json").read_text())["xyz"]).reshape(-1, 3) / 100
tree = cKDTree(axis[:, :2])


def decode(s):
    return np.frombuffer(base64.b64decode(s), "<u2")


samples = []
for pack in (data / "packs").glob("*.json"):
    x, y = map(int, pack.stem.split("_"))
    if not (-16 <= x <= -11 and 15 <= y <= 21):
        continue
    for name, tile in json.loads(pack.read_bytes()).items():
        origin = np.array(list(map(int, name.split("_")))) * 512
        if tree.query(origin + 256)[0] > 1850:
            continue
        p = np.indices((65, 65))[::-1].reshape(2, -1).T * 8 + origin
        d, i = tree.query(p)
        h = decode(tile["h"]) / 20 + 500
        # The distant mesh samples every fourth vertex.
        coarse = h.reshape(65, 65)[::4, ::4]
        u = np.arange(65) / 4
        a = np.array([np.interp(u, np.arange(17), row) for row in coarse])
        far = np.array([np.interp(u, np.arange(17), col) for col in a.T]).T
        ceiling = np.minimum(h, far.ravel())
        ceiling[d < 40] = np.minimum(ceiling[d < 40], axis[i[d < 40], 2] - 3)
        samples.append(np.column_stack([p, ceiling]))
points = np.vstack(samples)
grid = cKDTree(points[:, :2])
for file in ["sierra.json", "sierra_low.json"]:
    f = data / file
    obj = json.loads(f.read_bytes())
    xyz = decode(obj["v"]).reshape(-1, 3).astype(float)
    xyz[:, :2] = xyz[:, :2] * obj["step"] + [obj["x0"], obj["y0"]]
    xyz[:, 2] /= 10
    idx = decode(obj["t"]).reshape(-1, 3)
    sink = np.frombuffer(base64.b64decode(obj["d"]), np.uint8).copy()
    triangles = xyz[idx, :2]
    lo = triangles.min(1)
    hi = triangles.max(1)
    relevant = ((hi >= points[:, :2].min(0)) & (lo <= points[:, :2].max(0))).all(1)
    for ids, l, h in zip(idx[relevant], lo[relevant], hi[relevant]):
        q = points[grid.query_ball_point((l + h) / 2, max(h - l) / 2 + 1, p=np.inf)]
        if not len(q):
            continue
        v = xyz[ids]
        uv = (q[:, :2] - v[0, :2]) @ np.linalg.inv(v[1:, :2] - v[0, :2])
        inside = (uv.min(1) >= -0.01) & (uv.sum(1) <= 1.01)
        if not inside.any():
            continue
        depth = (v[0, 2] + uv[inside] @ (v[1:, 2] - v[0, 2]) - q[inside, 2]).max()
        sink[ids] = np.maximum(sink[ids], np.clip(np.ceil((depth + 2) * 4), 0, 255))
    obj["d"] = base64.b64encode(sink).decode()
    f.write_text(json.dumps(obj, separators=(",", ":")))
    print(file, "saturated vertices", sum(sink == 255))
