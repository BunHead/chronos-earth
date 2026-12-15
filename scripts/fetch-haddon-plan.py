"""
fetch-haddon-plan.py — the plan and the ground of Haddon Hall (near Bakewell,
Derbyshire), for its model (src/components/haddonHall.ts).

WHAT IT WRITES (both committed, so the model rebuilds without the network):
  src/data/haddonGround.ts  the ground: AWS Terrain Tiles ("Terrarium", zoom
                            15, about 2.6 m pixels here) sampled every 3 m.
  src/data/haddonPlan.ts    the plan: OpenStreetMap's outline of the house
                            (relation 3134597, with its two courtyards) cut
                            into its ranges; the garden's outline, its
                            retaining walls and garden wall, the fountain pond.

THE PLAN. OpenStreetMap's outline is used AS PUBLISHED (no shift onto any
photo), read from the Overture Maps copy on Amazon S3 (release 2026-11-18.0).
The house is cut into ranges along its own long axis (bearing 49 degrees, the
long north-west front): u runs north-east along it, v south-east across it.
WHICH range is which (the great hall between the courtyards, the kitchen at
its north-west end, the chapel in the south corner, the long gallery along the
upper courtyard's south-east side, the Eagle or Peveril Tower near the north
corner, the gate tower at the west corner) is read by eye from J. A. Gotch's
plan in "The Growth of the English House" (1909), as reproduced in Wikipedia's
"Haddon Hall" article. The cut lines are a best reading of that plan, good to
a few metres; they are not surveyed.

THE TOP TERRACE (the fountain terrace below the long gallery) is the area
between the house's south-east side, OSM's retaining wall round it (with its
V round the fountain) and OSM's retaining wall on its north-east side. Its
level is the median ground height inside it. The lower terraces are drawn
only as OSM's walls on the survey's (smoothed) ground.

Needs Python 3 with pyarrow, shapely, numpy and pillow (not packages of the
app):
    python3 -m venv /tmp/hh && /tmp/hh/bin/pip install pyarrow shapely numpy pillow
    /tmp/hh/bin/python scripts/fetch-haddon-plan.py
HTTPS_PROXY is honoured (pyarrow's S3 client is given it; urllib reads it).

Credits (shown to visitors: lib/haddonNote.ts and About):
  OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0, via Overture
  Maps. Terrain Tiles: https://github.com/tilezen/joerd/blob/master/docs/attribution.md
  "United Kingdom terrain data (c) Environment Agency copyright and/or
  database right 2015. All rights reserved." (Open Government Licence v3) and
  "SRTM terrain data courtesy of the U.S. Geological Survey."
"""
import io, math, os, statistics, urllib.request
from datetime import date

import numpy as np
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from PIL import Image
from shapely.geometry import LineString, Point, Polygon, box
from shapely import affinity

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RELEASE = '2026-11-18.0'
# The placement pin: Wikipedia's point for the hall (53.1939, -1.6498), inside
# the house between the two courtyards. lib/globeModels.ts uses the same.
LAT0, LON0 = 53.1939, -1.6498
# The ground grid: metres east (x) and south (z) of the pin, every STEP m.
X0, Z0, STEP, NX, NZ = -48, -54, 3, 56, 46
TILE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
Z = 15
AXIS_DEG = 49  # the house's long axis (OSM's outline), compass bearing

p = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * p) + 1.175 * math.cos(4 * p)
M_LON = math.pi / 180 * 6378137 * math.cos(p) / math.sqrt(1 - 0.00669438 * math.sin(p) ** 2)


def xz(lon, lat):
    """Metres east (x) and south (z) of the pin."""
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


# ── OpenStreetMap via Overture ────────────────────────────────────────────────
proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca = '/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=proxy, **({'tls_ca_file_path': ca} if ca else {}))
HALF = 250
dlat, dlon = HALF / M_LAT, HALF / M_LON
BBOX = ((pc.field(('bbox', 'xmax')) > LON0 - dlon) & (pc.field(('bbox', 'xmin')) < LON0 + dlon) &
        (pc.field(('bbox', 'ymax')) > LAT0 - dlat) & (pc.field(('bbox', 'ymin')) < LAT0 + dlat))


def rows(theme, typ, cols):
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=s3, format='parquet')
    return d.to_table(columns=cols, filter=BBOX).to_pylist()


def geom_xz(wkb):
    g = shapely.from_wkb(wkb)
    return shapely.transform(g, lambda a: np.array([xz(lo, la) for lo, la in a]))


def record(r):
    return ((r.get('sources') or [{}])[0] or {}).get('record_id') or ''


house = [geom_xz(r['geometry']) for r in rows('buildings', 'building', ['names', 'sources', 'geometry'])
         if record(r).startswith('r3134597')]
