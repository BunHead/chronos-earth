"""
fetch-hadrians-wall.py — the real line, turrets, milecastles and ground of the
stretch of Hadrian's Wall the globe models (src/components/hadriansWall.ts).

THE STRETCH: Turret 35A (Sewingshields Crag) in the west to Turret 33B
(Coesike) in the east, about 2.1 km, round the app's Hadrian's Wall pin
(Wikidata Q57357, 55.0242 N, 2.2925 W, which lies about 450 m south of the
Wall here). The model's own frame is centred on the Wall line, not on the pin.

WHERE EACH THING COMES FROM:
  1. The Wall's line: OpenStreetMap ways named "Hadrian's Wall" (barrier=wall,
     historic=wall/citywalls), read from the Overture Maps copy of OpenStreetMap
     on Amazon S3 (base theme, infrastructure). OpenStreetMap does not draw the
     Wall across Sewingshields farm (between Turret 34B and Turret 34A) or from
     Milecastle 34 to Turret 33B: there the line is joined straight between the
     next known points, and the data says so (`joined`).
  2. Turrets 33B, 34A, 35A and Milecastle 35: OpenStreetMap building outlines
     with those names (Overture buildings theme); their middles are used.
     Milecastle 34 (no remains above ground): Wikidata Q15253381's point.
     Turret 34B (under Sewingshields farmhouse, no remains): Wikipedia's
     "predicted location" in the article Milecastle 34.
  3. Milecastle 34's walled clump of trees: OpenStreetMap natural=wood outline.
  4. Sewingshields farm: OpenStreetMap building outlines within 80 m of the
     farmhouse (Wikidata Q26297064, Historic England list entry 1045001).
  5. Sewingshields Castle (a medieval tower, no remains, exact place not
     known): Wikidata Q24661798's point.
  6. The ground: AWS Terrain Tiles ("Terrarium"), zoom 15. In the UK the data
     under them is Environment Agency terrain (OGL v3); south of the Wall here
     it is much smoother than north of it.

Output: src/data/hadriansWall.ts (committed, so the model rebuilds without the
network).

Needs Python 3 with pyarrow, shapely, numpy and pillow (not packages of the app):
    python3 -m venv /tmp/hw && /tmp/hw/bin/pip install pyarrow shapely numpy pillow
    /tmp/hw/bin/python scripts/fetch-hadrians-wall.py
HTTPS_PROXY is honoured.

OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0, via Overture Maps
Foundation (release named in RELEASE). Wikidata: CC0. Terrain Tiles: see
https://github.com/tilezen/joerd/blob/master/docs/attribution.md (UK:
Environment Agency, Open Government Licence v3).
"""
import base64, io, json, math, os, urllib.request
from datetime import date

import numpy as np
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RELEASE = '2026-11-18.0'
TILE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
Z = 15
# The model's frame: centred on the Wall line between Turret 35A and Turret 33B.
LAT0, LON0 = 55.0272, -2.2971
HALF = 1100          # half the ground square, m
N = 88               # ground grid cells per side (25 m)
STEP = 8             # wall line stations every ~8 m

KX = 111_320 * math.cos(math.radians(LAT0))
def to_xz(lat, lon):
    # scene frame: x east, z SOUTH (real north is -Z)
    return ((lon - LON0) * KX, -(lat - LAT0) * 111_320)
def to_ll(x, z):
    return (LAT0 - z / 111_320, LON0 + x / KX)

# Known points (lat, lon) and where they come from.
POINTS = {
    'MC34': (55.028706, -2.287715, 'Wikidata Q15253381 (no remains above ground)'),
    'T34B': (55.026726, -2.300230, "Wikipedia 'Milecastle 34': predicted location (under the farmhouse)"),
    'CASTLE': (55.02912, -2.29611, 'Wikidata Q24661798 (Sewingshields Castle; site only, exact place not known)'),
    'FARM': (55.02651223, -2.300838869, 'Wikidata Q26297064 (Sewingshields Farmhouse, NHLE 1045001)'),
}
OSM_NAMED = {
    'Turret 33B (Coesike)': 'T33B',
    'Turret 34A (Grindon West)': 'T34A',
    'Milecastle 35 (Sewingshields)': 'MC35',
    'Turret 35A (Sewingshields)': 'T35A',
}

proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca = '/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=proxy, **({'tls_ca_file_path': ca} if ca else {}))


