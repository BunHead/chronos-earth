# Weather and time index

**Worf · 11 December 2026.** Light, sky and clock for each battle scene. First entry: Hastings 1066. Labels as in the [Hastings dossier](./hastings-1066.md): **sourced**, **schematic**, **hypothetical**, **unknown**.

## Hastings, 14 October 1066 (Julian) = 20 October 1066 (proleptic Gregorian)

### Weather

| Point | Label |
| --- | --- |
| **The weather is not recorded.** | **sourced** that it is unrecorded (Marren p. 116, via Wikipedia FA) |
| One modern book says the day was "unusually bright" (Gravett p. 59). No primary source I could check supports this, and Marren says the weather is not recorded. | Treat as **unknown** |
| For the scene: use the proposal's **labelled neutral** state ("Weather unrecorded"). Mist in the valley, if shown, must say "illustration". | **schematic** |
| Climate context only: a mid-October day in south-east England. Not evidence for this day. | **hypothetical** |

### Calendar

| Point | Label |
| --- | --- |
| The sources date the battle 14 October 1066 in the **Julian** calendar, a **Saturday**. | **sourced** |
| Julian Day Number **2110701** (Saturday). The same day in the **proleptic Gregorian** calendar is **20 October 1066** (the gap was 6 days in the 11th century). | checked by arithmetic |
| The Sun's position follows the solar year, so sky maths must use **20 October** (or a Julian Day number), not 14 October. | method |

### Method

