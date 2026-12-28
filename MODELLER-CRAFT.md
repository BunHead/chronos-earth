# The Modeller's Craft Book

Everything Chronos Earth has learnt about building 3D monuments that survive
review. **Read this before touching `buildModel()`.** Agents: follow it to the
letter — every rule here was paid for with a real failure.

## The iron rules

1. **VERIFY BY RENDER, NEVER BY CODE.** You cannot judge 3D from source. Run
   the harness (`RENDER_BASE=http://localhost:<port> ANGLES=3q node
   scripts/render-model.mjs <model> ./out "<Title>"`), READ the PNG, iterate.
   **And verify the PORT serves YOUR code first** — several dev servers can be
   alive at once (main repo + agent worktrees); grep the served module for a
   token you just wrote (`curl -s localhost:<port>/src/components/Monument3D.tsx
   | grep -c <yourNewVariable>`) before trusting a single render. (Atlantis
   was once render-reviewed against a rival server's stale code.)
   A model isn't done until its renders read right from 3q, top and (if
   relevant) ruin. Angles: `3q`, `top` (true north-up plan), `side`. Extra
   env: `RUIN=1`, `LAT=.. LON=..` (real satellite ground + crosshair),
   `BUILD_FRAC=`, `SEA=`, `CAM=bearing,elevation,distance` (an orbit view from
   one compass side, e.g. Edinburgh Castle from Princes Street: `CAM=0,22,0.75`),
   `AT=x,z` (centre the camera on that scene point, not the model's middle:
   `AT=0,0 CAM=180,89.5,1.25` looks straight down on the pin).
2. **Scene frame (calibrated, do not re-derive):** real north = world **−Z**,
   real east = **+X**. The code once claimed +Z=north and it caused every
   "90° off" bug in the project's history. Plan renders draw a red north
   arrow + green east bar; geo renders add a red crosshair at the site's true
   lat/lon — the model must sit ON the crosshair, aligned with the real
   footprint under it. Position and orientation are yes/no reads, not
   opinions.
3. **facingDeg** (lib/monumentFit.ts): the model's front is authored at local
   +Z; to face compass bearing B, θ = 180 − B (N→180, E→90, S→0, W→270).
   Facings for marquee sites were READ off calibration renders — never guess
   a facing; render on the real site and read it.
4. **Fit**: `fitFor(title, model)` gives real `widthM`; `computeFit` scales
   the model so it is true-sized on imagery. Effects/sky/water must set
   `userData.noShadow = true` so they never inflate the fit box. Scale MUST
   come from the pristine (intact, complete) build — phase variants reuse it.
5. **Zero cost, zero deps.** Procedural three.js only. No downloaded assets,
   no textures beyond the procedural stone canvas, no new packages.

## Geometry techniques that earned their place

- **Real arches** (the Colosseum bake-off winner): a `THREE.Shape` rectangle
  with a rect+semicircle hole (`absarc`), `ExtrudeGeometry`, ONE geometry per
  tier cloned per bay. Daylight must pass through the opening. Orient bays
  with the TRUE ellipse tangent `Math.atan2(-B*cos t, -A*sin t)` — a plain
  `-t` leaves wedge gaps at the long ends. Overlap panels a whisker.
  STRAIGHT arcades (aqueducts, bridges) are the trivial case: panels face +Z,
  `rotation.y = 0`, still overlap a whisker so pier faces never go coplanar.
- **Gable roofs**: `gableRoof()` (two sloped slabs + pediments). NEVER the
  3-sided-cylinder cone trick — it balloons into a wedge that swallows
  colonnades (broke Zeus, Artemis and the Parthenon in turn).
- **Z-fighting**: no two faces may share a plane. Caps/cladding sit PROUD
  (a few % larger) of the surface beneath (the Giza gold caps interlaced
  until they did).
