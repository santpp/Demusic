"""Run in a cache directory containing Geofabrik's Madrid extract (madrid.pbf)."""

import json
from pathlib import Path
import urllib.request
import osmium as osm

rails, features = [], []
ways = (
    osm.FileProcessor("madrid.pbf")
    .with_locations("flex_mem")
    .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
    .with_filter(
        osm.filter.KeyFilter(
            "railway", "construction:railway", "disused:railway", "building", "highway"
        )
    )
)
for w in ways:
    if not w.nodes or not w.nodes[0].location.valid():
        continue
    x, y = w.nodes[0].lon, w.nodes[0].lat
    if not (-4.08 < x < -3.945 and 40.72 < y < 40.85):
        continue
    coords = [(n.lon, n.lat) for n in w.nodes if n.location.valid()]
    if any(k in w.tags for k in ("railway", "construction:railway", "disused:railway")):
        rails.append([w.id, dict(w.tags), coords])
    if (
        x < -3.95
        and 40.73 < y < 40.84
        and ("building" in w.tags or "highway" in w.tags)
    ):
        features.append([dict(w.tags), coords])
Path("rails.json").write_text(json.dumps(rails))
Path("features.json").write_text(json.dumps(features))
for j in range(4):
    for i in range(4):
        x = -4.09 + i * 0.04
        y = 40.72 + j * 0.032
        f = Path(f"{i}-{j}.tif")
        if f.exists():
            continue
        url = (
            "https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage"
            f"&coverageId=Elevacion4258_5&subset=Lat({y:.4f},{y+.032:.4f})&subset=Long({x:.4f},{x+.04:.4f})&format=image/tiff"
        )
        with urllib.request.urlopen(url, timeout=90) as response:
            data = response.read()
        if data[:2] not in [b"II", b"MM"]:
            raise ValueError(f"Invalid elevation raster {f}")
        f.write_bytes(data)
