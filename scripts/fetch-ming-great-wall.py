"""
fetch-ming-great-wall.py — the Ming Great Wall's whole line, Jiayu Pass to Old
Dragon's Head, from OpenStreetMap (lib/mingWallLine.ts draws it).

WHAT IT DOES
  1. Reads every wall way OpenStreetMap maps as the Great Wall (barrier=city_wall
     / historic=citywalls named 长城, "Great Wall ...", 边墙) between 92-126°E and
     35-43.5°N, from the Overture Maps copy of OpenStreetMap on Amazon S3 (the
     same source as scripts/fetch-great-wall-sections.py). Ways OSM names as
     another dynasty's wall (Han, Qin, Jin, Northern Qi, Song, Qi, Yangguan) are
     left out.
  2. Finds the line along those ways from Jiayu Pass to Old Dragon's Head,
     through the surveyed stretches the globe already stands (Badaling, Juyong
     Pass, Mutianyu, Gubeikou, Jinshanling, Simatai, Huangya Pass) and through
     the Ming garrison line between them (WAYPOINTS): the shortest path on the
     mapped ways, where any stretch OSM does not map costs GAP_COST times its
     length, so the line keeps to mapped wall wherever there is any. Breaks
     under JOIN_KM between ways (a stream, a road cut) count as wall. Where OSM
     has no wall at all, the line crosses straight to the next mapped piece and
     that piece is marked a GAP (drawn faint and dashed: it is not the wall's
     real course). Where a waypoint pass sits on a short spur, the line goes out
     to it and on from the junction (the spur is drawn once).
  3. East of Old Dragon's Head (Liaodong, on to Hushan on the Yalu) OSM maps
     only scattered stretches, with gaps of hundreds of km round the Liao
     plain: those stretches are kept as they are ('extra'), never joined up.
  4. Simplifies the line (Douglas-Peucker, SIMPLIFY_M) and writes it in
     chunks (~CHUNK_KM), each a delta-coded integer list of 1e-5 degrees, to
     public/data/ming-great-wall.json. Where the line passes through a
     surveyed stretch's window, that piece carries the stretch's model name,
     so the globe can hide it while the stretch's own model stands there.

No heights are written: the globe samples its own terrain under the line
(lib/mingWallLine.ts), as it does for the surveyed stretches (lib/gwDrape.ts).

Needs Python 3 with pyarrow, shapely, scipy and networkx (not packages of the app):
    python3 -m venv /tmp/gw && /tmp/gw/bin/pip install pyarrow shapely scipy networkx
    /tmp/gw/bin/python scripts/fetch-ming-great-wall.py
HTTPS_PROXY is honoured (pyarrow's S3 client is given it).

OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0, via Overture Maps
Foundation (release named in RELEASE).
"""
import json, math, os, re
from datetime import date

import networkx as nx
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from scipy.spatial import cKDTree

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'data', 'ming-great-wall.json')
RELEASE = '2026-11-18.0'
INFRA = f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type=infrastructure/'
BBOX = (92.0, 35.0, 125.9, 43.5)  # lon min, lat min, lon max, lat max
GAP_COST = 15.0       # an unmapped km costs fifteen mapped ones
JOIN_KM = 1.0         # breaks shorter than this between OSM ways (a stream, a road cut) are joined as wall
LIAODONG_JOIN_KM = 2.0  # Liaodong pieces this close are one stretch
GAP_LINK_KM = 260     # the longest straight crossing considered
SIMPLIFY_M = 60       # Douglas-Peucker tolerance
CHUNK_KM = 40         # the globe drapes and shows the line chunk by chunk
LAT0 = 39.0           # the routing projection's standard parallel

WALL = re.compile(r'长城|边墙|Great Wall', re.I)
NOT_MING = re.compile(r'Han dynasty|Qin dynasty|Jin dynasty|汉|秦|金界壕|金长城|北齐|齐长城|宋长城|阳关|Yangguan|战国|北魏|赵长城|燕长城', re.I)

