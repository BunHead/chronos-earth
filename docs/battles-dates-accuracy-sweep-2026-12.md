# Battles and dates accuracy sweep (8 Dec 2026)

Worf queue 2. A check of battle dates, places and pins, and of the start and end years of battles, events and periods.

Revised 9 Dec 2026 after Mr Data's review: the Coral Sea pin is now described as approximate, and the Chatsworth wording is tightened.

## In short

- **Coral Sea pin fixed.** It sat on a rough whole-degree point (14°S 155°E). It is now an **approximate** marker for the main carrier fight of 8 May 1942, near where USS *Lexington* sank. Sources differ on her exact position (15°15′S 155°35′E or 15°20′S 155°30′E, about 13 km apart); the pin uses the first. The harvested copy of the battle was 730 km away, on the spot where the US task forces met on 1 May. That is fixed too. Both panels now say the pin is approximate and give both positions.
- **17 wrong years fixed** in the harvested data. Three kinds of mistake:
  - Wikidata gave only a decade or century, and the harvest read it as a year (12 rows). For example, eight 2022 battles in Ukraine showed as 2020, the Siege of Sarajevo as 1990.
  - The calendar slip found in battles batch 1: a late-December date in the old (Julian) calendar became January of the next year. Four rows.
  - The Battle of the Alamo showed as 2001. It was 1836.
- **Chatsworth Cascade:** the model had 24 steps. Sources differ (24, 23 and 22); the model now follows Chatsworth's own count of 23. Their even spacing is a reconstruction. Fixed inside Chatsworth's own files.
- **190 curated battles:** every year agrees with Wikidata. Every BCE sign is right. Every day and month was checked against the standard date. One day is disputed (Talikota). It is left as it is and listed below.
- **No monument pin's start or end year was changed.**
- Anything not certain is in the "Doubtful" table, not changed.

## What was checked

| Set | How many | How |
|---|---|---|
| `battles.json` | 190 | Pin, year, day and month against Wikidata (P625, P585, P580, P582), allowing for its mix of Julian and modern dates. Pins and dates that differed were checked against reference works. |
| `battle-views.json` | 77 | Each subtitle's dates against its battle in `battles.json`. All agree. |
| `tours.json`, `campaigns.json` | 12 tours, 10 campaigns | Each step's year against its text, its battle and the standard date. All agree. |
| Harvested battles, events, disasters, discoveries, inventions (`imported/events.json`) | about 7,300 with a Wikidata id | Every start year against Wikidata, Julian dates turned back to the year the sources use. 58 differed: 14 are fixed below, 3 are in the doubtful table, 2 are right as they are (Chicxulub, Mount Unzen). The other 39 are "discovery" rows (fossil sites, finds, artworks) whose Wikidata item is the site or object, not the find, so its date is not the find's date. They were left alone. A further 8 battles have only a decade or century in Wikidata: 3 are fixed below, 5 are in the doubtful table. |
| Periods (`src/lib/timeScale.ts`) | 19 | In order and with no gaps. Values match the ICS chart they cite. See the doubtful table. |

## Changes made

All are **facts** from the sources named, except where the row says **reconstruction**.