assert len(house) == 1, 'Haddon Hall (OSM relation 3134597) not found'
HOUSE = house[0]
infra = rows('base', 'infrastructure', ['class', 'geometry'])
landuse = rows('base', 'land_use', ['class', 'geometry'])


def near(g, d=160):
    c = g.centroid
    return abs(c.x) < d and abs(c.y) < d


RETAINING = [geom_xz(r['geometry']) for r in infra if r['class'] == 'retaining_wall']
RETAINING = [g for g in RETAINING if near(g)]
WALLS = [geom_xz(r['geometry']) for r in infra if r['class'] == 'wall']
WALLS = [g for g in WALLS if near(g, 120) and g.length > 20]
POND = [geom_xz(r['geometry']) for r in infra if r['class'] == 'fountain']
POND = [g for g in POND if near(g)]
GARDEN = [geom_xz(r['geometry']) for r in landuse if r['class'] == 'garden']
GARDEN = [g for g in GARDEN if near(g)][0]

# ── the ranges ────────────────────────────────────────────────────────────────
B = math.radians(AXIS_DEG)
UX, UZ = math.sin(B), -math.cos(B)          # u: north-east along the long axis
VX, VZ = math.sin(B + math.pi / 2), -math.cos(B + math.pi / 2)  # v: south-east


def uv_rect(u0, u1, v0, v1):
    pts = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    return Polygon([(u * UX + v * VX, u * UZ + v * VZ) for u, v in pts])


# (key, u0, u1, v0, v1): claimed in this order, so each range is what is left.
# Read from Gotch's 1909 plan (see the header); in u, v metres.
CUTS = [
    ('gateTower', -40, -27.5, -20, -4.5),    # the gate tower, west corner of the north-west front
    ('eagleTower', 29.5, 50, -20, -5.5),     # the Eagle (Peveril) Tower, near the north corner
    ('chapel', -40, -16.5, 26.2, 45),        # the chapel, south corner
    ('greatHall', -3.1, 7.7, 7.5, 23),       # the great hall, between the courtyards
    ('kitchen', -3.1, 7.7, -20, 7.5),        # pantry, buttery and kitchen, north-west of the hall
    ('dining', -3.1, 7.7, 23, 45),           # the dining room and parlour, south-east of the hall
    ('longGallery', 7.7, 50, 19.5, 45),      # the long gallery range, upper courtyard's south-east side
    ('neRange', 29.5, 50, -20, 19.5),        # the north-east lodgings, upper courtyard's north-east side
    ('upperNW', 7.7, 29.5, -20, -4.6),       # the upper courtyard's north-west range
    ('lowerNW', -27.5, -3.1, -20, -4.6),     # the lower courtyard's north-west range
    ('lowerSW', -40, -27.5, -4.5, 26.2),     # the lower courtyard's south-west range
    ('lowerSE', -16.5, -3.1, 22, 45),        # the lower courtyard's south-east range
]
claimed = Polygon()
RANGES = {}
for key, u0, u1, v0, v1 in CUTS:
    part = HOUSE.intersection(uv_rect(u0, u1, v0, v1)).difference(claimed)
    part = shapely.make_valid(part)
    polys = [g for g in getattr(part, 'geoms', [part]) if g.geom_type == 'Polygon' and g.area > 2]
    assert polys, key
    poly = max(polys, key=lambda g: g.area).simplify(0.15)
    RANGES[key] = poly
    claimed = claimed.union(poly)
# OSM's outline jogs in and out along the courtyards; the bits the cut lines
# miss go to the range they share the longest wall with.
LEFT = HOUSE.difference(claimed)
for g in getattr(LEFT, 'geoms', [LEFT]):
    if g.geom_type != 'Polygon' or g.area < 0.3:
        continue
    key = max(RANGES, key=lambda k: g.buffer(0.05).intersection(RANGES[k].boundary).length)
    merged = shapely.make_valid(RANGES[key].union(g.buffer(0.02)).buffer(-0.02, join_style=2))
    RANGES[key] = max(getattr(merged, 'geoms', [merged]), key=lambda q: q.area).simplify(0.15)
left = HOUSE.difference(shapely.unary_union(list(RANGES.values()))).area
assert left < 0.01 * HOUSE.area, f'unclaimed area {left:.0f} m2'

OUTER = HOUSE.exterior
COURTS = list(HOUSE.interiors)