# The surveyed stretches the globe stands (scripts/fetch-great-wall-sections.py):
# model name, pin (lat, lon), half window (m).
SECTIONS = [
    ('great-wall-jiayuguan', 39.80146, 98.21618, 600),
    ('great-wall', 40.357305, 116.011764, 1250),  # Badaling's data frame
    ('great-wall-juyongguan', 40.287778, 116.068611, 700),
    ('great-wall-mutianyu', 40.4335, 116.5635, 1000),
    ('great-wall-gubeikou', 40.6901, 117.15718, 1000),
    ('great-wall-jinshanling', 40.678766, 117.25084, 1000),
    ('great-wall-simatai', 40.6582, 117.2950, 900),
    ('great-wall-huangyaguan', 40.232265, 117.406082, 900),
    ('great-wall-laolongtou', 39.96653, 119.79549, 450),
]
# The Ming garrison line, west to east, that the route must pass (lat, lon):
# the places the wall is documented to run by. Each snaps to the nearest
# mapped wall; the route is then found BETWEEN them on the mapped ways.
WAYPOINTS = [
    ('Jiayu Pass', 39.80146, 98.21618),
    ('Shandan (Gansu garrison wall)', 38.80, 101.10),
    ('Helan Shan, Sanguankou', 38.37, 105.83),
    ('Hengcheng (start of the Hedong wall)', 38.42, 106.37),
    ('Yanchi', 37.80, 107.40),
    ('Yulin, Zhenbeitai', 38.33, 109.73),
    ('Pianguan / Laoniuwan', 39.40, 111.40),
    ('Desheng Pass, north of Datong', 40.33, 113.20),
    ('Zhangjiakou, Dajing Gate', 40.86, 114.88),
    ('Badaling', 40.357305, 116.011764),
    ('Juyong Pass', 40.287778, 116.068611),
    ('Mutianyu', 40.4335, 116.5635),
    ('Gubeikou', 40.6901, 117.15718),
    ('Jinshanling', 40.678766, 117.25084),
    ('Simatai', 40.6582, 117.2950),
    ('Huangya Pass', 40.232265, 117.406082),
    ('Xifengkou', 40.42, 118.30),
    ("Old Dragon's Head", 39.96653, 119.79549),
]
KX = 111.32 * math.cos(math.radians(LAT0))


def km(lon, lat):
    return (lon * KX, lat * 111.32)


def ll(x, y):
    return (x / KX, y / 111.32)


def read_ways():
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    ca = '/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=proxy, **({'tls_ca_file_path': ca} if ca else {}))
    data = ds.dataset(INFRA, filesystem=s3, format='parquet')
    x0, y0, x1, y1 = BBOX
    f = ((pc.field(('bbox', 'xmax')) > x0) & (pc.field(('bbox', 'xmin')) < x1) &
         (pc.field(('bbox', 'ymax')) > y0) & (pc.field(('bbox', 'ymin')) < y1) &
         (pc.field('subtype') == 'barrier'))
    rows = data.to_table(columns=['id', 'class', 'names', 'source_tags', 'geometry'], filter=f).to_pylist()
    ways, dropped = [], 0
    for r in rows:
        tags = dict(r['source_tags'] or [])
        name = ((r['names'] or {}).get('primary') or '') + ' ' + tags.get('alt_name', '')
        if not WALL.search(name):
            continue
        if NOT_MING.search(name):
            dropped += 1
            continue
        g = shapely.from_wkb(r['geometry'])
        if g.geom_type == 'LineString':
            coords = list(g.coords)
        elif g.geom_type == 'Polygon':  # a wall drawn as a closed ring: its outline
            coords = list(g.exterior.coords)
        else:
            continue
        if len(coords) >= 2:
            ways.append([km(lo, la) for lo, la, *_ in coords])
    print(f'{len(ways)} Great Wall ways kept, {dropped} named as another dynasty\'s wall left out')
    return ways