| Item | Before → after | Source |
|---|---|---|
| Battle of the Coral Sea, `battles.json` pin | −14, 155 → −15.25, 155.5833 (**approximate**) | An approximate marker for the main carrier fight of 8 May 1942, near where *Lexington* sank. Her position differs by source: 15°15′S 155°35′E (Wikipedia, "Battle of the Coral Sea", from US Navy records) or 15°20′S 155°30′E (Wikipedia, "USS Lexington (CV-2)"; Pacific Wrecks), about 13 km apart. The pin uses the first. The panel's Outcome text now says the pin is approximate and gives both positions. |
| Battle of the Coral Sea, harvested copy (q207165) pin | −16.2667, 162.3333 → −15.25, 155.5833 (**approximate**) | As above; its "Why it is shown here" note says the same. Wikidata's point (16°16′S 162°20′E) is where the US carrier task forces met on 1 May, before the battle (Office of Naval Intelligence, *Combat Narrative*, 1943, as quoted in search results). |
| Battle of the Alamo (q235344) | 2001 → 1836 | Wikipedia; Britannica; Wikidata P580/P582 (23 Feb – 6 Mar 1836) |
| Siege of Sarajevo (q175653) | 1990 → 1992 | Began 5 April 1992: Wikipedia; Britannica; Wikidata P580 |
| Battle of Kreminna (q112206624) | 2020 → 2022 | Began 18 April 2022: Wikipedia; Wikidata P580 |
| Battle of Marinka (q112245529) | 2020 → 2022 | Began in 2022 (to December 2023): Wikipedia; Wikidata P580 |
| Battle of Vuhledar (q112842362) | 2020 → 2022 | Began 28 Oct 2022: Wikipedia; Wikidata P580 |
| Battle of Soledar (q113464193) | 2020 → 2022 | Began 3 Aug 2022: Wikipedia; Wikidata P580 |
| Shelling of Orikhiv (q113686822) | 2020 → 2022 | Began in 2022: Wikipedia; Wikidata P580 |
| Velyka Novosilka offensive (q113686825) | 2020 → 2022 | Began 14 March 2022: Wikipedia; Wikidata P580 |
| Luhansk Oblast campaign (q114500533) | 2020 → 2022 | Began in October 2022: Wikipedia; Wikidata P580 |
| Battle of Svatove (q114566556) | 2020 → 2022 | Began 3 Oct 2022: Wikipedia; Wikidata P580 |
| Battle of Garigliano (q1443091) | 1504 → 1503 | 28–29 Dec 1503: Wikipedia; Britannica (Gonzalo Fernández de Córdoba) |
| Battle of Polesella (q3636579) | 1510 → 1509 | 22 Dec 1509: Wikipedia |
| Battle of Tucapel (q645257) | 1554 → 1553 | 25 Dec 1553: Wikipedia; Memoria Chilena |
| 1222 Brescia earthquake (q20178861) | 1223 → 1222 | Christmas Day 1222: Wikipedia |
| Battle of Thessalonica (q2890177) | 1000 → 995 | "995 at the latest": Wikipedia. The panel says some put it earlier. |
| Battle of Carham (q2575960) | 1010 → 1018 | Most sources 1018; Britannica "1016/18". The panel says some say 1016. |
| Siege of Dura-Europos (q1125035) | 250 → 256 | Wikipedia; Encyclopaedia Iranica. The panel says perhaps into 257. |
| Chatsworth Cascade (`src/components/chatsworth.ts`, 4 GLBs) | 24 steps → 23 | Sources differ: Chatsworth's own pages say "a water flight of 23 staircase-like steps"; Wikipedia 24; the listing text 22. 23 is the count the model follows. The even spacing and equal height of the steps is a **reconstruction** (the real steps vary). |

The 18 harvested-data fixes are in `scripts/data/accuracy-fixes.json`, so the nightly harvest cannot put the mistakes back. The two moved pins (and two pins checked and kept, below) are explained in `scripts/data/wikidata-coord-exceptions.json`.

### Chatsworth Cascade, the sources

