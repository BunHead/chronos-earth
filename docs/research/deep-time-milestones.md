# Deep time: 4.57 Ga to 538.8 Ma

_Research dossier by Worf, checked 11 December 2026. Docs only: nothing in the app changes._

This is the science behind two pieces of Data's work: the timeline reaching back to the formation of the Earth, and the short opening scene where the planet forms (see [the proposal](../proposals/battles-v2-and-intro-2026-12.md), "The first visit"). The same items are in machine-readable form in [`public/data/deep-time.json`](../../public/data/deep-time.json).

## Short version

- The Earth is **about 4.54 billion years old** (± about 50 million years). The Solar System's first solids are a little older, **4,567.3 million years**.
- The geological time scale now formally starts at **4,567.3 Ma**, the base of the Hadean. The Hadean is no longer only an informal name: its base was ratified in 2022. The brief said "Hadean 4.54 to 4.0 Ga". The ICS figures are **4,567.3 to 4,031 Ma**.
- The Moon-forming impact, the Late Heavy Bombardment and the earliest signs of life are all **debated**. The app should show these as ranges with a "debated" label, never as single dates.
- Published plate maps reach back to **1 billion years** (MERDITH2021), and a few newer models reach back to 1.8 to 2.0 billion years. No global elevation map I found goes beyond **540 Ma**. **Recommendation:** before 538.8 Ma, show no continent shapes. Use illustration, text and time anchors only.
- The opening scene is a **compressed, stylised story**. Eight narration lines are below, each marked illustrative, with a list of what the animation cannot show truthfully.

## How to read this

- **BP** means years before present. **Ga** means billion years ago and **Ma** means million years ago. At these ages, the gap between "before 1950" and "before 2026" makes no difference.
- **startBP** is the older edge and **endBP** the younger edge, matching `Era` in [`src/lib/timeScale.ts`](../../src/lib/timeScale.ts).
- **precision**:
  - "about" is a single dated point. Its startBP to endBP window is the published uncertainty, and the midpoint is the best estimate.
  - "range" is a span: something that lasted a while, or a date that studies disagree on.
- **certainty**:
  - **established**: most specialists accept it.
  - **probable**: well supported, but the details or exact dates are still argued.
  - **debated**: published claims conflict. Show both sides.

## Eons and eras (ICS chart v2024/12)

| Unit | Starts (Ma) | Ends (Ma) | Notes |
| --- | --- | --- | --- |
| **Hadean** (eon) | 4,567.30 ± 0.16 | 4,031 ± 3 | Base fixed by the age of the oldest Solar System solids (a GSSA, ratified 2022; Halla et al. 2024). Top is set by the oldest dated rocks (Acasta Gneiss). |
| **Archean** (eon) | 4,031 ± 3 | 2,500 | |
| Eoarchean | 4,031 | 3,600 | |
| Paleoarchean | 3,600 | 3,200 | |
| Mesoarchean | 3,200 | 2,800 | |
| Neoarchean | 2,800 | 2,500 | |
| **Proterozoic** (eon) | 2,500 | 538.8 ± 0.2 | |
| Paleoproterozoic | 2,500 | 1,600 | Includes the Great Oxidation Event. |
| Mesoproterozoic | 1,600 | 1,000 | |
| Neoproterozoic | 1,000 | 538.8 ± 0.2 | Tonian 1,000 to about 720; Cryogenian about 720 to about 635; Ediacaran about 635 to 538.8. |
| **Phanerozoic** starts | 538.8 ± 0.2 | | Base of the Cambrian, already the app's oldest edge. |

**Checking and revisions (please read):**