def faces(poly):
    """The range's walls that face out (on OSM's outer line) or onto a courtyard:
    [ax, az, bx, bz, nx, nz, kind] with n the outward normal, kind 0 = outside,
    1 = courtyard. Walls shared with the next range are left out."""
    out = []
    c = list(poly.exterior.coords)
    for (ax, az), (bx, bz) in zip(c, c[1:]):
        L = math.hypot(bx - ax, bz - az)
        if L < 0.8:
            continue
        m = Point((ax + bx) / 2, (az + bz) / 2)
        if m.distance(OUTER) < 0.35:
            kind = 0
        elif any(m.distance(r) < 0.35 for r in COURTS):
            kind = 1
        else:
            continue
        nx, nz = (bz - az) / L, -(bx - ax) / L
        if poly.contains(Point(m.x + nx * 0.3, m.y + nz * 0.3)):
            nx, nz = -nx, -nz
        out.append([round(ax, 2), round(az, 2), round(bx, 2), round(bz, 2), round(nx, 4), round(nz, 4), kind])
    return out


# ── the ground ────────────────────────────────────────────────────────────────
N = 2 ** Z
cache = {}


def merc(lat, lon):
    x = (lon + 180) / 360 * N * 256
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * N * 256
    return x, y


def tile(tx, ty):
    if (tx, ty) not in cache:
        raw = urllib.request.urlopen(TILE.format(z=Z, x=tx, y=ty), timeout=60).read()
        a = np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).astype(float)
        cache[(tx, ty)] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
    return cache[(tx, ty)]


