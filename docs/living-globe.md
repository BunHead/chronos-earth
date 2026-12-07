# Living Globe phase 1

## Geological imagery

The playhead still updates immediately. The globe follows the existing throttled time value. On full graphics, adjacent relief maps ease across the middle 60% of each interval. Lite uses the middle 40% and keeps the same two target maps. The endpoints give coastlines time to read clearly. From 3 to 4 million years ago, the first deep-time map (5 Ma) blends over modern imagery in either direction. Reduce Motion uses crisp changes at the midpoint of each geological interval and at the existing 4 Ma boundary.

While a requested map loads, the globe can show a cached epoch or the modern basemap. The bundled offline basemap stays underneath the relief. A newly loaded pair on full graphics can fade in from its loading fallback over 180 ms. A new interval cancels that fade if its target leaves the active pair. The existing adaptive layer budget counts resident maps and active decodes. Lite holds up to three maps including decodes. Only the current pair is requested, requests remain throttled, and stale decodes are discarded. On-demand rendering resumes after the animation and tile loading settle.

## Atmosphere and camera

Full graphics reuse Cesium's sky atmosphere and globe lighting for a blue rim and soft shading. Terrain with vertex normals has a 78% light floor and ellipsoid terrain uses a wider distance fade. The Sky dial still uses Cesium's original solar shading. Lite keeps its existing appearance, atmosphere switches, and lighting behavior.

Event selection opens the panel and seeks immediately, then starts a Cesium flight to the existing 600 km destination. Angular distance sets the duration from 0.8 to 2.5 seconds. The camera eases out of departure and settles at the destination. Lite uses a shorter 0.5–1 second flight with a lower arc, and Reduce Motion jumps directly. A new event redirects the flight. Dragging or locking the camera cancels it. Timeline playback and scrubbing do not initiate flights.

Add `livingGlobe=0` to the URL to restore the original 4 Ma switch, linear middle-40% blend, lighting, and two-second event flights for comparison or rollback. The option is per URL and retains the current Reduce Motion behavior for flights.

## Regression checks

- Play through the geological maps at several playback speeds. Use the existing timeline scrubber to traverse the same range in reverse because playback runs toward the present. Cross 3–5 Ma in both directions, then jump rapidly between distant epochs and the present. Check that imagery stays visible, the playhead responds and the camera stays put.
- Select two distant events in quick succession. Confirm the panel opens immediately, the second destination takes over, and dragging during a flight gives back control. Repeat with nearby events, `?perf=low`, and Reduce Motion.
- Check that an event still arrives at its existing zoom level. Smoke-test marker selection, monument approaches, the Sky dial, compare mode and shared-camera restores.
- Compare the same routes with and without `livingGlobe=0`. Record playback frame rate, idle frame count and CPU, cache residency and memory separately. The target is 30–60 FPS on ordinary laptops. Software-rendered headless Chromium can exercise behavior and cache bounds, but hardware measurements are needed to assess that target.