- **Concave detail**: custom BufferGeometry with `computeVertexNormals()` +
  flat shading reads beautifully in raking light (Khufu's 8 faces).
- **Deterministic jitter** for broken crowns/debris: `rnd(i,k)` sin-hash, so
  every render angle shows the same ruin.
- **Materials**: `stoneLike({color})` for masonry; smooth `GOLD/IVORY/BRONZE`
  for statuary (stone texture on a statue reads as a crate); grade storeys
  bright→worn (winner's trick: `travLt/trav/travWorn`).
- **Performance**: clone shared geometries; total meshes well under ~1800.
- **Cliffs on a model's own landform** (Nottingham Castle, Nov 2026): a square
  height grid draws a cliff whose edge runs diagonally across it as a zig-zag
  of pleats. Build the fall as a STRIP that follows the edge line (columns
  stepped along the edge, rows stepped down the fall, heights from the same
  height function), keep the grid only for the top, and pull grid points just
  outside the edge onto it. Colour bare rock in level beds by height.
- **Ashlar is not rubble**: `stoneMat` carries a rough brown rubble texture.
  A smooth dressed-stone building (a mansion, a palace) reads right in a plain
  `MeshStandardMaterial` colour; keep `stoneMat` for medieval walls.
- **A twisted, leaning spire** (Chesterfield's Crooked Spire, Nov 2026): one
  custom BufferGeometry of stacked rings, each ring turned a little more and
  shifted a little more than the one below (`spireAt()` in crookedSpire.ts
  holds the real figures, and the tests read the mesh back to check the sense
  of the twist and the bearing of the lean). The twist does NOT read from
  faces alone: add a narrow dark strip along each edge, a whisker proud. Split
  each face down the middle and shade its triangles in turn (vertex colours)
  for herringbone lead; no texture needed, and it survives the .glb export.
- **One footprint through every stage**: the fit scales from the model's own
  box, so a building-site stage must reach the same ends as the finished
  building. Give every stage the same end buttresses (as footings at first).
- **The top view is a perspective camera** over the model's middle. A tall
  tower that is not in the middle looks as if it leans away from the middle.
  To prove a lean, look straight down the tower itself (`AT=x,z`).
- **One mesh per material** (Chatsworth House, Nov 2026): a house front is
  thousands of small boxes (windows, frames, balusters, steps). Write them
  into one geometry per material (a `put(geo, material, matrix)` that appends
  transformed positions and normals, flushed at the end) and a whole stage is
  about fifteen meshes and a 15–70 KB .glb. Plain colours need no UVs.
- **A window must stand proud of everything on its wall**: a pane thinner
  than the basement band in front of it is simply hidden (Chatsworth's
  basement windows vanished until the panes were made deeper than the band).

- **A house that is not on the grid** (Wollaton Hall, Dec 2026): build it in
  its OWN frame (+z out of the entrance front) and turn that inner group to
  face the real bearing (rotation.y = 180 − B); the fit stays facingDeg 0. A
  test turns points back into the house's frame to check heights and the wing.
- **Fix the fit box without an apron**: an INVISIBLE `viewerOnly` slab still
  counts in the export's footprint (it is measured before viewer-only meshes
  are dropped), so every stage keeps one scale and no grass lies over the
  real park.
- **A building site reads from shells, not solid blocks**: raise the outer
  walls, the main inner walls and the towers as hollow rings, and lay a
  cellar floor. A solid block at half height reads as a finished low house.

- **Colour costs no pieces** (the Seven Wonders, Dec 2026): `components/wonderKit.ts`
  paints every part in VERTEX COLOURS and writes one merged geometry per
  FINISH (matte, marble, metal, gold, glow). A whole dated stage is then 1-4
  pieces however many stone tones it uses, and masonry courses are shaded per
  band of triangles (`Kit.masonry`) with no texture. The Pharos' four stages
  are 8 pieces in all; the old single model was 9.

- **Blending a landform model into the real desert** (Atlantis, Dec 2026): never
  end it in a rim. One ground grid whose columns follow the river's banks, so
  the water's edge is geometry and not a strip laid on top; RGBA vertex colours
  fade it out where the land dries. Split it into an opaque mesh and a blended
  one, and lap the blended one a triangle over the opaque one, a little higher:
  the two are Draco-packed separately and a shared edge cracks. Keep the
  invisible outer band, since it sets the footprint and so the scale.
- **From the air, true height reads as flat.** A 5 km city needs heights drawn
  larger than life to look built, and say so in the panel.
- **A landform-sized model draws over the terrain** (the globe does not depth-test
  models against it), so fit it to the REAL ridges and give it the real basin's
  water level (`sinkM`); draped polygons (rivers) then meet it at the same height.
  Allow for the Earth's curve: 11 m at 12 km, 25 m at 18 km.

## Ruin philosophy (the Captain's law: aged, not blown up)

- Ruins are CENTURIES OF QUARRYING: most upper structure is simply gone;
  what fell lies half-buried CLOSE to the wall it fell from; lower walls
  settle slightly; every surviving stone is weathered darker/rougher (clone
  materials before tinting). Generic `ruinify()` now does this — but a
  DISTINCTIVE ruin form beats generic every time.
- **Self-ruin pattern**: a model whose real ruin is famous builds it itself —
  take the `ruined` param, set `group.userData.selfRuined = true` (callers
  then skip ruinify). Exemplars: the Colosseum (surviving north arc, jagged
  step-down, exposed inner wall, hypogeum + half deck + debris field), Giza
  (STRIPPED CASING: bare cores, no gold, Khafre's summit remnant — pyramids
  never collapsed).
- Ask of every archetype: "what does the real one look like TODAY?" — that,
  not rubble, is the ruin.
- Generic-ruin FAILURE SIGNATURES (render the ruin; if you see these, build a
  self-ruin): a roof/cap surviving intact as ground debris ("tents on grass"),
  floating high meshes, a whole tower tilted over in one piece, gallery slabs
  hovering where their support vanished.

## Agent field notes

- The globe lights a model by the DATE on the timeline: the same .glb drew
  its lawn a third darker at 1695 than at 1690 (Chatsworth). Before blaming a
  stage file for a colour change, capture two dates that use the SAME file.
- In a cloud session with no dev tools installed: `PUPPETEER_SKIP_DOWNLOAD=1
  npm ci`, then `PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium` for
  render-model, export-models and verify-app.
- Worktree node_modules junction: Git Bash's `cmd //c mklink /J` mangles the
  paths. Use PowerShell: `New-Item -ItemType Junction -Path node_modules
  -Target "D:\...\ChronosEarth\node_modules"`. If Vite's dep optimizer throws
  ENOENT, recreate the junction and ensure its cache dir exists.
- When Overpass, OSM and Esri are blocked (cloud sessions, Dec 2026), three
  open sources still reach: Overture Maps on S3 (OSM's walls and towers, as
  GeoParquet), AWS Terrarium tiles for the ground, and Sentinel-2 COGs (10 m
  true colour) to check a plan against the real site. See
  scripts/fetch-great-wall-sections.py.
- `GROUND_IMG=/review-ground/x.png` drapes a north-up picture on a model's
  own ground (the mesh with `userData.gwHalf`): the real-site check. Keep the
  pictures out of git. `AT=x,z,y` also sets the height the camera looks at.
- Cesium unpacks one piece per colour, and the whole fleet has a budget
  (modelFiles.test.ts). Many-section models should merge near colours (see
  `Bins.flush` in components/greatWallSections.ts).
- render-model on the real site (LAT/LON) now hides viewerOnly meshes, as the
  globe does; before, a model's own ground slab covered the photo. AT takes
  an optional third figure, the look height (`AT=x,z,y`, scene units), to aim
  a close camera at tower tops. In geo mode the model is fit-scaled, so AT is
  not in metres there (Hardwick Hall).
- A test that probes the highest point in a rectangle only sees VERTICES: a
  rectangle inside a tall box's face finds nothing tall. Make the probe take
  in the whole part, corners and all (Hardwick Hall towers).
- Peveril Castle (Dec 2026, cloud): Esri's photo tiles at
  server.arcgisonline.com reached; Historic England and English Heritage did
  not (DNS). Wikipedia's raw pages gave 429, but its page PDF
  (`/api/rest_v1/page/pdf/...`) came through.
- DATA LICENCES (Data's review of Peveril, PR #212). Do not move, trace or
  measure a model from Esri World Imagery unless Esri's terms for that use
  have been read and recorded; from a cloud session they cannot be (arcgis.com
  and esri.com are blocked). Looking at it in a review render is fine. Use
  OpenStreetMap as published (ODbL) and say so. Credit every dataset the
  model uses where visitors can see it (the info panel note and About, Data
  sources): "© OpenStreetMap contributors (ODbL)" with a link to
  openstreetmap.org/copyright, and for Terrain Tiles the country's line from
  tilezen/joerd docs/attribution.md (UK: Environment Agency, OGL v3).
- The 3D pop-up (Monument3D's default export) is not shown in the app: the
  globe is the viewer. Visitors read a model's notes in the info panel, so a
  note that matters (what is judged, credits) goes there, not only in the
  phase notes.
- A model on a crag: the .glb carries the crag top plus a short skirt; the
  cliffs, the block's sides and the trees are viewerOnly. Viewer-only parts
  still count in the footprint, so keep tree crowns inside the ground block.

- The White House (Dec 2026, cloud): Overpass dropped every connection, but
  the Overture Maps copy of OpenStreetMap on S3 carried the house, its
  building:parts (with heights) and the new East Wing's outline. Only the two
  latest Overture releases stay on S3, so a building OSM has since deleted
  (the old East Wing) cannot be read there: judge it and say so.
- three.js `absellipse(…, π, 0, true)` ("clockwise" from π to 0) draws the
  UPPER half (y > 0), not the lower. For the half with y < 0 use `π, 2π, false`.
  The South Portico's podium sat inside the house until a render showed it.
- A hollow shell (rising, burned, gutted) must not carry a full-plan belt
  course or entablature: a solid slab at that height reads as a roof. Draw
  bands round a shell as four strips.
- The fleet budget was tight when the White House joined, so each of its
  stages is ONE piece (every colour in vertex colours, all 'matte', glass as a
  dark colour). After Haddon Hall took main to 1,792 of 1,800, only seven of
  its eleven builder stages are exported (1,799): STAGE_TABLE never shows a
  part before it was built, and the phase notes say when a change waits for
  the next file.

## Scene truths

- Water: meanders (CatmullRom + flattened tube), never rectangles ("planks").
  Historic waterways that silted up VANISH in the ruin phase (Giza's Ahramat
  branch).
- Life phases: intact / construction (buildFrac) / burning / ruin / drowning
  (seaLevel). Construction shows honest scaffolding/ramps.
- The Workshop (workshop.html) lists every archetype (`MODELS`) with a real
  representative site (`LIVE_SITES`); new archetypes must join both, plus
  `VALID_MODELS` in scripts/monument-archetype.mjs AND the keyword cascade in
  BOTH panel.ts and monument-archetype.mjs (a parity test enforces the pair).
- A model that carries its own landform must NOT carry the ground round it:
  the globe does not hide what lies under the real terrain, so a skirt shows
  as a green apron over real streets. If the viewer then needs the landform
  closed down to its flat disc, put that bank in its own mesh with
  `userData.viewerOnly = true`; `export-models.ts` leaves it out of the .glb.
- A LONG model on real relief cannot be one rigid mesh sunk at one pin
  (`sinkM`): it is right at the pin only. The Great Wall (2–4 km, 200–400 m
  of rise) floated over and cut through the globe's hills, because its baked
  SRTM ground is not the globe's Esri terrain. The fix (lib/gwDrape.ts):
  sample the GLOBE's terrain at the surveyed points once when the camera is
  near, rebuild with the same builder lifted by (sampled − baked) at each
  vertex, hang it at an absolute height, re-sample when the terrain changes.
  Check it on the real globe with terrain loaded, looking along the ridge:
  `render-model.mjs` drapes a photo on a flat disc and cannot show this.
- The satellite photo and a MAP can disagree on a crag: at Nottingham Castle
  Esri's photo and Esri's topo map place the mansion 15–20 m apart. Lay the
  model out on the PHOTO (it is the ground the app shows) and say so.
- A building's ROOF leans in the satellite photo; its walls' feet do not. At
  Chatsworth the roofs sit about 8 m south-east of the walls' feet (the photo
  was taken from the north-west: you can see the west front's face). Esri's
  World Topo Map (z19) draws building outlines on the feet. Lay the model on
  the feet (check the terrace or path at a wall's foot in the photo), and
  expect its roof to sit a little off the photo's roof from straight above.
- Esri's World Topo Map also carries building outlines and 5 m contours when
  OpenStreetMap cannot be reached: read the grey polygons off the tiles.
- A house with a garden: carry the garden's own levels as flat slabs (their
  sides are the real terrace walls), and close them down to the viewer's disc
  with a `viewerOnly` bank. Match the lawn's colour to the photo's lawn.
- When Historic England and OpenStreetMap are blocked, Wikipedia's "Listed
  buildings in <place>" tables carry the list entries' dates and descriptions
  (bays, plan shape, wall heights) with their HE list numbers.
- A satellite photo taken at a slant lays tall things over: at Chesterfield
  the spire lies 40 m along the ground and every roof sits 5-7 m south-east of
  its walls. Lay the model on the FOOT of the walls (Esri's World Topo Map
  draws the footprint; the dark band of a wall seen side-on shows where its
  foot is), not on the roofs, and say so.
- When image hosts are blocked, Wikipedia's own PDF of an article
  (`en.wikipedia.org/api/rest_v1/page/pdf/<Title>`) carries its photographs;
  `pdfimages -png` pulls them out. That is how the sense of the Crooked
  Spire's twist was read when no page would say clockwise or anticlockwise.
- When Wikipedia, OpenStreetMap AND Esri are all blocked (Royal Mile, Dec
  2026), the Wikidata query service (`query.wikidata.org/sparql`) may still
  answer. A `wikibase:around` query returns every listed building near a
  point with its coordinates and Historic Environment Scotland number (P709).
  On a street of numbered buildings, odd numbers on one side and even on the
  other give the street's line: it runs between the two rows. Most are given
  to 4 decimals (about 11 m north-south), so say "within about 10 m". Draw the
  plan with the points on it (an SVG is enough) as the placement check.
- An arch hole in a `THREE.Shape` must lie wholly INSIDE the outline: a hole
  that touches or crosses the edge is quietly dropped and the wall comes out
  solid. Start a doorway hole a whisker above the wall's foot.
- A street-scale model is hundreds of boxes: keep each plot's random numbers
  keyed to the plot, so the same house grows taller stage by stage instead of
  jumping about.
- In China, coordinates come in two frames (Forbidden City, Dec 2026). Chinese
  maps use GCJ-02, shifted about 0.006° east and 0.0013° north of the WGS84
  the satellite photo uses (~530 m at Beijing). Wikidata mixes both, even for
  halls of one palace. Sort the points into the two sets before using them;
  the set that agrees with a reviewed `place:` move in
  `public/data/model-review.json` is the WGS84 one. Calibrate the other set
  from pairs that must line up (two gates that face each other).
- `stoneMat` needs UVs (Bolsover Castle, Dec 2026). A merged one-mesh-per-
  material geometry built with `put()` carries positions and normals only, so
  the rubble texture samples one texel everywhere and the walls come out a flat
  chocolate brown. In a merged model, use plain colours for medieval stone too
  (a rougher, greyer buff than the ashlar reads as "older" well enough).
- When Historic England, English Heritage and the county HER are all blocked,
  web-search snippets still quote their list texts (storeys, dates, which
  corner the stair tower is in). Say in the notes that they are quotations
  from search results, not pages read.
- A model that carries its own ground hides the satellite photo in a geo
  render. `NOVIEWER=1` drops the `viewerOnly` meshes from the render, so the
  buildings stand over the real streets (Canongate, Dec 2026). The harness
  photo is coarse for a long street; for a 10 m check, draw the plan over
  Esri tiles fetched at z18-19 as well.
- The whole fleet has a budget of .glb pieces (modelFiles.test.ts), and each
  material is one piece. It was raised from 1,500 to 1,700 on 06 Dec 2026 when
  the Canongate merged, then to 1,800 the same day so Bolsover Castle could
  merge (the fleet had reached 1,674 on main; Bolsover adds 63, taking it to
  1,737). A new model should still merge near-identical colours (one material
  each) before adding stages.
- A tower photographed from down the street looks stockier than it is: the
  foot is hidden and the camera looks up (Derby Cathedral, Dec 2026). Take the
  WIDTH from the map's footprint and the HEIGHT from the published figure; use
  the photo only for how the height splits between stages.
- To check a plan to the metre, draw the model's outline (from its own
  constants, turned to its bearing) straight onto the Esri map and photo tiles
  at z19 (about 0.18 m a pixel in England). The harness photo is too coarse.
- "Prefer no 3D to a wrong one": if an archetype would misrepresent a site,
  suppress the site (NO_3D_NAMES, mirrored in both files) or build it right.

- A house of many ranges round courtyards (Haddon Hall, Dec 2026): take
  OpenStreetMap's ONE outline (with the courtyards as holes) and cut it into
  ranges along the house's own long axis in a script (shapely), not by hand in
  the model. Give each cut a key; the bits the cut lines miss go to the range
  they share the longest wall with. Store each range's ring, a ring 0.55 m in
  (for the parapet and the lead roof), and its outward faces, so windows and
  merlons go only on walls that face out or onto a courtyard.
- A tall wall made as one extruded prism is two triangles a face: shading by
  course splits each face on its diagonal. Give a prism one flat tone.
- A period plan with a key of dates by wall (Gotch, 1909) says which range is
  oldest. Note its north arrow first: Haddon's is drawn south-up.
- Wikipedia answered 429 to the API, but `index.php?title=...&action=raw` and
  the page PDF came through after a short wait. Wikidata's query service with
  an `EntitySearch` mwapi call finds a place's point when the plain search fails.

- Hadrian's Wall (Dec 2026, cloud): with the fleet at 1,797 of 1,800 pieces,
  a nine-stage model had two pieces to spend. A DRAPED model (lib/gwDrape.ts)
  is built in the browser for every stage, so only two stock files went to disk
  ('' and '-ruin', one piece each, vertex colours), and lib/hwStages.ts maps any
  other stage to its nearer stock file for when the terrain cannot be sampled.
  The globe's time gate drops a stage whose file is not in the manifest: a
  model with in-browser stages must be let through there by name.
- A ground mesh flagged `noShadow` is left out of the export's footprint: the
  fit then scales the model by the wrong width (2,047 m measured for a 2,200 m
  square). Keep the ground `viewerOnly` only.
- A Wikidata point anchored INTO an OpenStreetMap line kinks it by a few metres
  (Milecastle 34). Anchor known points only where OSM has no line, and put the
  structure on the nearest line station.
- Overture's OSM copy has no Vallum or ditch near Sewingshields, and the AWS
  terrain south of the Wall there is smooth (no LIDAR detail): earthworks whose
  line cannot be read are left out and the notes say so.

- The generic archetypes remade (Monument Model Audit follow-up, Dec 2026:
  pyramids.ts, castles.ts, amphitheatres.ts, sacreCoeur.ts). A generic form is
  still built in TRUE METRES at a size TYPICAL of its class, and its info-panel
  note (lib/archetypeNote.ts) begins "A generic representation, not a model of
  this site". Its fit widthM is its own extent (lib/archetypeDims.ts), so a
  typical site stands at scale 1 and a named one scales to its published size.
  Generic placements only ever show the BASE file: stage files for a generic
  archetype are wasted pieces unless a curated placement uses them.
- A ditch cannot be dug: the export stands a model on its lowest point, so a
  ditch below y = 0 lifts the whole model. Draw ditches as dark bands at ground
  level and say so in the note.
- Kit models flushed with `{ matte: { side: THREE.DoubleSide } }` need no care
  over winding for roofs and banks; glTF keeps `doubleSided`.
- Keyword routing: JavaScript's `\b` treats every non-ASCII letter as a
  non-word character, so `/\bur\b/` matched "Cœur" (Sacré-Cœur went to the
  ziggurat). Use letter-aware look-arounds with the `u` flag:
  `(?<![\p{L}\p{N}])ur(?![\p{L}\p{N}])`.

- Sydney Opera House (Dec 2026, operaHouse.ts): build a shell on a sphere the
  way it was built. Fix the springing point, the tip and the back of the ridge
  (their plan is in OSM's building parts), find the sphere's centre through the
  three, and fan great-circle ribs from the foot to the ridge. Never scale a
  petal to a box: that is what made the old sails look blocky.
- A remade model takes a NEW id (`-site`), so a trim saved for the old one, in
  model-review.json or in the maker's own browser, cannot turn it.

## Review gates (all must pass before ship)

`npx tsc --noEmit` · `npx vitest run` (167+) · `npm run build` · renders read
correctly (3q + top + ruin; geo plan on the real site for placed monuments).

## Verifying app changes

Read `docs/verifying-the-app.md` before claiming any visual change to the globe
works — the companion to this book, paid for the same way.