- stratigraphy.org was blocked from this session's network, so I could not open the chart PDF or the ICS change log myself. The figures above come from copies of the v2024/12 chart quoted in search results, a university course table, and Wikipedia. They agree with each other.
- A search listing for the ICS change log (`ChangeLog2012-2026.txt`) mentions a **v2026/06** chart, released for STRATI 2026. I could not read what it changes. **Before coding the boundaries, Data (or the reviewer) should open https://stratigraphy.org/chart and check for any change to these numbers.**
- The brief's "Hadean 4.54 to 4.0 Ga, Archean 4.0 to 2.5 Ga" are older round figures. The ICS numbers are 4,567.3 and 4,031 Ma.
- Some secondary sources say the Hadean top GSSA was ratified in 2023. I could not confirm this from ICS itself, so treat it as probable.
- Shields et al. (2022) propose a rock-based redesign of the time scale before 720 Ma, including a three-part Archean. It is a proposal, not adopted. Use the chart.

## Milestones

| id | What | When | Certainty | Main source |
| --- | --- | --- | --- | --- |
| `solar-system-forms` | First solids of the Solar System (CAIs) | 4,567.30 ± 0.16 Ma | established | Connelly et al. 2012 |
| `age-of-earth` | Age of the Earth | about 4.54 ± 0.05 Ga | established | USGS |
| `earth-accretion` | Earth grows from colliding bodies | about 4.567 to 4.47 Ga | probable | Kleine et al. 2002 |
| `core-formation` | Iron sinks to form the core | about 4.537 to 4.47 Ga | probable | Kleine et al. 2002; Yin et al. 2002 |
| `moon-forming-impact` | Giant impact (Theia) forms the Moon | 4.51 to 4.35 Ga | **debated** | Barboni et al. 2017; Nimmo et al. 2024 |
| `magma-ocean` | Molten surface, then a cooling crust | about 4.51 to 4.40 Ga | probable | Sleep et al. 2001; Wilde et al. 2001 |
| `oldest-mineral` | Oldest known mineral: Jack Hills zircon | 4,404 ± 8 Ma | established | Wilde et al. 2001; Valley et al. 2014 |
| `earliest-oceans` | First liquid-water oceans | about 4.4 to 4.3 Ga | probable | Mojzsis et al. 2001; Wilde et al. 2001 |
| `late-heavy-bombardment` | A spike in large impacts | about 4.1 to 3.8 Ga | **debated** | Bottke & Norman 2017; Boehnke & Harrison 2016 |
| `oldest-rocks-acasta` | Oldest dated intact rock: Acasta Gneiss | 4,031 ± 3 Ma | established | Bowring & Williams 1999; ICS |
| `nuvvuagittuq-rocks` | Nuvvuagittuq belt: possibly older rocks | claims 4.28 to 3.77 Ga | **debated** | O'Neil et al. 2008; Sole et al. 2025 |
| `luca-estimate` | Last universal common ancestor (model estimate) | 4.33 to 4.09 Ga | **debated** | Moody et al. 2024 |
| `earliest-life-claims` | Oldest claimed signs of life | about 4.1 to 3.7 Ga | **debated** | Bell 2015; Dodd 2017; Nutman 2016; Allwood 2018 |
| `pilbara-stromatolites` | Oldest widely accepted stromatolites | about 3.48 to 3.43 Ga | probable | Allwood et al. 2006 |
| `great-oxidation-event` | Oxygen first builds up in the air | about 2.43 to 2.22 Ga | established | Poulton et al. 2021 |
| `paleoproterozoic-glaciations` | Huronian (Paleoproterozoic) ice ages | about 2.43 to 2.12 Ga | **debated** (how global) | Poulton et al. 2021 |
| `first-eukaryotes` | First clear complex (eukaryotic) cells | about 1.65 to 1.6 Ga | probable | Miao et al. 2024; Brocks et al. 2023 |
| `sturtian-snowball` | Sturtian "Snowball Earth" | about 717 to 660 Ma | probable | Rooney et al. 2015; Hoffman et al. 2017 |
| `marinoan-snowball` | Marinoan "Snowball Earth" | about 645 to 635 Ma | probable | Rooney et al. 2015; Hoffman et al. 2017 |
| `ediacaran-period` | Ediacaran Period | about 635 to 538.8 Ma | established | ICS v2024/12 |
| `ediacaran-biota` | First large, complex fossils (Ediacaran biota) | about 575 to 538.8 Ma | established | Pu et al. 2016 |
| `cambrian-begins` | Cambrian begins (the app's current oldest edge) | 538.8 ± 0.2 Ma | established | ICS v2024/12; Linnemann et al. 2019 |

### Notes on each milestone

**Solar System formation, 4,567.3 Ma.** The oldest solids in meteorites, calcium-aluminium-rich inclusions (CAIs), are dated to 4,567.30 ± 0.16 million years (Connelly et al. 2012). ICS uses this exact age for the base of the Hadean (Halla et al. 2024). Some later studies suggest slightly older values, around 4,568 Ma. Keep "about 4.57 Ga" in plain text.

**Age of the Earth, about 4.54 Ga.** USGS gives 4.54 billion years with an uncertainty under 1%. It is based on lead isotopes in meteorites and in old lead ores. This figure dates the Earth and meteorites as a group, not one exact moment of "birth".

**Accretion.** The Earth grew from dust, then small bodies, then larger ones, over **tens of millions of years**. Hafnium–tungsten dating suggests the terrestrial planets were largely built within about the first 30 million years (Kleine et al. 2002; Yin et al. 2002). Later studies allow growth to continue for longer, up to about 100 million years, depending on how giant impacts mixed the core and mantle. The window 4.567 to 4.47 Ga is my summary of that span, not one paper's figure.

**Core formation.** Iron sank to the centre while the planet was still growing, and it was not a single event. Hf–W dating puts the main core formation at about 30 million years after the Solar System began, if the core and mantle fully mixed (Kleine et al. 2002). Longer timescales, up to about 100 Myr, come from other assumptions. Treat this as a range.

**Moon-forming impact (Theia).** The leading idea is that a Mars-sized body hit the young Earth and the debris formed the Moon (Canup & Asphaug 2001). The date is **debated**, with published values from about 4.51 to 4.35 Ga:
- Barboni et al. (2017) dated lunar zircons and argued for at least 4.51 Ga.
- Others have argued for a later impact, about 4.42 to 4.35 Ga.
- Nimmo et al. (2024) argue that the many 4.35 Ga lunar ages record a later re-melting of the Moon, not its birth. That points to an older Moon.

The proposal leaves Theia out of the opening, so no on-screen claim is needed there. On the timeline, show the full range and the "debated" label.

**Molten surface and cooling crust.** Giant impacts, especially the Moon-forming one, melted much or all of the surface into a "magma ocean". Models suggest the surface then cooled quickly in geological terms, with heat radiated to space early (Sleep et al. 2001). Zircons show that solid crust and cooler conditions existed by about 4.4 Ga (Wilde et al. 2001; Valley et al. 2014). The window 4.51 to 4.40 Ga therefore runs from the earliest impact date to the oldest zircon. It is a derived window, not a measured one.

**Oldest mineral, 4,404 ± 8 Ma.** A detrital zircon grain from the Jack Hills, Western Australia (Wilde et al. 2001). Atom-probe work confirmed a Hadean age for a 4.4 Ga Jack Hills grain (Valley et al. 2014). It is a mineral grain later washed into younger rock, not a rock outcrop.

**Earliest oceans (hedged).** Oxygen isotopes in Jack Hills zircons suggest liquid water at the surface by about 4.4 to 4.3 Ga (Mojzsis et al. 2001; Wilde et al. 2001). How much water there was, and whether it covered the whole planet, is **not known**. Say "probably" and "perhaps by".

**Late Heavy Bombardment (debated).** The idea is a spike in large impacts on the Moon (and Earth) about 4.1 to 3.8 Ga. It came mainly from argon dates of Apollo samples. Boehnke & Harrison (2016) argued the spike may be an artefact of how those dates were read. Others argue for a slowly declining impact rate instead of a spike (Bottke & Norman 2017 review both views). Moody et al. (2024) also say the LHB should not be treated as a firm limit on early life. **Label it "debated" and do not draw a sudden storm of impacts.**

**Oldest rocks.**
- **Acasta Gneiss** (Northwest Territories, Canada), about 4.03 Ga, is the oldest widely accepted intact rock (Bowring & Williams 1999). ICS uses it for the Hadean–Archean boundary, 4,031 ± 3 Ma.
- **Nuvvuagittuq** (Quebec, Canada) is **contested**. O'Neil et al. (2008) argued for about 4.28 Ga. Others read the same data as younger rock that inherited an old signal, with zircons only showing it is older than about 3.77 Ga. Sole et al. (2025, *Science*) dated intrusions to about 4.16 Ga with two isotope systems that agree, which strengthens the Hadean case. Not all specialists are convinced. Show the range with the "debated" label.

**Earliest evidence of life (contested).**
- **Graphite inside a 4.1 Ga zircon** might be biological (Bell et al. 2015). It might not.
- **Tube-like structures in Nuvvuagittuq rocks**, 3.77 to 4.28 Ga, were reported as microfossils (Dodd et al. 2017). This is disputed.
- **Isua, Greenland, about 3.7 Ga.** Structures were reported as stromatolites (Nutman et al. 2016). Allwood et al. (2018) re-examined them and argued they are not biological.
- **Model estimate.** A molecular-clock study puts the last universal common ancestor of all life at about 4.2 Ga (range 4.09 to 4.33 Ga; Moody et al. 2024). This is a model estimate, not a fossil.

So the brief's "about 3.5 to 3.8 Ga, contested" is fair. The safest wording is: "The oldest widely accepted evidence is about 3.5 billion years old. Older claims, back to about 4.1 billion years, are debated."

**Stromatolites.** These are layered mounds built by microbial mats. The Strelley Pool Formation in the Pilbara, Western Australia, about 3.43 Ga, has the oldest widely accepted stromatolite reef (Allwood et al. 2006). The nearby Dresser Formation, about 3.48 Ga, is often cited as the earliest broadly accepted evidence of life (as Nutman et al. 2016 note). Stromatolites stay common through the Proterozoic.

**Great Oxidation Event, about 2.43 to 2.22 Ga.** Oxygen first appeared in the air in lasting amounts. Poulton et al. (2021) date the first rise to about 2.43 Ga. They found oxygen went up and down until it became permanent at about 2.22 Ga, so they call it the Great Oxidation *Episode*. Free oxygen still stayed far below today's level for a long time.

**Snowball Earth episodes.**
- **Paleoproterozoic (Huronian) glaciations,** about 2.43 to 2.12 Ga, linked to the oxygen rise (Poulton et al. 2021). Whether any reached global, snowball scale is **debated**.
- **Sturtian,** about 717 to 660 Ma, and **Marinoan,** about 645 to 635 Ma. These are well-dated Cryogenian glaciations (Rooney et al. 2015). Strong evidence says ice reached the tropics (Hoffman et al. 2017). How completely the oceans froze ("snowball" or "slushball") is still argued, so "probable" is the right label. The end of the Marinoan marks the start of the Ediacaran.

**First eukaryotes, about 1.65 to 1.6 Ga.** Eukaryotes are cells with a nucleus, the group that later includes animals and plants.
- Miao et al. (2024) describe multicellular eukaryote fossils about 1,635 Ma old from North China. They are the oldest clear multicellular eukaryotes, but their exact group is unknown.
- Brocks et al. (2023) found chemical fossils showing early, now-extinct eukaryotes were widespread from about 1.6 Ga.
- Molecular clocks put the last eukaryotic common ancestor somewhere between about 1.2 and more than 1.8 Ga (as summarised by Brocks et al. 2023).
- Some older fossils have also been claimed as eukaryotes. Those claims are contested and left out here.

**Ediacaran, about 635 to 538.8 Ma.** The last period before the Cambrian. The **Ediacaran biota**, the first large, complex organisms, appear around 575 to 570 Ma, soon after the short Gaskiers glaciation of about 580 Ma (Pu et al. 2016). They last to about the start of the Cambrian. Many are hard to place on the tree of life.

**Cambrian, 538.8 ± 0.2 Ma.** This is unchanged on the ICS v2024/12 chart, and it is already the app's oldest edge (`OLDEST_BP` in `timeScale.ts`). It was revised from 541 Ma in 2022 after new dates from Namibia (Linnemann et al. 2019). I found no 2025 or 2026 change in what I could read, but see the v2026/06 note above.

## Maps: what exists, and where there is none

**What the app has now (from the repo):**
- Shaded relief from **PALEOMAP PaleoDEMs**, 0 to 540 Ma in 5-million-year steps (Scotese & Wright 2018, Zenodo, CC BY 4.0; `public/data/paleo-relief/manifest.json`).
- **MERDITH2021** coastlines back to 540 Ma via GPlates (roadmap item 15).

**Published reconstructions older than 540 Ma:**

| Model | Reaches back to | What it gives | Notes |
| --- | --- | --- | --- |
| MERDITH2021 (Merdith et al. 2021) | 1,000 Ma | Full-plate model: plates, plate boundaries, continent blocks | Already the app's coastline source. Neoproterozoic part (1,000 to 520 Ma) is newer and less certain than the Phanerozoic part. |
| Müller et al. 2022 | 1,000 Ma | A version of the 1 Ga model in a mantle-based reference frame | For longitude and geodynamics, not a new geography. |
| Cao et al. 2024 | 1,800 Ma | Plate boundaries from 1.8 Ga, combining earlier models | Newer; the authors say the 1.8 to 0.8 Ga history is still being refined. |
| Li, Liu & Ernst 2023 | 2,000 Ma | Full-plate reconstruction 2,000 to 540 Ma, including the supercontinents Nuna (about 1,600 to 1,300 Ma) and Rodinia (about 900 to 720 Ma) | Configurations differ between research groups. |

**Important limits:**
- In all of these, the shapes are **today's continent outlines or old craton blocks moved to past positions**. They are **not ancient shorelines**: sea level and flooded land are not known that far back.
- I found **no published global elevation (relief) model older than 540 Ma**.
- **Before about 2.0 Ga there is no global plate model.** Even when plate tectonics began is debated: published estimates run from the Hadean to the Neoproterozoic (Palin et al. 2020).
- Before about 4.0 Ga, almost no rock survives (only zircon grains and the contested Nuvvuagittuq rocks). Nothing can be mapped.

**Recommendation (conservative):**

1. **538.8 Ma to today:** keep the current relief and coastlines. No change.
2. **Before 538.8 Ma:** draw **no continent shapes** for now. Show a plain globe that is clearly marked as an illustration, plus text and time anchors from `deep-time.json`. This matches the proposal: "Use illustrations, text and time anchors before proposing more continental geometry."
3. **Later, optional, 1,000 to 538.8 Ma only:** outlines from MERDITH2021 could be added if their licence and the GPlates service are checked first. They must be flat (no relief) and captioned "model reconstruction: today's continent shapes moved to their estimated positions, not ancient coastlines". This is a separate decision for Spencer and Data, not part of this PR.
4. **Before 1,000 Ma:** do not draw Nuna, Columbia or older geometry, even though Li et al. 2023 and Cao et al. 2024 exist. The models disagree, and the visitor would read a drawn shape as fact.

## Opening sequence: narration script

Every line is **illustrative**. The scene compresses about 100 million years into a few seconds, and the pictures are artistic, not a simulation. I suggest showing the word "Illustration" on screen, or "Illustrative scene" in the caption, throughout. Lines are short for captions and screen readers. The order follows the proposal's scenes: disc, accretion, molten Earth, cooling crust, first oceans, Welcome.

| # | Scene | Line (illustrative) | Sources |
| --- | --- | --- | --- |
| 1 | Gas and dust disc | "About 4.57 billion years ago, a disc of gas and dust circled the newborn Sun." | Connelly et al. 2012; ALMA image of HL Tauri as a modern example of such a disc (ESO) |
| 2 | Disc | "Dust grains stuck together and grew into rocky bodies." | Kleine et al. 2002 |
| 3 | Accretion | "Over tens of millions of years, these bodies collided and built the Earth." | Kleine et al. 2002; Yin et al. 2002 |
| 4 | Molten Earth | "The heat of these collisions melted much of the young planet." | Sleep et al. 2001 |
| 5 | Molten Earth | "Heavy iron sank to the centre and formed the core." | Kleine et al. 2002 |
| 6 | Cooling crust | "The surface cooled and hardened. The oldest crystals we have found are about 4.4 billion years old." | Wilde et al. 2001; Valley et al. 2014 |
| 7 | First oceans | "Water vapour fell as rain. Oceans may have formed by about 4.3 to 4.4 billion years ago." | Mojzsis et al. 2001; Wilde et al. 2001 |
| 8 | Welcome | "Scientists date the Earth to about 4.54 billion years ago. This scene squeezes millions of years into seconds." | USGS |

Wording notes:
- Line 3 says "tens of millions of years". Do not say "millions" or give an exact figure.
- Line 7 must keep "may have" or "perhaps". The evidence is indirect.
- If a Moon appears on screen before Welcome, its caption needs "The Moon probably formed when a large body hit the young Earth; the date is debated". Otherwise, leave the Moon out, as the proposal does.

**What the animation cannot show truthfully** (say so in About, or in the reduced-motion text view):

1. **Time.** About 100 million years pass in seconds. Stages overlapped: growth, melting, core formation and giant impacts happened together, not one after another.
2. **The disc's real look.** No one can see our own Solar System's disc. Images of other young stars, such as HL Tauri, are guides, not pictures of ours.
3. **Sizes and numbers.** Planetesimals were countless and far smaller than the Earth. The scene shows a few, made large enough to see.
4. **The young Sun.** It was probably about 30% fainter than today (the "faint young Sun"; Sagan & Mullen 1972) and more active. Any glow, flares or colour is stylised.
5. **The Moon-forming impact.** It is left out, as the proposal says. Its date is debated (4.51 to 4.35 Ga).
6. **The molten surface and sky.** The colour, glow and cloud cover are not known. A thick steam or rock-vapour atmosphere probably hid the surface.
7. **Oceans and land.** Where and when the first water collected, and whether any land stood above it, is unknown. **No continents should appear.**
8. **The Late Heavy Bombardment.** Do not show a sudden rain of impacts as fact. The idea is debated.
9. **Life.** Nothing living should be shown in the formation scenes.

## Note for Data: the timeline edge

- If the rail stops at **4.54 Ga** (the Earth's age), the Solar System anchor (4,567.3 Ma) and the first 27 million years of the Hadean fall off the edge. An edge at **4,567.3 Ma** matches the formal base of the time scale.
- Either choice is defensible. 4.54 Ga matches the proposal's "4.54 Ga overview" and the USGS figure. This is Data's design call. I only flag it.
- `scripts/lint-data.mjs` has `OLDEST_YEAR = -538_800_000`. Events older than the Cambrian would fail lint until that changes. `deep-time.json` is not read by the linter, so this PR is not affected.

## About `public/data/deep-time.json`

- It has three lists, `eons`, `eras` and `milestones`. Every item has the same fields: `id`, `label`, `startBP`, `endBP`, `precision` ("about" or "range"), `certainty` ("established", "probable" or "debated"), `summary` (two plain sentences) and `sourceUrl`.
- For "about" items, the window is the published uncertainty and the midpoint is the best estimate. Nothing reads the file yet. It is for Data to use or reshape.

## Sources

All facts are cited, not copied: no text, figures or images from these sources are included in this repo. "Access" says whether the page is free to read. "Not checked" means I could not confirm the licence from this session.

| Source | URL | Access / licence |
| --- | --- | --- |
| USGS, "Age of the Earth" | https://pubs.usgs.gov/gip/geotime/age.html | Free; US Government work (public domain) |
| ICS International Chronostratigraphic Chart v2024/12 (Cohen et al. 2013, updated) | https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf | Free to view and download. Blocked from this session, so licence wording not checked |
| ICS chart page (check for v2026/06) | https://stratigraphy.org/chart | Free to view. Not opened (blocked) |
| Cohen, Harper, Gibbard & Car 2025, "The ICS International Chronostratigraphic Chart this decade", *Episodes* 48: 105–115 | https://research-portal.uu.nl/en/publications/the-ics-international-chronostratigraphic-chart-this-decade/ | Open access (licence not checked) |
| Halla et al. 2024, base of the Hadean GSSA, *Episodes* 47(2): 381–389 | https://doi.org/10.18814/epiiugs/2024/024002 | Open access (licence not checked) |
| Shields et al. 2022, pre-Cryogenian time scale template, *J. Geol. Soc.* 179 | https://doi.org/10.1144/jgs2020-222 | Open access, CC BY 4.0 |
| Connelly et al. 2012, *Science* 338: 651 | https://doi.org/10.1126/science.1226919 | Paywalled; facts cited only |
| Kleine et al. 2002, *Nature* 418: 952 | https://doi.org/10.1038/nature00982 | Paywalled; facts cited only |
| Yin et al. 2002, *Nature* 418: 949 | https://doi.org/10.1038/nature00995 | Paywalled; facts cited only |
| Canup & Asphaug 2001, *Nature* 412: 708 | https://doi.org/10.1038/35089010 | Paywalled; facts cited only |
| Barboni et al. 2017, *Science Advances* 3: e1602365 | https://doi.org/10.1126/sciadv.1602365 | Open access (licence not checked) |
| Nimmo, Kleine & Morbidelli 2024, *Nature* 636: 598 | https://doi.org/10.1038/s41586-024-08231-0 | Open access (free on PubMed Central) |
| Sleep, Zahnle & Neuhoff 2001, *PNAS* 98: 3666 | https://doi.org/10.1073/pnas.071045698 | Free on PubMed Central |
| Wilde et al. 2001, *Nature* 409: 175 | https://doi.org/10.1038/35051550 | Paywalled; facts cited only |
| Mojzsis et al. 2001, *Nature* 409: 178 | https://doi.org/10.1038/35051557 | Paywalled; facts cited only |
| Valley et al. 2014, *Nature Geoscience* 7: 219 | https://doi.org/10.1038/ngeo2075 | Paywalled; facts cited only |
| Boehnke & Harrison 2016, *PNAS* 113: 10802 | https://doi.org/10.1073/pnas.1611535113 | Not checked |
| Bottke & Norman 2017, *Annu. Rev. Earth Planet. Sci.* 45: 619 | https://doi.org/10.1146/annurev-earth-063016-020131 | Paywalled; facts cited only |
| Bowring & Williams 1999, *Contrib. Mineral. Petrol.* 134: 3 | https://doi.org/10.1007/s004100050465 | Paywalled; facts cited only |
| O'Neil et al. 2008, *Science* 321: 1828 | https://doi.org/10.1126/science.1161925 | Paywalled; facts cited only |
| Sole et al. 2025, *Science* 388: 1431 | https://doi.org/10.1126/science.ads8461 | Paywalled; facts cited only. University of Ottawa summary: https://www.uottawa.ca/about-us/news-all/new-study-confirms-oldest-rocks-earth-are-northern-canada |
| Moody et al. 2024, *Nature Ecology & Evolution* 8: 1654 | https://doi.org/10.1038/s41559-024-02461-1 | Open access (licence not checked) |
| Bell et al. 2015, *PNAS* 112: 14518 | https://doi.org/10.1073/pnas.1517557112 | Not checked |
| Dodd et al. 2017, *Nature* 543: 60 | https://doi.org/10.1038/nature21377 | Not checked |
| Nutman et al. 2016, *Nature* 537: 535 | https://doi.org/10.1038/nature19355 | Paywalled; facts cited only |
| Allwood et al. 2018, *Nature* 563: 241 | https://doi.org/10.1038/s41586-018-0610-4 | Paywalled; facts cited only |
| Allwood et al. 2006, *Nature* 441: 714 | https://doi.org/10.1038/nature04764 | Paywalled; facts cited only |
| Poulton et al. 2021, *Nature* 592: 232 | https://doi.org/10.1038/s41586-021-03393-7 | Accepted manuscript free at White Rose: https://eprints.whiterose.ac.uk/171586/ |
| Gumsley et al. 2017, *PNAS* 114: 1811 (onset of the GOE) | https://doi.org/10.1073/pnas.1608824114 | Not checked |
| Miao et al. 2024, *Science Advances* 10: eadk3208 | https://doi.org/10.1126/sciadv.adk3208 | Open access (free on PubMed Central) |
| Brocks et al. 2023, *Nature* 618: 767 | https://doi.org/10.1038/s41586-023-06170-w | Not checked |
| Rooney et al. 2015, *Geology* 43: 459 | https://doi.org/10.1130/G36511.1 | Not checked |
| Hoffman et al. 2017, *Science Advances* 3: e1600983 | https://doi.org/10.1126/sciadv.1600983 | Open access (licence not checked) |
| Pu et al. 2016, *Geology* 44: 955 (Gaskiers glaciation and first Ediacaran biota) | https://doi.org/10.1130/G38284.1 | Not checked |
| Linnemann et al. 2019, *Terra Nova* 31: 49 (Ediacaran–Cambrian boundary dates) | https://doi.org/10.1111/ter.12368 | Not checked |
| Merdith et al. 2021, *Earth-Science Reviews* 214: 103477 (MERDITH2021) | https://doi.org/10.1016/j.earscirev.2020.103477 | Article not checked; model data licence to check before any use |
| Müller et al. 2022, *Solid Earth* 13: 1127 | https://doi.org/10.5194/se-13-1127-2022 | Open access, Copernicus journal (CC BY 4.0 is its standard; not checked for this article) |
| Li, Liu & Ernst 2023, *Earth-Science Reviews* 238: 104336 | https://doi.org/10.1016/j.earscirev.2023.104336 | Not checked |
| Cao et al. 2024, *Geoscience Frontiers* 15: 101922 | https://doi.org/10.1016/j.gsf.2024.101922 | Not checked |
| Palin et al. 2020, *Earth-Science Reviews* 207: 103172 (onset of plate tectonics) | https://doi.org/10.1016/j.earscirev.2020.103172 | Not checked |
| Scotese & Wright 2018, PALEOMAP PaleoDEMs (already used by the app) | https://doi.org/10.5281/zenodo.5460860 | CC BY 4.0 |
| Sagan & Mullen 1972, *Science* 177: 52 (faint young Sun) | https://doi.org/10.1126/science.177.4043.52 | Paywalled; facts cited only |
| ESO/ALMA, HL Tauri disc image (eso1436) | https://www.eso.org/public/news/eso1436/ | ESO images are CC BY 4.0 (reference only; not used in the app) |

## What I could not check

- **stratigraphy.org was blocked** from this session, so I could not read the chart PDF, its change log or the v2026/06 chart directly. Chart numbers come from consistent secondary copies (see above).
- **Paper details.** For most papers I confirmed the DOI exists and matched the title and finding through search results and abstracts, not the full text. The ages quoted are the ones in the abstracts and summaries.
- **Rounding.** Where I give a window that no single paper states (accretion, magma ocean), the notes say how I derived it.
- **The model used.** This research was done by Claude, configured as Opus 5.5 in this session.
