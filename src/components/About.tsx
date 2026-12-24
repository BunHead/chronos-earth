import { startWindowDrag } from '../lib/windowDrag';
import { SCAN_CREDITS } from '../lib/scanCredits';
import { PATREON_URL } from '../lib/manifest';
import { useModalDialog } from '../lib/modalDialog';

interface AboutProps {
  onClose: () => void;
  /** Re-open the first-run explainer, so "how does this work?" has an answer
   *  on every visit, not just the first one. */
  onReplayWelcome?: () => void;
  /** Open the ship's manifest (its own window — ShipsManifest). */
  onOpenManifest?: () => void;
}

/**
 * About
 * -----
 * Credits the open data and tools that power Chronos Earth, and is honest about
 * how the historical content was put together.
 */
export default function About({ onClose, onReplayWelcome, onOpenManifest }: AboutProps) {
  const dialog = useModalDialog(onClose, '.app-menu-btn');
  return (
    <dialog
      className="bv-overlay modal-overlay"
      aria-labelledby="about-title"
      ref={dialog}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="about-window">
        <header className="bv-header" onPointerDown={startWindowDrag} title="Drag to move">
          <div>
            <h2 id="about-title">About Chronos Earth</h2>
            <p>An interactive tour through 540 million years of Earth and human history.</p>
          </div>
          <button className="info-close" onClick={onClose} aria-label="Close about" data-modal-focus>
            ×
          </button>
        </header>

        <div className="about-body">
          <p>
            Chronos Earth lets you scrub through deep geological time and recorded history on a 3D
            globe — watching continents drift, empires rise and fall, and famous battles unfold.
          </p>

          {onReplayWelcome && (
            <p>
              <button className="welcome-tour" onClick={(event) => { event.currentTarget.focus(); onReplayWelcome(); }}>
                ↻ Show me how it works again
              </button>
            </p>
          )}

          <div className="about-support">
            <p>
              <b>Chronos Earth is free — and always will be.</b> No ads, no accounts, no paywall.
              If you'd like to keep the crew building, you can support the voyage on Patreon — from
              £3 your name joins the ship's manifest.
            </p>
            <a
              className="support-btn"
              href={PATREON_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              ❤ Support on Patreon
            </a>
            {onOpenManifest && (
              <button className="manifest-open" onClick={(event) => { event.currentTarget.focus(); onOpenManifest(); }}>
                ⚓ See the ship's manifest
              </button>
            )}
          </div>

          <h3 className="info-h3">Data sources</h3>
          <ul className="facts">
            <li>
              <b>Continental drift:</b> the ancient Earth's land heights and sea depths are
              C. R. Scotese and N. M. Wright (2018),{' '}
              <a href="https://zenodo.org/records/5460860" target="_blank" rel="noopener noreferrer">PALEOMAP Paleodigital Elevation Models</a>{' '}
              (CC BY 4.0), drawn here as shaded relief, one map every 5 million years.
            </li>
            <li>
              <b>Historical borders:</b> the{' '}
              <a href="https://github.com/aourednik/historical-basemaps" target="_blank" rel="noopener noreferrer">historical-basemaps</a>{' '}
              dataset by André Ourednik (ODbL). Modern countries that dataset leaves out — South
              Sudan, Singapore, Timor-Leste, the small island states — are added from{' '}
              <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>{' '}
              (public domain), and the Vatican City boundary is{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL).
            </li>
            <li>
              <b>Whole ancient sites (Tikal, and more to come):</b> temple, platform and plaza
              outlines from{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL); heights and dates from each structure's published sources. Unnamed
              structures' heights are estimated from their footprints.
            </li>
            <li>
              <b>The Ming Great Wall's line</b> (Jiayu Pass to Old Dragon's Head, shown 1368–1644):
              the wall ways mapped in{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy and joined into one line. Where OpenStreetMap maps no wall, the line is dashed:
              a straight crossing, not the wall's course.
            </li>
            <li>
              <b>Louvre, Pont du Gard and older Tower Bridge and Tower of London models:</b>{' '}
              representations. Their plans are{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), the first two read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy. Published sizes are from Wikipedia; the rest is judged by eye.
            </li>
            <li>
              <b>Peveril Castle (Castleton) model:</b> a representation. Its plan is{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy and used as published. Its crag is{' '}
              <a className="credit-link" href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener noreferrer">Terrain Tiles</a>{' '}
              (Mapzen / Tilezen, on AWS Open Data): United Kingdom terrain data © Environment Agency
              copyright and/or database right 2015, all rights reserved, released under the{' '}
              <a className="credit-link" href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer">Open Government Licence v3</a>;
              SRTM terrain data courtesy of the U.S. Geological Survey. Its history is from
              Wikipedia, citing Historic England and English Heritage. No aerial photo is used in
              the model.
            </li>
            <li>
              <b>Haddon Hall (near Bakewell) model:</b> a representation. Its plan is{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy and used as published. Its slope is{' '}
              <a className="credit-link" href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener noreferrer">Terrain Tiles</a>{' '}
              (Mapzen / Tilezen, on AWS Open Data): United Kingdom terrain data © Environment Agency
              copyright and/or database right 2015, all rights reserved, released under the{' '}
              <a className="credit-link" href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer">Open Government Licence v3</a>;
              SRTM terrain data courtesy of the U.S. Geological Survey. Which range is which follows
              J. A. Gotch's 1909 plan; its history is from Wikipedia, citing Historic England. No
              aerial photo is used in the model.
            </li>
            <li>
              <b>Hadrian's Wall (Sewingshields) model:</b> a representation of one stretch. Its line,
              turrets, Milecastle 35 and Sewingshields farm are{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy and used as published. Milecastle 34 and Sewingshields Castle are{' '}
              <a className="credit-link" href="https://www.wikidata.org/" target="_blank" rel="noopener noreferrer">Wikidata</a>{' '}
              points (CC0). Its ground is{' '}
              <a className="credit-link" href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener noreferrer">Terrain Tiles</a>{' '}
              (Mapzen / Tilezen, on AWS Open Data): United Kingdom terrain data © Environment Agency
              copyright and/or database right 2015, all rights reserved, released under the{' '}
              <a className="credit-link" href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer">Open Government Licence v3</a>.
              Its history is from Wikipedia, and Historic England and English Heritage as quoted in
              search results. No aerial photo is used in the model.
            </li>
            <li>
              <b>Sydney Opera House model:</b> a representation, not a survey. Its podium outline and the
              plan of its shells are{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy. The 75.2 m sphere its shells are cut from and its greatest height are from Wikipedia.
              No aerial photo is used in the model.
            </li>
            <li>
              <b>The White House (Washington, D.C.) model:</b> a representation. Its plan is{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy and used as published. Its ground heights are from{' '}
              <a className="credit-link" href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener noreferrer">Terrain Tiles</a>{' '}
              (Mapzen / Tilezen, on AWS Open Data): United States 3DEP (formerly NED) terrain data
              courtesy of the U.S. Geological Survey (public domain). Its history is from Wikipedia and the reports it cites. The new East Wing,
              under construction as of 11 December 2026, is a massing of its reported frame, not
              the finished design. No aerial photo is used in the model.
            </li>
            <li>
              <b>Parthenon, Angkor Wat, Taj Mahal and Al-Khazneh (Petra) models:</b> representations.
              Where each stands and the way it faces are{' '}
              <a className="credit-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>{' '}
              (ODbL), read from the{' '}
              <a className="credit-link" href="https://overturemaps.org/" target="_blank" rel="noopener noreferrer">Overture Maps</a>{' '}
              copy. Their sizes and history are from Wikipedia and the sources it cites; details no
              source gave are judged by eye. No aerial photo is used in the models; on the globe the
              Parthenon is moved about 13 m to stand over the temple in the satellite photo.
            </li>
            <li>
              <b>Globe imagery:</b> Natural Earth II, bundled with{' '}
              <a href="https://cesium.com/platform/cesiumjs/" target="_blank" rel="noopener noreferrer">CesiumJS</a>{' '}
              (used here with no account or token).
            </li>
            <li>
              <b>Sea level &amp; ocean floor:</b> elevation and bathymetry from{' '}
              <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noopener noreferrer">NASA Blue Marble Next Generation</a>{' '}
              (GEBCO-derived, public domain), fused into a bundled raster — approximate at coastal detail.
            </li>
            <li>
              <b>Ancient sites &amp; battles:</b> a curated dataset written for this project, with links to{' '}
              <a href="https://www.wikipedia.org/" target="_blank" rel="noopener noreferrer">Wikipedia</a>{' '}
              and other sources for each entry.
            </li>
            <li>
              <b>Commander portraits:</b> lead images from each commander's{' '}
              <a href="https://www.wikipedia.org/" target="_blank" rel="noopener noreferrer">Wikipedia</a>{' '}
              article (largely public-domain paintings and photographs — click any portrait to open
              the article and its image licence).
            </li>
            <li>
              <b>Prehistoric life positions:</b> fossil-site locations reconstructed onto the
              drifting continents with the{' '}
              <a href="https://gws.gplates.org/" target="_blank" rel="noopener noreferrer">GPlates Web Service</a>{' '}
              point reconstruction, PALEOMAP model (matching the relief maps).
            </li>
            <li>
              <b>Deep Time life milestones</b> (Cambrian explosion to the Great Dying): dates from
              the published studies each panel cites by DOI, on the ICS chronostratigraphic chart;
              pictures are each article's lead image from{' '}
              <a href="https://www.wikipedia.org/" target="_blank" rel="noopener noreferrer">Wikipedia</a>{' '}
              (the credit link opens the article and its image licence).
            </li>
            <li>
              <b>Historical battle maps:</b>{' '}
              <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>{' '}
              (public domain / Creative Commons — each map shows its credit and links to the original
              file).
            </li>
            <li>
              <b>Monument stone &amp; ground textures:</b>{' '}
              <a href="https://polyhaven.com/" target="_blank" rel="noopener noreferrer">Poly Haven</a>{' '}
              (CC0 — large_sandstone_blocks, old_stone_wall, dry_ground_01).
            </li>
            <li>
              <b>Third-party 3D models</b> (each also credited in its info panel), all{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
              , simplified for the globe:
              <ul>
                {SCAN_CREDITS.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} target="_blank" rel="noopener noreferrer">'{c.title}'</a> by {c.author} ({c.use})
                  </li>
                ))}
              </ul>
            </li>
          </ul>

          <h3 className="info-h3">Built with</h3>
          <ul className="facts">
            <li>
              <b>Version:</b>{' '}
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {typeof __BUILD_LABEL__ === 'string' ? __BUILD_LABEL__ : 'dev'}
              </span>{' '}
              — if the deployed site differs, a refresh prompt appears.
            </li>
            <li>CesiumJS (3D globe) · Three.js (3D battle scenes)</li>
            <li>React · TypeScript · Vite</li>
            <li>
              Built by the Captain with Claude — Fable&nbsp;5 and Opus&nbsp;4.8 at the helm in
              turns, July 2026. Zero running cost, one raised eyebrow at a time.
            </li>
          </ul>

          <h3 className="info-h3">A note on accuracy</h3>
          <p className="info-summary">
            Geography comes from real open datasets — we don't invent coastlines or borders.
            Automated historical entries come from open sources such as Wikidata and Pleiades and
            may occasionally contain errors. The
            battle and site write-ups were authored for teaching and simplified for clarity; always
            follow the links for deeper, sourced detail. Fringe or contested ideas (such as Graham
            Hancock's "lost Ice Age civilization") are shown only in clearly-labelled
            "alternative hypothesis" boxes alongside the mainstream scholarly consensus — never as
            established fact.
          </p>

          <h3 className="info-h3">Copyright &amp; licence</h3>
          <p className="info-summary">
            <b>© 2026 Spencer Austin.</b> The software behind Chronos Earth — the app, the
            harvesters, the model workshop — is open source under the{' '}
            <a
              href="https://www.apache.org/licenses/LICENSE-2.0"
              target="_blank"
              rel="noopener noreferrer"
            >
              Apache License 2.0
            </a>
            : free to use, change and share, including commercially, provided the licence and
            these credits travel with it. The source lives at{' '}
            <a
              href="https://github.com/BunHead/chronos-earth"
              target="_blank"
              rel="noopener noreferrer"
            >
              github.com/BunHead/chronos-earth
            </a>
            .
          </p>
          <p className="info-summary">
            The historical <b>data</b> listed above is a different matter, and keeps the licence
            its makers gave it — this project cannot and does not relicense it. In particular the
            historical borders dataset is <b>ODbL</b>, which is share-alike: improve that data and
            pass it on, and it must stay open on the same terms. Wikipedia text is CC BY-SA and is
            linked to rather than copied. The full breakdown is in the{' '}
            <a
              href="https://github.com/BunHead/chronos-earth/blob/main/NOTICE"
              target="_blank"
              rel="noopener noreferrer"
            >
              NOTICE file
            </a>
            .
          </p>
        </div>
      </div>
    </dialog>
  );
}
