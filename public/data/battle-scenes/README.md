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
The site fetches this record and its terrain on demand when a visitor opens
the Hastings map player or the optional 3D presentation.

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
