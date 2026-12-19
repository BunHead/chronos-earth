"""Compose contact sheets for the monument model audit.

Usage: python3 compose_sheets.py <renders_dir> <out_dir>

<renders_dir> holds <model>__3q.png, <model>__side.png and <model>__top.png
from render-glb.mjs. Each sheet row is one model: a label panel with its id,
name, technique, the five rubric scores and the overall score, then the three
views. Text is near-black on near-white (contrast well above 7:1) and every
score is printed as a number, never colour alone.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
from inventory_data import ROWS, RUINS, overall, WEIGHTS  # noqa: E402

REN, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
TW, TH, LW, PAD, PER = 320, 240, 330, 6, 8
FONT_DIR = '/usr/share/fonts/truetype/dejavu/'
B = ImageFont.truetype(FONT_DIR + 'DejaVuSans-Bold.ttf', 17)
R = ImageFont.truetype(FONT_DIR + 'DejaVuSans.ttf', 14)
BIG = ImageFont.truetype(FONT_DIR + 'DejaVuSans-Bold.ttf', 30)
INK, PAPER, RULE = (20, 20, 20), (250, 250, 247), (120, 120, 120)
TECH = {'N': 'New technique', 'O': 'Old technique', 'Y': 'Hybrid', 'S': 'Third-party scan',
        'X': 'Hypothesis / natural', 'B': 'Site Builder bake'}
FAMILIES = [
    ('wonders', 'Seven Wonders and Giza'), ('ancient', 'Ancient and classical'),
    ('meso', 'Mesoamerica'), ('china', 'Great Wall and China'), ('london', 'London'),
    ('britain', 'Britain heritage'), ('world', 'Europe and the wider world'),
    ('scans', 'Scans, hypotheses and natural features'),
]


def wrap(d, text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def sheet(title, rows, path):
    H = 68 + len(rows) * (TH + PAD)
    img = Image.new('RGB', (LW + 3 * TW, H), PAPER)
    d = ImageDraw.Draw(img)
    d.text((10, 10), title, fill=INK, font=B)
    for c, lab in enumerate(['3/4 view from the south-east', 'Side, from the south', 'Plan, north up']):
        d.text((LW + c * TW + (TW - d.textlength(lab, font=R)) / 2, 42), lab, fill=INK, font=R)
    for i, (mid, name, tech, sc, ov) in enumerate(rows):
        y = 68 + i * (TH + PAD)
        d.line([(0, y - 3), (LW + 3 * TW, y - 3)], fill=RULE, width=1)
        ly = y + 6
        for ln in wrap(d, mid, B, LW - 20)[:2]:
            d.text((10, ly), ln, fill=INK, font=B)
            ly += 21
        for ln in wrap(d, name, R, LW - 20)[:3]:
            d.text((10, ly), ln, fill=INK, font=R)
            ly += 18
        d.text((10, ly + 2), TECH[tech], fill=INK, font=R)
        d.text((10, y + TH - 64), 'H %d  A %d  S %d  C %d  P %d' % sc, fill=INK, font=R)
        d.text((10, y + TH - 42), 'Overall', fill=INK, font=R)
        d.text((80, y + TH - 52), '%d / 5' % ov, fill=INK, font=BIG)
        for c, a in enumerate(['3q', 'side', 'top']):
            p = os.path.join(REN, f'{mid}__{a}.png')
            if os.path.exists(p):
                img.paste(Image.open(p).convert('RGB').resize((TW, TH)), (LW + c * TW, y))
            else:
                d.text((LW + c * TW + 20, y + TH // 2), 'not rendered', fill=INK, font=R)
    img.save(path, quality=82, optimize=True)
    print('wrote', path)


made = []
for key, title in FAMILIES:
    rows = [(r[0], r[2], r[6], tuple(r[8:13]), overall(r)[0]) for r in ROWS if r[1] == key]
    for n in range(0, len(rows), PER):
        part = rows[n:n + PER]
        k = n // PER + 1
        tot = (len(rows) + PER - 1) // PER
        name = f'{key}-{k}.jpg' if tot > 1 else f'{key}.jpg'
        sheet(f'{title} ({k} of {tot})' if tot > 1 else title, part, os.path.join(OUT, name))
        made.append(name)
ruins = [(r[0], 'Ruin / present-day stage of ' + r[1], 'N' if r[1] not in ('amphitheatre', 'greek-temple') else 'O',
          tuple(r[2:7]), int(sum(v * w for v, w in zip(r[2:7], WEIGHTS.values())) + 0.5 + 1e-9)) for r in RUINS]
for n in range(0, len(ruins), PER):
    k = n // PER + 1
    sheet(f'Ruin and present-day stages ({k} of 2)', ruins[n:n + PER], os.path.join(OUT, f'ruins-{k}.jpg'))