- Library: **astronomy-engine 2.1.19** (MIT), already a dependency of the app. JavaScript `Date` objects are proleptic Gregorian, so the date used is `1066-10-20`.
- Observer: Battle Abbey, **50.9145° N, 0.4874° E**, height 70 m (approximate; height changes the rise and set times by well under a minute). A Caldbec Hill observer (50.925° N) gives the same times to the minute.
- Sunrise and sunset: `SearchRiseSet` (upper limb of the Sun on a flat, sea-level horizon, with standard refraction). Twilights: `SearchAltitude` at −6°, −12°, −18°. Sun position: `Equator` + `Horizon` with normal refraction.
- ΔT (the slow drift of Earth's rotation): the library's model gives about **1,235 s** for 1066. Its uncertainty for the 11th century is of the order of minutes or less, so treat clock times as **± a few minutes**.
- Real hills and woods are not modelled. Direct sunlight on a given slope may arrive later and leave earlier than the flat-horizon times.
- **Local mean time (LMT)** = UT + 1 min 57 s at this longitude. In 1066 nobody kept clock time: these are modern equivalents. Sundial (apparent solar) time ran about 15 minutes ahead of LMT on this day (true noon at 11:45 LMT).

Reproduce:

```js
import * as A from 'astronomy-engine';
const obs = new A.Observer(50.9145, 0.4874, 70);
const d = new Date(Date.UTC(2000, 9, 20)); d.setUTCFullYear(1066); // 20 Oct 1066 (proleptic Gregorian)
const t = A.MakeTime(d);
A.SearchRiseSet(A.Body.Sun, obs, +1, t, 1);   // sunrise
A.SearchRiseSet(A.Body.Sun, obs, -1, t, 1);   // sunset
A.SearchAltitude(A.Body.Sun, obs, -1, t, 1, -6); // civil dusk
```

### Sun and twilight (computed)

| Event | LMT | UT | Sun azimuth |
| --- | --- | --- | --- |
| Astronomical dawn (Sun −18°) | 04:41 | 04:39 | |
| Nautical dawn (−12°) | 05:19 | 05:17 | |
| Civil dawn (−6°) | 05:58 | 05:56 | |
| **Sunrise** | **06:31** | **06:29** | 105° (east-south-east) |
| Solar noon (Sun highest, **28.7°**) | 11:45 | 11:43 | 180° (south) |
| **Sunset** | **16:58** | **16:56** | 254° (west-south-west) |
| Civil dusk (−6°) | 17:31 | 17:29 | |
| Nautical dusk (−12°) | 18:10 | 18:08 | |
| Astronomical dusk (−18°) | 18:48 | 18:46 | |

**Length of day** (sunrise to sunset): **10 h 27 min**. Label: **computed** (method above).

### Sun angle through the day (computed, every 30 minutes, LMT)

| LMT | Altitude | Azimuth | | LMT | Altitude | Azimuth |
| --- | --- | --- | --- | --- | --- | --- |
| 06:00 | −5.1° | 99° | | 12:00 | 28.6° | 184° |
| 06:30 | −0.5° | 105° | | 12:30 | 28.0° | 192° |
| 07:00 | 3.6° | 111° | | 13:00 | 26.6° | 201° |
| 07:30 | 7.8° | 117° | | 13:30 | 24.6° | 209° |
| 08:00 | 11.9° | 123° | | 14:00 | 22.1° | 216° |
| 08:30 | 15.6° | 130° | | 14:30 | 19.1° | 223° |
| 09:00 | 19.1° | 137° | | 15:00 | 15.7° | 230° |
| 09:30 | 22.1° | 144° | | 15:30 | 11.9° | 237° |
| 10:00 | 24.6° | 151° | | 16:00 | 7.8° | 243° |
| 10:30 | 26.6° | 159° | | 16:30 | 3.6° | 249° |
| 11:00 | 27.9° | 167° | | 17:00 | −0.4° | 255° |
| 11:30 | 28.6° | 176° | | 17:30 | −5.1° | 260° |

Notes for the renderer (**schematic** geometry, not historical claims):

- The Sun never rose above about 29°. Shadows were long all day: at noon a figure's shadow is about 1.8 times its height; at 09:00 about 2.9 times; after 15:30 more than 4.7 times.
- The Sun moved from the south-east to the south-west across the day. If the English line faced roughly south (the usual reading: the Normans came from Hastings, to the south), the Sun was in front of the English and behind the Normans for most of the day. Whether glare mattered: **unknown**; no source says so.
- The mock-up's "Morning light · c. 07:15" puts the Sun at about 5–6° altitude, azimuth about 114°: consistent with a pre-battle view.

### The Moon (computed)

| Point | Value |
| --- | --- |
| Phase | Just past **last quarter**, about 46% lit |
| Moonset | about 13:33 LMT (below the horizon all afternoon) |
| Moonrise | about **23:11 LMT** |
| So | Once the Sun set there was **no moonlight** until near midnight. |

M. K. Lawson gives moonrise at 11:12 pm and says there was little light on the field once the Sun set (Lawson pp. 212–213, via Wikipedia FA): agrees with this calculation. **sourced** + computed.

### Medieval hours ("the third hour")

Medieval writers counted **12 equal parts of daylight** from sunrise to sunset (temporal hours). On this day each hour was about **52 minutes**. The battle began at "the third hour" (Marren p. 114; John of Worcester, not checked directly). **schematic** conversion:

| Hour | Ends at (LMT) |
| --- | --- |
| 1st | 07:24 |
| 2nd | 08:16 |
| **3rd** (*tierce*) | **09:08** |
| 6th (*sext*, noon) | 11:45 |
| 9th (*none*) | 14:21 |
| 12th (sunset) | 16:58 |

So "the third hour" means about **08:16–09:08 LMT**. The usual modern "9 am" is a fair rounding. Label: start time **sourced** (approximate), clock conversion **schematic**.

### Published times compared

| Published | Value | This calculation | Comment |
| --- | --- | --- | --- |
| Sunrise (Gravett p. 59, via Wikipedia FA) | 06:48 | 06:31 LMT / 06:29 UT | Gravett's method is not stated. 17–19 min later than computed. Prefer the computed value, labelled. |
| Sunset (Lawson pp. 212–213) | 16:54 | 16:58 LMT / 16:56 UT | Agrees within 2–4 minutes. |
| "Mostly dark" (Lawson) | 17:54 | Civil dusk 17:31; nautical dusk 18:10 | Between the two. |
| "Full darkness" (Lawson) | 18:24 | Nautical dusk 18:10; astronomical dusk 18:48 | Between the two. |
| Moonrise (Lawson) | 23:12 | 23:11 LMT | Agrees. |

### Flag for the build: the app's sky dial uses the wrong solar date

`src/lib/battleSky.ts` turns "14 October 1066" into **14 October 2026**. For 1066 that is 6 solar days early. Same observer, same method:

| Date used | Sunrise (UT) | Sunset (UT) | Noon altitude | Day length |
| --- | --- | --- | --- | --- |
| **20 Oct 1066** (correct, proleptic Gregorian) | 06:29 | 16:56 | 28.7° | 10 h 27 min |
| 14 Oct 1066 (Julian date read as Gregorian) | 06:19 | 17:08 | 30.9° | 10 h 49 min |
| 14 Oct 2026 (what `battleSky.ts` uses now) | 06:19 | 17:07 | 30.9° | 10 h 49 min |

For any battle before 15 October 1582 (and later in countries that switched late), convert the Julian date to Gregorian before computing the Sun. This is code, so it is outside this DOCS-lane PR; noted for Mr Data.

## Sources

| Source | URL | Licence / status |
| --- | --- | --- |
| Wikipedia, "Battle of Hastings" (Featured Article): Marren p. 114, p. 116; Gravett p. 59; Lawson pp. 212–213 | https://en.wikipedia.org/wiki/Battle_of_Hastings | CC BY-SA 4.0. Read 11 Dec 2026. |
| astronomy-engine 2.1.19 | https://github.com/cosinekitty/astronomy | MIT |
| John of Worcester, 1066 entry ("from the third hour of the day until dusk") | https://www.saxonhistory.co.uk/Battle_of_Hastings_1066AD_Florence_of_Worcester.php | Found by web search; not opened (host blocked) |
