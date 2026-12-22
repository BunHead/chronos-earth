# Remake brief: `amphitheatre` (and `amphitheatre-masonry`, `amphitheatre-great`)

Filled from [the template](../remake-brief-template.md) for the audit's rank-3 redo. Built in
December 2026; the reviewer's scores in section 9 are still **Open**.

## 0. Summary card

| Field | Value |
| --- | --- |
| Model ids | `amphitheatre` (earth-banked, generic), `amphitheatre-masonry` (Nîmes), `amphitheatre-great` (El Jem) |
| Builder | `src/components/amphitheatres.ts` (figures in `src/lib/archetypeDims.ts`) |
| Location | Each data row's own pin; facing 0 lays the long axis east-west |
| Era represented | As built, from each row's build date |
| Replaces | A four-storey Colosseum clone for 128 rows (8 pieces, 165 KB, plus 4 unused stage files) |
| Audit score before | 2 (H 2, A 3, S 2, C 2, P 2) |
| Target score | 3 / 4 / 4 / 4 / 4 |
| Branch | `claude/nice-wright-1uwx6h` |

## 1. Why remake it

- Audit: "Every amphitheatre becomes a four-storey Colosseum clone, including earth-banked
  and buried ones." Owner: "taller than it should be".
- Done looks like: most pins show the low earth-banked kind most provincial amphitheatres
  were; Nîmes and El Jem show their own storeys at their own size; the buried London
  footings show nothing.

## 2. Historical accuracy

### 2.1 Sources

| # | Source | What it gives | Read directly? |
| --- | --- | --- | --- |
| 1 | Wikipedia, 'Arena of Nîmes' (city of Nîmes) | 133 × 101 m, arena 68 × 38 m, 21 m, two storeys of 60 arches | Read |
| 2 | Wikipedia, 'Amphitheatre of El Jem' | 148 × 122 m | Read |
| 3 | The class (Caerleon, Silchester, Cirencester) | Earth bank revetted in stone, timber seats | Judged |

El Jem's height (about 36 m) and three storeys are widely published but were not re-read
here; its arena size and the bay count are judged. The generic earth-banked form's sizes
(82 × 70 m, bank 7 m) are typical, judged.

### 2.2 Dated stages

As built only (generic placements). The old `-b30`/`-b60`/`-b90`/`-ruin` files were never
shown on the globe (no curated placement used `amphitheatre`; the Colosseum has its own
true-metre model with its own stages) and are retired: 28 pieces back to the budget.

### 2.3 Evidence labels

All in `lib/archetypeNote.ts`: the generic form says it is generic; Arles, Verona and Pula
are said to be shown in Nîmes's form and Capua in El Jem's, each at its own length where known.
Since 21 Dec 2026 Nîmes, El Jem, Pula, Verona and Capua also lie along their real long axis
(`lib/monumentFit.ts`), measured on satellite imagery.

## 3. Architectural detail

| Feature | How modelled | At globe range |
| --- | --- | --- |
| Arcades | `archPanelGeo` per bay on the true ellipse tangent; daylight through (unit test casts a ray) | Yes |
| Pilasters, cornices, attic, velarium consoles | Proud boxes per bay | Yes |
| Seating | Banded `ellipseBank` tiers with walks between | Yes |
| Earth bank | Banded turf and timber; stone revetment with buttresses; walled axial passages; boxes on the short axis | Yes |

## 4. Scale and proportions

| Dimension | Documented | Model | Test |
| --- | --- | --- | --- |
| Nîmes plan / height | 133 × 101 m / 21 m | same | `archetypeRemake.test.ts` |
| El Jem plan / height | 148 × 122 m / ~36 m | same | same |
| Generic plan / bank | typical | 82 × 70 m / 7 m | same |

## 5. Assets and licences

Procedural three.js only.

## 6. Accessibility (WCAG 2.2 AA)

Text equivalents for all three (unit test); note text at full strength. No new controls.

## 7. Performance budget

| | amphitheatre | -masonry | -great |
| --- | --- | --- | --- |
| Pieces | 1 (was 8, + 28 in stages) | 1 | 1 |
| .glb | 44 KB (was 165) | 94 KB | 125 KB |
| Triangles | 14.2 k | 26.3 k | 35.3 k |

## 8. Routing

`amphitheatre-masonry` for an amphitheatre or arena named with Nîmes, Arles, Verona or
Pula; `amphitheatre-great` for El Jem/El Djem, Thysdrus or Capua; the rest stay on
`amphitheatre`. Suppressed: the Guildhall footings, a data row titled "Erroneous Duplicate".

## 9. Sign-off

| Role | Name | Date | Scores |
| --- | --- | --- | --- |
| Builder | Claude (agent) | 2026-12-19 | not self-scored |
| Reviewer | **Open** | | |
| Owner | **Open** | | |
