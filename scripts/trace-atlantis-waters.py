#!/usr/bin/env python3
"""trace-atlantis-waters.py — bakes src/lib/atlantisTerrain.ts.

"Plato's Atlantis, imagined" lays its waters on REAL low ground round the
Richat Structure. This reads open elevation tiles (Terrain Tiles on AWS,
"terrarium" PNGs; over Mauritania that is NASA/USGS SRTM, ~30 m), walks each
river down the valleys between a few way points read off the satellite photo
(least cost: stay in the valley, do not climb), and writes:

  RIVERS    centre lines, km east/north of the city's centre
  OUTFLOW   the outflow, from the city's outer moat to the raised coast
  FALLS     where each northern river drops off the plateau, stepped, metres
  GROUND_M  ground heights round the city, for the model's plain

Needs numpy and pillow. Tiles are cached in the folder given as argv[1].
    python3 scripts/trace-atlantis-waters.py /tmp/tiles
"""
import concurrent.futures as cf
import heapq, json, math, os, sys, urllib.request
import numpy as np
from PIL import Image

CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/atlantis-tiles'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'atlantisTerrain.ts')
# The centre of the circle that best fits the inner ridge (crest 6.5 km out).
LAT, LON = 21.121, -11.400
KY = 111.32
KX = KY * math.cos(math.radians(LAT))
COAST = (21.006, -13.271)  # RAISED_COAST in atlantisVision.ts
EXIT = 228                 # bearing of the canal: the pale groove that breaches the outer ridge (387 m)
MOAT_KM = 8.0


def tile(z, x, y):
    p = os.path.join(CACHE, f'dem-{z}-{x}-{y}.png')
    if not os.path.exists(p):
        u = f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png'
        with urllib.request.urlopen(u, timeout=40) as r, open(p, 'wb') as f:
            f.write(r.read())
    a = np.asarray(Image.open(p).convert('RGB')).astype(float)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def sampler(z, n, s, w, e):
    N = 2 ** z
    fy = lambda la: (1 - np.arcsinh(np.tan(np.radians(la))) / np.pi) / 2 * N
    fx = lambda lo: (np.asarray(lo) + 180) / 360 * N
    X0, X1, Y0, Y1 = int(fx(w)), int(fx(e)), int(fy(n)), int(fy(s))
    a = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256))
    js = [(x, y) for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)]
    with cf.ThreadPoolExecutor(12) as ex:
        for (x, y), t in zip(js, ex.map(lambda j: tile(z, *j), js)):
            a[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = t

    def f(la, lo):
        px, py = (fx(lo) - X0) * 256 - .5, (fy(la) - Y0) * 256 - .5
        ix, iy = np.floor(px).astype(int), np.floor(py).astype(int)
        u, v = px - ix, py - iy
        return (a[iy, ix] * (1 - u) + a[iy, ix + 1] * u) * (1 - v) + (a[iy + 1, ix] * (1 - u) + a[iy + 1, ix + 1] * u) * v
    return f


def box_mean(g, n):
    n |= 1
    p = np.pad(g, n // 2 + 1, mode='edge')[:-1, :-1].cumsum(0).cumsum(1)
    return (p[n:, n:] - p[:-n, n:] - p[n:, :-n] + p[:-n, :-n]) / n ** 2


MOVES = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1),
         (1, 2), (2, 1), (-1, 2), (2, -1), (1, -2), (-2, 1), (-1, -2), (-2, -1)]


