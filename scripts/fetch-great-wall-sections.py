"""
fetch-great-wall-sections.py — the real line, watchtowers and ground of each
Great Wall section the globe models (src/components/greatWallSections.ts).

WHY. Every section model stands on surveyed ground, not an invented ridge:

  1. the wall's line: OpenStreetMap's wall ways (barrier=city_wall /
     historic=citywalls), read from the Overture Maps copy of OpenStreetMap on
     Amazon S3 (base theme, infrastructure, subtype "barrier") and clipped to a
     square window round each section's pin;
  2. the watchtowers: OpenStreetMap's defensive towers (man_made=tower,
     tower:type=defense) in the same window, from the same Overture copy;
  3. the ground: AWS Terrain Tiles ("Terrarium", Mapzen/Linux Foundation, on
     S3), zoom 14 (about 7 m pixels; the data under them is SRTM 30 m in China).

It also writes Badaling's surveyed profile (src/data/greatWallProfile.ts) in
the format scripts/fetch-great-wall-profile.mjs writes, for when the Overpass
API that script uses cannot be reached (Dec 2026: it could not, Overture could).

Output: src/data/greatWallSections.ts and src/data/greatWallProfile.ts
(committed, so the models rebuild without the network).

Needs Python 3 with pyarrow, shapely and pillow (not packages of the app):
    python3 -m venv /tmp/gw && /tmp/gw/bin/pip install pyarrow shapely pillow
    /tmp/gw/bin/python scripts/fetch-great-wall-sections.py
HTTPS_PROXY is honoured (pyarrow's S3 client is given it).

OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0, via Overture Maps
Foundation (release named in RELEASE). Terrain Tiles: see
https://github.com/tilezen/joerd/blob/master/docs/attribution.md (SRTM: NASA).
"""
import base64, io, json, math, os, re, struct, sys, time, urllib.request
from datetime import date

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RELEASE = '2026-11-18.0'
INFRA = f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type=infrastructure/'
BUILDINGS = f'overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type=building/'
# Named buildings kept for the models: gate towers, corner and arrow towers,
# barbicans, platforms (the Cloud Platform, Old Dragon's Head), the Jade Gate
# fort, the Sea God temple. Other buildings (shops, ticket halls) are left out.
KEEP = ('楼', '台', '门', '瓮城', '老龙头', '玉门关', '海神庙')
TILE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
Z = 14

# key: (pin lat, pin lon, half window m, grid cells per side, what the pin is,
#       wall half-width m, closing radius m). The wall's footprint is the OSM
# lines buffered by the half-width; the closing radius fills the gap where
# OpenStreetMap draws BOTH faces of a thick wall (Jiayuguan, Old Dragon's
# Head) instead of its centre line, so the two faces become one wall.
SECTIONS = {
    'mutianyu':    (40.4335, 116.5635, 1000, 60, 'between Tower 14 and Zhengguantai (Wikidata Q212610 is 0.5 km north-west)', 3.0, 2),
    'jinshanling': (40.678766, 117.25084, 1000, 60, 'Wikidata Q1689619 (Jinshanling)', 2.8, 2),
    'simatai':     (40.6582, 117.2950, 900, 60, 'the east ridge, Jiangjun Tower to Wangjing Tower (Wikidata Q2287033 is 1.1 km west)', 2.2, 1.5),
    'juyongguan':  (40.287778, 116.068611, 700, 56, 'Wikidata Q1330063 (Juyong Pass)', 3.2, 2),
    'jiayuguan':   (39.80146, 98.21618, 600, 48, 'Wikidata Q1193122 (Jiayu Pass)', 2.2, 3),
    'laolongtou':  (39.96653, 119.79549, 450, 45, "Wikidata Q55179020 (Old Dragon's Head)", 1.5, 5.5),
    'gubeikou':    (40.6901, 117.15718, 1000, 60, 'Wikidata Q174041 (Gubeikou town)', 2.8, 2),
    'huangyaguan': (40.232265, 117.406082, 900, 60, 'Wikidata Q844327 (Huangya Pass)', 2.8, 2),
    # The Han wall west of the Jade Gate: the pin is the middle of the OSM way
    # named "汉长城 Han Great Wall" (the stretch kept for visitors).
    'han-wall':    (40.35631, 93.81483, 450, 30, 'OpenStreetMap way named 汉长城 Han Great Wall', 1.6, 1),
    # Xiaofangpan, the small square fort known as the Jade Gate (Yumen Pass):
    # no wall mapped, the fort is built from its documented size.
    'yumenguan':   (40.35356, 93.86410, 120, 16, 'the fort mapped as 玉门关 in OpenStreetMap (Wikidata Q1324562 is 155 m south)', 2, 1),
}
BADALING = (40.36, 116.02)  # the repo's existing pin (lib/globeModels.ts)
# The Badaling visitor wall (North 1-12 towers, South 1-7 towers) runs 0.3-1.7 km
# west of that pin, so its section is windowed on the middle of the wall: the
# pin of the DATA frame sits 700 m west and 300 m south of the old pin. Only the
# globe's drape uses it (lib/gwDrape.ts); the workshop model keeps its own ridge.
SECTIONS['badaling'] = (40.357305, 116.011764, 1250, 60, 'the middle of the Badaling visitor wall (North 8 to South 4 towers), 0.9 km WSW of the old Badaling pin', 3.0, 2)

proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca = '/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=proxy, **({'tls_ca_file_path': ca} if ca else {}))
DATA = ds.dataset(INFRA, filesystem=s3, format='parquet')
BLDG = ds.dataset(BUILDINGS, filesystem=s3, format='parquet')


def named_buildings(lat0, lon0, half, to_xz):
    dlat, dlon = half / 111_320, half / (111_320 * math.cos(math.radians(lat0)))
    f = ((pc.field(('bbox', 'xmax')) > lon0 - dlon) & (pc.field(('bbox', 'xmin')) < lon0 + dlon) &
         (pc.field(('bbox', 'ymax')) > lat0 - dlat) & (pc.field(('bbox', 'ymin')) < lat0 + dlat))
    out = []
    for r in BLDG.to_table(columns=['names', 'geometry'], filter=f).to_pylist():
        nm = (r['names'] or {}).get('primary') or ''
        g = shapely.from_wkb(r['geometry'])
        if not nm or not any(k in nm for k in KEEP) or g.geom_type != 'Polygon' or any(k in nm for k in ('售票', '检票', '餐厅', '商店')):
            continue
        ring = [to_xz(la, lo) for lo, la in list(g.exterior.coords)[:-1]]
        poly = shapely.Polygon(ring).simplify(0.3)
        c = poly.centroid
        if abs(c.x) > half or abs(c.y) > half:
            continue
        out.append([nm, [[round(x, 1), round(z, 1)] for x, z in list(poly.exterior.coords)[:-1]]])
    return out


def frame(lat0, lon0):
    kx = 111_320 * math.cos(math.radians(lat0))
    # scene frame: x east, z SOUTH (real north is -Z)
    return (lambda lat, lon: ((lon - lon0) * kx, -(lat - lat0) * 111_320)), (lambda x, z: (lat0 - z / 111_320, lon0 + x / kx))


def overture(lat0, lon0, half):
    dlat, dlon = (half + 200) / 111_320, (half + 200) / (111_320 * math.cos(math.radians(lat0)))
    f = ((pc.field(('bbox', 'xmax')) > lon0 - dlon) & (pc.field(('bbox', 'xmin')) < lon0 + dlon) &
         (pc.field(('bbox', 'ymax')) > lat0 - dlat) & (pc.field(('bbox', 'ymin')) < lat0 + dlat) &
         ((pc.field('subtype') == 'barrier') | (pc.field('subtype') == 'tower')))
    return DATA.to_table(columns=['id', 'subtype', 'class', 'names', 'source_tags', 'geometry'], filter=f).to_pylist()


# ── the ground ──────────────────────────────────────────────────────────────
_tiles = {}


def tile(x, y):
    if (x, y) not in _tiles:
        url = TILE.format(z=Z, x=x, y=y)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(url, timeout=60) as r:
                    _tiles[(x, y)] = Image.open(io.BytesIO(r.read())).convert('RGB').load()
                break
            except Exception as e:  # noqa: BLE001
                print('  tile retry', url, e)
                time.sleep(2 * 2 ** attempt)
        else:
            raise RuntimeError('terrain tile failed: ' + url)
    return _tiles[(x, y)]


