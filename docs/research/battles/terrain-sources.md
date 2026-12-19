# Terrain and map sources for battle scenes: free and open only

**Claude (Claude Code) · 19 December 2026 · DOCS lane, research only.** Shared catalogue for the [15 battle dossiers](./dossiers-index-2026-12.md). Each dossier lists the sources that cover its own ground and repeats the licence. This page explains each source once.

## The rule

The project must stay free to use and free to share (see [NOTICE](../../../NOTICE) and the [battle proposal](../../proposals/battles-total-war-2026-12.md), "Everything remains free to use"). So a terrain source goes in a dossier only if:

1. it costs nothing to download, and
2. its licence lets anyone reuse, change and share the result, including inside an open-source app, with attribution at most.

Sources that are free to *look at* but not to *reuse* are listed at the end under "Do not use", so nobody picks them up by mistake.

**What I could check from this sandbox.** I confirmed the Copernicus DEM licence wording on its AWS Open Data page (read 19 Dec 2026). The other provider sites (NASA Earthdata, USGS, IGN, INGV, GSI, INEGI, GEBCO, EMODnet, Wallonia) are blocked by this session's network rules. Licences below are from my own knowledge of those providers and are marked **check before download**. Whoever builds a terrain crop must open the provider's licence page, confirm it, and record the date in the crop's README, as the [Hastings preview README](../../proposals/hastings-preview/README.md) already does for OS Terrain 50.

## Two warnings that apply to every battlefield

- **Modern ground is not the historical ground.** Every DEM here was measured between 2000 and the 2020s. Rivers have moved, lakes have been drained, cities have been built and ridges have been dug away or piled up. Each dossier has a "Then and now" table. Label modern terrain as modern on screen.
- **Surface model or ground model?** Some DEMs measure the top of whatever is there (trees, roofs). That is a **DSM** (digital surface model). Others measure bare earth. That is a **DTM** (digital terrain model). For a city (Stalingrad, Tenochtitlan / Mexico City) or a wood (the Somme), a DSM puts 20 m roofs and tree canopy into the "ground". Prefer a DTM where one exists.

## Global elevation (cover all 15 battlefields)

