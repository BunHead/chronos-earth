"""Regenerate inventory.csv and the generated tables in README.md.

Usage: python3 make_tables.py   (from this folder)

README.md holds three generated blocks between HTML comment markers:
inventory, ruins and ranking. Everything outside the markers is hand-written.
"""
import csv
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inventory_data import ROWS, RUINS, WEIGHTS, overall, priority, reach_band, prominence, OWNER_FLAG  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DOC = os.path.join(HERE, '..', 'README.md')
TECH = {'N': 'New', 'O': 'Old', 'Y': 'Hybrid', 'S': 'Scan', 'X': 'Hypothesis / natural', 'B': 'Site Builder bake'}
FAM = {'wonders': 'Seven Wonders and Giza', 'ancient': 'Ancient and classical', 'meso': 'Mesoamerica',
       'china': 'Great Wall and China', 'london': 'London', 'britain': 'Britain heritage',
       'world': 'Europe and the wider world', 'scans': 'Scans, hypotheses and natural features'}
SHEET = {'wonders': 'wonders', 'ancient': 'ancient', 'meso': 'meso', 'china': 'china', 'london': 'london',
         'britain': 'britain', 'world': 'world', 'scans': 'scans'}


def esc(s):
    return str(s).replace('|', '\\|')


with open(os.path.join(HERE, '..', 'inventory.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['id', 'family', 'name', 'era', 'location', 'builder', 'technique', 'reach', 'H', 'A', 'S', 'C', 'P',
                'weighted', 'overall', 'redo_priority', 'note'])
    for r in ROWS:
        ov, wv = overall(r)
        w.writerow([r[0], FAM[r[1]], r[2], r[3], r[4], r[5], TECH[r[6]], r[7], *r[8:13], wv, ov,
                    priority(r[0], ov, r[7]), r[13]])

inv = []
for fam, title in FAM.items():
    rows = [r for r in ROWS if r[1] == fam]
    inv.append(f'\n#### {title} ({len(rows)})\n')
    inv.append('| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |')
    inv.append('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
    for r in rows:
        ov, _ = overall(r)
        inv.append('| `%s` | %s | %s | %s | `%s` | %s | %s | %d | %d | %d | %d | %d | **%d** | %s |' % (
            r[0], esc(r[2]), esc(r[3]), esc(r[4]), esc(r[5]), TECH[r[6]], esc(r[7]), *r[8:13], ov, esc(r[13])))

ru = ['| Stage | Base model | H | A | S | C | P | Overall | Notes |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
for r in RUINS:
    ov = int(sum(v * w for v, w in zip(r[2:7], WEIGHTS.values())) + 0.5 + 1e-9)
    ru.append('| `%s` | `%s` | %d | %d | %d | %d | %d | **%d** | %s |' % (r[0], r[1], *r[2:7], ov, esc(r[7])))

# Ranking: the sixteen Mesoamerican temples share one kit, so they rank as one item.
cands = []
for r in ROWS:
    if r[1] == 'meso':
        continue
    ov, wv = overall(r)
    cands.append((priority(r[0], ov, r[7]), reach_band(r[7]), prominence(r[0]), -wv, r[0], ov, r[7]))
meso = [r for r in ROWS if r[1] == 'meso']
mov = round(sum(overall(r)[1] for r in meso) / len(meso), 2)
mint = int(mov + 0.5)
cands.append((2 * (5 - mint) + 3 + 2, 3, 2, -mov, 'meso-* (16 temples, one kit)', mint, 'curated 16'))
cands.sort(key=lambda c: (-c[0], -c[1], -c[2], -c[3]))
rk = ['| Rank | Model | Overall | Reach band | Prominence | Owner flag | Priority |', '| --- | --- | --- | --- | --- | --- | --- |']
for i, c in enumerate(cands[:20], 1):
    mid = c[4]
    flag = 'yes' if mid in OWNER_FLAG else 'no'
    rk.append('| %d | `%s` | %d | %d (%s) | %d | %s | **%d** |' % (i, mid, c[5], c[1], esc(c[6]), c[2], flag, c[0]))

doc = open(DOC, encoding='utf-8').read()
for key, body in (('inventory', '\n'.join(inv)), ('ruins', '\n'.join(ru)), ('ranking', '\n'.join(rk))):
    doc = re.sub(r'(<!-- %s:start -->\n).*?(<!-- %s:end -->)' % (key, key), lambda m: m.group(1) + body + '\n' + m.group(2), doc, flags=re.S)
open(DOC, 'w', encoding='utf-8').write(doc)
print('\n'.join(rk))