def build_graph(ways):
    G = nx.Graph()
    key = lambda p: (round(p[0], 4), round(p[1], 4))  # ~0.1 m: shared OSM nodes meet
    for w in ways:
        for a, b in zip(w, w[1:]):
            ka, kb = key(a), key(b)
            if ka != kb:
                G.add_edge(ka, kb, w=math.dist(ka, kb), gap=False)
    comp = {}
    for i, c in enumerate(nx.connected_components(G)):
        for n in c:
            comp[n] = i
    nodes = list(G.nodes)
    tree = cKDTree(nodes)
    ends = [n for n in nodes if G.degree(n) == 1]
    # Gaps: every pair of mapped pieces in reach may be crossed straight, by
    # the shortest hop from a loose end of one to any node of the other.
    best = {}
    for e in ends:
        ce = comp[e]
        for j in tree.query_ball_point(e, GAP_LINK_KM):
            n = nodes[j]
            c = comp[n]
            if c == ce:
                continue
            d = math.dist(e, n)
            k = (min(c, ce), max(c, ce))
            if k not in best or d < best[k][0]:
                best[k] = (d, e, n)
    added = 0
    for d, e, n in best.values():
        if not G.has_edge(e, n):
            G.add_edge(e, n, w=d if d < JOIN_KM else d * GAP_COST, gap=d >= JOIN_KM)
            added += 1
    print(f'graph: {G.number_of_nodes()} nodes, {len(ends)} loose ends, {added} gap links')
    return G, tree, nodes


def route(G, tree, nodes):
    snapped = []
    for name, la, lo in WAYPOINTS:
        d, j = tree.query(km(lo, la))
        snapped.append(nodes[j])
        print(f'  {name}: snapped {d:.2f} km')
    path = [snapped[0]]
    for a, b in zip(snapped, snapped[1:]):
        p = nx.shortest_path(G, a, b, weight='w')
        path.extend(p[1:])
    return path


def split_runs(G, path):
    """The path as runs of mapped wall and straight gaps: [(gap?, [pts])], and
    the JUNCTIONS where a run leaves the line already drawn (after a spur out
    to a waypoint and back), which must stay piece ends."""
    runs, seen = [], set()
    for a, b in zip(path, path[1:]):
        e = (a, b) if a < b else (b, a)
        if e in seen:  # walked back along the same wall (a spur to a waypoint)
            runs.append(None)
            continue
        seen.add(e)
        gap = G.edges[a, b]['gap']
        if runs and runs[-1] is not None and runs[-1][0] == gap and runs[-1][1][-1] == a:
            runs[-1][1].append(b)
        else:
            runs.append((gap, [a, b]))
    runs = [r for r in runs if r is not None]
    junctions = {b[1][0] for a, b in zip(runs, runs[1:]) if a[1][-1] != b[1][0]}
    return runs, junctions


def simplify(pts):
    if len(pts) < 3:
        return pts
    return list(shapely.LineString(pts).simplify(SIMPLIFY_M / 1000).coords)


