# Monument model remake brief (template)

Copy this file to `docs/audit/monument-models/briefs/<model-id>.md`, fill in every section, and
get it reviewed **before** you start building. Delete the guidance in *italics* once you have
answered it. A section you cannot answer yet stays in, marked **Open**, with a note on what would
answer it.

This brief sets the bar for the "new" technique described in the
[monument model audit](README.md#2-old-vs-new-modelling-technique). Read
[MODELLER-CRAFT.md](../../../MODELLER-CRAFT.md) and
[docs/verifying-the-app.md](../../verifying-the-app.md) first. Where this brief and those documents
differ, the craft book wins for building and the review gates win for shipping.

---

## 0. Summary card

| Field | Value |
| --- | --- |
| Model id (`buildModel` key and `.glb` name) | `example-id` |
| Monument (real name, as the info panel shows it) | |
| Location (lat, lon, WGS84, with source) | |
| Era represented (built, altered, ruined; signed years) | |
| Replaces | *Old model id or archetype, or "new"* |
| Audit score before (overall, 1–5) | *From the audit inventory* |
| Target score (each rubric dimension) | *For example, 4 / 4 / 5 / 4 / 5* |
| Owner / reviewer | |
| Branch and PR | |

## 1. Why remake it

- *What is wrong with the current model? Quote the audit row and any owner note in
  `public/data/model-review.json`.*
- *Who sees it? Name the curated placement, or give the number of sites that route to this
  archetype (audit inventory, "Reach" column).*
- *What would "done" look like to a visitor? Write one sentence.*

## 2. Historical accuracy

### 2.1 Sources

List every source you use. Prefer published measured surveys, excavation reports and heritage list
entries. Use photographs only to check proportions, never as the only source of a dimension.

| # | Source (author, title, year) | What it gives (dimension, date, feature) | Licence / access | Read directly, or quoted from another source? |
| --- | --- | --- | --- | --- |
| 1 | | | | |

### 2.2 Dated stages

*Which moments in the monument's life will the timeline show? Give each its own row. Each stage
must have a sourced date or a date range labelled as an estimate. Add a row for "today" whenever
the monument survives, even as a ruin.*

| Stage suffix | Signed year (from) | What stands | Source # | Certainty (recorded / estimated / conjectural) |
| --- | --- | --- | --- | --- |
| `-b30` | | | | |
| *(base)* | | | | |
| `-ruin` | | | | |

### 2.3 Evidence labels

*List every element that is reconstructed, conjectural or contested. The info panel note must name
each one, as the Giza capstone and Atlantis notes do. If a generic archetype would misrepresent
the monument, the honest choice may be no model: add it to `NO_3D_NAMES` in both `panel.ts` and
`scripts/monument-archetype.mjs`.*

- Measured or recorded:
- Proportioned by eye from photographs:
- Conjectural (say so in the info panel note):

## 3. Architectural detail

*List the features a knowledgeable visitor would look for first. The model must show each one at
the distance the globe reveals it (`REVEAL_DISTANCE`, about 80 km down to street level).*

| Feature | Real form (with source #) | How it will be modelled (technique from the craft book) | Visible at globe scale? |
| --- | --- | --- | --- |
| *e.g. ground-floor arcade* | *80 arches, 4.2 m wide* | *`THREE.Shape` with an `absarc` hole, extruded, cloned per bay* | Yes |

Checklist:

- [ ] Openings let daylight through (real arches or windows, not painted rectangles).
- [ ] Roofs use `gableRoof()` or custom geometry, never the three-sided-cone trick.
- [ ] No two faces share a plane (no z-fighting). Caps and cladding sit a few per cent proud.
- [ ] Surface variety comes from vertex colours per finish (`wonderKit.ts` `Kit`), not textures.
- [ ] Deterministic jitter only (`rnd(i, k)`); no `Math.random()` in a builder.
- [ ] The ruin is the real ruin today ("aged, not blown up"), built by the model itself
      (`selfRuined`), not by the generic `ruinify()` pass.

## 4. Scale and proportions

| Dimension | Documented value | Source # | Model value | Test that holds it |
| --- | --- | --- | --- | --- |
| Overall length / width | | | | `src/lib/<model>.test.ts` |
| Height to top | | | | |
| Key module (bay, column, storey) | | | | |

- [ ] Built in true metres about the monument's centre: x = east, z = south, y = up.
- [ ] `fitFor(title, model)` widthM agrees with the documented footprint. Scale comes from the
      complete build, and every stage reuses it.
- [ ] `facingDeg` read off a calibration render on the real site, not guessed.
- [ ] Geo render (`LAT=… LON=…`) puts the model on the crosshair, aligned with the real footprint.
- [ ] A unit test asserts each documented dimension within a stated tolerance.

## 5. Assets and licences: free and open only

**Rule: everything that ships must be free to use, with no paid service, package or asset.** The
default is procedural three.js geometry with no downloaded assets at all.

| Asset or dataset | Used for | Licence | Attribution text | Where the attribution appears |
| --- | --- | --- | --- | --- |
| OpenStreetMap | Footprint | ODbL 1.0 | "© OpenStreetMap contributors (ODbL)" | Info panel note, About, NOTICE |
| *Photogrammetry scan (if any)* | | *CC0 or CC BY 4.0 only* | *Title, author, licence, link* | *Info panel, About, NOTICE* |

- [ ] No asset under a NonCommercial (NC), NoDerivatives (ND) or unclear licence. No "free to view"
      models, and no store assets.
- [ ] Share-alike data (ODbL, CC BY-SA) is credited, and any derived data stays under the same terms.
- [ ] Esri World Imagery used only to look at in review renders, never to trace or measure (see the
      data licence notes in the craft book).
- [ ] Every credit added to `NOTICE` and to the About panel, as well as the info panel note.
- [ ] No new npm dependency. If one is truly needed, it must be open source and free, and the PR
      must say why.

## 6. Accessibility: WCAG 2.2 AA

A 3D model is non-text content. It must have a text equivalent, and every control that comes with
it must work without a mouse. Check each item and record how you tested it.

| WCAG 2.2 criterion | Requirement for this model | How verified |
| --- | --- | --- |
| 1.1.1 Non-text Content (A) | Info panel note gives the same information as the model: what is shown, when, how certain it is, and the credits. | |
| 1.3.1 Info and Relationships (A) | Stage and phase lists are real lists or buttons with names, not visual-only. | |
| 1.4.1 Use of Color (A) | No meaning carried by colour alone (for example "reconstructed" parts also named in text). | |
| 1.4.3 Contrast (Minimum) (AA) | Note and credit text at least 4.5:1 against its background, **after** any `opacity`. | |
| 1.4.11 Non-text Contrast (AA) | Stage controls, focus rings and camera buttons at least 3:1. | |
| 2.1.1 Keyboard (A) | Camera presets and stage controls reachable and operable by keyboard. | |
| 2.2.2 Pause, Stop, Hide (A) | Any animation over 5 s (flags, water, fire, rotation) can be paused, and respects Reduce Motion. | |
| 2.3.1 Three Flashes or Below (A) | Burning and impact phases do not flash more than three times a second. | |
| 2.4.7 Focus Visible (AA) / 2.4.11 Focus Not Obscured (AA) | Focus stays visible and is not covered by the model view or panels. | |
| 2.5.7 Dragging Movements (AA) | Orbit and zoom have button alternatives (camera presets). | |
| 2.5.8 Target Size (Minimum) (AA) | Controls at least 24 × 24 CSS px, or spaced as the criterion allows. | |
| 4.1.2 Name, Role, Value (A) | Toggles expose `aria-pressed` and stage pickers expose their current value. | |

- [ ] Ran an automated scan (`@axe-core/playwright`, already a dev dependency) on the info panel
      with this monument selected: zero violations.
- [ ] Manual keyboard pass; screen reader pass (NVDA with Firefox or Chrome, or VoiceOver with Safari).

## 7. Performance budget

| Budget | Limit | This model |
| --- | --- | --- |
| Pieces (meshes) per stage | *Fleet total under 1,800 (`modelFiles.test.ts`); aim for 1–20* | |
| `.glb` size per stage | *Aim under 150 KB; give a reason above 300 KB* | |
| Triangles (complete stage) | *Aim under 60 k* | |
| Lite / phone variant | *Needed above 300 KB (`-lite`, see `liteMode.ts`)* | |

## 8. Review gates (all must pass)

- [ ] `npx tsc --noEmit`
- [ ] `npx vitest run`, including the new model's own test file
- [ ] `npm run build`
- [ ] Renders read correctly: 3q, top and side; ruin (`RUIN=1`); every build stage (`BUILD_FRAC=`);
      geo plan on the real site (`LAT=… LON=…`).
- [ ] Contact sheet regenerated (`docs/audit/monument-models/tools/`) and scored against the
      audit rubric by someone other than the builder.
- [ ] Workshop `MODELS` and `LIVE_SITES`, `VALID_MODELS`, and the keyword cascade updated in both
      `panel.ts` and `monument-archetype.mjs` (the parity test enforces the pair).
- [ ] Info panel note, NOTICE and About credits updated.
- [ ] Accessibility table in section 6 complete.

## 9. Sign-off

| Role | Name | Date | Scores given (H / A / S / C / P) |
| --- | --- | --- | --- |
| Builder | | | |
| Reviewer | | | |
| Owner | | | |