def px(gx, gy):
    tx, ty = int(gx // 256), int(gy // 256)
    return tile(tx, ty)[int(gy - ty * 256), int(gx - tx * 256)]


def height(x, z):
    """Bilinear height (m above sea level) at x m east, z m south of the pin."""
    lat, lon = LAT0 - z / M_LAT, LON0 + x / M_LON
    gx, gy = merc(lat, lon)
    gx -= 0.5; gy -= 0.5
    ix, iy = math.floor(gx), math.floor(gy)
    fx, fy = gx - ix, gy - iy
    a, b = px(ix, iy), px(ix + 1, iy)
    c, d = px(ix, iy + 1), px(ix + 1, iy + 1)
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy


H = np.array([[height(X0 + i * STEP, Z0 + k * STEP) for i in range(NX)] for k in range(NZ)])
BASE = math.floor(H.min()) - 2
PIN = height(0, 0)

# ── the top terrace ───────────────────────────────────────────────────────────
# The house's south-east side from its east corner to its south corner, then
# OSM's retaining wall round the terrace (with its V round the fountain) back
# along the north-east retaining wall to the east corner.
def longest_line(lines, test):
    c = [g for g in lines if test(g)]
    return max(c, key=lambda g: g.length)


rw_v = longest_line(RETAINING, lambda g: g.centroid.y > 25 and g.length > 60)      # round the fountain (from the south corner)
rw_ne = longest_line(RETAINING, lambda g: g.centroid.x > 70 and 0 < g.centroid.y < 15)  # past the gazebo, north-east
rw_e = longest_line(RETAINING, lambda g: g.length < 25 and g.centroid.x > 45 and g.centroid.y < 5)  # from the east corner
oc = list(OUTER.coords)[:-1]
i_e = min(range(len(oc)), key=lambda i: math.dist(oc[i], (51.44, -11.5)))  # the house's east corner
i_s = min(range(len(oc)), key=lambda i: math.dist(oc[i], (2.29, 47.13)))   # its south corner
ring, i = [], i_e
while True:  # back round the ring: the south-east side, east corner to south corner
    ring.append(oc[i])
    if i == i_s:
        break
    i = (i - 1) % len(oc)
ring += list(rw_v.coords)                       # the wall round the terrace, its V round the fountain
ring += list(reversed(list(rw_ne.coords)[:4]))   # the gazebo's corner, back along the north-east wall
ring += list(reversed(list(rw_e.coords)))        # to the house's east corner
TERRACE = shapely.make_valid(Polygon(ring)).buffer(0)
if TERRACE.geom_type != 'Polygon':
    TERRACE = max(TERRACE.geoms, key=lambda g: g.area)
TERRACE = TERRACE.difference(HOUSE).simplify(0.2)
if TERRACE.geom_type != 'Polygon':
    TERRACE = max(TERRACE.geoms, key=lambda g: g.area)
hs = [height(x, z) for x in range(-10, 110) for z in range(-30, 70) if TERRACE.contains(Point(x, z))]
TERRACE_M = statistics.median(hs)

# The site that goes to the globe: the house and its walled garden, 3 m round.
SITE = HOUSE.union(GARDEN).buffer(3, join_style=2).simplify(0.5)
SITE = Polygon(SITE.exterior)

# ── write ─────────────────────────────────────────────────────────────────────
def pts(g, nd=2):
    return '[' + ', '.join(f'[{round(x, nd)}, {round(z, nd)}]' for x, z in g) + ']'


def ring_of(poly):
    return list(poly.exterior.coords)[:-1]


dm = np.round((H - BASE) * 10).astype(int)
rows_txt = ',\n'.join('  ' + ','.join(str(v) for v in row) for row in dm)
ground = f"""// Generated by scripts/fetch-haddon-plan.py on {date.today().isoformat()}. Do not edit by hand.
// The ground round Haddon Hall: AWS Terrain Tiles ("Terrarium", zoom {Z},
// about 2.6 m pixels here), sampled every {STEP} m round the placement pin
// ({LAT0}, {LON0}). Heights in decimetres above BASE_M, rows north to south,
// west to east within a row. Terrain Tiles attribution:
// https://github.com/tilezen/joerd/blob/master/docs/attribution.md
// United Kingdom terrain data (c) Environment Agency copyright and/or database
// right 2015. All rights reserved (Open Government Licence v3). SRTM terrain
// data courtesy of the U.S. Geological Survey.

/** Metres above sea level of height 0. */
export const BASE_M = {BASE};
/** Metres above sea level at the pin (inside the house). */
export const PIN_M = {PIN:.1f};
/** The grid: its north-west corner (x m east, z m south of the pin), spacing and size. */
export const GRID = {{ x0: {X0}, z0: {Z0}, step: {STEP}, nx: {NX}, nz: {NZ} }} as const;
/** Heights (dm above BASE_M), nz rows of nx. */
export const HEIGHTS_DM: readonly number[] = [
{rows_txt},
];
"""
with open(os.path.join(ROOT, 'src', 'data', 'haddonGround.ts'), 'w') as f:
    f.write(ground)

lines = []
for key, poly in RANGES.items():
    inset = poly.buffer(-0.55, join_style=2)
    if inset.geom_type != 'Polygon':
        inset = max(inset.geoms, key=lambda g: g.area)
    lines.append(f"  {key}: {{\n    ring: {pts(ring_of(poly))},\n    inset: {pts(ring_of(inset.simplify(0.1)))},\n"
                 f"    faces: [{', '.join('[' + ', '.join(str(v) for v in fc) + ']' for fc in faces(poly))}],\n  }},")
plan = f"""// Generated by scripts/fetch-haddon-plan.py on {date.today().isoformat()}. Do not edit by hand.
// Haddon Hall's plan in metres east (x) and south (z) of the placement pin
// ({LAT0}, {LON0}). OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0
// (https://www.openstreetmap.org/copyright), via Overture Maps {RELEASE},
// used as published. Which range is which is read from Gotch's 1909 plan (see
// the script's header): a best reading, good to a few metres.

export type Pt = readonly [number, number];
/** A wall facing out or onto a courtyard: a, b, the outward normal, kind (0 out, 1 courtyard). */
export type Face = readonly [number, number, number, number, number, number, number];
export interface Range {{ ring: readonly Pt[]; inset: readonly Pt[]; faces: readonly Face[] }}

/** The house's long axis (OSM's outline), compass bearing in degrees. */
export const AXIS_DEG = {AXIS_DEG};
/** OSM's outline of the house (relation 3134597) and its two courtyards. */
export const OUTLINE: readonly Pt[] = {pts(ring_of(HOUSE))};
export const COURTS: readonly (readonly Pt[])[] = [{', '.join(pts(list(r.coords)[:-1]) for r in COURTS)}];
/** The ranges (each a part of OSM's outline), with a ring 0.55 m in for the parapet. */
export const RANGES = {{
{chr(10).join(lines)}
}} satisfies Record<string, Range>;
export type RangeKey = keyof typeof RANGES;
/** The top (fountain) terrace below the long gallery, and its level (m above sea level). */
export const TERRACE: readonly Pt[] = {pts(ring_of(TERRACE))};
export const TERRACE_M = {TERRACE_M:.1f};
/** OSM's retaining walls and garden walls (centre lines). */
export const RETAINING: readonly (readonly Pt[])[] = [
{chr(10).join('  ' + pts(list(g.coords)) + ',' for g in RETAINING)}
];
export const GARDEN_WALLS: readonly (readonly Pt[])[] = [
{chr(10).join('  ' + pts(list(g.coords)) + ',' for g in WALLS)}
];
/** The fountain pond (OSM). */
export const POND: readonly Pt[] = {pts(ring_of(POND[0])) if POND else '[]'};
/** The walled garden (OSM), and the site that goes to the globe (the house and garden, 3 m round). */
export const GARDEN: readonly Pt[] = {pts(ring_of(GARDEN.simplify(0.3)))};
export const SITE: readonly Pt[] = {pts(ring_of(SITE), 1)};
"""
with open(os.path.join(ROOT, 'src', 'data', 'haddonPlan.ts'), 'w') as f:
    f.write(plan)
print('base', BASE, 'pin', round(PIN, 1), 'terrace', round(TERRACE_M, 1), 'ranges', {k: round(v.area) for k, v in RANGES.items()},
      'terrace area', round(TERRACE.area), 'retaining', len(RETAINING), 'walls', len(WALLS))
