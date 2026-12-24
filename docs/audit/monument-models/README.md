# Monument model audit

**19 December 2026 · Audited revision `1ad316159cf5f1679e59dd8cd5f04e4c0c3b503c` on `BunHead/chronos-earth` (`main`) · Read-only report**

This audit covers every monument model in the repository. It changes no app code, data
or models. Everything it adds lives under `docs/audit/monument-models/`.

| Deliverable | Where |
| --- | --- |
| 1. Full inventory (name, file, era, location, status) | [Section 5](#5-full-inventory) and [`inventory.csv`](inventory.csv) |
| 2. Old vs new modelling technique | [Section 2](#2-old-vs-new-modelling-technique) |
| 3. Contact sheets with 1–5 scores and a rubric | [Section 3](#3-scoring-rubric) (rubric), [Section 4](#4-contact-sheets) (sheets) |
| 4. Top 15 models to redo, with rationale | [Section 6](#6-top-15-models-to-redo) |
| 5. Reusable remake brief template | [`remake-brief-template.md`](remake-brief-template.md) |
| Follow-up: the top three remade | [Section 9](#9-follow-up-the-top-three-remade-19-december-2026) and [`briefs/`](briefs/) |

## Summary

- **111 base models** ship in `public/models/`, in **331 `.glb` files** once their dated
  stages (`-b30`, `-ruin` and so on) and phone builds (`-lite`) are counted. Every base
  model was rendered headless from three views and scored.
- **47 models use the new technique** (true metres, sourced, tested, merged, dated) and
  average **4.0 / 5**. **32 use the old technique** (stylised blocks inline in
  `Monument3D.tsx`) and average **2.3 / 5**. The rest are hybrids (21, average 3.1),
  third-party scans (5, average 4.2), hypotheses or natural features (5) and one Site
  Builder bake.
- The weakest models are not the famous one-offs. They are the **generic archetypes**
  that the keyword cascade sends hundreds of places to. Old-technique archetypes stand in
  for **749 data rows**: 231 castles, 251 churches, 128 amphitheatres, 43 Greek temples,
  39 aqueducts and more. One storybook castle stands for city walls, Bronze Age palaces
  and Iron Age hill forts. One Notre-Dame stands for excavated early Christian basilicas.
- **Top three to redo:** the `pyramid` archetype (three identical cones for the Step
  Pyramid, the Bent Pyramid and others), the `castle` archetype (231 rows), and the
  `amphitheatre` archetype (128 rows, all drawn as four-storey Colosseum clones). The
  full ranking and its formula are in [Section 6](#6-top-15-models-to-redo).
- **Constraint to plan around:** the exported fleet stands at **1,797 of the 1,800
  pieces** that `src/lib/modelFiles.test.ts` allows. Any remake must merge one piece per
  finish, or retire superseded files first ([finding 7.2](#72-superseded-models-and-the-piece-budget)).
- **Licences:** no paid, NonCommercial or NoDerivatives asset was found. The in-house
  models are procedural three.js. The six third-party models are CC BY 4.0 and credited in
  the info panel, but not yet in `NOTICE` ([finding 7.3](#73-licences-and-credits)).

## 1. Method

1. **Inventory.** Listed every `.glb` in `public/models/` and matched it to its builder:
   a `buildModel()` branch in `src/components/Monument3D.tsx`, a builder module in
   `src/components/`, a data-driven mesh in `src/lib/` (`landmarkMesh.ts`,
   `precursorMesh.ts`) or a third-party scan. Reach comes from the curated `PLACEMENTS` in
   `src/lib/globeModels.ts` and from running `scripts/monument-archetype.mjs` (which
   mirrors `panel.ts` and is held to it by a parity test) over
   `public/data/ancient-sites.json` and every `monument` row in
   `public/data/imported/events.json`. Owner review notes come from
   `public/data/model-review.json`.
2. **Renders.** Each base `.glb`, plus 14 ruin and present-day stages, was rendered
   headless (Chromium with SwiftShader) from a 3/4 view from the south-east, a side view
   from the south, and a north-up plan. Every model gets the same neutral light and
   bounding-sphere framing. The renders use the exported files because those are what the
   globe shows. The tools are in [`tools/`](tools/README.md) and reproduce the images
   byte for byte.
3. **Scoring.** Each model was scored 1–5 on five dimensions ([Section 3](#3-scoring-rubric)),
   from the renders and from reading its builder: the sources it cites, its tests,
   its piece count and its notes. Documented dimensions were checked against the
   builder's own constants where they exist. Scores are the auditor's judgement against the
   rubric. They are not the owner's review status, which is shown separately where it
   matters.
4. **Ranking.** Redo priority combines the score with how many places see the model,
   how famous they are, and whether the owner has asked for a change
   ([Section 6](#6-top-15-models-to-redo)).

What this audit did **not** do: it did not check placement on the real site (geo renders),
render every build stage, or test on the live Cesium globe with terrain. Those belong to
each remake's review gates ([`MODELLER-CRAFT.md`](../../../MODELLER-CRAFT.md)). It did not
fetch external sources to re-verify historical dimensions. Accuracy judgements rest on
the sources each builder cites and on widely published figures, named where used.

## 2. Old vs new modelling technique

Chronos Earth has built monuments in two distinct ways. The rebuilt Colosseum
(`src/components/colosseum.ts`) and the December 2026 Seven Wonders (`pharos.ts`,
`mausoleum.ts`, `zeus.ts`, `colossus.ts`, `hangingGardens.ts`, `ninevehGarden.ts`, sharing
`wonderKit.ts`) are the reference examples of the new way.

| Aspect | Old technique ("rough / primitive") | New technique ("true-scale, architecturally detailed") |
| --- | --- | --- |
| Where the code lives | A branch inline in `buildModel()` in `Monument3D.tsx`, often 10–360 lines of `block()`, `CylinderGeometry` and `ConeGeometry` calls | Its own module (`src/components/<monument>.ts`) or a data-driven mesh (`src/lib/landmarkMesh.ts`), called from a short `buildModel()` branch |
| Units and scale | Arbitrary "model units" chosen by eye (a castle is always 17 m square, a stone circle always 11 stones on a 3.2-unit ring), then stretched to a guessed `widthM` | **True metres** from published figures, set out as named constants (Colosseum 189 × 156 m, 48 m high, 80 arches; Forbidden City 961 × 753 m) |
| Sources | None recorded, or a one-line comment | A header listing what is measured and from where, what could not be re-checked, and what is proportioned by eye |
| Tests | None | A `src/lib/<monument>.test.ts` that reads the mesh back and holds it to the documented dimensions, piece budget and stage logic |
| Geometry | Solid boxes and cylinders; painted or missing openings; cone "roofs"; stone texture on everything | Real arches (`THREE.Shape` with an `absarc` hole, extruded, cloned per bay); `gableRoof()`; custom `BufferGeometry` for twists, slopes and figures; parts a few per cent proud so no faces share a plane |
| Colour and weight | Many meshes and materials (the old `amphitheatre` ships hundreds of parts, merged afterwards to 8 pieces in 165 KB) | Vertex colours, one merged geometry per finish (`wonderKit.ts`), so the Pharos's four stages are 8 pieces in all |
| Time | One form, at most a generic construction slice | Dated stages that follow the monument's real history (`-b30`, `-b60`, `-b90`, base, `-ruin`), tied to the timeline |
| Ruin | Generic `ruinify()` (random breakage) | A **self-ruin** showing the monument as it stands today: the Colosseum's surviving north arc, Giza's stripped cores, Olympia's toppled drums |
| Placement | Generic or guessed | Calibrated `facingDeg` and `widthM` read off renders on the real site; OpenStreetMap or survey footprints |
| What the visitor reads | Nothing about the model | An info-panel note saying what is shown, how certain it is, and the credits |
| Determinism | Sometimes random (`settlement` uses `Math.random()`) | Deterministic jitter (`rnd(i, k)`) |

**Hybrids** sit between the two. They are measured and data-driven, but generic in
detail. The 16 Mesoamerican temples take true OpenStreetMap footprints but share one kit of
plain red terraces. Machu Picchu, the Terracotta Army and the Statue of Liberty are true to
scale but still inline in `Monument3D.tsx`, without dimension tests.

**How to tell at a glance.** A model uses the new technique when all of these hold: it has
its own module or mesh file, true-metre constants with cited sources, a test file, merged
pieces, dated stages and a self-ruin where it has a ruin, and an info-panel note. The
inventory's "Technique" column applies this test.

## 3. Scoring rubric

Each model gets five 1–5 scores. The overall score is their weighted mean, rounded half up.

| Dimension | Weight | 1 | 3 | 5 |
| --- | --- | --- | --- | --- |
| **H** Historical accuracy | 30% | Wrong form, or one generic form for unlike sites; wrong period | Right type and main features; some features wrong or missing; dates broadly right | Matches the sources in form, features and dated stages; conjecture labelled |
| **A** Architectural detail | 20% | Primitive boxes or cones; signature features absent | Signature features present but simplified (openings, orders, roofs) | Openings, orders, roofs and ornament read at globe range; the ruin is real |
| **S** Scale and proportions | 20% | Arbitrary size; proportions visibly wrong | True overall size, some proportions eyeballed | True metres throughout; dimensions held by tests |
| **C** Craft and technical | 15% | Artefacts, randomness, heavy or unmerged | Clean but heavy, or light but crude | Merged per finish, light, no z-fighting, deterministic, within budget |
| **P** Provenance and accessibility | 15% | No sources, no note, no credits | Some sources in code; partial notes | Sources in code, an info-panel text equivalent that labels conjecture, credits in the panel, About and NOTICE |

**Overall** = 0.30 H + 0.20 A + 0.20 S + 0.15 C + 0.15 P, rounded half up.

For the long Great Wall sections, which no headless render can show properly
([Section 4](#4-contact-sheets)), H, A and S were judged from the builder, its survey data
and its tests.

## 4. Contact sheets

Each sheet row shows one model: its id, name, technique, the five scores and the overall
score as text, then the 3/4, side and plan views. The same scores are in the tables in
[Section 5](#5-full-inventory), so nothing depends on reading the images.

| Sheet | Models |
| --- | --- |
| [Seven Wonders and Giza, 1 of 2](contact-sheets/wonders-1.jpg) · [2 of 2](contact-sheets/wonders-2.jpg) | Giza (plateau, three pyramids, queens), Sphinx, Hanging Gardens, Nineveh, Zeus, Artemis, Mausoleum, Colossus, Pharos |
| [Ancient and classical, 1 of 3](contact-sheets/ancient-1.jpg) · [2 of 3](contact-sheets/ancient-2.jpg) · [3 of 3](contact-sheets/ancient-3.jpg) | Colosseum, amphitheatre, Greek temple, aqueduct, Trajan's Column, Pompey's Pillar, ziggurat, Angkor, temple-tower, pagoda, Terracotta Army, Machu Picchu, Stonehenge (both), barrows, circle, megalith, T-pillars, settlement, pyramid, stepped pyramid |
| [Mesoamerica, 1 of 2](contact-sheets/meso-1.jpg) · [2 of 2](contact-sheets/meso-2.jpg) | The 16 OSM-measured temples |
| [Great Wall and China, 1 of 2](contact-sheets/china-1.jpg) · [2 of 2](contact-sheets/china-2.jpg) | Badaling, ten surveyed sections, Forbidden City, Temple of Heaven |
| [London, 1 of 2](contact-sheets/london-1.jpg) · [2 of 2](contact-sheets/london-2.jpg) | The five "through time" site models, their superseded predecessors, the Site Builder bake, London Eye, Shard, Gherkin |
| [Britain heritage, 1 of 2](contact-sheets/britain-1.jpg) · [2 of 2](contact-sheets/britain-2.jpg) | Edinburgh Castle, Royal Mile, Canongate, Nottingham, Bolsover, Crooked Spire, Chatsworth, Hardwick, Wollaton, Derby, Peveril, Haddon |
| [Europe and the wider world, 1 of 2](contact-sheets/world-1.jpg) · [2 of 2](contact-sheets/world-2.jpg) | Notre-Dame and the cathedral archetype, Eiffel, Arc, Louvre, Pisa, Neuschwanstein, Liberty, White House, Opera House, castle, mansion, lighthouse |
| [Scans, hypotheses and natural features, 1 of 2](contact-sheets/scans-1.jpg) · [2 of 2](contact-sheets/scans-2.jpg) | Göbekli, Karahan, Pumapunku and Nazca scans, Atlantis (imagined), impact crater, Ravne, Bimini, Yonaguni |
| [Ruin and present-day stages, 1 of 2](contact-sheets/ruins-1.jpg) · [2 of 2](contact-sheets/ruins-2.jpg) | 14 ruin stages beside the bases above |

![Contact sheet, Ancient and classical (3 of 3): the megalith, T-pillar, settlement, pyramid and stepped-pyramid archetypes, all old technique. Megalith scores 1, T-pillars 2, settlement 1, pyramid 1 and stepped pyramid 2 out of 5. Each row shows a 3/4 view, a side view and a plan.](contact-sheets/ancient-3.jpg)

![Contact sheet, Seven Wonders and Giza (2 of 2): the new-technique Hanging Gardens, Nineveh garden, Zeus at Olympia, Mausoleum, Colossus and Pharos (scores 3 to 4), beside the old-technique Temple of Artemis (score 2).](contact-sheets/wonders-2.jpg)

### Models that a headless render cannot fully show

| Model | Why | How it was judged |
| --- | --- | --- |
| Ten `great-wall-*` sections | 0.5–2.5 km long and draped on Cesium terrain at run time (`lib/gwDrape.ts`); a whole-extent view shows only a thin line | Builder, survey sources (Overture / OSM, SRTM) and `greatWallSections.test.ts`. Needs an on-globe check with terrain, looking along the ridge. |
| `royal-mile`, `canongate`, `chatsworth`, `buckingham-site` | Long street or park extents, so buildings render small | Rendered (Chatsworth with a closer framing); detail judged from close renders and the builders |
| `rings` (Atlantis) | A 2.5 km landscape model, shown only when the visitor opts in | Rendered at full extent; judged as a labelled artistic reconstruction |
| `ravne-tunnels`, `bimini-beachrock`, `yonaguni-rock` | Below ground or under the sea; the viewer makes the ground see-through | Rendered without ground; judged as the honest natural or claimed form |
| Every model's geo placement | Needs real satellite ground and the `facingDeg` fit | Out of scope here; part of each remake's review gates |

## 5. Full inventory

**Columns.** *Builder* is the file (and line, for inline branches) that builds the model.
*Technique* applies the test in [Section 2](#2-old-vs-new-modelling-technique). *Reach on
the globe*: **curated** means hand-placed in `globeModels.ts`, date-gated on the timeline;
**archetype N** means the keyword cascade routes N data rows to it; **superseded** means a
newer model replaced it on the globe, but its file still ships; **workshop** means it
appears in the Workshop or 3D viewer only. *Current status* for models the owner has
reviewed is quoted in the notes. Machine-readable copy: [`inventory.csv`](inventory.csv).
<!-- inventory:start -->

#### Seven Wonders and Giza (14)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `giza` | Giza plateau scene (3D viewer) | c. 2589-2503 BCE | Giza, Egypt | `src/components/Monument3D.tsx:3877` | Hybrid | workshop | 3 | 3 | 3 | 3 | 4 | **3** | Viewer-only plateau; the globe uses one model per pyramid. Owner list still open: Khafre valley temple, causeway, Khufu perimeter wall. |
| `giza-khufu` | Pyramid of Khufu | c. 2589-2566 BCE | Giza, Egypt | `src/components/Monument3D.tsx:1601 (buildGizaPart)` | New | curated | 5 | 3 | 5 | 4 | 5 | **4** | True-metre faces, volume-based build stages, stripped-core ruin. Gilded cap labelled as possibility. Plain faces are correct for a cased pyramid. |
| `giza-khafre` | Pyramid of Khafre | c. 2558-2532 BCE | Giza, Egypt | `src/components/Monument3D.tsx:1601 (buildGizaPart)` | New | curated | 5 | 3 | 5 | 4 | 5 | **4** | Granite base course and summit casing remnant in the ruin stage. |
| `giza-menkaure` | Pyramid of Menkaure | c. 2532-2503 BCE | Giza, Egypt | `src/components/Monument3D.tsx:1601 + CC BY scan ruin` | New | curated | 5 | 3 | 5 | 4 | 5 | **4** | Granite lower casing. Present-day stage is a CC BY 4.0 scan (PolarNick239), credited in the info panel. |
| `giza-queen` | Queens' pyramids (G1-a/b/c, G3-a) | c. 2589-2503 BCE | Giza, Egypt | `src/components/Monument3D.tsx:1601 (buildGizaPart)` | New | curated | 4 | 3 | 4 | 4 | 3 | **4** | Simple and honest; leaves its ruin to the photo terrain. |
| `giza-queen-step` | Menkaure's stepped queens' pyramids (G3-b/c) | c. 2503 BCE | Giza, Egypt | `src/components/Monument3D.tsx:1624` | Hybrid | curated | 3 | 1 | 3 | 2 | 3 | **2** | Four stacked boxes. Reads as a toy at close range. |
| `sphinx` | Great Sphinx of Giza | c. 2500 BCE | Giza, Egypt | `public/models/sphinx.glb (CC BY 4.0, Chenzoss)` | Scan | curated | 3 | 4 | 3 | 3 | 4 | **3** | Third-party model (credited). Bounding box is 73 x 40 x 20 m against the real 73 x 19 x 20 m: forepaws and side flanges read too long and wide. No Dream Stele between the paws (owner note). Workshop still builds the old block Sphinx. |
| `hanging-gardens` | Hanging Gardens of Babylon | c. 600 BCE (legendary) | Babylon, Iraq | `src/components/hangingGardens.ts` | New | curated | 3 | 4 | 3 | 4 | 4 | **4** | Merged, staged, self-ruin. Existence and site debated. Owner: footprint should follow the satellite layout more closely. |
| `nineveh-garden` | Sennacherib's garden at Nineveh | c. 700 BCE | Mosul, Iraq | `src/components/ninevehGarden.ts` | New | curated | 4 | 4 | 3 | 4 | 4 | **4** | Dalley hypothesis presented as a variant. Aqueduct and terraces read well. |
| `zeus-statue` | Statue of Zeus at Olympia (with temple) | c. 435 BCE | Olympia, Greece | `src/components/zeus.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Five dated stages; the ruin with toppled drums matches the site today. |
| `artemis-temple` | Temple of Artemis at Ephesus | c. 550 BCE; rebuilt c. 323 BCE | Selçuk, Turkey | `src/components/Monument3D.tsx:3532` | Old | archetype 1 (curated site, placed on visit) | 2 | 2 | 2 | 2 | 3 | **2** | The only Wonder still on the old technique. 8 x 6 columns where the sources give a dipteral forest of about 127. Flat-topped roof slab and dark wood-toned roof. No measured dimensions or tests. |
| `mausoleum` | Mausoleum at Halicarnassus | c. 350 BCE | Bodrum, Turkey | `src/components/mausoleum.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Podium, peristyle, stepped pyramid and quadriga; earthquake and quarried stages. |
| `colossus` | Colossus of Rhodes | c. 280 BCE | Rhodes, Greece | `src/components/colossus.ts` | New | curated | 3 | 3 | 4 | 3 | 4 | **3** | Pose and dress are unknown; labelled a representation. Figure reads blocky up close (owner rework note). |
| `pharos` | Lighthouse of Alexandria | c. 280 BCE | Alexandria, Egypt | `src/components/pharos.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Three-stage tower and enclosure, eight pieces across four stages. |

#### Ancient and classical (21)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `colosseum` | Colosseum (Flavian Amphitheatre) | 70-80 CE; ruin from 1349 | Rome, Italy | `src/components/colosseum.ts` | New | curated | 5 | 5 | 5 | 4 | 4 | **5** | Benchmark for the new technique: sourced plan, 80 real arches, attic corbels, velarium, hypogeum, surviving north arc in the ruin. 197 KB base. |
| `amphitheatre` | Roman amphitheatre (stylised archetype) | Roman | Generic (Workshop: Colosseum) | `src/components/Monument3D.tsx:3222` | Old | archetype 128 | 2 | 3 | 2 | 2 | 2 | **2** | Every amphitheatre becomes a four-storey Colosseum clone, including earth-banked and buried ones. Owner: "taller than it should be". 165 KB base, 679 KB with stages. |
| `greek-temple` | Greek temple (Parthenon on the globe) | 447-438 BCE; ruin from 1687 | Athens, Greece + generic | `src/components/Monument3D.tsx:2767` | Old | curated + archetype 43 | 2 | 2 | 3 | 2 | 2 | **2** | Octastyle front is right, but columns are squat and brown, roof is a plain slab, no pediments, frieze or entasis. The ruin comes from generic ruinify and does not match the 1687 breach. |
| `aqueduct` | Roman aqueduct (Pont du Gard on the globe) | c. 40-60 CE | Vers-Pont-du-Gard, France + generic | `src/components/Monument3D.tsx:2869` | Old | curated + archetype 39 | 2 | 2 | 2 | 3 | 1 | **2** | Two equal tiers of eight arches. The Pont du Gard has three tiers (6, 11 and 35 arches), 49 m high and 275 m long at the top. |
| `trajans-column` | Trajan's Column | 113 CE | Rome, Italy | `src/lib/landmarkMesh.ts` | New | archetype 1 | 4 | 2 | 5 | 4 | 5 | **4** | Documented 35.07 m; spiral frieze and statue of St Peter not modelled (note says so). |
| `pompeys-pillar` | Pompey's Pillar | 297 CE | Alexandria, Egypt | `src/lib/landmarkMesh.ts` | New | archetype 1 | 4 | 3 | 5 | 4 | 5 | **4** | Single red granite shaft at documented height. |
| `ziggurat` | Ziggurat (Eridu sequence) | c. 5400-2050 BCE | Eridu, Iraq + generic | `src/components/Monument3D.tsx:2041` | Old | curated + archetype 5 | 3 | 3 | 3 | 3 | 3 | **3** | Six dated stages, well briefed. Keyword routing also sends Sacré-Cœur and Cœur Défense here (see routing findings). |
| `angkor` | Angkor Wat | c. 1113-1150 | Siem Reap, Cambodia | `src/components/Monument3D.tsx:2273` | Old | curated | 2 | 2 | 2 | 2 | 2 | **2** | Dark brown blocks; quincunx towers too squat, no galleries with corner towers, no moat or causeway at true scale. Owner: "a lot more detail". |
| `temple-tower` | Spired temple (Prambanan archetype) | 9th century | Generic (Workshop: Prambanan) | `src/components/Monument3D.tsx:2012` | Old | archetype 2 | 2 | 2 | 2 | 2 | 1 | **2** | Stepped boxes with ball finials. Prambanan has tall corncob towers with ratna finials; Preah Vihear (also routed here) is a linear hill-top complex. |
| `pagoda` | Pagoda (archetype) | various | Generic (Workshop: Tō-ji) | `src/components/Monument3D.tsx:2937` | Old | archetype 0 | 2 | 1 | 2 | 2 | 1 | **2** | Five black slabs. No data row routes to it today. |
| `terracotta-army` | Terracotta Army (Pit 1) | c. 210 BCE; buried 206 BCE - 1974 | Lintong, Xi'an, China | `src/components/Monument3D.tsx:1250` | Hybrid | curated | 4 | 4 | 4 | 3 | 3 | **4** | True 230 x 62 m pit with corridors and ranks; 447 KB base, 938 KB with stages. |
| `machu-picchu` | Machu Picchu | c. 1450 | Cusco Region, Peru | `src/components/Monument3D.tsx:630` | Hybrid | curated | 4 | 3 | 4 | 3 | 3 | **4** | Real DEM ridge and surveyed buildings; buildings small against the landform. 233 KB base. |
| `stonehenge-site` | Stonehenge (whole site over time) | c. 3000-1500 BCE | Wiltshire, England | `src/components/stonehengeSite.ts` | New | curated | 5 | 3 | 5 | 4 | 5 | **4** | Ditch and bank, Aubrey holes, sarsen and bluestone phases, Heel Stone; ruin as it stands. |
| `stonehenge` | Stonehenge (old single model) | c. 2500 BCE | Wiltshire, England | `src/components/Monument3D.tsx:251` | Old | superseded | 3 | 3 | 3 | 3 | 3 | **3** | Replaced on the globe by stonehenge-site; owner noted it was undersized. |
| `round-barrow` | Round barrows near Stonehenge | c. 2200-1500 BCE | Wiltshire, England | `src/components/stonehengeSite.ts` | New | curated | 4 | 2 | 4 | 4 | 3 | **3** | Plain bowl barrows with ditch; honest. |
| `circle` | Stone circle (archetype) | Neolithic / Bronze Age | Generic | `src/components/Monument3D.tsx:1775` | Old | archetype 8 | 2 | 1 | 2 | 2 | 1 | **2** | Eleven identical dark boxes on a 3.2-unit ring for every site: Avebury (about 330 m across), Woodhenge (timber posts) and Nabta Playa alike. |
| `megalith` | Generic megalith (default fallback) | various | Generic | `src/components/Monument3D.tsx:6013` | Old | archetype 7 (default) | 1 | 1 | 1 | 2 | 2 | **1** | Fallback for curated sites with no rule, including Gunung Padang and the Kalambo Falls wooden structure. Owner: "Is this accurate to what was there?" |
| `tpillars` | T-pillar enclosure (Göbekli Tepe archetype) | c. 9500 BCE | Şanlıurfa, Turkey | `src/components/Monument3D.tsx:1697` | Old | superseded (scans at Göbekli and Karahan) | 2 | 2 | 2 | 2 | 2 | **2** | Two rings of plain dark T-pillars; no relief carvings (owner note) and no central pair. |
| `settlement` | Neolithic settlement (archetype) | Neolithic | Generic | `src/components/Monument3D.tsx:1784` | Old | archetype 4 | 1 | 1 | 1 | 1 | 1 | **1** | Grid of brown cubes with Math.random() heights, so it changes between builds. Used for Çatalhöyük, Jericho and the Hawara labyrinth. |
| `pyramid` | Pyramid (archetype) | various | Generic | `src/components/Monument3D.tsx:1718` | Old | archetype 12 | 1 | 1 | 2 | 2 | 1 | **1** | Three smooth four-sided cones for every pyramid, including the Step Pyramid of Djoser, the Bent Pyramid and the Red Pyramid. |
| `stepped-pyramid` | Mesoamerican stepped pyramid (archetype) | various | Generic (Workshop: Chichén Itzá) | `src/components/Monument3D.tsx:1732` | Old | archetype 10 | 2 | 2 | 2 | 2 | 1 | **2** | El Castillo template for Monte Albán, Copán, Caracol, Tikal and Teotihuacán. Owner: "structure at top is quite plain", scale too large. |

#### Mesoamerica (16)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `meso-tikal-t1` | Tikal Temple I | c. 732 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Roof comb present; one red plaster tone for every surface. |
| `meso-tikal-t2` | Tikal Temple II | c. 700 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit; generic terraces. |
| `meso-tikal-t3` | Tikal Temple III | c. 810 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit; generic terraces. |
| `meso-tikal-t4` | Tikal Temple IV | c. 741 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Tallest at Tikal; shared kit. |
| `meso-tikal-t5` | Tikal Temple V | c. 700 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit; generic terraces. |
| `meso-tikal-mp` | Mundo Perdido pyramid | c. 250 CE | Petén, Guatemala | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Radial stairs right; talud-tablero not shown. |
| `meso-chichen-castillo` | El Castillo (Temple of Kukulcán) | c. 900 CE | Yucatán, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Nine terraces and four stairs; no serpent balustrades. |
| `meso-palenque-inscriptions` | Temple of the Inscriptions | c. 683 CE | Chiapas, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit; temple piers and roof comb simplified. |
| `meso-teo-sun` | Pyramid of the Sun | c. 200 CE | Teotihuacán, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Massing reads; talud-tablero and stair landings simplified. |
| `meso-teo-moon` | Pyramid of the Moon | c. 200 CE | Teotihuacán, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Massing reads; adosada platform simplified. |
| `meso-laventa-c1` | Great Pyramid of La Venta (C-1) | c. 900 BCE | Tabasco, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Fluted earth mound; the honest form. |
| `meso-uxmal-magician` | Pyramid of the Magician | c. 900 CE | Yucatán, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Oval plan is right; facade detail absent. |
| `meso-calakmul-ii` | Structure II, Calakmul | c. 300 BCE | Campeche, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit; summit temples simplified. |
| `meso-coba-iglesia` | La Iglesia, Cobá | c. 500 CE | Quintana Roo, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit. |
| `meso-coba-nohochmul` | Nohoch Mul, Cobá | c. 700 CE | Quintana Roo, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Shared kit. |
| `meso-templo-mayor` | Templo Mayor | c. 1325-1487 | Mexico City, Mexico | `src/components/mesoTemple.ts + src/data/meso-temples.json` | Hybrid | curated | 3 | 2 | 4 | 3 | 3 | **3** | Twin stairs and shrines right; one plaster tone. |

#### Great Wall and China (13)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `great-wall` | Great Wall at Badaling (representative section) | Ming, 1505 (with 555 and early Ming lines) | Beijing, China | `src/lib/landmarkMesh.ts` | New | curated | 3 | 3 | 3 | 4 | 5 | **3** | A representative section on a simplified ridge, and its note says so. |
| `great-wall-han` | Han Great Wall near Yumen Pass | c. 101 BCE | Gansu, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Rammed-earth line. |
| `great-wall-yumenguan` | Yumen Pass (Jade Gate, Xiaofangpan) | c. 111 BCE | Gansu, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Square rammed-earth fort. |
| `great-wall-jiayuguan` | Jiayu Pass | 1372 | Gansu, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Fort and both wall arms. |
| `great-wall-juyongguan` | Juyong Pass | 1368 | Beijing, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Valley loop. |
| `great-wall-mutianyu` | Mutianyu | 1569 | Beijing, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Ridge lines and towers. |
| `great-wall-gubeikou` | Gubeikou | 1567 | Hebei, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Several ridge lines. |
| `great-wall-jinshanling` | Jinshanling | 1570 | Hebei, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Ridge line and towers. |
| `great-wall-simatai` | Simatai | 1569 | Beijing, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Ridge line and towers. |
| `great-wall-huangyaguan` | Huangya Pass | 1567 | Tianjin, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Ridge lines. |
| `great-wall-laolongtou` | Old Dragon's Head (Laolongtou) | 1579 | Hebei, China | `src/components/greatWallSections.ts` | New | curated | 4 | 3 | 5 | 4 | 4 | **4** | Surveyed line (Overture / OSM) on SRTM ground, draped on globe terrain at run time (lib/gwDrape.ts). Sea end and fort. |
| `forbidden-city` | Forbidden City | 1406-1420 | Beijing, China | `src/lib/landmarkMesh.ts` | New | curated | 4 | 3 | 5 | 4 | 5 | **4** | Whole palace at 961 x 753 m with wall, moat, gates and halls; simplification stated in the note. |
| `temple-of-heaven` | Temple of Heaven (Hall of Prayer) | 1420; rebuilt 1890 | Beijing, China | `src/lib/landmarkMesh.ts` | New | archetype 1 | 4 | 3 | 5 | 4 | 5 | **4** | Triple blue roofs on the three-tier marble terrace at documented size. |

#### London (14)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `westminster-site` | Palace of Westminster (through time) | 1097-1860 and later | London, England | `src/components/westminsterSite.ts` | New | curated | 4 | 4 | 4 | 4 | 5 | **4** | Plan from data, Westminster Hall, towers, dated stages. |
| `westminster` | Palace of Westminster (old model) | 1860 | London, England | `src/components/Monument3D.tsx:4207` | Old | superseded | 2 | 3 | 2 | 2 | 2 | **2** | Owner: too wide east to west, chapel merged with courtyards. Still shipped (13 pieces). |
| `buckingham-site` | Buckingham Palace (through time) | 1703-1913 | London, England | `src/components/buckinghamSite.ts` | New | curated | 4 | 4 | 4 | 4 | 5 | **4** | Plan from data and period ground. |
| `buckingham` | Buckingham Palace (old model) | 1913 | London, England | `src/components/Monument3D.tsx:4056` | Old | superseded | 2 | 2 | 2 | 2 | 2 | **2** | Owner: fountain and gate too close, roof reads flat. Still shipped (12 pieces). |
| `tower-bridge-site` | Tower Bridge (through time) | 1886-1894 | London, England | `src/components/towerBridgeSite.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Approach spans to both shores, bascules, high walkways. |
| `tower-bridge` | Tower Bridge (old model) | 1894 | London, England | `src/components/Monument3D.tsx:5326` | Old | superseded | 3 | 3 | 2 | 3 | 2 | **3** | Owner rework note (roads to shore, bascules) now met by tower-bridge-site. |
| `st-pauls-site` | St Paul's Cathedral (through time) | 1087-1710 | London, England | `src/components/stPaulsSite.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Old St Paul's to Wren's dome, dated stages. |
| `st-pauls` | St Paul's Cathedral (old model, still an archetype) | 1710 | London, England + generic | `src/components/Monument3D.tsx:5410` | Old | archetype 4 (all misroutes) | 2 | 2 | 2 | 2 | 1 | **2** | Domed west towers are wrong. The keyword sends four unrelated churches and a Roman villa here (see routing findings). |
| `tower-of-london-site` | Tower of London (through time) | 1067-present | London, England | `src/components/towerOfLondonSite.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Concentric curtain walls from the plan, White Tower, dated stages. |
| `tower-of-london` | Tower of London (old model) | 1067-1350 | London, England | `src/components/Monument3D.tsx:5518` | Old | superseded | 2 | 2 | 2 | 2 | 2 | **2** | Circular ring plan is wrong (owner note); still shipped with four stages. |
| `site-tower-of-london_51.508_-0.076` | Site Builder bake: Tower of London curtain | n/a | London, England | `src/lib/siteBake.ts` | Site Builder bake | maker tool | 3 | 1 | 4 | 3 | 2 | **3** | Maker-traced walls baked by the Site Builder. A tool output, out of scope for remakes. |
| `london-eye` | London Eye | 2000 | London, England | `src/components/Monument3D.tsx:4562` | Old | curated | 4 | 4 | 4 | 3 | 2 | **4** | Owner-approved. A-frame, rim, spokes and 32 capsules read correctly. |
| `shard` | The Shard | 2012 | London, England | `src/components/Monument3D.tsx:5657` | Old | curated | 4 | 3 | 4 | 3 | 2 | **3** | Splintered glass facets read; no source note. |
| `gherkin` | 30 St Mary Axe (the Gherkin) | 2003 | London, England | `src/components/Monument3D.tsx:5708` | Old | curated | 4 | 3 | 4 | 3 | 2 | **3** | Diagrid spiral reads; no source note. |

#### Britain heritage (12)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `edinburgh-castle` | Edinburgh Castle | c. 900 BCE - present | Edinburgh, Scotland | `src/components/edinburghCastle.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Castle Rock landform and buildings through time. |
| `royal-mile` | The Royal Mile | 1130 - present | Edinburgh, Scotland | `src/components/royalMile.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Street of plots from listed-building points. |
| `canongate` | The Canongate | 1128 - present | Edinburgh, Scotland | `src/components/canongate.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Netherbow to Holyrood, merged per material. |
| `nottingham-castle` | Nottingham Castle | 1068 - present | Nottingham, England | `src/components/nottinghamCastle.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Cliff strip on Castle Rock; ducal mansion. |
| `bolsover-castle` | Bolsover Castle | 1100 - present | Derbyshire, England | `src/components/bolsoverCastle.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Little Castle, Terrace Range, Riding House; ten stages. |
| `crooked-spire` | Chesterfield Crooked Spire | 1234 - present | Derbyshire, England | `src/components/crookedSpire.ts` | New | curated | 5 | 4 | 5 | 4 | 4 | **5** | Twist and lean measured and held by tests. |
| `chatsworth` | Chatsworth House | 1553 - present | Derbyshire, England | `src/components/chatsworth.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | House, garden levels and canal. |
| `hardwick-hall` | Hardwick Hall (New and Old Halls) | 1587 - present | Derbyshire, England | `src/components/hardwickHall.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Both halls, the Old Hall as a ruin. |
| `wollaton-hall` | Wollaton Hall | 1580 - present | Nottingham, England | `src/components/wollatonHall.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Prospect room and corner towers in its own frame. |
| `derby-cathedral` | Derby Cathedral (All Saints) | 1510 - present | Derby, England | `src/components/derbyCathedral.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Perpendicular tower and Gibbs nave. |
| `peveril-castle` | Peveril Castle | 1086 - present | Derbyshire, England | `src/components/peverilCastle.ts` | New | curated | 4 | 3 | 4 | 4 | 5 | **4** | Fragmentary ruin on its crag; credits shown. |
| `haddon-hall` | Haddon Hall | 1370 - present | Derbyshire, England | `src/components/haddonHall.ts` | New | curated | 4 | 4 | 4 | 4 | 5 | **4** | Ranges cut from the OSM outline; credits shown. |

#### Europe and the wider world (12)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cathedral` | Gothic cathedral (Notre-Dame on the globe) | 1163-1345 | Paris, France + generic | `src/components/Monument3D.tsx:2405` | Old | curated + archetype 251 | 4 | 4 | 3 | 3 | 2 | **3** | A good Notre-Dame (owner-approved), but the same building stands in for 251 churches, basilicas and excavated early Christian ruins. |
| `eiffel` | Eiffel Tower | 1887-1889 | Paris, France | `src/components/Monument3D.tsx:4691` | Old | curated | 4 | 3 | 4 | 3 | 2 | **3** | Silhouette and lattice read well; owner asks for more detail. |
| `arc-triomphe` | Arc de Triomphe | 1806-1836 | Paris, France | `src/components/Monument3D.tsx:4879` | Old | curated | 3 | 3 | 3 | 3 | 2 | **3** | Relief groups and attic present. Stone reads dark brown, not pale limestone. |
| `louvre` | Louvre (with the glass pyramid) | 1546-1989 | Paris, France | `src/components/Monument3D.tsx:5210` | Old | curated | 2 | 2 | 2 | 2 | 1 | **2** | Pyramid sits in a closed square court. The real pyramid is in the Cour Napoléon, an open U west of the Cour Carrée. Owner rework flag. |
| `leaning-tower` | Leaning Tower of Pisa | 1173-1372 | Pisa, Italy | `src/components/Monument3D.tsx:3022` | Old | curated | 4 | 4 | 4 | 3 | 2 | **4** | Arcaded galleries, bell chamber and lean read; owner-approved. |
| `neuschwanstein` | Neuschwanstein Castle | 1869-1886 (ridge from 1100) | Bavaria, Germany | `src/components/neuschwanstein.ts` | New | curated | 4 | 4 | 4 | 4 | 4 | **4** | Ridge landform and Palas through time. |
| `liberty` | Statue of Liberty and Fort Wood | 1886 | New York, USA | `src/components/Monument3D.tsx:3580` | Hybrid | curated | 4 | 4 | 4 | 3 | 3 | **4** | Rebuilt December 2026 with Fort Wood and camera presets; still an inline builder without dimension tests. |
| `white-house` | The White House | 1792 - 2026 | Washington, D.C., USA | `src/components/whiteHouse.ts` | New | curated | 4 | 4 | 4 | 4 | 5 | **4** | Burned 1814 stage and the new East Wing as a stated massing. |
| `opera-house` | Sydney Opera House | 1959-1973 | Sydney, Australia | `src/components/Monument3D.tsx:5785` | Old | curated | 3 | 3 | 3 | 3 | 2 | **3** | Shells read, but they are too rounded and too low against the real spherical-geometry sails. **Remade Dec 2026 as `opera-house-site`** (`src/components/operaHouse.ts`). |
| `castle` | Medieval castle (archetype) | medieval | Generic (Workshop: Bodiam) | `src/components/Monument3D.tsx:1792` | Old | archetype 231 | 1 | 2 | 1 | 3 | 1 | **2** | One 17 m square keep-and-curtain castle for 231 rows, including city walls, Bronze Age palaces and Iron Age hill forts. Owner: "doesn't look like the real castle at all". |
| `mansion` | Palladian mansion (archetype) | 18th century | Generic (Workshop: Wollaton) | `src/components/Monument3D.tsx:1973` | Old | archetype 0 | 2 | 2 | 2 | 2 | 1 | **2** | Brown block with portico; no data row routes to it today. |
| `lighthouse` | Lighthouse (archetype) | 19th century | Generic (Workshop: Eddystone) | `src/components/Monument3D.tsx:2952` | Old | archetype 4 | 2 | 1 | 2 | 2 | 1 | **2** | Plain tapered tower and lantern for Cordouan (a Renaissance tower), Guia and Derbent alike. |

#### Scans, hypotheses and natural features (9)

| Model id | Monument | Era | Location | Builder | Technique | Reach on the globe | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `gobekli-scan` | Göbekli Tepe (photogrammetry) | c. 9500 BCE | Şanlıurfa, Turkey | `public/models/gobekli-scan.glb (CC BY 4.0, rmark)` | Scan | curated | 5 | 5 | 5 | 2 | 4 | **4** | Real excavation scan, credited. 3.8 MB (lite build exists). |
| `karahan-scan` | Karahan Tepe (photogrammetry) | c. 9400 BCE | Şanlıurfa, Turkey | `public/models/karahan-scan.glb (CC BY 4.0, 333DDD-oficial)` | Scan | curated | 5 | 5 | 5 | 2 | 4 | **4** | Real excavation scan, credited. 939 KB. |
| `pumapunku-scan` | Pumapunku (drone scan) | c. 550 CE | Tiwanaku, Bolivia | `public/models/pumapunku-scan.glb (CC BY 4.0, NeoTec)` | Scan | curated | 5 | 5 | 5 | 2 | 4 | **4** | Real scan, credited. 575 KB. |
| `nazca-hummingbird-scan` | Nazca Hummingbird geoglyph (photogrammetry) | c. 500 BCE - 500 CE | Nazca, Peru | `public/models/nazca-hummingbird-scan.glb (CC BY 4.0, juanbrualla)` | Scan | curated | 5 | 4 | 5 | 3 | 4 | **4** | Real scan, credited. 239 KB. |
| `rings` | Atlantis, imagined (Plato's ringed city) | Plato: 9600 BCE (fiction) | Richat Structure, Mauritania | `src/components/atlantisCity.ts` | Hypothesis / natural | curated (opt-in vision) | 3 | 4 | 3 | 2 | 5 | **3** | Clearly labelled as "a representation, not evidence"; off by default. 1.16 MB. |
| `impact` | Comet impact crater (Younger Dryas hypothesis) | c. 10,800 BCE (hypothesis) | Generic | `src/components/Monument3D.tsx:3415` | Hypothesis / natural | archetype 1 | 2 | 2 | 3 | 3 | 3 | **3** | Owner wants a time sequence (approach, impact, aftermath) and a more realistic crater. |
| `ravne-tunnels` | Ravne tunnels ('Bosnian pyramids' claim) | claim | Visoko, Bosnia | `src/lib/precursorMesh.ts` | Hypothesis / natural | archetype 1 | 3 | 2 | 4 | 4 | 4 | **3** | Below-ground, framed as a claim. |
| `bimini-beachrock` | Bimini Road (natural beachrock) | natural | Bimini, Bahamas | `src/lib/precursorMesh.ts` | Hypothesis / natural | archetype 1 | 4 | 2 | 4 | 4 | 4 | **4** | Shown as natural beachrock, as geologists describe it. |
| `yonaguni-rock` | Yonaguni Monument (natural stepped rock) | natural | Yonaguni, Japan | `src/lib/precursorMesh.ts` | Hypothesis / natural | archetype 1 | 4 | 3 | 4 | 4 | 4 | **4** | Shown as natural jointed sandstone under the sea. |
<!-- inventory:end -->

### Ruin and present-day stages

<!-- ruins:start -->
| Stage | Base model | H | A | S | C | P | Overall | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `colosseum-ruin` | `colosseum` | 5 | 5 | 5 | 4 | 4 | **5** | Surviving north arc, exposed inner ring, open hypogeum: the site today. |
| `amphitheatre-ruin` | `amphitheatre` | 2 | 3 | 2 | 2 | 2 | **2** | Generic broken ring applied to every amphitheatre. |
| `greek-temple-ruin` | `greek-temple` | 2 | 2 | 3 | 2 | 2 | **2** | Generic ruinify; does not show the Parthenon after 1687 (long sides breached, ends standing). |
| `giza-khufu-ruin` | `giza-khufu` | 5 | 3 | 5 | 4 | 5 | **4** | Stripped stepped core, no tip. |
| `stonehenge-site-ruin` | `stonehenge-site` | 5 | 3 | 5 | 4 | 5 | **4** | Fallen and missing stones as they lie. |
| `hanging-gardens-ruin` | `hanging-gardens` | 3 | 3 | 3 | 4 | 4 | **3** | Eroded mound and quay remnants. |
| `nineveh-garden-ruin` | `nineveh-garden` | 3 | 3 | 3 | 4 | 4 | **3** | Eroded terraces. |
| `mausoleum-ruin` | `mausoleum` | 4 | 3 | 4 | 4 | 4 | **4** | Quarried podium and scattered blocks. |
| `pharos-ruin` | `pharos` | 4 | 4 | 4 | 4 | 4 | **4** | Broken shell of the lower stage. |
| `colossus-ruin` | `colossus` | 3 | 3 | 4 | 3 | 4 | **3** | Legs on the base, the figure fallen beside it (Strabo). |
| `zeus-statue-ruin` | `zeus-statue` | 4 | 4 | 4 | 4 | 4 | **4** | Toppled column drums in rows, as at Olympia today. |
| `machu-picchu-ruin` | `machu-picchu` | 4 | 3 | 4 | 3 | 3 | **4** | Roofless walls on the ridge. |
| `terracotta-army-ruin` | `terracotta-army` | 4 | 4 | 4 | 3 | 3 | **4** | Collapsed roof and broken ranks, as excavated. |
| `meso-tikal-t1-ruin` | `meso-tikal-t1` | 3 | 2 | 4 | 3 | 3 | **3** | Plaster gone to grey limestone; same shared kit. |
<!-- ruins:end -->

## 6. Top 15 models to redo

**Priority** = 2 × (5 − overall) + reach band + prominence + owner flag.

- **Reach band**: 0 not on the globe; 1 one site; 2 for 2–9 sites; 3 for 10–49 sites; 4 for 50 or more.
- **Prominence**: 2 world-famous; 1 notable, or a stand-in for notable sites; 0 minor.
- **Owner flag**: 1 when `model-review.json` asks for rework or a specific change.

Ties break on reach, then prominence, then the lower weighted score. The 16
Mesoamerican temples share one kit, so they rank as one item. Rows 16–20 are listed as
"next in line".

<!-- ranking:start -->
| Rank | Model | Overall | Reach band | Prominence | Owner flag | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `pyramid` | 1 | 3 (archetype 12) | 2 | no | **13** |
| 2 | `castle` | 2 | 4 (archetype 231) | 1 | yes | **12** |
| 3 | `amphitheatre` | 2 | 4 (archetype 128) | 1 | yes | **12** |
| 4 | `stepped-pyramid` | 2 | 3 (archetype 10) | 2 | yes | **12** |
| 5 | `settlement` | 1 | 2 (archetype 4) | 2 | no | **12** |
| 6 | `megalith` | 1 | 2 (archetype 7 (default)) | 1 | yes | **12** |
| 7 | `aqueduct` | 2 | 3 (curated + archetype 39) | 2 | no | **11** |
| 8 | `greek-temple` | 2 | 3 (curated + archetype 43) | 2 | no | **11** |
| 9 | `cathedral` | 3 | 4 (curated + archetype 251) | 2 | no | **10** |
| 10 | `circle` | 2 | 2 (archetype 8) | 2 | no | **10** |
| 11 | `temple-tower` | 2 | 2 (archetype 2) | 2 | no | **10** |
| 12 | `louvre` | 2 | 1 (curated) | 2 | yes | **10** |
| 13 | `angkor` | 2 | 1 (curated) | 2 | yes | **10** |
| 14 | `meso-* (16 temples, one kit)` | 3 | 3 (curated 16) | 2 | no | **9** |
| 15 | `lighthouse` | 2 | 2 (archetype 4) | 1 | no | **9** |
| 16 | `st-pauls` | 2 | 2 (archetype 4 (all misroutes)) | 1 | no | **9** |
| 17 | `artemis-temple` | 2 | 1 (archetype 1 (curated site, placed on visit)) | 2 | no | **9** |
| 18 | `tpillars` | 2 | 0 (superseded (scans at Göbekli and Karahan)) | 2 | yes | **9** |
| 19 | `ziggurat` | 3 | 2 (curated + archetype 5) | 2 | no | **8** |
| 20 | `sphinx` | 3 | 1 (curated) | 2 | yes | **8** |
<!-- ranking:end -->

### Rationale

1. **`pyramid` archetype (overall 1).** It routes 12 rows, including the Step Pyramid of
   Djoser (six stepped stages), the Bent Pyramid (its slope changes partway up), the Red
   Pyramid and the Pyramid of Sahure. All of them become three identical smooth cones.
   Every one of those sites is misrepresented. *Approach:* build each named pyramid from
   published dimensions with the true-metre `buildGizaPart` method already tested in
   `gizaModels.test.ts` (base, slope or slopes, height, present state). Until a pyramid has
   its own model, add it to `NO_3D_NAMES` in both files ("prefer no 3D to a wrong one").
2. **`castle` archetype (overall 2; 231 rows).** One 17 m square, round-towered castle
   stands for the Theodosian Walls, Palace G at Ebla, Iron Age hill forts such as Ladle
   Hill, and hundreds of castles of every period. The owner's note asks for a redo. This is
   the largest single accuracy gain available. *Approach:* split the archetype by form
   (hill-fort earthwork, motte and bailey or shell keep, rectangular keep, concentric
   castle, tower house, city-wall segment). Scale each from its footprint. Send palaces and
   walls to `NO_3D_NAMES`, or to specific models.
3. **`amphitheatre` archetype (overall 2; 128 rows).** Every amphitheatre becomes a
   four-storey Colosseum clone, including earth-banked provincial ones and the buried
   footings under London's Guildhall. The owner noted it is too tall. *Approach:* make a
   parametric amphitheatre from `colosseum.ts` (plan axes, number of storeys from 0 to 4,
   earth bank or masonry, state today), and default unknown sites to a low ruin.
4. **`stepped-pyramid` archetype (overall 2; 10 rows).** An El Castillo template stands
   for Monte Albán (a whole plaza), Copán, Caracol, Tikal, Teotihuacan, and an Italian
   aqueduct misrouted by the keyword "monte alb". The owner flagged a plain top and
   oversized scale. *Approach:* route sites that already have `meso-*` models to those
   models, give the rest site models through the improved kit (item 14), and suppress
   the others.
5. **`settlement` archetype (overall 1).** A grid of brown cubes with `Math.random()`
   heights, so it differs on every build, which breaks the craft book's determinism rule.
   It stands for Çatalhöyük, Jericho's tower and wall, the lost Labyrinth at Hawara and
   Minanbé. *Approach:* model Çatalhöyük's agglutinated, roof-entered houses from
   open-licensed excavation plans, and Jericho's tower and wall from published dimensions.
   Hawara's Labyrinth has no surviving form to model: suppress it.
6. **`megalith` default (overall 1).** Any curated site with no rule falls through to
   seven standing stones. That includes Gunung Padang (stepped terraces) and the Kalambo
   Falls wooden structure (worked logs). The owner asked whether it is accurate.
   *Approach:* change the fallback to "no 3D" in both `panel.ts` and
   `monument-archetype.mjs`, then model the sites that merit it one by one.
7. **`aqueduct` and the Pont du Gard (overall 2; curated, plus 39 rows).** It draws two
   equal tiers of eight arches. The Pont du Gard has three tiers (6, 11 and 35 arches),
   about 49 m high and 275 m long at the top. *Approach:* a true-metre Pont du Gard with the
   craft book's straight-arcade technique, then a parametric aqueduct (tiers, arch counts,
   spans) for the other rows.
8. **`greek-temple` and the Parthenon (overall 2; curated, plus 43 rows).** The octastyle
   front is right. But the columns are squat and brown, the roof is a slab, and there
   are no pediments or frieze. The ruin comes from generic `ruinify()`, not the 1687
   explosion that breached the long sides. *Approach:* a true-metre Parthenon (8 × 17
   Doric peristyle on a stylobate about 69.5 × 30.9 m) with a self-ruin, then a
   parametric temple (order, columns across and along, stylobate) for the other 43.
9. **`cathedral` archetype (overall 3; curated Notre-Dame, plus 251 rows).** The Notre-Dame
   itself is decent and owner-approved. The problem is reach: the Basilica Aemilia in
   the Roman Forum, excavated early Christian basilicas and ruined parish churches all
   appear as an intact Gothic cathedral. *Approach:* move Notre-Dame into its own module
   with tests and dated stages, add church sub-forms (parish church, Romanesque,
   basilica footings), and suppress excavated ruins.
10. **`circle` archetype (overall 2; 8 rows).** Eleven identical boxes on one small ring
    stand for Avebury (about 330 m across), Woodhenge (timber posts, not stone) and Nabta
    Playa alike. *Approach:* a parametric circle from published stone counts and
    diameters, a timber-post variant, and the henge bank and ditch where present.
11. **`temple-tower` archetype (overall 2; 2 rows).** Stepped boxes with ball finials stand
    for Prambanan's tall corncob towers and for Preah Vihear, an 800 m axial hill-top
    complex. *Approach:* a true-metre Prambanan central compound; suppress Preah Vihear
    until it has its own model.
12. **`louvre` (overall 2; curated, owner rework flag).** The glass pyramid sits in a
    closed square court. The real pyramid stands in the Cour Napoléon, an open U to the
    west of the closed Cour Carrée. *Approach:* rebuild from the OpenStreetMap footprint
    (ODbL, credited), with dated stages: the medieval fortress, the Renaissance wings, the
    1989 pyramid.
13. **`angkor` (overall 2; curated, owner note).** Dark brown blocks with squat towers. The
    real temple has a moat about 1.5 × 1.3 km, three nested galleries and a quincunx
    of towers, the central one about 65 m high. *Approach:* true metres from published
    plans in grey sandstone, merged per finish, with the causeway and moat.
14. **The `meso-*` kit (16 curated temples, overall 3).** The footprints are true (taken
    from OpenStreetMap), but every temple is the same plain red terraces. There is no
    talud-tablero, serpent balustrade or roof-comb detail, and every surface has one
    plaster tone. *Approach:* extend `mesoTemple.ts` with per-site features and a
    present-day stage in bare limestone. Add a height test per temple. One kit change
    lifts 16 models.
15. **`lighthouse` archetype (overall 2; 4 rows).** A plain tapered tower stands for
    Cordouan (a 67.5 m Renaissance tower with a chapel), Guia, Derbent and Hoek van 't IJ.
    *Approach:* suppress it until site models exist, or build a parametric tower from
    Wikidata height, plan and colour bands.

**Next in line (16–20):** `st-pauls`, whose keyword now sends only unrelated churches and
a Roman villa there ([finding 7.1](#71-keyword-routing-false-friends)); `artemis-temple`,
the only Wonder still on the old technique; `tpillars`, which the scans have replaced
on the globe but which still has no relief carvings; `ziggurat`, whose keyword
false friends are listed below; and the `sphinx`, whose third-party model is too long and
wide in the paws and lacks the Dream Stele.

## 7. Other findings

### 7.1 Keyword routing false friends

Running `classifyMonumentName` over the current data shows these misroutes. Fixes belong
in `panel.ts` and `scripts/monument-archetype.mjs` together, since the parity test
enforces the pair.

| Data row | Routed to | Why |
| --- | --- | --- |
| Sacré-Cœur; Cœur Défense | `ziggurat` | `\bur\b` matches inside "cœur": JavaScript's `\b` treats "œ" as a non-word character |
| Sant'Egidio del Monte Albino aqueduct | `stepped-pyramid` | "monte alb" (for Monte Albán) is tested before the aqueduct rule |
| St. Pauls villa (Roman); St. Paul's Cathedral, Mdina; Church of St. Peter and St. Paul, Vilnius; St. Paul's Church, Frankfurt | `st-pauls` (London) | `/st\.? paul/` catches every St Paul |
| Theodosian Walls; Palace G at Ebla; Ladle Hill Iron Age Fort | `castle` | "wall", "palace" and "fort" fall into the castle bucket |
| Basilica Aemilia; Bir Ftouha basilica; Knowlton Church and Earth Works | `cathedral` (Notre-Dame) | "basilica" and "church" fall into the cathedral bucket |
| Roman amphitheater at Guildhall, London (buried footings) | `amphitheatre` | Full four-storey building drawn over remains that are underground |
| Woodhenge (timber posts) | `circle` (stone) | "henge" keyword |
| Kalambo Falls wooden structure | `megalith` | Default fallback |

### 7.2 Superseded models and the piece budget

The globe now uses newer models for Westminster, Buckingham Palace, Tower Bridge, the
Tower of London, Stonehenge and Giza. The older `.glb` files still ship: `westminster`
(13 pieces), `buckingham` (12), `tower-bridge` (8), `tower-of-london` with four stages,
`stonehenge` with four stages, and the `giza` plateau with four stages. They are about 109
pieces in all. `curatedCovers()` keeps them off the globe within about a kilometre of the
curated placement. The fleet stands at **1,797 pieces against the `< 1,800` test**. Before
any remake, decide which superseded files to retire. Check first that the Workshop and
viewer build from code (they do) and that no keyword route can still reach each file.
Every remake should follow the `wonderKit.ts` pattern of one piece per finish.

### 7.3 Licences and credits

- **In-house models:** procedural three.js only, with no downloaded meshes or textures,
  as the craft book requires. Survey data is OpenStreetMap (ODbL), Overture Maps and
  SRTM. Each is credited in the About panel.
- **Third-party models:** all six are CC BY 4.0. They are Göbekli Tepe (rmark),
  Karahan Tepe (333DDD-oficial), Pumapunku (NeoTec), the Nazca Hummingbird (juanbrualla),
  the present-day Menkaure pyramid (PolarNick239) and the Great Sphinx (Chenzoss). Each has
  a credit with a link in the info panel (`InfoPanel.tsx`). **None is listed in `NOTICE`
  or the About panel.** CC BY is met by the in-app credit, but the project's own rule
  ("every source and its licence is listed in NOTICE, and again inside the app on the
  About panel") is not. Add them.
- **No NonCommercial, NoDerivatives or unclear-licence assets** were found.
- **To check:** the Sphinx file is credited as "3D model", not as a scan. Its proportions
  suggest an artist model. Confirm its provenance before it is described as a scan.

### 7.4 Accessibility (WCAG 2.2 AA)

A 3D model is non-text content (1.1.1). Its text equivalent is the info-panel note and the
phase notes.

- **Text equivalents exist** for the new-technique models: phase notes for about 40 sites
  in `monumentPhases.ts`, and notes for Giza, Atlantis, Westminster, Buckingham,
  Stonehenge, the five `landmarkMesh` models, Peveril, Haddon and the White House.
- **Missing:** the old-technique models (London Eye, Shard, Gherkin, Eiffel Tower, Arc de
  Triomphe, Louvre, Leaning Tower, Opera House) and every generic archetype have no note.
  Nothing tells the visitor that a castle or church is a generic stand-in. A "generic
  representation" label, in text, would close the gap. This matches the master plan's P1
  item "label each presentation as sourced, schematic, modelled or hypothetical".
- **Note contrast:** the `model-credit` notes use `font-size: 0.75em` with `opacity`
  0.8–0.85. Against the solid panel colour (`#121822`), `--text` at 0.8 opacity gives
  about 9.9:1, but `--text-dim` at 0.8 would give about 4.9:1. That passes 4.5:1 with little
  margin, at small size and over a translucent panel. Measure the computed colours when
  notes are added.
- **The remake brief** carries a full WCAG 2.2 AA checklist for any model and its
  controls ([section 6 of the brief](remake-brief-template.md#6-accessibility-wcag-22-aa)).

### 7.5 Smaller observations

- `pagoda` and `mansion` are archetypes that no data row routes to. They appear only in
  the Workshop.
- `artemis-temple` appears twice in the data: as a curated site (its own model) and as an
  imported event "Temple of Artemis at Ephesus" (routed to `greek-temple`).
- `gobekli-scan` is 3.8 MB. Its `-lite` build covers phones, but desktop visitors load the
  full file.

## 8. Remake brief template

Use [`remake-brief-template.md`](remake-brief-template.md) for every remake in
[Section 6](#6-top-15-models-to-redo). It covers historical accuracy (sources table,
dated stages, evidence labels), architectural detail, scale and proportions (with a test
for each documented dimension), free and open assets only, WCAG 2.2 AA, the performance
budget, and the review gates. Copy it to `briefs/<model-id>.md` and have it reviewed
before building.

## 9. Follow-up: the top three remade (19 December 2026)

Acted on in branch `claude/nice-wright-1uwx6h`. The scores in sections 5 and 6 are left as
audited: re-scoring is the reviewer's job ([brief, section 8](remake-brief-template.md#8-review-gates-all-must-pass)).

![Before and after, 3/4 view from the south-east. Pyramids: the old three identical cones beside the new generic Fifth Dynasty complex, the six-step Step Pyramid of Djoser, the Bent Pyramid with its change of slope, the Red Pyramid, the steep marble Pyramid of Cestius and a row of steep Nubian pyramids at Meroë. Castles: the old 17 m toy castle beside a moated stone enclosure castle with a keep, an oval Iron Age hill fort with two ramparts and roundhouses, and a Roman fort with red-roofed barracks. Amphitheatres: the old Colosseum clone beside a low earth-banked amphitheatre, the two-storey Arena of Nîmes and three-storey El Jem. Routing: the ziggurat Sacré-Cœur used to get, beside its own domed basilica.](contact-sheets/remake-2026-12.jpg)

| Audit item | What changed | Where |
| --- | --- | --- |
| Rank 1, `pyramid` | Six true-metre models: the generic complex (Sahure-sized), Djoser, Bent, Red, Cestius, a Meroë row. One piece each. | [`briefs/pyramid.md`](briefs/pyramid.md), `src/components/pyramids.ts` |
| Rank 2, `castle` | Three forms: stone enclosure castle (120 m), Iron Age hill fort, Roman fort. Palaces and walls get no model. | [`briefs/castle.md`](briefs/castle.md), `src/components/castles.ts` |
| Rank 3, `amphitheatre` | Three forms: earth-banked (generic), Nîmes (two storeys), El Jem (three). Real arches. The unused stage files retired. | [`briefs/amphitheatre.md`](briefs/amphitheatre.md), `src/components/amphitheatres.ts` |
| 7.1 routing | Every row in the table fixed, in `panel.ts` and `monument-archetype.mjs` together. Sacré-Cœur gets its own domed basilica (`sacreCoeur.ts`); Cœur Défense gets none. The megalith default is gone. | `src/lib/archetypeRemake.test.ts` |
| 7.2 piece budget | Fleet **1,799 → 1,772** of the `< 1,800` cap, with no superseded model retired. | `src/lib/modelFiles.test.ts` |
| 7.3 credits | The six CC BY 4.0 models are in `NOTICE` and on the About panel (`lib/scanCredits.ts`). | `NOTICE` |
| 7.4 accessibility | Every remade model has an info-panel note saying what it shows and whether it is generic, in full-strength text; axe (WCAG 2.2 AA) passes on it. | `lib/archetypeNote.ts`, `e2e/archetype-note.spec.ts` |

Still open: geo renders on the real sites, reviewer scoring, and the rest of the top 15.

## Appendix: reproducing this audit

See [`tools/README.md`](tools/README.md). In short: serve `tools/glb-viewer.html` with
`three` and `public/models` beside it, run `tools/render-glb.mjs`, then
`tools/compose_sheets.py`. After changing a score in `tools/inventory_data.py`, run
`tools/make_tables.py` to refresh the tables above and `inventory.csv`.
