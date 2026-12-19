# Battle research dossiers: 15 battles (December 2026)

**Claude (Claude Code) · 19 December 2026 · DOCS lane, research only.** No code, data or app changes. These dossiers are input for future battle scenes, in the same spirit as the [Hastings 1066 dossier](./hastings-1066.md) and the [Phase 1 battle proposal](../../proposals/battles-v2-and-intro-2026-12.md) ("Have Worf's dossiers run one batch ahead").

Shared pages: [terrain and map sources](./terrain-sources.md) (free and open licences only) · [era troop sets](./era-troop-sets.md).

## The 15 dossiers

| Battle | Date | App id | Authored view now? | Troop set | Special needs | Site certainty |
| --- | --- | --- | --- | --- | --- | --- |
| [Gaugamela](./gaugamela-331bce.md) | 1 Oct 331 BCE | `gaugamela` | Yes (4 phases) | Roman/ancient | Scythed chariots; elephants (unused) | **Low**: several candidate sites |
| [Cannae](./cannae-216bce.md) | 2 Aug 216 BCE (Roman calendar) | `cannae` | Yes (4) | Roman/ancient | — | Medium: river bank disputed |
| [Red Cliffs](./red-cliffs-208.md) | Winter 208–209 | `red-cliffs` | Yes (4) | Roman/ancient, **Han Chinese** variant | **River fleet**, fire ships | **Low**: three candidate sites |
| [Ain Jalut](./ain-jalut-1260.md) | 3 Sept 1260 | `ain-jalut` | Yes (6) | Medieval | Horse archers | High (spring); ambush hills unknown |
| [Tenochtitlan](./tenochtitlan-1521.md) | 26 May – 13 Aug 1521 | `tenochtitlan` | No | Medieval, early-gunpowder; **Mesoamerican** | **Lake**: brigantines, canoes; siege | High (city); lake outline schematic |
| [Panipat](./panipat-1526.md) | 21 Apr 1526 | `panipat-1526` | No | Medieval, early-gunpowder | War elephants; cart line | Medium: under the modern city |
| [Sekigahara](./sekigahara-1600.md) | 21 Oct 1600 | `sekigahara-1600` | Yes (5) | Medieval, early-gunpowder, **Japanese** | Fog; clan banners | High |
| [Waterloo](./waterloo-1815.md) | 18 June 1815 | `waterloo` | Yes (4) | Musket | Infantry squares; powder smoke | High; ridge altered by the Lion's Mound |
| [Ayacucho](./ayacucho-1824.md) | 9 Dec 1824 | `ayacucho-1824` | No | Musket | Mule-drawn mountain guns; high altitude | High |
| [Gettysburg](./gettysburg-1863.md) | 1–3 July 1863 | `gettysburg` | Yes (4) | Musket (rifle-musket) | Three days; artillery bombardment | High |
| [Isandlwana](./isandlwana-1879.md) | 22 Jan 1879 | `isandlwana` | Yes (6) | Musket (breech-loader); **Zulu** | Partial solar eclipse; rocket battery | High |
| [Gallipoli](./gallipoli-1915.md) | 19 Feb 1915 – 9 Jan 1916 | `gallipoli` | No | WW1, **Ottoman** variant | **Naval**; amphibious landings | High |
| [The Somme](./somme-1916.md) | 1 July – 18 Nov 1916 | `somme` | Yes (9) | WW1 | **First tanks**; mines; aircraft | High |
| [Stalingrad](./stalingrad-1942.md) | 23 Aug 1942 – 2 Feb 1943 | `stalingrad` | Yes (4) | WW2 | **Urban ruins**; winter; air | High; city rebuilt |
| [Midway](./midway-1942.md) | 4–7 June 1942 | `midway` | Yes (4) | WW2 | **Naval-air only**; open ocean | Ocean battle; positions reconstructed |

"Authored view" means an entry in `public/data/battle-views.json` (checked on main at `1ad3161`).

## What each dossier contains

Every dossier has the same sections, in the same order, so they can be compared and later turned into scene records:

1. **At a glance**: date (with calendar notes), place, sides, result, troop set.
2. **In plain English**: a short summary for someone who has never heard of the battle.
3. **Forces**: belligerents, commanders, numbers, unit types, casualties.
4. **Positions**: initial deployment, key terrain, coordinates (WGS 84) with a label for each, and a **Then and now** table of how the ground has changed.
5. **Stages**: a numbered, dated or timed list of phases for timeline playback (ids S01, S02 …), each with a label. Campaigns also get suggested **pilot days**.
6. **Terrain sources**: free and open elevation and map sources for that ground, each with its licence.
7. **Era troop set**: the shared set, any regional variant, special units, and naval or air needs.
8. **Compared with the app**: the current record in `battles.json` and the authored view, with findings. **Nothing was changed.**
9. **Open questions** and **Sources** (each with its licence and whether I could open it).

