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

## Automatically generated trails

The generator uses only the free Wikidata and Wikipedia APIs, with no API keys or
AI services. Wikidata is CC0; Wikipedia contributions are CC BY-SA 4.0 and each
Wikipedia-derived stop links to the revision used.

1. Preview the next batch of the best-known people: `npm run trails:generate -- --unprocessed --order notability --limit 1200 --target 250 --min-stops 3 --cache /tmp/chronos-life-trails --details /tmp/life-trails-details.json`
2. Review a sample. The details file holds the sentence behind each Wikipedia stop.
3. Save the batch: run the same command with `--write`. Without this option nothing is written.

`--target N` stops once at least N trails have been created. `--min-stops 3` leaves
out people with only a birth and a death on record; they go on the insufficient list. `--order notability`
takes the people with the most Wikipedia language editions first. Other selections
are `--ids ID,ID`, `--sample FILE` and `--all --limit 100 --offset 0`.
`--all` and `--unprocessed` default to 50 people per run.

Wikipedia limits how often it can be asked. The generator waits as long as the
site requests, so a large first run can take an hour. Repeat runs use the cache.
Set LIFE_TRAILS_USER_AGENT to change how the generator identifies itself.

Use `--cache DIR` to reuse downloaded data, `--refresh` to download it again,
`--offline` to use only cached data, and `--report FILE` to choose the report.
The default report is `scripts/data/life-trails-report.json`.

Only people with a recorded death are processed. Deaths in this calendar year or the
last are skipped, in case the report is false. Existing curated and previously
generated trails are always preserved, including matches by Wikidata ID or name.
The generator collects birth, residence, education, work, conflicts and death
from Wikidata, then adds explicit journeys extracted from English Wikipedia.
A trail is created only when a recorded specific place is more than 100 miles
(160.9344 km) from the birthplace.

The report separates:
- `created`: a trail was generated.
- `within`: recorded places are all within 100 miles. This does not prove that
  the person never travelled further.
- `insufficient`: listed separately for later review.
- `skipped`: existing trail, legendary figure or no confirmed death.
- `error`: retrieval failed; retried by a later `--unprocessed` run.

The generator leaves out anything that does not show the person was there:
events they were only associated with, exhibitions of their work, broad wars,
battles whose dates do not match, and sentences about somebody else.

Every stop and additional place has a source. Uncertain visits are marked
`Theory`; uncertain dates use `approximate`. Places without a usable date are
listed separately and shown as unconnected map markers rather than being given
an invented date. Automated extraction is conservative and incomplete, so review
samples before expanding the collection.

The list of generated people is `public/data/life-trails-index.json`, one row per
person: ID, name, birth year, death year, and the Wikidata ID where it differs.
It is not bundled. The browser fetches it the first time someone uses the person
picker or opens a person on the globe. Each trail's stops are in
`public/data/life-trails/ID.json` and are fetched only when that person is opened.
The generator writes both, so do not edit them by hand.

Generated trails use the same red (#961421), white outlines, dashed lines and
cross markers as the existing trails, with text labels. Keep the controls
keyboard accessible and WCAG 2.2 AA compliant.

### Scaling and nightly harvest

The picker searches the list in the browser and draws 40 rows at a time, so
thousands of people stay quick. A list of all 17,000 people would be about 700 KB
before compression, still fetched only on demand.

The nightly harvest does not generate trails. After approval, add a bounded,
time-limited command to `.github/workflows/harvest.yml` after the core index is
rebuilt. The list and trail files are under `public/data`, which the harvest
already commits; the report in `scripts/data` would need adding. A failure should
leave the historical harvest able to finish. A free local AI could later review
the insufficient list, but any extracted stop must still cite its source.

Run `npm test -- LifeTrail` and `npm run test:e2e -- trails`.

### Battle commanders

Use --battles to select individual commanders from public/data/battles.json,
including people who are not in the imported events. Combine it with
--ids Q188205,Q43527 to select particular commanders. Catalogued battles are added
when Wikidata or the person's Wikipedia article confirms the connection.