def elev(lat, lon):
    """Bilinear height (m) from the Terrarium tiles at zoom Z."""
    n = 2 ** Z
    fx = (lon + 180) / 360 * n * 256
    s = math.sin(math.radians(lat))
    fy = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n * 256
    fx -= 0.5; fy -= 0.5
    x0, y0 = math.floor(fx), math.floor(fy)
    tx, ty = fx - x0, fy - y0

    def px(X, Y):
        r, g, b = tile(X // 256, Y // 256)[X % 256, Y % 256]
        return r * 256 + g + b / 256 - 32768
    return ((px(x0, y0) * (1 - tx) + px(x0 + 1, y0) * tx) * (1 - ty) +
            (px(x0, y0 + 1) * (1 - tx) + px(x0 + 1, y0 + 1) * tx) * ty)


# ── lines ───────────────────────────────────────────────────────────────────
def clip(pts, half):
    """Pieces of a polyline inside the square |x|,|z| <= half (boundary crossings cut)."""
    box = shapely.box(-half, -half, half, half)
    g = shapely.LineString(pts).intersection(box)
    parts = [g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', []))
    return [list(p.coords) for p in parts if p.geom_type == 'LineString' and p.length > 15]


def resample(pts, step):
    line = shapely.LineString(pts)
    n = max(1, round(line.length / step))
    return [line.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]


def merge(lines):
    """Join pieces whose ends meet (OSM splits a wall into many ways)."""
    m = shapely.line_merge(shapely.MultiLineString(lines))
    return [list(g.coords) for g in ([m] if m.geom_type == 'LineString' else m.geoms)]


def section(key, lat0, lon0, half, n, what, wall_half, close_r):
    to_xz, to_ll = frame(lat0, lon0)
    rows = overture(lat0, lon0, half)
    raw, towers, ways = [], [], set()
    for r in rows:
        g = shapely.from_wkb(r['geometry'])
        if r['subtype'] == 'barrier' and r['class'] == 'city_wall' and g.geom_type in ('LineString', 'Polygon'):
            coords = g.coords if g.geom_type == 'LineString' else g.exterior.coords
            pts = [to_xz(la, lo) for lo, la in coords]
            for piece in clip(pts, half):
                raw.append(piece)
                ways.add(r['id'])
        elif r['subtype'] == 'tower' and r['class'] == 'defensive':
            p = g.representative_point()
            x, z = to_xz(p.y, p.x)
            if abs(x) <= half and abs(z) <= half:
                nm = (r['names'] or {}).get('primary') or ''
                towers.append([round(x, 1), round(z, 1), nm])
    lines = []
    for ln in merge(raw) if raw else []:
        pts = resample(ln, 8)
        lines.append([[round(x, 1), round(z, 1), round(elev(*to_ll(x, z)), 1)] for x, z in pts])
    # The wall's footprint: the lines buffered and merged, gaps closed.
    walls = []
    if raw:
        foot = shapely.unary_union([shapely.LineString(l).buffer(wall_half + close_r, cap_style='flat', join_style='mitre', mitre_limit=3) for l in raw])
        foot = foot.buffer(-close_r, join_style='mitre', mitre_limit=3).intersection(shapely.box(-half, -half, half, half))
        polys = [foot] if foot.geom_type == 'Polygon' else [g for g in getattr(foot, 'geoms', []) if g.geom_type == 'Polygon']
        for poly in polys:
            poly = poly.simplify(0.4)
            if poly.is_empty or poly.area < 20:
                continue
            rings = []
            for ring in [poly.exterior, *poly.interiors]:
                if shapely.Polygon(ring).area < 12:
                    continue
                pts = list(ring.coords)[:-1]
                dense = []
                for a, b in zip(pts, pts[1:] + pts[:1]):
                    k = max(1, math.ceil(math.dist(a, b) / 6))
                    dense += [(a[0] + (b[0] - a[0]) * t / k, a[1] + (b[1] - a[1]) * t / k) for t in range(k)]
                rings.append([[round(x, 1), round(z, 1), round(elev(*to_ll(x, z)), 1)] for x, z in dense])
            walls.append(rings)
    # The ground: an (n+1) x (n+1) grid over the window, north row first.
    grid = []
    for j in range(n + 1):
        for i in range(n + 1):
            x, z = -half + 2 * half * i / n, -half + 2 * half * j / n
            grid.append(elev(*to_ll(x, z)))
    lo = math.floor(min(grid))
    packed = base64.b64encode(b''.join(struct.pack('<H', max(0, min(65535, round((h - lo) * 10)))) for h in grid)).decode()
    buildings = named_buildings(lat0, lon0, half, to_xz)
    for b in buildings:
        c = shapely.Polygon(b[1]).centroid
        b.append(round(elev(*to_ll(c.x, c.y)), 1))
    pin_e = elev(lat0, lon0)
    tot = sum(shapely.LineString([p[:2] for p in l]).length for l in lines)
    print(f'{key}: {len(ways)} way(s), {len(lines)} line(s), {tot:.0f} m of wall, {len(walls)} footprint(s) {sum(len(r) for w in walls for r in w)} pts, {len(towers)} tower(s), {len(buildings)} named building(s), '
          f'ground {min(grid):.0f}-{max(grid):.0f} m, pin {pin_e:.0f} m')
    return {
        'pin': {'lat': lat0, 'lon': lon0, 'elevM': round(pin_e, 1), 'what': what},
        'half': half, 'n': n, 'base': lo, 'dem': packed,
        'lines': lines, 'walls': walls, 'towers': towers, 'buildings': buildings,
    }


def badaling():
    """Badaling's profile, as scripts/fetch-great-wall-profile.mjs would write it."""
    lat0, lon0 = BADALING
    to_xz, to_ll = frame(lat0, lon0)
    rows = overture(lat0, lon0, 900)
    lines = []
    for r in rows:
        g = shapely.from_wkb(r['geometry'])
        if r['subtype'] == 'barrier' and r['class'] == 'city_wall' and g.geom_type == 'LineString':
            pts = [to_xz(la, lo) for lo, la in g.coords]
            if min(math.hypot(*p) for p in pts) < 900:
                lines.append(pts)
    merged = merge(lines)
    pin = shapely.Point(0, 0)
    best = min(merged, key=lambda l: shapely.LineString(l).distance(pin))
    line = shapely.LineString(best)
    s_pin, off = line.project(pin), line.distance(pin)
    if off > 300:
        raise RuntimeError(f'nearest Badaling wall is {off:.0f} m from the pin')
    s0 = max(0, min(s_pin - 370, line.length - 740)); s1 = min(line.length, s0 + 740)
    ss = [s0 + k * 10 for k in range(int((s1 - s0) // 10) + 1)] + [s1]
    path = []
    for s in ss:
        x, z = line.interpolate(s).coords[0]
        la, lo = to_ll(x, z)
        path.append([round(la, 6), round(lo, 6), round(elev(la, lo), 1)])
    pin_e = elev(lat0, lon0)
    print(f'badaling: {s1 - s0:.0f} m of wall, {off:.0f} m from the pin, ground '
          f'{min(p[2] for p in path):.0f}-{max(p[2] for p in path):.0f} m, pin {pin_e:.0f} m')
    src = (f'OpenStreetMap wall ways via Overture Maps {RELEASE} (© OpenStreetMap contributors, ODbL); heights: '
           f'AWS Terrain Tiles (Terrarium z{Z}; SRTM 30 m, NASA); fetched {date.today().isoformat()} by '
           f'scripts/fetch-great-wall-sections.py')
    body = '\n'.join(f'    [{p[0]}, {p[1]}, {p[2]}],' for p in path)
    ts = f'''/**
 * greatWallProfile.ts — the surveyed line and heights of the Badaling wall,
 * written by scripts/fetch-great-wall-profile.mjs (OpenStreetMap's wall way,
 * heights from a 30 m DEM), or by scripts/fetch-great-wall-sections.py when the
 * Overpass API cannot be reached. While `path` is null the model keeps its
 * representative ridge.
 */
export interface GreatWallProfile {{
  /** Where the line and heights came from, and when. */
  source: string | null;
  /** The pin and the ground height (m above sea level) under it. */
  pin: {{ lat: number; lon: number; elevM: number }} | null;
  /** The wall's crest, about every 10 m: [lat, lon, ground m above sea level]. */
  path: Array<[number, number, number]> | null;
}}

export const GREAT_WALL_PROFILE: GreatWallProfile = {{
  source: {json.dumps(src, ensure_ascii=False)},
  pin: {{ lat: {lat0}, lon: {lon0}, elevM: {round(pin_e, 1)} }},
  path: [
{body}
  ],
}};
'''
    with open(os.path.join(ROOT, 'src', 'data', 'greatWallProfile.ts'), 'w') as f:
        f.write(ts)


def main():
    only = [a.split('=', 1)[1] for a in sys.argv if a.startswith('--only=')]
    keys = only[0].split(',') if only else list(SECTIONS)
    out = {k: section(k, *SECTIONS[k]) for k in keys}
    if only:
        # Merge into the committed file instead of re-fetching every section.
        path = os.path.join(ROOT, 'src', 'data', 'greatWallSections.ts')
        old = open(path).read()
        m = old.index('export const GW_SECTIONS: Record<string, WallSectionData> = ') + len('export const GW_SECTIONS: Record<string, WallSectionData> = ')
        prev = json.loads(old[m:old.rindex(';')])
        prev.update(out)
        out = prev
        msrc = re.search(r'GW_SECTIONS_SOURCE = (".*?");', old)
        keep_src = json.loads(msrc.group(1)) + f'; {",".join(keys)} re-fetched {date.today().isoformat()} (--only)'
    src = (f'OpenStreetMap (© OpenStreetMap contributors, ODbL) via Overture Maps {RELEASE}; ground: AWS Terrain '
           f'Tiles (Terrarium z{Z}, SRTM 30 m); fetched {date.today().isoformat()} by scripts/fetch-great-wall-sections.py')
    if only:
        src = keep_src
    ts = ('/**\n * greatWallSections.ts — the surveyed wall lines, watchtowers and ground of each\n'
          ' * Great Wall section model, written by scripts/fetch-great-wall-sections.py.\n'
          ' * Do not edit by hand: re-run the script.\n *\n'
          ' * Frame: metres from the pin, x east, z SOUTH (real north is -Z), y up.\n'
          ' * lines: the wall, every ~8 m: [x, z, ground m above sea level].\n'
          ' * walls: footprints (the lines buffered to the wall\'s width, merged), outline first then holes.\n'
          ' * towers: OpenStreetMap defensive towers: [x, z, name].\n'
          ' * buildings: named OpenStreetMap building footprints (gate towers, platforms, the Jade Gate fort).\n'
          ' * dem: (n+1)^2 little-endian uint16 heights in decimetres above `base`,\n'
          ' *   north row first, west to east, over the square |x|,|z| <= half.\n */\n'
          'export interface WallSectionData {\n'
          '  pin: { lat: number; lon: number; elevM: number; what: string };\n'
          '  half: number;\n  n: number;\n  base: number;\n  dem: string;\n'
          '  lines: Array<Array<[number, number, number]>>;\n'
          '  /** The wall footprints: [outline, ...holes], each [x, z, ground]. */\n'
          '  walls: Array<Array<Array<[number, number, number]>>>;\n'
          '  towers: Array<[number, number, string]>;\n'
          '  /** Named building footprints from OpenStreetMap: [name, outline [x, z][], ground at its middle]. */\n'
          '  buildings: Array<[string, Array<[number, number]>, number]>;\n}\n\n'
          f'export const GW_SECTIONS_SOURCE = {json.dumps(src, ensure_ascii=False)};\n\n'
          'export const GW_SECTIONS: Record<string, WallSectionData> = ' +
          json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'src', 'data', 'greatWallSections.ts'), 'w') as f:
        f.write(ts)
    # Badaling stays representative: its nearest mapped wall is 294 m from the
    # pin and only 652 m long, too near the profile script's own 300 m guard to
    # trust. --badaling writes it anyway, for a person to check.
    if '--badaling' in sys.argv:
        badaling()


if __name__ == '__main__':
    main()
