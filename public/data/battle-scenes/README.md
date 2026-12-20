# Battle scene records

`hastings-1066.json` describes a reconstruction keyed to the `hastings` entry in
`battles.json`. The six stage names and formations follow the approved v6
mock-up. Deployment, the opening and assault, retreat and renewed fighting, and
English defeat correspond broadly to Deployment, The Norman assault, The
feigned retreats and Harold falls in the existing 2D view. The 2D view's
assertions about intent or timing do not carry over as evidence.

A claim pairs a value with `evidence` and a source URL or editorial note.
Sourced claims require a link. Unknown claims use `null`. Date ranges preserve
their calendar and precision, and year zero represents 1 BCE. The date of
Hastings does not establish local times for the editorial stages. Group drawing
counts and spacing serve the reconstruction and are separate from troop
strengths. Stage IDs stay stable as research replaces provisional assertions.
The record's `todo` lists the fields to revisit after Worf's dossier.

Run `npm run lint:scenes` to check scene records and terrain assets.
The Battle Director (`src/lib/battleDirector.ts`) loads a record and its
terrain only when its battle is opened.

## Hastings terrain

Contains OS data © Crown copyright and database right 2026. Reused under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
The direct OS Downloads endpoint was unavailable in the build environment. The
source is the same [archived OS Terrain 50 TQ71 ASCII grid](https://github.com/oscarrobertson/Uk-Heightmap-Generator/blob/63bcce68ba59002d1fe1d07ec238a06d99d56284/data/570000-110000.asc)
as the approved mock-up. The pinned source's SHA-256 is
`3c65b1111fa72837587ddadd558093446181378baaae3a979e1a16e879e13507`.

The archive does not state the survey date. It shows modern terrain, including
present-day changes around the abbey. The 20 m lattice interpolates native 50 m
samples and adds no survey detail. The asset preserves exactly the mock-up's
1,681 rounded elevations, checked against the pinned grid at each sample.
The height array stores decimetres above the source datum, west to east in each
row and north to south across rows. The inclusive British National Grid
(EPSG:27700) bounds form an 800 m square centred at 574850 E, 115700 N.

## Waterloo terrain

`waterloo-1815.json` is keyed to the `waterloo` entry in `battles.json`. Its
five stages, formations and evidence labels follow
[the Waterloo dossier](../../../docs/research/battles/waterloo-1815.md). Group
`kind` values come from the shared Napoleonic troop kit
(`src/lib/troops/napoleonic.ts`); each group's optional `formation` names the
kit formation, facing and frontage for that stage, and each stage's optional
`arrows` give its attacks in scene metres.

Built by `node scripts/build-waterloo-terrain.mjs` from the Copernicus DEM
GLO-30 Public tile `Copernicus_DSM_COG_10_N50_00_E004_00_DEM`, downloaded
19 December 2026 from the [AWS Open Data bucket](https://copernicus-dem-30m.s3.amazonaws.com/readme.html)
with no account. Source SHA-256:
`c1ea345ce533ddb8a52269c32e71b7528481cae0b01d6648dd0665e52866be08`.

Licence: the readme (read 19 December 2026) says GLO-30 Public is
"available on a free basis for the general public under the terms and
conditions of the Licence", which allows commercial and non-commercial use
with attribution ([licence page](https://spacedata.copernicus.eu/en/web/guest/collections/copernicus-digital-elevation-model/#Licencing)).
Attribution: © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH
2014–2018 provided under COPERNICUS by the European Union and ESA; all rights
reserved.

The grid is 161 × 161 samples at 25 m, a 4 km square in local east/north
metres on WGS 84 about 50.676° N, 4.414° E. Heights are decimetres, west to
east in each row and north to south across rows, as for Hastings.

How it differs from the source, all labelled **hypothetical** in the record:

- The source is a surface model (TanDEM-X, 2011–2015) that includes modern
  roofs and tree crowns. A grey-scale opening (5 × 5 minimum, then maximum)
  and a 3 × 3 mean remove features narrower than about 125 m.
- The Lion's Mound (1823–1826) is filled in from the ring around it
  (peak 165.6 m before, 135.8 m after). The 1815 crest there was higher by an
  unrecorded amount, because the mound was dug from the ridge; that is not
  reconstructed.
