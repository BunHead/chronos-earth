# Stage evidence index

**Worf · 11 December 2026.** One row per stage, for Mr Data's scene record. Field names follow the Phase 1 proposal ("Ownership and review"): `battleId`, `stageId`, date/range with precision and calendar, nullable local time, weather, strength ranges, positional confidence, source / editorial note. The exact file format is still to be agreed at cross-review; this table can be converted to JSON then.

Labels: **sourced**, **schematic**, **hypothetical**, **unknown** (see the [Hastings dossier](./hastings-1066.md)).

Conventions:

- `stageId` is stable: `<battleId>-<year>-sNN`. Do not renumber; add new stages with new numbers.
- Dates are written as the source gives them. `calendar` says which. For Hastings the proleptic Gregorian equivalent is 6 days later.
- `localTime` is **local mean time** (LMT, UT + 2 min at Battle), `null` when no source gives a time. A range in brackets is a reconstruction, labelled.
- `position` is positional confidence: **high** (the place is known), **medium** (a traditional or majority view, disputed), **low** (only a general area), **none** (unknown).

## Hastings 1066: battle-level record

| Field | Value | Label |
| --- | --- | --- |
| `battleId` | `hastings` (same id in `public/data/battles.json` and `public/data/battle-views.json`; globe event `q83224`) | |
| Date | 1066-10-14, precision **day**, calendar **Julian**; proleptic Gregorian **1066-10-20**; Saturday | **sourced** |
| Place | Battle, East Sussex; traditional English position on the Battle Abbey ridge, about 50.9145° N, 0.4878° E (Wikipedia point) | **sourced**; position **medium** (Caldbec Hill alternative) |
| Weather | **Unrecorded** → neutral labelled state | **sourced** (unrecorded) |
| Light | Sunrise 06:31, sunset 16:58, civil dusk 17:31 LMT; no Moon until 23:11 | computed ([weather and time index](./weather-and-time-index.md)) |
| Norman strength | **7,000–12,000** (modern estimates: Bennett 7,000–8,000; Gravett 7,500; Marren 10,000; Lawson 10,000–12,000) | **hypothetical** |
| English strength | **5,000–13,000** (most historians 7,000–8,000) | **hypothetical** |
| Casualties | **Unknown**; one modern speculation about 2,000 Norman and 4,000 English dead (Marren) | **unknown** / **hypothetical** |
| Main sources | Wikipedia FA "Battle of Hastings" (https://en.wikipedia.org/wiki/Battle_of_Hastings, CC BY-SA 4.0) and the historians it cites; Bayeux Tapestry tituli (https://en.wikipedia.org/wiki/Bayeux_Tapestry_tituli, CC BY-SA 4.0) | |

## Hastings 1066: stages

| stageId | Stage | Date / range | Precision · calendar | localTime (LMT) | Source | Label | Position | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hastings-1066-s01` | Night camp and approach | 1066-10-13 (night) to 1066-10-14 (morning) | day · Julian | `null` | Marren pp. 94–95 (Harold at Caldbec Hill); Tapestry scenes 48–50; Lawson pp. 180–187 | **sourced** (order); approach route **disputed** | English camp **medium** (Caldbec Hill); Norman route **low** | Most historians: Normans marched from Hastings that morning. William of Jumièges: Normans on the field overnight (Lawson agrees). English route south **unknown**. |
| `hastings-1066-s02` | Deployment | 1066-10-14 | day · Julian | `null` (before about 09:00) | Gravett pp. 59, 64; Bennett pp. 40–41 | **sourced** | English line **medium** (abbey ridge, disputed); Norman divisions **low** | Normans in three divisions: Bretons left, Normans centre, French right. Archers front, foot behind, horse in reserve. Taillefer story told by three sources: event **unknown**. |
| `hastings-1066-s03` | Norman archers open the battle | 1066-10-14 | day · Julian | **[08:16–09:08]**, "third hour", usually given as 09:00 | Marren p. 114; John of Worcester (not checked directly); Bennett p. 41; Gravett pp. 65–67 | **sourced** (start approximate); clock conversion **schematic** | **low** | Little effect: arrows hit shields or flew over. Crossbowmen attested; numbers and look **unknown**. |
| `hastings-1066-s04` | Norman infantry assault | 1066-10-14 | day · Julian | `null` (morning) | Bennett p. 41; Gravett pp. 65–67 | **sourced** | **low** | Met by spears, axes and stones; could not open the shield wall. |
| `hastings-1066-s05` | Cavalry assault, Breton flight, English pursuit | 1066-10-14 | day · Julian | `null` (late morning: **hypothetical**) | Gravett pp. 65–68, 72–73; Bennett p. 42; Tapestry scenes 52, 55–56 | **sourced**; deaths of Gyrth and Leofwine: timing **unknown** | Breton flight on Norman left **low**; hillock **none** | Rumour William dead; he lifts his helmet. Was the pursuit ordered? **unknown** (only Wace says Harold forbade it). |
| `hastings-1066-s06` | Lull | 1066-10-14 | day · Julian | `null` (early afternoon: **hypothetical**) | Gravett pp. 72–73 | **hypothetical** | n/a | Show as a labelled reconstruction pause, or skip. |
| `hastings-1066-s07` | Feigned flights | 1066-10-14 | day · Julian | `null` (afternoon: **hypothetical**) | William of Poitiers (twice), via Wikipedia FA; Gravett pp. 72–73; Marren p. 130 | **sourced** that Poitiers says it; **debated** (most historians accept) | **none** | Present as "Norman writers say …". Effect (thinned housecarls replaced by *fyrd*): **hypothetical**. |
| `hastings-1066-s08` | Renewed combined assaults | 1066-10-14 | day · Julian | `null` (afternoon) | Gravett pp. 76–78; Marren pp. 131–135 | **sourced**; high-angle archery **hypothetical** (12th-century claim only) | **low** | Number of assaults **unknown**. William loses two (*Carmen*) or three (Poitiers) horses. |
| `hastings-1066-s09` | Harold's death | 1066-10-14 | day · Julian | `null` (late: **hypothetical**; Jumièges says morning) | Gravett p. 76; Lawson pp. 207–210; Marren pp. 137–138; Tapestry scene 57 | **sourced** that he died; **manner contested** | **medium** by tradition (later abbey high altar); true spot **unknown** | Do not show the arrow as fact. Arrow story: Amatus (1080s, perhaps a later addition), Malmesbury, Henry of Huntingdon, Wace. *Carmen*: William killed him. Battle Abbey chronicle: no one knew. |
| `hastings-1066-s10` | Collapse of the English line | 1066-10-14 | day · Julian | `null` (shortly after s09) | Bennett p. 43; Gravett pp. 76–78 | **sourced** | **low** | Many fled; the royal household fought on round Harold's body. |
| `hastings-1066-s11` | Pursuit and the Malfosse | 1066-10-14 | day · Julian | **[before 16:58 sunset to about 17:31 civil dusk]**: **hypothetical** | Bennett p. 43; Gravett p. 80; Marren p. 114 (fighting lasted until dusk); Lawson pp. 212–213 | **sourced** (event); what and where **unknown** | **none** | Rearguard at a ditch or earthwork; Eustace of Boulogne badly wounded. First source to name "Malfosse": not checked, **unknown**. |
| `hastings-1066-s12` | Aftermath | 1066-10-15 onwards | day · Julian | `null` | Gravett pp. 76–81; Rex p. 253; Huscroft p. 131; Douglas pp. 205–206 | **sourced** | **none** | Harold's body identified next day; his standard sent to the Pope; coronation 1066-12-25 (Julian). Optional epilogue, not a battle stage. |

## Grouping for a six-stage player (suggestion)

The Phase 1 mock-up shows six stages. If the build keeps six, a grouping that does not hide the evidence:

| Player stage | stageIds |
| --- | --- |
| 1 Deployment | s01, s02 |
| 2 Missile troops and infantry | s03, s04 |
| 3 Cavalry and the Breton flight | s05 |
| 4 Feigned flights and renewed assaults | s06, s07, s08 |
| 5 Harold falls; the line breaks | s09, s10 |
| 6 Pursuit and the Malfosse | s11 |

Only stage 2 has a sourced start time (about 09:00) and stage 6 a sourced end (dusk). Everything between runs on a **labelled reconstruction clock**, as the proposal's time model requires.