class Land:
    def __init__(s, x0, x1, y0, y1, d, z):
        s.xs, s.ys, s.d = np.arange(x0, x1, d), np.arange(y0, y1, d), d
        U, V = np.meshgrid(s.xs, s.ys)
        la, lo = LAT + V / KY, LON + U / KX
        s.g = sampler(z, la.max() + .05, la.min() - .05, lo.min() - .05, lo.max() + .05)(la, lo)
        s.t = s.g - box_mean(s.g, int(1 / d))

    def ij(s, p):
        return int(round((p[1] - s.ys[0]) / s.d)), int(round((p[0] - s.xs[0]) / s.d))

    def h(s, p):
        return float(s.g[s.ij(p)])

    def leg(s, a, b, valley, climb, high, pad):
        S, T = s.ij(a), s.ij(b)
        pad = int(pad / s.d)
        lo = [max(0, min(S[k], T[k]) - pad) for k in (0, 1)]
        hi = [min(s.g.shape[k], max(S[k], T[k]) + pad) for k in (0, 1)]
        dist, prev, q = {S: 0}, {}, [(0, S)]
        while q:
            d, c = heapq.heappop(q)
            if c == T:
                break
            if d > dist[c]:
                continue
            for di, dj in MOVES:
                n = (c[0] + di, c[1] + dj)
                if not (lo[0] <= n[0] < hi[0] and lo[1] <= n[1] < hi[1]):
                    continue
                m = math.hypot(di, dj) * s.d
                up = max(0, s.g[n] - s.g[c]) / 1000 / m
                nd = d + m * (1 + max(0, valley * (s.t[n] + 12)) + climb * up + high * max(0, s.g[n] - 380))
                if nd < dist.get(n, 1e18):
                    dist[n], prev[n] = nd, c
                    heapq.heappush(q, (nd, n))
        p = [T]
        while p[-1] != S:
            p.append(prev[p[-1]])
        return [(float(s.xs[j]), float(s.ys[i])) for i, j in p[::-1]]

    def route(s, way, valley=.12, climb=30, high=0, pad=4):
        out = [way[0]]
        for a, b in zip(way, way[1:]):
            out += s.leg(a, b, valley, climb, high, pad)[1:-1] + [b]
        return out


def smooth(p, n):
    q, k = np.array(p), n // 2
    pad = np.vstack([[2 * q[0] - q[min(i, len(q) - 1)] for i in range(k, 0, -1)], q,
                     [2 * q[-1] - q[max(-1 - i, -len(q))] for i in range(1, k + 1)]])
    r = np.stack([np.convolve(pad[:, c], np.ones(n) / n, 'valid') for c in (0, 1)], 1)
    r[0], r[-1] = q[0], q[-1]
    return r


def resample(p, step):
    p = np.array(p)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    t = np.linspace(0, s[-1], max(2, int(round(s[-1] / step)) + 1))
    return np.stack([np.interp(t, s, p[:, c]) for c in (0, 1)], 1)


# Way points, km east/north of the centre, read off the photo and the relief.
WAY = {
    'north': [(3.4, 27.3), (1.6, 22.8), (-.2, 18.9), (-.5, 16.8), (.4, 13.1)],
    'northFeeder': [(.4, 13.1), (-.2, 9.9), (-.1, 8.0)],
    'northwest': [(-18.6, 21.8), (-16.1, 17.8), (-13.1, 15.5), (-9.8, 12.1), (-8.7, 9.7)],
    'northwestBranch': [(-18.1, 12.8), (-13.8, 12.7), (-9.8, 12.1)],
    'northNorthwest': [(-4.0, 25.3), (-3.2, 20.8), (-4.5, 16.3), (-3.6, 13.9), (-1.8, 12.4)],
    'northNortheast': [(4.4, 26.3), (6.5, 20.8), (6.2, 16.5), (8.4, 13.4), (9.8, 11.1)],
    'northNortheastBranch': [(10.9, 25.3), (9.2, 20.3), (8.6, 17.1), (6.5, 15.4)],
    'farNortheast': [(20.4, 23.3), (15.7, 19.8), (13.8, 16.7), (15.4, 13.1), (18.4, 9.9), (21, 5.5), (22, 1.1),
                     (20.8, -3.8), (17.8, -9.0), (12.2, -12.6)],
    'eastArc': [(-1.8, 12.4), (.4, 13.1), (4.4, 12.5), (9.8, 11.1), (13.9, 7.8), (16.2, 3.6), (16.8, -.6), (15.6, -6.8), (12.2, -12.6)],
    'southArc': [(12.2, -12.6), (6.4, -14.4), (.6, -15.0), (-5, -15.4), (-10.6, -16.6), (-14.6, -18.6)],
    'westArc': [(-8.7, 9.7), (-11, 4.5), (-12.3, -2), (-12, -7.4), (-12.6, -12), (-14.6, -18.6)],
}
STEP = {'north': .8, 'eastArc': 1.4, 'southArc': 1.4, 'westArc': 1.4}