- Chatsworth's own Cascade pages say 23 steps. This is the count the model follows.
- Wikipedia's "Chatsworth House" says "24 cut steps" (what the model used before).
- The listing text (Historic England, as quoted on Wikipedia's "Listed buildings in Chatsworth, Derbyshire") says "22 shallow steps".
- Historic England's own site could not be reached from this session.

The fix stays inside Chatsworth's own files. Only `chatsworth.ts` and the four GLBs that show the Cascade (`chatsworth.glb`, `-b50`, `-b65`, `-b80`) changed. A test export before the change reproduced every committed file exactly, and `public/models/manifest.json` came out unchanged after it.

## Doubtful (not changed)

| Item | Now | Doubt | Sources |
|---|---|---|---|
| Battle of Talikota (`battles.json`) | 26 January 1565 | Britannica and Wikipedia say 23 January; New World Encyclopedia says 26. Wikipedia notes the date is debated. Year is right either way. | britannica.com/event/Battle-of-Talikota |
| Battle of Englefield (q940959) | 871 | Wikidata: 31 Dec 870. The Anglo-Saxon Chronicle puts it in 871 because its year began at Christmas. Both are used. | Wikidata Q940959 |
| Battle of the Delta (q1036947) | 1179 BCE | Wikidata 1178 BCE; Wikipedia "c. 1175 BCE". Only an approximate date is known. | Wikidata Q1036947 |
| Yōwa famine (q11666822) | 1180 | 1180 is Wikidata's decade. The famine is usually 1181–82, but the drought began in 1180. | Wikidata Q11666822 |
| Siege of Euripos (q22244762) | 880 | Wikidata gives only the decade (880s). Needs a source for the year. | Wikidata Q22244762 |
| Battle of Fýrisvellir (q2664985) | 980 | Wikidata gives only the decade (980s). Needs a source for the year. | Wikidata Q2664985 |
| Battle of Demetrias (q2888470) | 1270 | Wikidata gives only the decade (1270s). Sources give the early-to-mid 1270s. | Wikidata Q2888470 |
| Battle on the Irpin River (q1786470) | 1320 | Wikidata gives only the decade (1320s). The date, and the battle itself, are debated. | Wikidata Q1786470 |
| Siege of Lilybaeum (q7510190) | 276 BCE | The article's title says c. 277 BCE. | Wikidata Q7510190 |
| Siege of Nisibis (q3625503) | 235 | The article's title says 237. | Wikidata Q3625503 |
| Battle of Skuodas (q1092099) | 1258 | The article's title says 1259; Wikidata holds both years. | Wikidata Q1092099 |
| Classical Antiquity on the timeline | starts 2,525 years before 2026 = 499 BCE | The other era lines fall on round years (500 CE, 1500, 1800), so 500 BCE was probably meant. Changing it would touch the shared timeline code and the core-index bucket boundaries for one year. Left for a decision. | `src/lib/timeScale.ts`, `src/lib/buckets.ts`, `scripts/build-core-index.mjs` |
| Geological period boundaries | GTS 2020 values (e.g. Ordovician 485.4, Silurian 443.8, Devonian 419.2, Cretaceous 145.0 Ma) | These match the ICS chart the code cites. Newer ICS charts may have moved some bases. The ICS site could not be reached from this session, so nothing was changed. | `src/lib/timeScale.ts` |
| Colossus of Rhodes (two tours) | "54 years" in one tour, "about 56 years" in the other | 280 to 226 BCE is 54 years; Pliny wrote 56. Both have a source. | `public/data/tours.json` |

## Checked and kept

- **Midway:** the pin is on the atoll; the carrier fight was several hundred km to the north-west. Kept: the existing exception explains it.
- **Tannenberg 1914:** the pin is on Stębark (Tannenberg), the village the battle is named after. Wikidata's point is 37 km away near Olsztyn. Kept; reason now recorded.
- **Leyte Gulf:** the pin is in Leyte Gulf; Wikidata's point is 72 km away near the Surigao Strait. Both are in the battle area. Kept; reason now recorded.
- **Noche Triste, Spanish Armada:** Wikidata's points are wrong (northern Mexico; off Plymouth). Our pins (Tenochtitlan; off Gravelines, where the main fight was) are right.
- **1991 eruption of Mount Unzen:** shown from 1990. Right: the eruption began in November 1990.
- **Chicxulub impact:** 66 million years ago. Right: Wikidata's only date is the crater's discovery.
- Day-and-month differences with Wikidata in 30 older battles come from Wikidata storing some dates in the Julian calendar and some in the modern one, or from our label being less exact ("July 1402"). Our labels give the standard dates.

## Other things noticed (not accuracy, not changed)

- `battle-views.json` has two views with no matching battle: `fall-of-constantinople` and `battle-of-britain`.
- 23 battles have a battle view but no `"hasBattleView": true` flag.

## Sources that could not be reached

The session's network blocks English Wikipedia's API, the US Navy History and Heritage Command, ibiblio, govinfo, the Australian War Memorial, the Royal Australian Navy, stratigraphy.org and Historic England. Those sources were read through web search results instead, and quotes were checked against at least one more source where possible. Pacific Wrecks was blocked too: its Lexington position (15°20′S 155°30′E) comes from Mr Data's review, which cites it and the Wikipedia article on the ship.
