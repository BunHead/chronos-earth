# Life Trails

Add an entry to ../trails.json keyed by the person's existing core index event ID.
If the index does not hold them yet, use the lower-case Wikidata ID (q7186), which
the harvest will also use. Years are negative for BCE. List order does not matter:
the picker sorts by birth.
Include name (also the Wikipedia title used for the portrait), start year and
vehicle key. The keys are listed in the vehicles map in
src/components/globeTrail.ts. Add new SVGs there. Put the stops in a matching
ID.json file here. The small stop arrays are bundled for immediate timeline
scrubbing. No tile rebuild is needed.

Add a unique colour and a line pattern for each new person in
src/components/trailStyle.ts. Keep existing assignments unchanged so each
person's trail stays recognisable. Use light colours with at least 4.5:1
contrast against the dark outline and panel.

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