## How to read these dossiers

Every claim carries one label, as in the Hastings dossier:

- **sourced**: a named source says it. "Via Wikipedia" means I read the source only through the Wikipedia article that cites it.
- **schematic**: a drawing or layout choice for a scene. Not a claim about the past.
- **hypothetical**: a modern historian's reasonable guess or a reconstruction, or a value I could not check precisely. Say so on screen.
- **unknown**: no source found, or the sources disagree with no way to settle it.

Two extra words appear in stage tables:

- **approximate**: a time from standard accounts that I did not find in the article I read. Re-check before showing a clock.
- **computed**: worked out here (calendar conversions, weekdays, straight-line distances).

**Coordinates** are WGS 84 decimal degrees, from Wikipedia's battle coordinates or Wikidata's place coordinates (P625), with the Wikidata item id given so anyone can check. A coordinate marks a **modern** place (a village centre, a memorial, a hill summit), not a unit's exact position.

**Dates and the sky.** Dates before 1582 in these sources are in the Julian calendar (Spain and its empire used it until 1582). For sky and Sun position the app needs the proleptic Gregorian date. Each affected dossier gives both:

| Battle | Date in sources | Proleptic Gregorian (computed) |
| --- | --- | --- |
| Gaugamela | 1 October 331 BCE (Julian) | 26 September 331 BCE |
| Cannae | 2 August 216 BCE (pre-Julian **Roman calendar**, out of step with the seasons) | Unknown; one estimate is Julian 1 July = Gregorian 27 June 216 BCE |
| Red Cliffs | Winter, Jian'an 13 (Chinese lunisolar calendar) | 27 Oct 208 to 21 Feb 209 (Julian range); day unknown |
| Ain Jalut | 3 September 1260 (Julian) | 10 September 1260 |
| Tenochtitlan | 26 May – 13 August 1521 (Julian) | 5 June – 23 August 1521 |
| Panipat | 21 April 1526 (Julian) | 1 May 1526 |
| Midway | 4 June 1942, Midway local time | (Gregorian already) The same moment is 5 June in Tokyo time, used by Japanese sources |

