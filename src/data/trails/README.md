# Life Trails

Add an entry to ../trails.json keyed by the person's existing core index event ID.
Use their display name and first year. Put the ordered stop array in a matching
ID.json file here. Vite builds each file as a separate chunk, fetched only when
selected. No tile rebuild or Cesium changes are needed.

Each stop has a calendar year (integer), lat and lon (decimal degrees), place,
short plain English label, evidence ("Fact" or "Theory"), source citation and
HTTPS url. Set approximate to true for estimated years. Use Theory for a
conjectural identification or an unconfirmed personal visit, even if a settlement
is securely attested. Explain the uncertainty in the label.

Begin at birth and finish at death. These bounds are inclusive. Within a year,
array order determines playback order. Scrubbing shows the last recorded stop
through that year. The line connects representative locations by geodesics
and does not reconstruct a ship's course or a person's continuous whereabouts.
Run npm test -- LifeTrail and npm run test:e2e -- trails.