def length(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def section_of(x, y):
    lon, lat = ll(x, y)
    for model, plat, plon, half in SECTIONS:
        dx = (lon - plon) * 111_320 * math.cos(math.radians(plat))
        dz = (lat - plat) * 111_320
        if abs(dx) <= half and abs(dz) <= half:
            return model
    return None


def pieces(pts, gap, cuts=frozenset()):
    """Cut a run at the surveyed windows, at the junctions (`cuts`) and into
    chunks of about CHUNK_KM."""
    out, cur, cur_sec, acc = [], [pts[0]], section_of(*pts[0]) if not gap else None, 0.0
    # densify a little so window edges cut cleanly (every 100 m)
    dense = [(pts[0], False)]
    for a, b in zip(pts, pts[1:]):
        n = max(1, math.ceil(math.dist(a, b) / 0.1)) if not gap else 1
        dense.extend(((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), False) for i in range(1, n))
        dense.append((b, b in cuts))
    for p, cut in dense[1:]:
        sec = section_of(*p) if not gap else None
        acc += math.dist(cur[-1], p)
        cur.append(p)
        if sec != cur_sec or acc >= CHUNK_KM or cut:
            out.append((cur_sec, cur))
            cur, cur_sec, acc = [p], sec, 0.0
    if len(cur) > 1:
        out.append((cur_sec, cur))
    return [(s, simplify(c)) for s, c in out]


def encode(pts):
    flat, px, py = [], 0, 0
    for x, y in pts:
        lon, lat = ll(x, y)
        ix, iy = round(lon * 1e5), round(lat * 1e5)
        flat += [ix - px, iy - py]
        px, py = ix, iy
    return flat


def liaodong(G, path):
    """East of Old Dragon's Head: the Liaodong stretches OSM maps, kept as they
    are (pieces joined only across breaks under LIAODONG_JOIN_KM)."""
    near = G.edge_subgraph([(a, b) for a, b, d in G.edges(data=True)
                            if not d['gap'] or math.dist(a, b) < LIAODONG_JOIN_KM])
    used, x_east, out = set(path), km(119.80, 40)[0], []
    for c in nx.connected_components(near):
        if c & used or min(n[0] for n in c) < x_east:
            continue
        merged = shapely.line_merge(shapely.MultiLineString([list(e) for e in near.subgraph(c).edges]))
        for w in getattr(merged, 'geoms', [merged]):
            pts = list(w.coords)
            if length(pts) >= 0.3:
                out.append(pts)
    return out


def main():
    ways = read_ways()
    G, tree, nodes = build_graph(ways)
    path = route(G, tree, nodes)
    runs, junctions = split_runs(G, path)
    chunks, mapped_km, gap_km, gaps = [], 0.0, 0.0, []
    for gap, pts in runs:
        L = length(pts)
        if gap:
            gap_km += L
            gaps.append(round(L, 1))
        else:
            mapped_km += L
        for sec, p in pieces(pts, gap, junctions):
            if len(p) < 2:
                continue
            c = {'p': encode(p)}
            if gap:
                c['gap'] = 1
            if sec:
                c['under'] = sec
            chunks.append(c)
    east = liaodong(G, path)
    extra_km = sum(length(p) for p in east)
    extra = [{'p': encode(simplify(p)), 'extra': 1} for p in east]
    verts = sum(len(c['p']) // 2 for c in chunks + extra)
    print(f'line: {mapped_km:.0f} km on mapped wall, {gap_km:.0f} km across {len(gaps)} unmapped gaps '
          f'(largest {sorted(gaps)[-5:]}), {extra_km:.0f} km of Liaodong stretches; '
          f'{len(chunks) + len(extra)} pieces, {verts} vertices')
    doc = {
        'about': ("The Ming Great Wall's line from Jiayu Pass to Old Dragon's Head, and the stretches "
                  "of the Liaodong wall mapped east of it. Built by scripts/fetch-ming-great-wall.py "
                  f"on {date.today().isoformat()} from OpenStreetMap wall ways (Overture Maps release {RELEASE}). "
                  "Coordinates: delta-coded integers of 1e-5 degrees, lon then lat. "
                  "'gap': OpenStreetMap maps no wall here; a straight crossing, not the wall's course. "
                  "'under': the surveyed stretch (globe model) this piece lies inside. "
                  "'extra': a mapped Liaodong stretch, not joined to the line."),
        'licence': 'Data (c) OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright), via Overture Maps Foundation.',
        'km': {'mapped': round(mapped_km), 'gaps': round(gap_km), 'liaodong': round(extra_km)},
        'pieces': chunks + extra,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')


if __name__ == '__main__':
    main()
