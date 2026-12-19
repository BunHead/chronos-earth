# Remake brief: `castle` (and `hillfort`, `roman-fort`)

Filled from [the template](../remake-brief-template.md) for the audit's rank-2 redo. Built in
December 2026; the reviewer's scores in section 9 are still **Open**.

## 0. Summary card

| Field | Value |
| --- | --- |
| Model ids | `castle` (stone enclosure castle), `hillfort` (Iron Age), `roman-fort` (auxiliary fort) |
| Builder | `src/components/castles.ts` (figures in `src/lib/archetypeDims.ts`) |
| Location | Each data row's own pin (generic placement), facing 0 |
| Era represented | As built and in use, from each row's build date |
| Replaces | One 17 m square, round-towered castle for 231 rows |
| Audit score before | 2 (H 1, A 2, S 1, C 3, P 1) |
| Target score | 3 / 4 / 3 / 4 / 4 (a generic form cannot score 5 on H or S) |
| Branch | `claude/nice-wright-1uwx6h` |

## 1. Why remake it

- Audit: "One 17 m square keep-and-curtain castle for 231 rows, including city walls,
  Bronze Age palaces and Iron Age hill forts." Owner: "doesn't look like the real castle at all".
- Done looks like: a castle reads as a castle at its true size, a hill fort as earthworks,
  a Roman fort as a playing card; palaces and city walls show the photo, not a keep.

## 2. Historical accuracy

### 2.1 Sources and what is typical

| # | Source | What it gives | Read directly? |
| --- | --- | --- | --- |
| 1 | Wikipedia, 'Maiden Castle, Dorset' (Sharples 1991) | 19 ha interior, multivallate ramparts | Read |
| 2 | Wikipedia, 'Barbury Castle' | Two ditches and ramparts | Read |
| 3 | Wikipedia, 'Saalburg' | The cohort fort of c. 135 CE: 3.2 ha | Read |
| 4 | The classes themselves (enclosure castle, southern British hill fort, auxiliary fort) | Layout and typical sizes | Judged |

Every size in the three generic forms is **typical of its class, judged**, and the info
panel says so. Named sites with a published size are scaled to it (Maiden Castle, from
its area, an estimate stated in `monumentFit.ts`; the Saalburg).

### 2.2 Dated stages

Generic placements show one file (as built). The stone castle's builder also makes a
roofless, broken self-ruin for the viewer's phase bar; it is not exported.

### 2.3 Evidence labels

- Judged: all sizes; the number of roundhouses and barracks; the castle's room layout.
- Drawn flat and said so: ditches (a dug ditch would lift the whole model off the ground).

## 3. Architectural detail

| Feature | How modelled | At globe range |
| --- | --- | --- |
| Castle gate passage | `archPanelGeo` through the gate block: daylight passes (unit test casts a ray) | Yes |
| Curtain, towers, merlons | Course-shaded `masonry`, `roundTower`, `merlons` | Yes |
| Keep | Pilaster buttresses, corner turrets, lead roof inside the parapet, forebuilding | Yes |
| Moat and drawbridge | Flat water ring, timber deck | Yes |
| Hill fort ramparts | `ellipseBank` profile: two banks, two ditches, counterscarp; gaps at the gates | Yes |
| Roundhouses | Wattle drum and conical thatch (the cone is right for a roundhouse) | Close |
| Roman fort | Rounded-corner wall with earth rampart, 4 twin-portal arched gates, towers, principia, praetorium, horrea, barracks | Yes |

Checklist: real arches; `gable()` roofs; proud caps; vertex colours, one piece each;
deterministic; self-ruin (no `ruinify()`).

## 4. Scale and proportions

| Dimension | Model | Test |
| --- | --- | --- |
| Castle extent with moat and bank | 120 m | `archetypeRemake.test.ts` |
| Curtain / towers / keep | 11 m / 17 m / 25 m (+ turrets) | same |
| Hill fort interior / extent | ~3.2 ha / 300 m | same |
| Roman fort inside the wall / extent | 100 × 140 m / 166 m | same |

## 5. Assets and licences

Procedural three.js only; no new dependency or asset.

## 6. Accessibility (WCAG 2.2 AA)

| Criterion | How verified |
| --- | --- |
| 1.1.1 Each generic model's note starts "A generic representation, not a model of this site" | Unit test; `e2e/archetype-note.spec.ts` (Stirling Castle) |
| 1.4.3 Note contrast (no opacity) | axe, `wcag22aa` tags, zero violations |

## 7. Performance budget

| | castle | hillfort | roman-fort |
| --- | --- | --- | --- |
| Pieces | 1 (was 3) | 1 | 1 |
| .glb | 24 KB | 27 KB | 47 KB |
| Triangles | 8.7 k | 5.6 k | 18.2 k |

## 8. Routing (both `panel.ts` and `scripts/monument-archetype.mjs`)

- "palace"/"palais" removed from the castle bucket (a palace has no keep).
- Hill forts by name (`hill fort`, Maiden, Barbury, Maesbury, Chûn) → `hillfort`.
- Roman and auxiliary forts → `roman-fort`; fortlets and Gorgan's Sasanian forts → none.
- Suppressed: Ladle Hill (unfinished), Maen Castle (a cliff castle), Castle Dykes (a henge),
  two temples, a priory, Cape Coast and Osu (trade forts), Fort Ross (a stockade).
- Theodosian Walls: its explicit `model: castle` removed from `ancient-sites.json`.

## 9. Sign-off

| Role | Name | Date | Scores |
| --- | --- | --- | --- |
| Builder | Claude (agent) | 2026-12-19 | not self-scored |
| Reviewer | **Open** | | |
| Owner | **Open** | | |