This repeats the point made for Hastings: `src/lib/battleSky.ts` reads a date label as a modern Gregorian date, so pre-1582 labels give the wrong Sun. See [the Hastings dossier, "Sky"](./hastings-1066.md#sky-a-date-bug-to-flag-for-mr-data-not-fixed-here-code-is-outside-the-docs-lane). Not fixed here: code is outside the DOCS lane.

## Findings across the 15

### Possible corrections to app data (flagged, not changed)

| Battle | Field | Finding |
| --- | --- | --- |
| Ain Jalut | `commanders` | Sultan **Qutuz**, the overall Mamluk commander, is missing (only Baybars is listed). |
| Midway | `casualties` | App says about 360 American dead; Wikipedia gives about **307**. |
| Midway | `lat`, `lon` | The point is the atoll; the carrier battle was far to the north and north-west. A scene needs a second point; the record can stay. |
| Ayacucho | `casualties` | Royalist figure (2,000) is low: about 2,500 killed and wounded **plus** 2,000–3,000 captured. |
| Isandlwana | `casualties`, `commanders` | Zulu dead about 1,000–3,000 (app: 1,000–2,000). Pulleine, who commanded the camp, is not listed. |
| Isandlwana | view phase "Ammunition runs dry" | States a debated explanation as fact. |
| Gallipoli | `dateLabel` | App starts 17 February; Wikipedia's lead and infobox now start 19 February. For the [dates sweep](../../battles-dates-accuracy-sweep-2026-12.md). |
| The Somme | `victor` | "Allied attritional gain" is stronger than Wikipedia's "Inconclusive". |
| Gaugamela | `lat`, `lon` | Site uncertain; the app point, Wikipedia's point and Stein's Karamlesh are 16–27 km apart. Suggest a "site uncertain" note. |
| Sekigahara | view phases | Start time (08:00 or 10:00) and Kobayakawa's timing are disputed; the "Ieyasu fires on Mount Matsuo" story is doubtful. |

All other checked fields (dates, coordinates, casualty ranges) agree with the sources at the precision shown.

### Sites that are uncertain

Gaugamela (several candidate sites), Cannae (which river bank), Red Cliffs (three candidate stretches of river), the Mamluk ambush hills at Ain Jalut, and the 1521 lake shore at Tenochtitlan. Draw these as **schematic** and say so on screen.

### Ground that has changed a lot since the battle

| Battle | Change |
| --- | --- |
| Waterloo | Earth for the Lion's Mound was dug from the ridge; the crest near the crossroads was higher in 1815. |
| Tenochtitlan | The lake was drained; central Mexico City has sunk by metres. |
| Stalingrad | The city was rebuilt; Mamayev Kurgan reshaped for the memorial. |
| Red Cliffs | The Yangtze's course has moved since the Tang dynasty. |
| Cannae | The Ofanto river has moved. |
| Panipat | Under a modern industrial city. |
| Gallipoli | Some beaches eroded or narrowed. |

### Campaigns that need a different timeline

Stalingrad (about five to six months), the Somme (four and a half months), Gallipoli (about eleven months) and the siege of Tenochtitlan (about eleven weeks) are not single-day battles. Each dossier gives a dated campaign timeline and suggests one to three **pilot days** for detailed scenes.

### Terrain data quality

| Quality | Battles | Best open source |
| --- | --- | --- |
| Excellent (lidar or 1–10 m national data, open licence) | Gettysburg, the Somme, Sekigahara, Cannae, Tenochtitlan | USGS 3DEP; IGN RGE ALTI; GSI DEM; TINITALY; INEGI CEM |
| Good, licence still to confirm | Waterloo | Wallonia 1 m DTM (check the licence; SRTM is the safe fallback) |
| Global 30 m only | Gaugamela, Red Cliffs, Ain Jalut, Panipat, Ayacucho, Isandlwana, Stalingrad, Gallipoli | NASA SRTM (public domain) or Copernicus GLO-30 |
| Ocean | Midway (and the sea at Gallipoli) | GEBCO; NOAA; EMODnet |

### Troop sets

See [era troop sets](./era-troop-sets.md). The main findings: Tenochtitlan, Panipat and Sekigahara need an **early-gunpowder extension** of the medieval set; four **non-European sets** are needed (Han Chinese, Mesoamerican, Japanese, Zulu); four battles need **water** (river, lake, sea, ocean); Midway has **no land battlefield**.

## Suggested next steps (research view, for the scene owners to decide)

1. **Waterloo** first among these: it already has a 3D battlefield in the README, the best-timed stages, and a clear terrain correction (the ridge).
2. **Gettysburg**: the best open terrain data (lidar plus an 1860s survey) and a reusable musket kit.
3. **Sekigahara** or **Ain Jalut**: compact one-day battles with good authored views already, testing the medieval set (and the early-gunpowder extension for Sekigahara).
4. Hold the **campaigns** (Stalingrad, the Somme, Gallipoli, Tenochtitlan) until the campaign timeline design is agreed, then build their pilot days.
5. Before showing any "approximate" time on a clock, re-check it in a primary source or an official history.

## Method and limits

- **What I could read.** From this sandbox I could reach Wikipedia (through its API and raw-page endpoints, with rate limiting), Wikidata (its SPARQL query service) and the Copernicus DEM readme on AWS Open Data. Wikipedia revision ids are given in each dossier's sources table, so the exact text can be re-read.
- **What I could not read.** Primary texts (Arrian, Polybius, Livy, Babur, Cortés, Bernal Díaz, the Official Records and official histories) and most provider licence pages (NASA Earthdata, USGS, IGN, INGV, GSI, INEGI, GEBCO, EMODnet, Wallonia) are blocked by the session's network rules. So most facts are **sourced via Wikipedia**, and licences are marked **check before download**. A later pass with those sites open should re-check every "via Wikipedia" line and every licence.
- **Numbers.** Strengths and casualties are ranges from the sources. Formation cards should show the range or **unknown**, never a single invented figure.
- **Fiction.** Where popular stories differ from the record (Red Cliffs and the *Romance of the Three Kingdoms*; Harold's arrow at Hastings), the dossiers say so.
- **Free to use.** Every terrain and map source listed is public domain or openly licensed, or is clearly marked "check" or "do not use". No paid service, account-only licence or proprietary map is recommended.

## Accessibility of these documents (WCAG 2.2 AA)

- One `h1` per page, then headings in order (`h2`, `h3`), so screen-reader users can move by heading.
- Every table has a header row; no merged cells; no information shown only by colour or position.
- Each battle starts with a plain-English summary before the detail.
- Link text names its target (for example "terrain sources", not "click here").
- Labels are words in bold (**sourced**, **unknown**), not colours or icons.

## Sources used across all dossiers

| Source | URL | Licence / status |
| --- | --- | --- |
| English Wikipedia articles on each battle (revision ids in each dossier) | https://en.wikipedia.org/ | CC BY-SA 4.0. Read 19 Dec 2026. |
| Wikidata place and battle items (ids in each dossier) | https://www.wikidata.org/ | CC0. Read 19 Dec 2026. |
| Copernicus DEM on AWS Open Data, readme (licence wording) | https://copernicus-dem-30m.s3.amazonaws.com/readme.html | Read 19 Dec 2026. |
| This repository: `public/data/battles.json`, `public/data/battle-views.json`, the Hastings dossier and the battle proposals | | Read on main at `1ad3161`. |