def main():
    os.makedirs(CACHE, exist_ok=True)
    near = Land(-30, 26, -50, 29, .08, 12)
    rivers = {k: smooth(near.route(w), 9) for k, w in WAY.items()}

    # The outflow: straight out through the south-west groove, down the mesa's eastern
    # flank, round its southern tip, west under the plateau, over its lowest
    # practical saddle and on to the raised coast.
    a = math.radians(EXIT)
    ray = [(math.sin(a) * r, math.cos(a) * r) for r in np.arange(MOAT_KM, 12.3, .6)]
    first = near.route([ray[-1], (-14.6, -17.6), (-17.2, -23.5), (-18.6, -33), (-21, -41.5), (-27, -45)], climb=60)
    far = Land(-215, 10, -75, 30, .5, 9)
    coast = ((COAST[1] - LON) * KX, (COAST[0] - LAT) * KY)
    rest = far.route([(-27, -45), (-69, -55), coast], valley=.02, climb=12, high=.02, pad=60)
    flow = resample(np.vstack([smooth(first, 13), smooth(rest, 31)[1:]]), .4)
    keep = np.vstack([ray, resample(smooth(flow, 9), 2.2)[1:]])
    print('outflow heights', [round((near if i < 28 else far).h(p)) for i, p in enumerate(keep)])

    # FALLS: the steepest stretch of each river's way off the plateau, as steps.
    falls = []
    for k, p in rivers.items():
        if not k.startswith('n') and not k.startswith('far') or k == 'northFeeder':
            continue
        p = resample(p, .1)
        # The water's own profile never climbs.
        h = np.minimum.accumulate([near.h(q) for q in p])
        m = 16  # 1.6 km
        i = int(np.argmax(h[:-m] - h[m:]))
        rows = [[round(float(p[j][0]), 2), round(float(p[j][1]), 2), round(float(h[j]))] for j in range(i, i + m + 1, 4)]
        print('fall', k, rows)
        falls.append({'river': k, 'steps': rows})

    radii = np.arange(7.5, 13.01, .25)
    bear = np.arange(0, 360, 5)
    ground = [[round(near.h((math.sin(math.radians(b)) * r, math.cos(math.radians(b)) * r))) for b in bear] for r in radii]
    fmt = lambda p: '[' + ', '.join(f'[{x:.2f}, {y:.2f}]' for x, y in p) + ']'
    out = [
        '// GENERATED by scripts/trace-atlantis-waters.py: do not edit by hand.',
        '// Elevation: Terrain Tiles on AWS (NASA/USGS SRTM over Mauritania), see NOTICE.',
        '/** Kilometres east and north of the city\'s centre. */',
        'export type Km = [number, number];',
        'export const RIVERS: Record<string, Km[]> = {',
        *[f'  {k}: {fmt(resample(p, STEP.get(k, .8)))},' for k, p in rivers.items()], '};',
        '/** The outflow, from the outer moat to the raised coast. */',
        f'export const OUTFLOW: Km[] = {fmt(keep)};',
        '/** Each northern river\'s drop off the plateau: [east km, north km, ground m]. */',
        'export const FALLS: Array<{ river: string; steps: Array<[number, number, number]> }> = [',
        *[f"  {{ river: '{f['river']}', steps: {json.dumps(f['steps'])} }}," for f in falls], '];',
        '/** Ground (m) round the city: a row per radius from 7.5 km in 0.25 km',
        ' * steps, a column per 5 degrees of bearing. */',
        'export const GROUND_M: number[][] = [', *[f'  {json.dumps(r, separators=(",", ":"))},' for r in ground], '];', '']
    with open(OUT, 'w') as f:
        f.write('\n'.join(out))


main()
