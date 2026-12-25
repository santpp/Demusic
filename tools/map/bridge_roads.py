"""Streets around every place where one passes over the line, whole and with their bridge sections, for overbridges.ts.
Run in the folder with rd/segment.parquet: python bridge_roads.py <repository>/public/data <output.json>"""
import json, sys
import numpy as np, pyarrow.parquet as pq, shapely
from shapely import wkb
LON0, LAT0 = -3.70, 40.44; KY = 6378137 * np.pi / 180; KX = KY * np.cos(np.radians(LAT0))
W = dict(motorway=15, trunk=12, primary=11, secondary=9, tertiary=8, residential=6.5, unclassified=6, living_street=5.5, pedestrian=5, service=4, track=3, footway=2, cycleway=2.4, path=1.6, steps=2); C = list(W)
pts = []
for f in ('C7F', 'C10F'):
    d = json.load(open(f'{sys.argv[1]}/{f}.json')); P = np.array(d['xyz']).reshape(-1, 3)[:, :2] / 100
    pts += [tuple(P[min(len(P) - 1, int(o[0] / d['step']))]) for o in d['over']]
near = shapely.union_all(shapely.buffer(shapely.points(np.array(pts)), 260)); shapely.prepare(near); out = []
for s in pq.read_table('rd/segment.parquet').to_pylist():
    if s['class'] not in W: continue
    g = shapely.transform(wkb.loads(s['geometry']), lambda c: np.c_[(c[:, 0] - LON0) * KX, (c[:, 1] - LAT0) * KY])
    if g.geom_type != 'LineString' or not near.intersects(g): continue
    r = lambda k: [[round((b[0] or 0) * g.length, 1), round((1 if b[1] is None else b[1]) * g.length, 1)] for f in s['road_flags'] or [] if k in f['values'] for b in [f.get('between') or [0, 1]]]
    out.append(dict(c=C.index(s['class']), p=np.round(np.array(g.coords), 2).tolist(), b=r('is_bridge'), t=r('is_tunnel')))
json.dump(out, open(sys.argv[2], 'w')); print(len(out), 'streets')
