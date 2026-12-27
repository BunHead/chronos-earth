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

1. Preview the trial: `node scripts/generate-life-trails.mjs --sample scripts/data/life-trails-trial.json`
2. Save the trial: add `--write`. Without this option nothing is written.
3. Process another batch: `node scripts/generate-life-trails.mjs --unprocessed --limit 100 --cache /tmp/chronos-life-trails --write`

Other selections are `--ids ID,ID` and `--all --limit 100 --offset 0`.
`--all` and `--unprocessed` default to 50 people per run.

Use `--cache DIR` to reuse downloaded data, `--refresh` to download it again,
`--offline` to use only cached data, and `--report FILE` to choose the report.
The default report is `scripts/data/life-trails-report.json`.

Only people with a recorded death are processed. Existing curated and previously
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

Every stop and additional place has a source. Uncertain visits are marked
`Theory`; uncertain dates use `approximate`. Places without a usable date are
listed separately and shown as unconnected map markers rather than being given
an invented date. Automated extraction is conservative and incomplete, so review
samples before expanding the collection.

Generated metadata is in `src/data/generated-trails.json`. Each trail's stops
are in `public/data/life-trails/ID.json` and are fetched only when that person is
opened. Generated trails use the same red (#961421), white outlines, dashed lines and cross markers as the existing trails, with text labels.
Keep generated controls keyboard accessible and WCAG 2.2 AA compliant.

### Scaling and nightly harvest

Run further batches with `--unprocessed`, reviewing a sample from each batch.
The nightly harvest is not changed by this trial. After approval, add the same
bounded, time-limited command to `.github/workflows/harvest.yml` after the core
index is rebuilt, and include `src/data/generated-trails.json`,
`public/data/life-trails` and the report in the harvest commit and conflict
handling. A failure should leave the historical harvest able to finish.
Before processing all 17,000 people, move the generated metadata index to a
separately fetched or searchable file if its size affects startup, and paginate
or filter the person picker. A free local AI could later review the insufficient
list, but any extracted stop must still cite its source.

Run `npm test -- LifeTrail` and `npm run test:e2e -- trails`.