| Id | Source | Resolution | Type | Licence | Attribution | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| **G1** | **NASA SRTM v3, "SRTMGL1"** ([NASA Earthdata](https://www.earthdata.nasa.gov/data/instruments/srtm)) | 1 arc-second (about 30 m) | Mostly surface (C-band radar sees part-way into trees and roofs) | **Public domain** (NASA/USGS data, no restrictions). **Check before download.** | Not required; suggested: "NASA JPL (2013). NASA Shuttle Radar Topography Mission Global 1 arc second. NASA EOSDIS Land Processes DAAC." | Measured February 2000. Covers 60° N to 56° S, so all 15 sites. Free Earthdata login to download. **Default choice** because the licence is the simplest. |
| **G2** | **Copernicus DEM GLO-30 Public** ([AWS Open Data readme](https://copernicus-dem-30m.s3.amazonaws.com/readme.html); [Copernicus licence page](https://spacedata.copernicus.eu/en/web/guest/collections/copernicus-digital-elevation-model/#Licencing)) | 1 arc-second (about 30 m) | **DSM** (the readme says so: "represents the surface of the Earth including buildings, infrastructure and vegetation") | Free for the general public under the **Copernicus DEM licence** (a custom licence, not Creative Commons). Commercial and non-commercial use allowed with attribution. **Confirmed** on the AWS readme 19 Dec 2026 that it is "available on a free basis for the general public under the terms and conditions of the Licence". | "© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA; all rights reserved." (Wording from the licence; **check** the exact current string.) | Measured 2011–2015 (TanDEM-X). Usually cleaner than SRTM. Download from the public AWS bucket with no account. Use when SRTM is too noisy. |
| G3 | ASTER GDEM v3 (NASA / Japan METI) | 1 arc-second | Surface | Free, no restrictions on reuse since v3 (2019). **Check before download.** | "ASTER GDEM is a product of METI and NASA." | Noisier than G1 and G2. Fallback only. |
| G4 | ALOS World 3D 30 m, "AW3D30" (JAXA) | 1 arc-second | Surface | Free of charge under JAXA's terms of use, with attribution. **Check** the current terms; they have changed over time. | "© JAXA" | Good in steep ground. Use only if G1 and G2 fail at a site. |

## Global imagery and small-scale maps

| Id | Source | What it gives | Licence | Notes |
| --- | --- | --- | --- | --- |
| **G5** | **CORONA declassified satellite photographs, 1960–1972** (USGS EarthExplorer) | Black-and-white photos taken **before** much modern building, irrigation and drainage | **Public domain** (US Government). Free USGS login. **Check before download.** | Very useful for Gaugamela (Nineveh plain), Ain Jalut (Harod valley), Panipat, Stalingrad (rebuilt city, 1960s) and the Valley of Mexico. Not elevation: use to trace old field edges, river channels and lake shores. |
| G6 | Landsat (USGS / NASA) | Colour satellite images from 1972 on | **Public domain** | Ground colour and land cover for texturing. |
| G7 | [Natural Earth](https://www.naturalearthdata.com/) | Coastlines, rivers, lakes at small scale | **Public domain** | Globe and minimap context only. Too coarse for a battlefield. |
| G8 | [OpenStreetMap](https://www.openstreetmap.org/copyright) | Modern roads, towns, rivers, woods | **ODbL 1.0** (open, **share-alike**). Attribution "© OpenStreetMap contributors". | Modern features only. Never present an OSM road or wood as historical. If we ship a changed copy of OSM data as a database, it must stay ODbL, like the borders dataset in [NOTICE](../../../NOTICE). |
| G9 | [GEBCO gridded bathymetry](https://www.gebco.net/data_and_products/gridded_bathymetry_data/) (latest annual grid) | Sea floor and land, 15 arc-seconds (about 450 m) | **Public domain**; GEBCO asks for attribution. **Check before download.** | Needed for Midway and Gallipoli. Coarse. NOTICE already credits a GEBCO-derived layer. |
| G10 | NOAA NCEI bathymetry and coastal DEMs | Survey-grade sea floor where surveyed | **Public domain** (US Government) | Coverage near Midway Atoll is patchy. Check the NCEI viewer for the exact area. |

## National and regional open data (sharper than 30 m)

| Id | Country | Source | Resolution | Licence | Battles |
| --- | --- | --- | --- | --- | --- |
| **N1** | USA | **USGS 3D Elevation Program (3DEP)** lidar DEM | 1 m, plus 1/3 arc-second (about 10 m) seamless | **Public domain** (US Government) | Gettysburg |
| **N2** | France | **IGN RGE ALTI** ([geoservices.ign.fr](https://geoservices.ign.fr/rgealti)); also **IGN LiDAR HD** point clouds | 1 m and 5 m | **Licence Ouverte / Open Licence 2.0 (Etalab)**: free reuse including commercial, with attribution "IGN". IGN data has been free since 1 January 2021. **Check before download.** | The Somme |
| **N3** | Italy | **TINITALY/1.1** DEM, INGV (Tarquini et al.) | 10 m | **CC BY 4.0**. **Check before download.** | Cannae |
| **N4** | Japan | **GSI Fundamental Geospatial Data DEM** (基盤地図情報 数値標高モデル) and GSI elevation tiles | 5 m and 10 m | **GSI Content Terms of Use**, which GSI states are compatible with **CC BY 4.0**. Attribution "国土地理院" (GSI). Free registration to download. **Check before download.** | Sekigahara |
| **N5** | Mexico | **INEGI Continuo de Elevaciones Mexicano 3.0 (CEM)**; INEGI lidar-derived high-resolution DEMs where they exist | 15 m (CEM); 5 m (lidar areas) | **INEGI Terms of Free Use** (Términos de Libre Uso de la Información del INEGI): free reuse including commercial, with attribution. **Check before download.** | Tenochtitlan |
| N6 | Belgium (Wallonia) | **SPW "Relief de la Wallonie"** DTM (2013–2014) and the 2021–2022 lidar survey, via [geoportail.wallonie.be](https://geoportail.wallonie.be/) | 1 m | Published by the Walloon government (SPW) as open data. I could **not** confirm the exact licence from here. **Must check** before any download. If it is not an open licence, use G1/G2. | Waterloo |
| N7 | Europe (seas) | **EMODnet Bathymetry** digital terrain model | about 115 m (1/16 arc-minute) | **CC BY 4.0**. **Check before download.** | Gallipoli (Dardanelles and Aegean landing waters) |

## Historical maps (period ground, not elevation)

Old maps show the ground as it was nearer the time: roads, villages, woods, marsh, river channels. They are reference for a **schematic** redraw, not data to drape as-is.

| Id | Kind | Licence | How to use |
| --- | --- | --- | --- |
| **H1** | **Maps made by the US Government**, for example US Military Academy (West Point) Department of History campaign atlases, US Army Center of Military History, US Army Map Service (AMS) sheets of the 1940s–1950s, National Park Service and Naval History and Heritage Command charts | **Public domain** in the US (17 U.S.C. § 105). **Check each item**: a few reproduce third-party material. | Ideal reference for Waterloo, Gettysburg, the Somme, Gallipoli, Stalingrad and Midway. Many are already on Wikimedia Commons with a PD tag. |
| **H2** | **Maps over about 150 years old** (for example Craan's 1816 Waterloo plan, the Warren and Bachelder Gettysburg surveys of the 1860s–1870s, the Palestine Exploration Fund *Survey of Western Palestine* of 1871–1877, the 1524 Nuremberg map of Tenochtitlan) | **Public domain** by age everywhere. But a museum's **scan** may carry its own terms. | Use a scan whose page says public domain or CC0 (Wikimedia Commons, Library of Congress "no known restrictions"). |
| H3 | **British Crown maps published before about 1975** (War Office trench maps 1915–1918, Gallipoli sheets 1915, Intelligence Branch maps of Zululand 1879, Survey of Palestine 1920s–1940s) | Crown copyright in published works lasts 50 years from publication, so these are **out of copyright**. A library scan may still carry its own reuse terms. | Check the scan's terms before reuse. |

## Do not use (free to view, not free to reuse)

| Source | Why not |
| --- | --- |
| Google Earth / Google Maps terrain and imagery; Bing Maps; Apple Maps | Proprietary terms. No reuse in our scenes. |
| Esri World Imagery and Esri terrain services | Proprietary terms. The globe already uses some Esri services under their own terms, but do not bake their data into battle scene files. |
| Gallica (BnF) historical maps | Free reuse is for **non-commercial** purposes only; commercial reuse needs a licence. An Apache-licensed open-source app cannot promise downstream users non-commercial use, so treat as not open. |
| Survey of Israel, South Africa NGI, Peru IGN, Russian topographic data | Licences are not clearly open, or I could not confirm them. Use G1/G2 for these countries. |
| India CartoDEM (NRSC Bhuvan) | Free download with registration, but the licence is not a clear open licence. Use G1/G2 for Panipat unless the terms are confirmed. |
| Modern books' and papers' maps (for example reconstructions of Lake Texcoco, Cannae deployments, the *Historical Atlas of China*) | Copyright. Read them as **evidence**; redraw our own schematic and cite them. Never trace or copy. |

## How to record a crop (copy this into each scene README)

- Source id and name, dataset version, download date, tile names.
- Licence name and URL, the date the licence was checked, and the exact attribution string.
- Crop centre (latitude, longitude, datum WGS 84), crop size, resampling.
- Survey date of the data ("modern ground, measured 2011–2015").
- What was changed by hand (steepened, lake added, river moved) and the evidence for each change, labelled **hypothetical** or **schematic**.
