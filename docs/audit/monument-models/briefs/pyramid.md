# Remake brief: `pyramid` (and the named pyramids beyond Giza)

Filled from [the template](../remake-brief-template.md) for the audit's rank-1 redo. Built in
December 2026; the reviewer's scores in section 9 are still **Open**.

## 0. Summary card

| Field | Value |
| --- | --- |
| Model ids | `pyramid` (generic), `pyramid-djoser`, `pyramid-bent`, `pyramid-red`, `pyramid-cestius`, `pyramid-meroe` |
| Builder | `src/components/pyramids.ts` (figures in `src/lib/archetypeDims.ts`) |
| Location | Each data row's own pin (generic placement); facing 0, as Egyptian pyramids are set to the compass |
| Era represented | As built, from each row's build date |
| Replaces | The `pyramid` archetype: three identical smooth cones for every row |
| Audit score before | 1 (H 1, A 1, S 2, C 2, P 1) |
| Target score | 4 / 3 / 5 / 4 / 4 |
| Branch | `claude/nice-wright-1uwx6h` |

## 1. Why remake it

- Audit: "Three smooth four-sided cones for every pyramid, including the Step Pyramid of
  Djoser, the Bent Pyramid and the Red Pyramid." Every one of the 12 rows was misdrawn.
- Reach: 12 rows (archetype). Three were false friends ("Eragiza", a town; the Bomarzo
  altar; Cholula's buried platform) and now get no model.
- Done looks like: the Step Pyramid has six steps, the Bent Pyramid bends, and each is the
  right size on the photo.

## 2. Historical accuracy

### 2.1 Sources

| # | Source | What it gives | Access | Read directly? |
| --- | --- | --- | --- | --- |
| 1 | Verner, *The Pyramids* (2001), p. 461-463 | Djoser 121 × 109 m, 62.5 m; Bent 189.43 m, bend 47.04 m (123.58 m wide), 104.71 m | Wikipedia infoboxes, Dec 2026 | Quoted |
| 2 | Lehner, *The Complete Pyramids* (2008), p. 17, 143 | Red 220 m, 105 m, 43°22′; Bent slopes; Sahure 78.75 m, 47 m, ~50°11′ | Wikipedia infoboxes | Quoted |
| 3 | Wikipedia, 'Pyramid of Cestius' | 100 Roman feet (29.6 m) square, 125 Roman feet (37 m) high, travertine footing, marble facing | Open | Read |
| 4 | Wikipedia, 'Pyramid of Senusret III' | 105 m base, 78 m | Open | Read |

### 2.2 Dated stages

Generic placements show only the base file (as built, from the row's date): no stages.
The casings' removal at Dahshur and Saqqara is not dated, so no ruin stage is claimed.

### 2.3 Evidence labels (all in `lib/archetypeNote.ts`)

- Measured: every base, height and slope above.
- Judged: the Step Pyramid's step heights and ledges (only totals are published); the generic
  complex's temple, wall and cult pyramid sizes; the Meroë row's number, spacing and sizes.
- Not shown, and said so: Djoser's enclosure; the Bent Pyramid's satellite pyramid; the
  Aurelian Walls round Cestius.

## 3. Architectural detail

| Feature | Real form | How modelled | At globe range |
| --- | --- | --- | --- |
| Faces | Four planes to an apex | `frustumGeo` with baked face light (E, N, W, S) | Yes |
| Arrises | Corner ridges | Thin darker strips a whisker proud | Yes |
| Step Pyramid | Six battered steps | Six frustums, faces at ~72° | Yes |
| Bent Pyramid | Two slopes | Two frustums meeting at the bend | Yes |
| Meroë chapels | Pylon-fronted chapel on the east | Block, gable, pylon frustum | Close only |

Checklist: no cone trick; no shared planes (granite foot and casing overlap, arrises
proud); vertex colours, one piece; deterministic (`rnd`); no `ruinify()` (`selfRuined`).

## 4. Scale and proportions

| Dimension | Documented | Model | Test |
| --- | --- | --- | --- |
| Djoser base / height | 121 × 109 m / 62.5 m | same | `archetypeRemake.test.ts` |
| Bent base / bend / height | 189.43 m / 47.04 m / 104.71 m | same | same |
| Red base / height | 220 m / 105 m | same | same |
| Cestius base / height | 29.6 m / 37 m | same (+1.2 m footing) | same |
| Generic | Sahure 78.75 m, 47 m | same; Senusret III scaled to 105 m | same |

## 5. Assets and licences

Procedural three.js only. No downloaded asset, texture or package. Nothing to credit
beyond the published figures, which the info-panel note cites.

## 6. Accessibility (WCAG 2.2 AA)

| Criterion | Requirement | How verified |
| --- | --- | --- |
| 1.1.1 | Note says what is shown, how sure, generic or not | `archetypeNote.ts`; unit test |
| 1.4.3 | Note text ≥ 4.5:1 after opacity | Note has no opacity; axe in `e2e/archetype-note.spec.ts` |
| Others | No new controls, animation or colour-only meaning | n/a |

## 7. Performance budget

One piece per model (six in all, from one), 1-4 KB each, at most 822 triangles.

## 8. Review gates

`tsc`, `vitest`, `npm run build`, `lint:data`, e2e: pass. Renders: 3q, top, side read
correctly. Contact sheet: [`remake-2026-12.jpg`](../contact-sheets/remake-2026-12.jpg).
**Open:** geo renders on the real sites; scoring by someone other than the builder.

## 9. Sign-off

| Role | Name | Date | Scores |
| --- | --- | --- | --- |
| Builder | Claude (agent) | 2026-12-19 | not self-scored |
| Reviewer | **Open** | | |
| Owner | **Open** | | |
