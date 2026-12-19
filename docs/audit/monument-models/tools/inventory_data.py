"""Scored inventory for the monument model audit (December 2026).

One row per base model in public/models (stage files such as -b30 and -ruin are
listed with their base model). Scores are 1-5 against the rubric in
docs/audit/monument-models/README.md:

  H  historical accuracy      (weight 0.30)
  A  architectural detail     (weight 0.20)
  S  scale and proportions    (weight 0.20)
  C  craft and technical      (weight 0.15)
  P  provenance and access    (weight 0.15)

Technique codes: N new, O old, Y hybrid, S third-party scan,
X hypothesis / natural feature / fiction, B Site Builder bake.

Reach: 'curated' (hand-placed on the globe), 'archetype N' (number of data rows
the keyword cascade routes to it), 'superseded' (a newer model replaced it on
the globe), 'workshop' (Workshop / 3D viewer only).
"""

WEIGHTS = {'H': 0.30, 'A': 0.20, 'S': 0.20, 'C': 0.15, 'P': 0.15}

# id, family, name, era, location, builder, technique, reach, H, A, S, C, P, note
ROWS = [
  # --- Seven Wonders and Giza -------------------------------------------------
  ('giza', 'wonders', 'Giza plateau scene (3D viewer)', 'c. 2589-2503 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:3877', 'Y', 'workshop', 3, 3, 3, 3, 4,
   'Viewer-only plateau; the globe uses one model per pyramid. Owner list still open: Khafre valley temple, causeway, Khufu perimeter wall.'),
  ('giza-khufu', 'wonders', 'Pyramid of Khufu', 'c. 2589-2566 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:1601 (buildGizaPart)', 'N', 'curated', 5, 3, 5, 4, 5,
   'True-metre faces, volume-based build stages, stripped-core ruin. Gilded cap labelled as possibility. Plain faces are correct for a cased pyramid.'),
  ('giza-khafre', 'wonders', 'Pyramid of Khafre', 'c. 2558-2532 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:1601 (buildGizaPart)', 'N', 'curated', 5, 3, 5, 4, 5,
   'Granite base course and summit casing remnant in the ruin stage.'),
  ('giza-menkaure', 'wonders', 'Pyramid of Menkaure', 'c. 2532-2503 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:1601 + CC BY scan ruin', 'N', 'curated', 5, 3, 5, 4, 5,
   'Granite lower casing. Present-day stage is a CC BY 4.0 scan (PolarNick239), credited in the info panel.'),
  ('giza-queen', 'wonders', "Queens' pyramids (G1-a/b/c, G3-a)", 'c. 2589-2503 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:1601 (buildGizaPart)', 'N', 'curated', 4, 3, 4, 4, 3,
   'Simple and honest; leaves its ruin to the photo terrain.'),
  ('giza-queen-step', 'wonders', "Menkaure's stepped queens' pyramids (G3-b/c)", 'c. 2503 BCE', 'Giza, Egypt', 'src/components/Monument3D.tsx:1624', 'Y', 'curated', 3, 1, 3, 2, 3,
   'Four stacked boxes. Reads as a toy at close range.'),
  ('sphinx', 'wonders', 'Great Sphinx of Giza', 'c. 2500 BCE', 'Giza, Egypt', 'public/models/sphinx.glb (CC BY 4.0, Chenzoss)', 'S', 'curated', 3, 4, 3, 3, 4,
   'Third-party model (credited). Bounding box is 73 x 40 x 20 m against the real 73 x 19 x 20 m: forepaws and side flanges read too long and wide. No Dream Stele between the paws (owner note). Workshop still builds the old block Sphinx.'),
  ('hanging-gardens', 'wonders', 'Hanging Gardens of Babylon', 'c. 600 BCE (legendary)', 'Babylon, Iraq', 'src/components/hangingGardens.ts', 'N', 'curated', 3, 4, 3, 4, 4,
   'Merged, staged, self-ruin. Existence and site debated. Owner: footprint should follow the satellite layout more closely.'),
  ('nineveh-garden', 'wonders', "Sennacherib's garden at Nineveh", 'c. 700 BCE', 'Mosul, Iraq', 'src/components/ninevehGarden.ts', 'N', 'curated', 4, 4, 3, 4, 4,
   'Dalley hypothesis presented as a variant. Aqueduct and terraces read well.'),
  ('zeus-statue', 'wonders', 'Statue of Zeus at Olympia (with temple)', 'c. 435 BCE', 'Olympia, Greece', 'src/components/zeus.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Five dated stages; the ruin with toppled drums matches the site today.'),
  ('artemis-temple', 'wonders', 'Temple of Artemis at Ephesus', 'c. 550 BCE; rebuilt c. 323 BCE', 'Selçuk, Turkey', 'src/components/Monument3D.tsx:3532', 'O', 'archetype 1 (curated site, placed on visit)', 2, 2, 2, 2, 3,
   'The only Wonder still on the old technique. 8 x 6 columns where the sources give a dipteral forest of about 127. Flat-topped roof slab and dark wood-toned roof. No measured dimensions or tests.'),
  ('mausoleum', 'wonders', 'Mausoleum at Halicarnassus', 'c. 350 BCE', 'Bodrum, Turkey', 'src/components/mausoleum.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Podium, peristyle, stepped pyramid and quadriga; earthquake and quarried stages.'),
  ('colossus', 'wonders', 'Colossus of Rhodes', 'c. 280 BCE', 'Rhodes, Greece', 'src/components/colossus.ts', 'N', 'curated', 3, 3, 4, 3, 4,
   'Pose and dress are unknown; labelled a representation. Figure reads blocky up close (owner rework note).'),
  ('pharos', 'wonders', 'Lighthouse of Alexandria', 'c. 280 BCE', 'Alexandria, Egypt', 'src/components/pharos.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Three-stage tower and enclosure, eight pieces across four stages.'),
  # --- Ancient and classical --------------------------------------------------
  ('colosseum', 'ancient', 'Colosseum (Flavian Amphitheatre)', '70-80 CE; ruin from 1349', 'Rome, Italy', 'src/components/colosseum.ts', 'N', 'curated', 5, 5, 5, 4, 4,
   'Benchmark for the new technique: sourced plan, 80 real arches, attic corbels, velarium, hypogeum, surviving north arc in the ruin. 197 KB base.'),
  ('amphitheatre', 'ancient', 'Roman amphitheatre (stylised archetype)', 'Roman', 'Generic (Workshop: Colosseum)', 'src/components/Monument3D.tsx:3222', 'O', 'archetype 128', 2, 3, 2, 2, 2,
   'Every amphitheatre becomes a four-storey Colosseum clone, including earth-banked and buried ones. Owner: "taller than it should be". 165 KB base, 679 KB with stages.'),
  ('greek-temple', 'ancient', 'Greek temple (Parthenon on the globe)', '447-438 BCE; ruin from 1687', 'Athens, Greece + generic', 'src/components/Monument3D.tsx:2767', 'O', 'curated + archetype 43', 2, 2, 3, 2, 2,
   'Octastyle front is right, but columns are squat and brown, roof is a plain slab, no pediments, frieze or entasis. The ruin comes from generic ruinify and does not match the 1687 breach.'),
  ('aqueduct', 'ancient', 'Roman aqueduct (Pont du Gard on the globe)', 'c. 40-60 CE', 'Vers-Pont-du-Gard, France + generic', 'src/components/Monument3D.tsx:2869', 'O', 'curated + archetype 39', 2, 2, 2, 3, 1,
   'Two equal tiers of eight arches. The Pont du Gard has three tiers (6, 11 and 35 arches), 49 m high and 275 m long at the top.'),
  ('trajans-column', 'ancient', "Trajan's Column", '113 CE', 'Rome, Italy', 'src/lib/landmarkMesh.ts', 'N', 'archetype 1', 4, 2, 5, 4, 5,
   'Documented 35.07 m; spiral frieze and statue of St Peter not modelled (note says so).'),
  ('pompeys-pillar', 'ancient', "Pompey's Pillar", '297 CE', 'Alexandria, Egypt', 'src/lib/landmarkMesh.ts', 'N', 'archetype 1', 4, 3, 5, 4, 5,
   'Single red granite shaft at documented height.'),
  ('ziggurat', 'ancient', 'Ziggurat (Eridu sequence)', 'c. 5400-2050 BCE', 'Eridu, Iraq + generic', 'src/components/Monument3D.tsx:2041', 'O', 'curated + archetype 5', 3, 3, 3, 3, 3,
   'Six dated stages, well briefed. Keyword routing also sends Sacré-Cœur and Cœur Défense here (see routing findings).'),
  ('angkor', 'ancient', 'Angkor Wat', 'c. 1113-1150', 'Siem Reap, Cambodia', 'src/components/Monument3D.tsx:2273', 'O', 'curated', 2, 2, 2, 2, 2,
   'Dark brown blocks; quincunx towers too squat, no galleries with corner towers, no moat or causeway at true scale. Owner: "a lot more detail".'),
  ('temple-tower', 'ancient', 'Spired temple (Prambanan archetype)', '9th century', 'Generic (Workshop: Prambanan)', 'src/components/Monument3D.tsx:2012', 'O', 'archetype 2', 2, 2, 2, 2, 1,
   'Stepped boxes with ball finials. Prambanan has tall corncob towers with ratna finials; Preah Vihear (also routed here) is a linear hill-top complex.'),
  ('pagoda', 'ancient', 'Pagoda (archetype)', 'various', 'Generic (Workshop: Tō-ji)', 'src/components/Monument3D.tsx:2937', 'O', 'archetype 0', 2, 1, 2, 2, 1,
   'Five black slabs. No data row routes to it today.'),
  ('terracotta-army', 'ancient', 'Terracotta Army (Pit 1)', 'c. 210 BCE; buried 206 BCE - 1974', "Lintong, Xi'an, China", 'src/components/Monument3D.tsx:1250', 'Y', 'curated', 4, 4, 4, 3, 3,
   'True 230 x 62 m pit with corridors and ranks; 447 KB base, 938 KB with stages.'),
  ('machu-picchu', 'ancient', 'Machu Picchu', 'c. 1450', 'Cusco Region, Peru', 'src/components/Monument3D.tsx:630', 'Y', 'curated', 4, 3, 4, 3, 3,
   'Real DEM ridge and surveyed buildings; buildings small against the landform. 233 KB base.'),
  ('stonehenge-site', 'ancient', 'Stonehenge (whole site over time)', 'c. 3000-1500 BCE', 'Wiltshire, England', 'src/components/stonehengeSite.ts', 'N', 'curated', 5, 3, 5, 4, 5,
   'Ditch and bank, Aubrey holes, sarsen and bluestone phases, Heel Stone; ruin as it stands.'),
  ('stonehenge', 'ancient', 'Stonehenge (old single model)', 'c. 2500 BCE', 'Wiltshire, England', 'src/components/Monument3D.tsx:251', 'O', 'superseded', 3, 3, 3, 3, 3,
   'Replaced on the globe by stonehenge-site; owner noted it was undersized.'),
  ('round-barrow', 'ancient', 'Round barrows near Stonehenge', 'c. 2200-1500 BCE', 'Wiltshire, England', 'src/components/stonehengeSite.ts', 'N', 'curated', 4, 2, 4, 4, 3,
   'Plain bowl barrows with ditch; honest.'),
  ('circle', 'ancient', 'Stone circle (archetype)', 'Neolithic / Bronze Age', 'Generic', 'src/components/Monument3D.tsx:1775', 'O', 'archetype 8', 2, 1, 2, 2, 1,
   'Eleven identical dark boxes on a 3.2-unit ring for every site: Avebury (about 330 m across), Woodhenge (timber posts) and Nabta Playa alike.'),
  ('megalith', 'ancient', 'Generic megalith (default fallback)', 'various', 'Generic', 'src/components/Monument3D.tsx:6013', 'O', 'archetype 7 (default)', 1, 1, 1, 2, 2,
   'Fallback for curated sites with no rule, including Gunung Padang and the Kalambo Falls wooden structure. Owner: "Is this accurate to what was there?"'),
  ('tpillars', 'ancient', 'T-pillar enclosure (Göbekli Tepe archetype)', 'c. 9500 BCE', 'Şanlıurfa, Turkey', 'src/components/Monument3D.tsx:1697', 'O', 'superseded (scans at Göbekli and Karahan)', 2, 2, 2, 2, 2,
   'Two rings of plain dark T-pillars; no relief carvings (owner note) and no central pair.'),
  ('settlement', 'ancient', 'Neolithic settlement (archetype)', 'Neolithic', 'Generic', 'src/components/Monument3D.tsx:1784', 'O', 'archetype 4', 1, 1, 1, 1, 1,
   'Grid of brown cubes with Math.random() heights, so it changes between builds. Used for Çatalhöyük, Jericho and the Hawara labyrinth.'),
  ('pyramid', 'ancient', 'Pyramid (archetype)', 'various', 'Generic', 'src/components/Monument3D.tsx:1718', 'O', 'archetype 12', 1, 1, 2, 2, 1,
   'Three smooth four-sided cones for every pyramid, including the Step Pyramid of Djoser, the Bent Pyramid and the Red Pyramid.'),
  ('stepped-pyramid', 'ancient', 'Mesoamerican stepped pyramid (archetype)', 'various', 'Generic (Workshop: Chichén Itzá)', 'src/components/Monument3D.tsx:1732', 'O', 'archetype 10', 2, 2, 2, 2, 1,
   'El Castillo template for Monte Albán, Copán, Caracol, Tikal and Teotihuacán. Owner: "structure at top is quite plain", scale too large.'),
  # --- Mesoamerica (OSM footprints, one shared kit) ------------------------------
] + [
  (m, 'meso', n, e, l, 'src/components/mesoTemple.ts + src/data/meso-temples.json', 'Y', 'curated', 3, 2, 4, 3, 3, note)
  for (m, n, e, l, note) in [
    ('meso-tikal-t1', 'Tikal Temple I', 'c. 732 CE', 'Petén, Guatemala', 'Roof comb present; one red plaster tone for every surface.'),
    ('meso-tikal-t2', 'Tikal Temple II', 'c. 700 CE', 'Petén, Guatemala', 'Shared kit; generic terraces.'),
    ('meso-tikal-t3', 'Tikal Temple III', 'c. 810 CE', 'Petén, Guatemala', 'Shared kit; generic terraces.'),
    ('meso-tikal-t4', 'Tikal Temple IV', 'c. 741 CE', 'Petén, Guatemala', 'Tallest at Tikal; shared kit.'),
    ('meso-tikal-t5', 'Tikal Temple V', 'c. 700 CE', 'Petén, Guatemala', 'Shared kit; generic terraces.'),
    ('meso-tikal-mp', 'Mundo Perdido pyramid', 'c. 250 CE', 'Petén, Guatemala', 'Radial stairs right; talud-tablero not shown.'),
    ('meso-chichen-castillo', 'El Castillo (Temple of Kukulcán)', 'c. 900 CE', 'Yucatán, Mexico', 'Nine terraces and four stairs; no serpent balustrades.'),
    ('meso-palenque-inscriptions', 'Temple of the Inscriptions', 'c. 683 CE', 'Chiapas, Mexico', 'Shared kit; temple piers and roof comb simplified.'),
    ('meso-teo-sun', 'Pyramid of the Sun', 'c. 200 CE', 'Teotihuacán, Mexico', 'Massing reads; talud-tablero and stair landings simplified.'),
    ('meso-teo-moon', 'Pyramid of the Moon', 'c. 200 CE', 'Teotihuacán, Mexico', 'Massing reads; adosada platform simplified.'),
    ('meso-laventa-c1', 'Great Pyramid of La Venta (C-1)', 'c. 900 BCE', 'Tabasco, Mexico', 'Fluted earth mound; the honest form.'),
    ('meso-uxmal-magician', 'Pyramid of the Magician', 'c. 900 CE', 'Yucatán, Mexico', 'Oval plan is right; facade detail absent.'),
    ('meso-calakmul-ii', 'Structure II, Calakmul', 'c. 300 BCE', 'Campeche, Mexico', 'Shared kit; summit temples simplified.'),
    ('meso-coba-iglesia', 'La Iglesia, Cobá', 'c. 500 CE', 'Quintana Roo, Mexico', 'Shared kit.'),
    ('meso-coba-nohochmul', 'Nohoch Mul, Cobá', 'c. 700 CE', 'Quintana Roo, Mexico', 'Shared kit.'),
    ('meso-templo-mayor', 'Templo Mayor', 'c. 1325-1487', 'Mexico City, Mexico', 'Twin stairs and shrines right; one plaster tone.'),
  ]
] + [
  # --- Great Wall and China ---------------------------------------------------
  ('great-wall', 'china', 'Great Wall at Badaling (representative section)', 'Ming, 1505 (with 555 and early Ming lines)', 'Beijing, China', 'src/lib/landmarkMesh.ts', 'N', 'curated', 3, 3, 3, 4, 5,
   'A representative section on a simplified ridge, and its note says so.'),
] + [
  (m, 'china', n, e, l, 'src/components/greatWallSections.ts', 'N', 'curated', 4, 3, 5, 4, 4,
   'Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). ' + extra)
  for (m, n, e, l, extra) in [
    ('great-wall-han', 'Han Great Wall near Yumen Pass', 'c. 101 BCE', 'Gansu, China', 'Rammed-earth line.'),
    ('great-wall-yumenguan', 'Yumen Pass (Jade Gate, Xiaofangpan)', 'c. 111 BCE', 'Gansu, China', 'Square rammed-earth fort.'),
    ('great-wall-jiayuguan', 'Jiayu Pass', '1372', 'Gansu, China', 'Fort and both wall arms.'),
    ('great-wall-juyongguan', 'Juyong Pass', '1368', 'Beijing, China', 'Valley loop.'),
    ('great-wall-mutianyu', 'Mutianyu', '1569', 'Beijing, China', 'Ridge lines and towers.'),
    ('great-wall-gubeikou', 'Gubeikou', '1567', 'Hebei, China', 'Several ridge lines.'),
    ('great-wall-jinshanling', 'Jinshanling', '1570', 'Hebei, China', 'Ridge line and towers.'),
    ('great-wall-simatai', 'Simatai', '1569', 'Beijing, China', 'Ridge line and towers.'),
    ('great-wall-huangyaguan', 'Huangya Pass', '1567', 'Tianjin, China', 'Ridge lines.'),
    ('great-wall-laolongtou', "Old Dragon's Head (Laolongtou)", '1579', 'Hebei, China', 'Sea end and fort.'),
  ]
] + [
  ('forbidden-city', 'china', 'Forbidden City', '1406-1420', 'Beijing, China', 'src/lib/landmarkMesh.ts', 'N', 'curated', 4, 3, 5, 4, 5,
   'Whole palace at 961 x 753 m with wall, moat, gates and halls; simplification stated in the note.'),
  ('temple-of-heaven', 'china', 'Temple of Heaven (Hall of Prayer)', '1420; rebuilt 1890', 'Beijing, China', 'src/lib/landmarkMesh.ts', 'N', 'archetype 1', 4, 3, 5, 4, 5,
   'Triple blue roofs on the three-tier marble terrace at documented size.'),
  # --- London -------------------------------------------------------------------
  ('westminster-site', 'london', 'Palace of Westminster (through time)', '1097-1860 and later', 'London, England', 'src/components/westminsterSite.ts', 'N', 'curated', 4, 4, 4, 4, 5,
   'Plan from data, Westminster Hall, towers, dated stages.'),
  ('westminster', 'london', 'Palace of Westminster (old model)', '1860', 'London, England', 'src/components/Monument3D.tsx:4207', 'O', 'superseded', 2, 3, 2, 2, 2,
   'Owner: too wide east to west, chapel merged with courtyards. Still shipped (13 pieces).'),
  ('buckingham-site', 'london', 'Buckingham Palace (through time)', '1703-1913', 'London, England', 'src/components/buckinghamSite.ts', 'N', 'curated', 4, 4, 4, 4, 5,
   'Plan from data and period ground.'),
  ('buckingham', 'london', 'Buckingham Palace (old model)', '1913', 'London, England', 'src/components/Monument3D.tsx:4056', 'O', 'superseded', 2, 2, 2, 2, 2,
   'Owner: fountain and gate too close, roof reads flat. Still shipped (12 pieces).'),
  ('tower-bridge-site', 'london', 'Tower Bridge (through time)', '1886-1894', 'London, England', 'src/components/towerBridgeSite.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Approach spans to both shores, bascules, high walkways.'),
  ('tower-bridge', 'london', 'Tower Bridge (old model)', '1894', 'London, England', 'src/components/Monument3D.tsx:5326', 'O', 'superseded', 3, 3, 2, 3, 2,
   'Owner rework note (roads to shore, bascules) now met by tower-bridge-site.'),
  ('st-pauls-site', 'london', "St Paul's Cathedral (through time)", '1087-1710', 'London, England', 'src/components/stPaulsSite.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   "Old St Paul's to Wren's dome, dated stages."),
  ('st-pauls', 'london', "St Paul's Cathedral (old model, still an archetype)", '1710', 'London, England + generic', 'src/components/Monument3D.tsx:5410', 'O', 'archetype 4 (all misroutes)', 2, 2, 2, 2, 1,
   'Domed west towers are wrong. The keyword sends four unrelated churches and a Roman villa here (see routing findings).'),
  ('tower-of-london-site', 'london', 'Tower of London (through time)', '1067-present', 'London, England', 'src/components/towerOfLondonSite.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Concentric curtain walls from the plan, White Tower, dated stages.'),
  ('tower-of-london', 'london', 'Tower of London (old model)', '1067-1350', 'London, England', 'src/components/Monument3D.tsx:5518', 'O', 'superseded', 2, 2, 2, 2, 2,
   'Circular ring plan is wrong (owner note); still shipped with four stages.'),
  ('site-tower-of-london_51.508_-0.076', 'london', 'Site Builder bake: Tower of London curtain', 'n/a', 'London, England', 'src/lib/siteBake.ts', 'B', 'maker tool', 3, 1, 4, 3, 2,
   'Maker-traced walls baked by the Site Builder. A tool output, out of scope for remakes.'),
  ('london-eye', 'london', 'London Eye', '2000', 'London, England', 'src/components/Monument3D.tsx:4562', 'O', 'curated', 4, 4, 4, 3, 2,
   'Owner-approved. A-frame, rim, spokes and 32 capsules read correctly.'),
  ('shard', 'london', 'The Shard', '2012', 'London, England', 'src/components/Monument3D.tsx:5657', 'O', 'curated', 4, 3, 4, 3, 2,
   'Splintered glass facets read; no source note.'),
  ('gherkin', 'london', '30 St Mary Axe (the Gherkin)', '2003', 'London, England', 'src/components/Monument3D.tsx:5708', 'O', 'curated', 4, 3, 4, 3, 2,
   'Diagrid spiral reads; no source note.'),
  # --- Britain heritage (all new technique) ---------------------------------
] + [
  (m, 'britain', n, e, l, b, 'N', 'curated', h, a, s, c, p, note)
  for (m, n, e, l, b, h, a, s, c, p, note) in [
    ('edinburgh-castle', 'Edinburgh Castle', 'c. 900 BCE - present', 'Edinburgh, Scotland', 'src/components/edinburghCastle.ts', 4, 4, 4, 4, 4, 'Castle Rock landform and buildings through time.'),
    ('royal-mile', 'The Royal Mile', '1130 - present', 'Edinburgh, Scotland', 'src/components/royalMile.ts', 4, 4, 4, 4, 4, 'Street of plots from listed-building points.'),
    ('canongate', 'The Canongate', '1128 - present', 'Edinburgh, Scotland', 'src/components/canongate.ts', 4, 4, 4, 4, 4, 'Netherbow to Holyrood, merged per material.'),
    ('nottingham-castle', 'Nottingham Castle', '1068 - present', 'Nottingham, England', 'src/components/nottinghamCastle.ts', 4, 4, 4, 4, 4, 'Cliff strip on Castle Rock; ducal mansion.'),
    ('bolsover-castle', 'Bolsover Castle', '1100 - present', 'Derbyshire, England', 'src/components/bolsoverCastle.ts', 4, 4, 4, 4, 4, 'Little Castle, Terrace Range, Riding House; ten stages.'),
    ('crooked-spire', 'Chesterfield Crooked Spire', '1234 - present', 'Derbyshire, England', 'src/components/crookedSpire.ts', 5, 4, 5, 4, 4, 'Twist and lean measured and held by tests.'),
    ('chatsworth', 'Chatsworth House', '1553 - present', 'Derbyshire, England', 'src/components/chatsworth.ts', 4, 4, 4, 4, 4, 'House, garden levels and canal.'),
    ('hardwick-hall', 'Hardwick Hall (New and Old Halls)', '1587 - present', 'Derbyshire, England', 'src/components/hardwickHall.ts', 4, 4, 4, 4, 4, 'Both halls, the Old Hall as a ruin.'),
    ('wollaton-hall', 'Wollaton Hall', '1580 - present', 'Nottingham, England', 'src/components/wollatonHall.ts', 4, 4, 4, 4, 4, 'Prospect room and corner towers in its own frame.'),
    ('derby-cathedral', 'Derby Cathedral (All Saints)', '1510 - present', 'Derby, England', 'src/components/derbyCathedral.ts', 4, 4, 4, 4, 4, 'Perpendicular tower and Gibbs nave.'),
    ('peveril-castle', 'Peveril Castle', '1086 - present', 'Derbyshire, England', 'src/components/peverilCastle.ts', 4, 3, 4, 4, 5, 'Fragmentary ruin on its crag; credits shown.'),
    ('haddon-hall', 'Haddon Hall', '1370 - present', 'Derbyshire, England', 'src/components/haddonHall.ts', 4, 4, 4, 4, 5, 'Ranges cut from the OSM outline; credits shown.'),
  ]
] + [
  # --- Europe and the wider world -------------------------------------------
  ('cathedral', 'world', 'Gothic cathedral (Notre-Dame on the globe)', '1163-1345', 'Paris, France + generic', 'src/components/Monument3D.tsx:2405', 'O', 'curated + archetype 251', 4, 4, 3, 3, 2,
   'A good Notre-Dame (owner-approved), but the same building stands in for 251 churches, basilicas and excavated early Christian ruins.'),
  ('eiffel', 'world', 'Eiffel Tower', '1887-1889', 'Paris, France', 'src/components/Monument3D.tsx:4691', 'O', 'curated', 4, 3, 4, 3, 2,
   'Silhouette and lattice read well; owner asks for more detail.'),
  ('arc-triomphe', 'world', 'Arc de Triomphe', '1806-1836', 'Paris, France', 'src/components/Monument3D.tsx:4879', 'O', 'curated', 3, 3, 3, 3, 2,
   'Relief groups and attic present. Stone reads dark brown, not pale limestone.'),
  ('louvre', 'world', 'Louvre (with the glass pyramid)', '1546-1989', 'Paris, France', 'src/components/Monument3D.tsx:5210', 'O', 'curated', 2, 2, 2, 2, 1,
   "Pyramid sits in a closed square court. The real pyramid is in the Cour Napoléon, an open U west of the Cour Carrée. Owner rework flag."),
  ('leaning-tower', 'world', 'Leaning Tower of Pisa', '1173-1372', 'Pisa, Italy', 'src/components/Monument3D.tsx:3022', 'O', 'curated', 4, 4, 4, 3, 2,
   'Arcaded galleries, bell chamber and lean read; owner-approved.'),
  ('neuschwanstein', 'world', 'Neuschwanstein Castle', '1869-1886 (ridge from 1100)', 'Bavaria, Germany', 'src/components/neuschwanstein.ts', 'N', 'curated', 4, 4, 4, 4, 4,
   'Ridge landform and Palas through time.'),
  ('liberty', 'world', 'Statue of Liberty and Fort Wood', '1886', 'New York, USA', 'src/components/Monument3D.tsx:3580', 'Y', 'curated', 4, 4, 4, 3, 3,
   'Rebuilt December 2026 with Fort Wood and camera presets; still an inline builder without dimension tests.'),
  ('white-house', 'world', 'The White House', '1792 - 2026', 'Washington, D.C., USA', 'src/components/whiteHouse.ts', 'N', 'curated', 4, 4, 4, 4, 5,
   'Burned 1814 stage and the new East Wing as a stated massing.'),
  ('opera-house', 'world', 'Sydney Opera House', '1959-1973', 'Sydney, Australia', 'src/components/Monument3D.tsx:5785', 'O', 'curated', 3, 3, 3, 3, 2,
   'Shells read, but they are too rounded and too low against the real spherical-geometry sails.'),
  ('castle', 'world', 'Medieval castle (archetype)', 'medieval', 'Generic (Workshop: Bodiam)', 'src/components/Monument3D.tsx:1792', 'O', 'archetype 231', 1, 2, 1, 3, 1,
   'One 17 m square keep-and-curtain castle for 231 rows, including city walls, Bronze Age palaces and Iron Age hill forts. Owner: "doesn\'t look like the real castle at all".'),
  ('mansion', 'world', 'Palladian mansion (archetype)', '18th century', 'Generic (Workshop: Wollaton)', 'src/components/Monument3D.tsx:1973', 'O', 'archetype 0', 2, 2, 2, 2, 1,
   'Brown block with portico; no data row routes to it today.'),
  ('lighthouse', 'world', 'Lighthouse (archetype)', '19th century', 'Generic (Workshop: Eddystone)', 'src/components/Monument3D.tsx:2952', 'O', 'archetype 4', 2, 1, 2, 2, 1,
   'Plain tapered tower and lantern for Cordouan (a Renaissance tower), Guia and Derbent alike.'),
  # --- Scans, hypotheses, natural features and fiction ------------------------
  ('gobekli-scan', 'scans', 'Göbekli Tepe (photogrammetry)', 'c. 9500 BCE', 'Şanlıurfa, Turkey', 'public/models/gobekli-scan.glb (CC BY 4.0, rmark)', 'S', 'curated', 5, 5, 5, 2, 4,
   'Real excavation scan, credited. 3.8 MB (lite build exists).'),
  ('karahan-scan', 'scans', 'Karahan Tepe (photogrammetry)', 'c. 9400 BCE', 'Şanlıurfa, Turkey', 'public/models/karahan-scan.glb (CC BY 4.0, 333DDD-oficial)', 'S', 'curated', 5, 5, 5, 2, 4,
   'Real excavation scan, credited. 939 KB.'),
  ('pumapunku-scan', 'scans', 'Pumapunku (drone scan)', 'c. 550 CE', 'Tiwanaku, Bolivia', 'public/models/pumapunku-scan.glb (CC BY 4.0, NeoTec)', 'S', 'curated', 5, 5, 5, 2, 4,
   'Real scan, credited. 575 KB.'),
  ('nazca-hummingbird-scan', 'scans', 'Nazca Hummingbird geoglyph (photogrammetry)', 'c. 500 BCE - 500 CE', 'Nazca, Peru', 'public/models/nazca-hummingbird-scan.glb (CC BY 4.0, juanbrualla)', 'S', 'curated', 5, 4, 5, 3, 4,
   'Real scan, credited. 239 KB.'),
  ('rings', 'scans', "Atlantis, imagined (Plato's ringed city)", 'Plato: 9600 BCE (fiction)', 'Richat Structure, Mauritania', 'src/components/atlantisCity.ts', 'X', 'curated (opt-in vision)', 3, 4, 3, 2, 5,
   'Clearly labelled as "a representation, not evidence"; off by default. 1.16 MB.'),
  ('impact', 'scans', 'Comet impact crater (Younger Dryas hypothesis)', 'c. 10,800 BCE (hypothesis)', 'Generic', 'src/components/Monument3D.tsx:3415', 'X', 'archetype 1', 2, 2, 3, 3, 3,
   'Owner wants a time sequence (approach, impact, aftermath) and a more realistic crater.'),
  ('ravne-tunnels', 'scans', "Ravne tunnels ('Bosnian pyramids' claim)", 'claim', 'Visoko, Bosnia', 'src/lib/precursorMesh.ts', 'X', 'archetype 1', 3, 2, 4, 4, 4,
   'Below-ground, framed as a claim.'),
  ('bimini-beachrock', 'scans', 'Bimini Road (natural beachrock)', 'natural', 'Bimini, Bahamas', 'src/lib/precursorMesh.ts', 'X', 'archetype 1', 4, 2, 4, 4, 4,
   'Shown as natural beachrock, as geologists describe it.'),
  ('yonaguni-rock', 'scans', 'Yonaguni Monument (natural stepped rock)', 'natural', 'Yonaguni, Japan', 'src/lib/precursorMesh.ts', 'X', 'archetype 1', 4, 3, 4, 4, 4,
   'Shown as natural jointed sandstone under the sea.'),
]


def overall(r):
    h, a, s, c, p = r[8:13]
    v = h * WEIGHTS['H'] + a * WEIGHTS['A'] + s * WEIGHTS['S'] + c * WEIGHTS['C'] + p * WEIGHTS['P']
    return int(v + 0.5 + 1e-9), round(v, 2)

# Ruin and present-day stages rendered alongside their base models.
# id, base model, H, A, S, C, P, note
RUINS = [
  ('colosseum-ruin', 'colosseum', 5, 5, 5, 4, 4, 'Surviving north arc, exposed inner ring, open hypogeum: the site today.'),
  ('amphitheatre-ruin', 'amphitheatre', 2, 3, 2, 2, 2, 'Generic broken ring applied to every amphitheatre.'),
  ('greek-temple-ruin', 'greek-temple', 2, 2, 3, 2, 2, 'Generic ruinify; does not show the Parthenon after 1687 (long sides breached, ends standing).'),
  ('giza-khufu-ruin', 'giza-khufu', 5, 3, 5, 4, 5, 'Stripped stepped core, no tip.'),
  ('stonehenge-site-ruin', 'stonehenge-site', 5, 3, 5, 4, 5, 'Fallen and missing stones as they lie.'),
  ('hanging-gardens-ruin', 'hanging-gardens', 3, 3, 3, 4, 4, 'Eroded mound and quay remnants.'),
  ('nineveh-garden-ruin', 'nineveh-garden', 3, 3, 3, 4, 4, 'Eroded terraces.'),
  ('mausoleum-ruin', 'mausoleum', 4, 3, 4, 4, 4, 'Quarried podium and scattered blocks.'),
  ('pharos-ruin', 'pharos', 4, 4, 4, 4, 4, 'Broken shell of the lower stage.'),
  ('colossus-ruin', 'colossus', 3, 3, 4, 3, 4, 'Legs on the base, the figure fallen beside it (Strabo).'),
  ('zeus-statue-ruin', 'zeus-statue', 4, 4, 4, 4, 4, 'Toppled column drums in rows, as at Olympia today.'),
  ('machu-picchu-ruin', 'machu-picchu', 4, 3, 4, 3, 3, 'Roofless walls on the ridge.'),
  ('terracotta-army-ruin', 'terracotta-army', 4, 4, 4, 3, 3, 'Collapsed roof and broken ranks, as excavated.'),
  ('meso-tikal-t1-ruin', 'meso-tikal-t1', 3, 2, 4, 3, 3, 'Plaster gone to grey limestone; same shared kit.'),
]

# --- Redo priority inputs -----------------------------------------------------
# Prominence: 2 = world-famous (a Wonder, a UNESCO marquee site, a national
# icon); 1 = notable or a generic stand-in for notable sites; 0 = minor or
# shown nowhere that matters.
PROMINENCE_2 = {
    'giza', 'giza-khufu', 'giza-khafre', 'giza-menkaure', 'sphinx', 'hanging-gardens', 'zeus-statue',
    'artemis-temple', 'mausoleum', 'colossus', 'pharos', 'colosseum', 'greek-temple', 'aqueduct',
    'trajans-column', 'ziggurat', 'angkor', 'temple-tower', 'terracotta-army', 'machu-picchu',
    'stonehenge-site', 'circle', 'tpillars', 'settlement', 'pyramid', 'stepped-pyramid', 'great-wall',
    'forbidden-city', 'temple-of-heaven', 'westminster-site', 'tower-bridge-site', 'st-pauls-site',
    'tower-of-london-site', 'cathedral', 'eiffel', 'arc-triomphe', 'louvre', 'leaning-tower',
    'neuschwanstein', 'liberty', 'white-house', 'opera-house', 'edinburgh-castle', 'gobekli-scan',
    'nazca-hummingbird-scan', 'london-eye',
}
PROMINENCE_0 = {'pagoda', 'mansion', 'round-barrow', 'site-tower-of-london_51.508_-0.076', 'impact',
                'ravne-tunnels', 'bimini-beachrock', 'yonaguni-rock'}
# Owner asked for a change (model-review.json: rework true, or a note that
# asks for one). "Continue adding detail" on an approved model does not count.
OWNER_FLAG = {'giza', 'sphinx', 'hanging-gardens', 'colossus', 'amphitheatre', 'angkor', 'megalith',
              'tpillars', 'stepped-pyramid', 'louvre', 'liberty', 'castle', 'impact', 'westminster',
              'buckingham', 'tower-bridge', 'tower-of-london', 'stonehenge'}


def reach_band(reach):
    """0 not on the globe; 1 one site; 2 for 2-9; 3 for 10-49; 4 for 50 or more."""
    import re
    if reach.startswith(('superseded', 'workshop', 'maker')):
        return 0
    n = [int(x) for x in re.findall(r'archetype (\d+)', reach)]
    k = max(n) if n else 0
    band = 0 if k == 0 else 1 if k == 1 else 2 if k < 10 else 3 if k < 50 else 4
    if 'curated' in reach:
        band = max(band, 1)
    return band


def prominence(mid):
    return 2 if mid in PROMINENCE_2 or mid.startswith('meso-') else 0 if mid in PROMINENCE_0 else 1


def priority(mid, ov, reach):
    """Redo priority = 2 x (5 - overall) + reach band + prominence + owner flag."""
    return 2 * (5 - ov) + reach_band(reach) + prominence(mid) + (1 if mid in OWNER_FLAG else 0)