def overture(path, lat0, lon0, half, cols):
    dlat, dlon = half / 111_320, half / KX
    f = ((pc.field(('bbox', 'xmax')) > lon0 - dlon) & (pc.field(('bbox', 'xmin')) < lon0 + dlon) &
         (pc.field(('bbox', 'ymax')) > lat0 - dlat) & (pc.field(('bbox', 'ymin')) < lat0 + dlat))
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/{path}/', filesystem=s3, format='parquet')
    return d.to_table(columns=[c for c in cols if c in d.schema.names], filter=f).to_pylist()


def tags(r):
    t = r.get('source_tags') or {}
    return dict(t) if isinstance(t, list) else t


# ── the ground ──────────────────────────────────────────────────────────────
def tile_xy(lat, lon, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n

_tiles = {}
def tile(x, y):
    k = (x, y)
    if k not in _tiles:
        req = urllib.request.Request(TILE.format(z=Z, x=x, y=y), headers={'User-Agent': 'chronos-earth-data/1.0'})
        a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read())).convert('RGB')).astype(float)
        _tiles[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return _tiles[k]

def elev(lat, lon):
    fx, fy = tile_xy(lat, lon, Z)
    px, py = fx * 256 - 0.5, fy * 256 - 0.5
    i, j = math.floor(px), math.floor(py)
    tx, ty = px - i, py - j
    def g(a, b):
        return tile(a // 256, b // 256)[b % 256, a % 256]
    return ((g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - ty) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * ty)


def main():
    # ── OpenStreetMap via Overture ───────────────────────────────────────────
    infra = overture('theme=base/type=infrastructure', LAT0, LON0, HALF + 300, ['names', 'source_tags', 'geometry'])
    walls = []
    for r in infra:
        nm = ((r.get('names') or {}).get('primary') or '')
        t = tags(r)
        if nm == "Hadrian's Wall" and t.get('barrier') == 'wall':
            g = shapely.from_wkb(r['geometry'])
            if g.geom_type == 'LineString':
                walls.append([to_xz(la, lo) for lo, la in g.coords])
    bld = overture('theme=buildings/type=building', LAT0, LON0, HALF + 300, ['names', 'geometry', 'height'])
    named = {}
    farm = []
    fx, fz = to_xz(*POINTS['FARM'][:2])
    for r in bld:
        g = shapely.from_wkb(r['geometry'])
        if g.geom_type != 'Polygon':
            continue
        nm = ((r.get('names') or {}).get('primary') or '')
        ring = [to_xz(la, lo) for lo, la in list(g.exterior.coords)[:-1]]
        if nm in OSM_NAMED:
            p = shapely.Polygon(ring)
            named[OSM_NAMED[nm]] = (p.centroid.x, p.centroid.y, f'OpenStreetMap outline "{nm}"', ring)
            continue
        c = shapely.Polygon(ring).centroid
        if math.hypot(c.x - fx, c.y - fz) < 80 and abs(c.y - fz) < 50:
            farm.append({'ring': [[round(x, 1), round(z, 1)] for x, z in ring], 'h': round(r['height'], 1) if r.get('height') else None})
    land = overture('theme=base/type=land', 55.0287, -2.2877, 60, ['class', 'source_tags', 'geometry'])
    plantation = None
    mcx, mcz = to_xz(*POINTS['MC34'][:2])
    for r in land:
        if r.get('class') != 'wood':
            continue
        g = shapely.from_wkb(r['geometry'])
        ring = [to_xz(la, lo) for lo, la in list(g.exterior.coords)[:-1]]
        c = shapely.Polygon(ring).centroid
        if math.hypot(c.x - mcx, c.y - mcz) < 40:
            plantation = [[round(x, 1), round(z, 1)] for x, z in ring]

    pts = {k: (*to_xz(la, lo), why) for k, (la, lo, why) in POINTS.items()}
    for k, v in named.items():
        pts[k] = (v[0], v[1], v[2])
    for k in ('T33B', 'T34A', 'MC35', 'T35A', 'MC34', 'T34B'):
        assert k in pts, k

    # ── the line: OSM pieces west→east, joined straight across the gaps ─────
    west, east = pts['T35A'][0], pts['T33B'][0]
    # The Wall runs west to east here, so every point is ordered by x.
    raw = [p for w in walls for p in w if west - 3 <= p[0] <= east + 3]
    # Anchors that must lie on the line where OpenStreetMap has no wall (an
    # anchor inside a mapped stretch would kink the line by a few metres).
    spans = [(min(p[0] for p in w), max(p[0] for p in w)) for w in walls]
    for k in ('T35A', 'T34B', 'MC34', 'T33B'):
        x = pts[k][0]
        if not any(lo + 3 <= x <= hi - 3 for lo, hi in spans):
            raw.append((pts[k][0], pts[k][1]))
    raw.sort()
    dedup = []
    for p in raw:
        if dedup and p[0] - dedup[-1][0] < 0.5:
            continue
        dedup.append(p)
    raw = dedup
    # Where no OpenStreetMap way covers a step, the line is a straight join.
    def covered(a, b):
        m = (a[0] + b[0]) / 2
        return any(lo - 0.5 <= m <= hi + 0.5 for lo, hi in spans)
    joined = [[round(a[0], 1), round(b[0], 1)] for a, b in zip(raw, raw[1:]) if not covered(a, b)]
    raw = [p for p in raw if west - 3 <= p[0] <= east + 3]
    # Resample every STEP m.
    line = shapely.LineString(raw)
    n = max(2, int(line.length // STEP))
    stations = []
    for i in range(n + 1):
        p = line.interpolate(i / n, normalized=True)
        la, lo = to_ll(p.x, p.y)
        stations.append([round(p.x, 1), round(p.y, 1), round(float(elev(la, lo)), 1)])

    # ── the ground grid ────────────────────────────────────────────────────
    grid = np.zeros((N + 1, N + 1))
    for j in range(N + 1):
        for i in range(N + 1):
            x = -HALF + 2 * HALF * i / N
            z = -HALF + 2 * HALF * j / N
            grid[j, i] = elev(*to_ll(x, z))
    base = math.floor(min(grid.min(), min(s[2] for s in stations)) - 5)
    dm = np.clip(np.round((grid - base) * 10), 0, 65535).astype('<u2')
    dem = base64.b64encode(dm.tobytes()).decode()

    def pt(k):
        x, z, why = pts[k][:3]
        la, lo = to_ll(x, z)
        return {'key': k, 'x': round(x, 1), 'z': round(z, 1), 'g': round(float(elev(la, lo)), 1), 'from': why}

    out = {
        'release': RELEASE,
        'origin': {'lat': LAT0, 'lon': LON0},
        'half': HALF, 'n': N, 'base': base, 'dem': dem,
        'line': stations,
        'joined': joined,
        'turrets': [pt(k) for k in ('T35A', 'T34B', 'T34A', 'T33B')],
        'milecastles': [pt(k) for k in ('MC35', 'MC34')],
        'castle': pt('CASTLE'),
        'farm': farm,
        'plantation': plantation,
    }
    path = os.path.join(ROOT, 'src', 'data', 'hadriansWall.ts')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('// GENERATED by scripts/fetch-hadrians-wall.py on ' + date.today().isoformat() + ' — do not edit by hand.\n')
        f.write('// Hadrian\'s Wall, Turret 35A to Turret 33B (Sewingshields). Frame: true metres, x east,\n')
        f.write('// z SOUTH, origin at `origin`. The Wall line, turrets, Milecastle 35, the farm and the\n')
        f.write('// trees at Milecastle 34: (c) OpenStreetMap contributors, ODbL 1.0, via Overture Maps\n')
        f.write('// (release ' + RELEASE + '). Milecastle 34, Sewingshields Castle: Wikidata (CC0). Turret 34B:\n')
        f.write('// Wikipedia\'s predicted place. Ground (dem, line heights): AWS Terrain Tiles, UK terrain\n')
        f.write('// (c) Environment Agency, Open Government Licence v3. `dem` is (N+1)^2 little-endian\n')
        f.write('// uint16 decimetres above `base` (m), row by row from the north-west.\n')
        f.write('export interface HwPoint { key: string; x: number; z: number; g: number; from: string }\n')
        f.write('export interface HwData {\n  release: string; origin: { lat: number; lon: number }; half: number; n: number; base: number; dem: string;\n')
        f.write('  line: Array<[number, number, number]>; joined: Array<[number, number]>;\n')
        f.write('  turrets: HwPoint[]; milecastles: HwPoint[]; castle: HwPoint;\n')
        f.write('  farm: Array<{ ring: Array<[number, number]>; h: number | null }>; plantation: Array<[number, number]> | null;\n}\n')
        f.write('export const HW_DATA: HwData = ' + json.dumps(out, ensure_ascii=False) + ';\n')
    print('wrote', path, len(stations), 'stations', len(farm), 'farm buildings', 'joined', joined, 'base', base)
    for k in ('T35A', 'MC35', 'T34B', 'T34A', 'MC34', 'T33B', 'CASTLE', 'FARM'):
        print(k, [round(v, 1) for v in pts[k][:2]])


if __name__ == '__main__':
    main()
