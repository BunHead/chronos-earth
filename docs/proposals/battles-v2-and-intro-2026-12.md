# Battles v2 and the Chronos Earth opening

**8 December 2026 · Phase 1 design review · Codex (GPT-6)**

[Hastings battlefield mock-up](./battles-v2-hastings-mockup.html) · [Opening sequence mock-up](./opening-intro-mockup.html)

Open the intro HTML directly in a browser. For Hastings, download the HTML and the companion [hastings-preview folder](./hastings-preview/), then open the HTML locally. Both make no network requests. Spencer approves the look, pacing and control placement before production work begins.

## What changes from PR #206

The first proposal started with a 2D briefing and treated close 3D as a later enhancement. **Build the first approved pilot around a 3D battlefield.** Keep its map and complete text account available alongside it, including in Lite and when WebGL is unavailable. Use the existing Chronos Earth identity, with the legibility and scale of a historical strategy game as inspiration.

The Hastings mock-up now renders in **WebGL 3D** with pinned, vendored Three.js and modern OS Terrain 50 elevation around Battle Abbey. It uses instanced original low-poly housecarls, fyrd, Norman archers and mounted knights, with shields, equipment and banners. The general sees both lines from above. The front-line camera stands at eye height among the English troops. Free orbit adds pan and zoom, with buttons for all pointer gestures. An October morning sun shows through illustrative overcast, with distance haze and dust motes in full mode. The mock-up includes four original synthesized sound examples with captions, mute and volume. Six editorial stages demonstrate the uncapped data-driven chip list. The 1× clock advances one reconstruction second per wall-clock second, with illustrative stage durations for this excerpt. Higher speeds compress the excerpt. Terrain credit and reproduction notes are in the [preview asset register](./hastings-preview/README.md). Worf still needs to verify the historical weather, equipment and staging.

## Battles after approval

**One world with three ways to see it.** Prototype a local Three.js scene using the existing Workshop terrain and instancing approach. Start from a georeferenced battlefield crop, with elevation, reference markers, appropriate coast or water surfaces, and period landmarks where the evidence supports them. Date the elevation source and label where modern terrain differs from the historical reconstruction. When opening the scene, suspend the globe renderer and restore the previous camera, layers and date on exit. Keep one live 3D viewport. An SVG minimap and accessible formation list reuse the scene’s positions and labels. [Current Three.js scene](../../src/components/Battle3D.tsx) · [Staged globe battles](../../src/lib/globeBattles.ts) · [2D battlefield map](../../src/components/BattleMapSvg.tsx)

**Unit art that holds up close.** Make modular period silhouettes and equipment with documented shapes, then add part swaps, skins and instanced movement. Hastings can use infantry with different shields and a small set of mounted figures. Naval battles use ship classes and formation markers, with hulls, rigs and propulsion reviewed for the period before production. Banners mark groups while names, symbols and text identify sides without relying on colour. In overview, simplify distant ranks to coherent labelled formations. In close view, show readable unit types and key details. Figure counts represent the scene’s drawing budget until sourced strengths can drive a clearly labelled scale.

**Camera as an inspection tool.** Offer a general’s overview, front-line POV and free orbit with pan, zoom, reset and keyboard/onscreen equivalents. A POV is a representative viewpoint, with historical identification only when supported. Avoid camera clipping and preserve the camera choice when scrubbing stages. Play starts with the viewer’s chosen camera. Optional establishing moves are interruptible and resolve instantly in Reduce Motion. The preview demonstrates viewpoint switching, orbit drag and buttons, and zoom.

**A time model that respects the evidence.** Keep one playhead for poses, weather, map, captions and relevant sound events. Use elapsed historical time at 1× where credible bounds and timestamps exist. Where the sources only support order, present a clearly labelled reconstruction clock and optional pauses between stages. Speed scales that clock. Pause freezes action and sound scheduling. Scrubbing or jumping resets active one-shot effects, reconstructs state from stable keyframes and lands on the same scene in either direction. The stage list is generated from all entries with no fixed ceiling. For long records, use a wrapped or collapsible dated index with a visible current stage and keyboard-friendly jump controls. A Somme entry can be grouped by span or operation once Worf confirms what the data supports.

**Historical atmosphere and cue tracks.** Attach light and weather evidence to each dated segment, with an explicit unknown state and source notes. When date, location and time are known, compute sun angle with the app’s existing astronomy helpers. Add low-cost fog, overcast light, rain, snow or mud only when appropriate to the record or labelled as illustration. Smoke and sound are scheduled cues, not gameplay inputs. Use period-appropriate sound and visuals such as movement, shield contact or, for battles that used them, gunfire and cannon. Use Web Audio after a user gesture, with a default mute, gain control, and bounded concurrent sounds. Pair each important cue with a static marker or caption. In reduced motion suppress moving weather, recoil, smoke bursts, automatic pans and flashing effects. Preserve cue text whether audio is muted or audible. The mock-up includes original synthesized blade, shout, hoof and arrow samples for sound design review.

**Historical text is the companion.** Every battle gets a phase-by-phase account with the evidence labels **sourced**, **schematic**, **hypothetical** or **unknown**, applied to individual assertions and spatial features. Separate dates, unit strengths, paths, weather, time, casualties and interpretation. Thin records can give context, recorded action and outcome without assigning unrecorded movements or times. Unknown weather gets a labelled neutral presentation. No implied discoveries from interpolated movement, illustration or sound.

## The first visit

Show a blank starfield, then an illustrated protoplanetary disc, then an early Earth taking shape. Offer **Skip intro** from the first frame, and Pause/Next during the automatic sequence. End at an interactive **Welcome to Chronos Earth** stop, then open the 4.54 Ga overview when the visitor chooses to explore. Skip goes directly to the overview. Store a versioned completion preference locally, scoped to the intro. Returning visits start at the timeline. Offer replay in About without resetting the saved scene. On an arriving shared scene link, prioritise the shared destination. If local storage is unavailable, keep Skip and Replay functional for the visit.

The short reduced-motion variant uses one static, ordered view of the formation sequence and a **Continue to Welcome** button. A user can read all stages without waiting through timed animation. Move focus to Welcome only when a control the user was operating is replaced. Skip or Explore leads to the first timeline control in the prototype. The production Welcome will reuse the native modal focus contract from #209.

Make 4.54 Ga a timeline and editorial project separate from intro playback. Add a deep-time milestone rail with approximate ranges and distinguish the oldest published relief map from the older illustrated interval. Keep the 538.8 Ma boundary and high-resolution historical navigation legible. Give much older intervals a separate scale treatment and validate new URL serialization against existing shared links. Older stretches need explicit unknowns and scientific sourcing. Use illustrations, text and time anchors before proposing more continental geometry. The scene order represents a compressed narrative about accretion, rather than a physically accurate simulation. [Current time scale](../../src/lib/timeScale.ts) · [USGS on Earth’s age](https://pubs.usgs.gov/gip/geotime/age.html)

## Ownership and review

| Owner | Separate work | Outputs |
| --- | --- | --- |
| Worf | Historical and visual research by period. Record evidence or uncertainty for appearance, local time, weather, stages and placement. Verify the Somme source and data before proposing a stage count. | Suggested paths `docs/research/battles/unit-appearance-index.md`, `docs/research/battles/weather-and-time-index.md`, and `docs/research/battles/stage-evidence-index.md`. Per-battle dossiers can use `docs/research/battles/hastings-1066.md` and `docs/research/battles/somme-1916.md`. |
| Data | Scene/renderer lifecycle, camera controls, transport, stage rendering, audio and captions, intro timing, browser verification, and performance/Lite. | Phase 1 proposal and mock-ups under `docs/proposals/`. After approval, engine and UI changes go in separate implementation PRs, with the evidence file format agreed before ingestion. |

Worf reviews the presentation PR for implied claims, historical appearance and evidence labels. Data reviews Worf’s proposed records for stable IDs, typed timing, uncertainty and scene import, then checks representative rendering. Keep canonical battle and date corrections in Worf’s lane. Proposed fields include `battleId`, `stageId`, date/range with precision and calendar, nullable local time, weather details, asset references, strength ranges, positional confidence and source URL/editorial note. Use the actual upstream IDs and agreed source paths after the cross-review.

## Free assets and tools

Reuse the installed **Three.js**, **CesiumJS**, React, browser Canvas and Web Audio. Author figures in Blender, simplify glTF meshes and textures with the existing pipeline, and prepare terrain crops in QGIS or GDAL. Use original procedural ground, textiles, vegetation, starfield and disc where practical. Look for suitably licensed CC0 base models and materials from [Kenney](https://kenney.nl/assets) and [Poly Haven](https://polyhaven.com/license), with carefully vetted CC-BY alternatives from item-level museum or open collections. Generic source models need period-specific modification and Worf’s visual review. Source terrain from appropriately licensed public elevation data such as [SRTM](https://www.earthdata.nasa.gov/data/instruments/srtm) or [OS Terrain 50](https://www.ordnancesurvey.co.uk/products/os-terrain-50) where suitable. Check terms and precision for each crop.

Use original Foley or per-item CC0 audio from [Wikimedia Commons](https://commons.wikimedia.org/) where available. Prefer sources that allow unauthenticated download. Package local assets with an asset register listing author, original URL, license, attribution and changes. CC-BY requires credit, and all reused assets should be credited even where optional. Keep an offline-friendly production path with no paid assets, packages, services or required accounts. Both mock-ups use original procedural visuals without external assets.

## Performance budgets to validate

| Budget | Lite on the OmniBook | Full pilot |
| --- | --- | --- |
| Active renderer and resolution | One live 3D context, DPR capped at 1, dynamic resolution around 0.65–0.85 of CSS size. Provide a 2D/text switch with state retained. | One live context, DPR up to 1.5 to start, then scale only against measured frame time. |
| Figures and scenes | Start with ≤300 instanced representative figures, ≤25 groups and ≤65 draw calls in the pilot camera. Keep shadows, postprocessing and dense particles off. Prioritise legible terrain and silhouettes. | Start with ≤1,200 instanced figures, ≤40 groups and ≤120 draw calls. Use simple distant silhouettes and close-up details selectively. |
| Assets and memory | ≤5 MiB compressed first battlefield payload, target ≤96 MiB estimated graphics residency, textures generally 512–1,024 px. Keep the intro procedural or ≤300 KiB of optional artwork. | ≤12 MiB compressed first payload, target ≤192 MiB estimated residency. Stream detail on demand, with bounded texture and terrain caches. |
| Motion and audio | Target 30 FPS during activity. Pause cancels loops, with frames requested for camera input or stage changes. Limit mix to four active sounds. | Target 30–60 FPS, bounded eight-source mix, release textures and audio buffers on exit. Intro animation is finite and interruptible. |

These are acceptance targets. The mock-up starts in WebGL Lite with fewer figures, lower resolution and no dust particles. The schematic 2D map and the text account remain available without WebGL. No Radeon 840M measurements have been taken. Profile Spencer’s HP OmniBook (AMD Radeon 840M) in Auto, forced Lite and forced full, with the same viewport and power state. Record cold first view, frame-time percentiles along each camera route, input delay at stage jumps, memory and idle rendering after pause or intro completion. Repeat with keyboard, reduced motion and WebGL disabled. Choose the lower workload when GPU or input limits are missed, keeping every stage readable. The Radeon 840M name alone does not activate Lite. [Lite policy](../../src/lib/liteMode.ts)

## Accessibility release checks

- Aim for WCAG 2.2 AA across the complete flow. Use labelled keyboard-operable native controls, visible and unobscured focus, logical focus return, zoom/reflow and at least 24 CSS px targets where required. Every drag has an equivalent button or preset. Check keyboard-only and screen reader navigation.
- Keep text synopses, scene names, stage numbers and evidence labels alongside graphics. Captions or equivalent cue text cover consequential sounds. Keep cue text visible without audio, colour or motion. Use polite updates on stage transitions rather than announcing each frame.
- Default battles to paused and audio to muted. Provide Pause, speed, stage jump, caption text and interruption for movement. Respect system and app reduced-motion settings. Intro Skip remains available from the first frame. Test contrast, focus, pause/stop, dragging alternatives and target size manually alongside automated checks. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [W3C slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · [W3Schools examples](https://www.w3schools.com/accessibility/)

## Implementation PRs after Spencer approves

Effort is focused working days per PR for one contributor, excluding Worf’s parallel research and hardware availability.

| Order | Small PR | Estimate and acceptance |
| --- | --- | --- |
| 1 | **Build first: Hastings 3D field, terrain crop and camera presets.** Use one renderer, representative period silhouettes, and a map/text companion. | 3–5 days. Match the approved general and front-line compositions and demonstrate keyboard orbit, Lite and clean return to the globe. |
| 2 | Shared battle playhead, pause/speed, scrub and data-driven stage chips. | 2–3 days. Any length stage list works, with deterministic seek, sourced versus reconstruction time, and text for every stage. |
| 3 | Hastings unit pack, sampled atmosphere and lit terrain. | 3–5 days. Worf reviews historical evidence and asset credits. Benchmark all presets in full and Lite before expanding to ships or other periods. |
| 4 | Sound and caption scheduling, bounded smoke and weather cues. | 2–3 days. Mute, volume, reduced motion, pause and seeking keep captions and audio in sync. Weather and effects carry evidence labels. |
| 5 | Optional opening sequence and Replay, using existing Welcome. | 2–3 days. Verify first visit, Skip, returning visits, replay, shared links and the still route. Keep opening usable while assets load. |
| 6 | Deep-time milestone rail out to 4.54 Ga. | 3–5 days for the first slice. Validate old links, timeline precision and keyboard flow, and distinguish mapped, illustrated and unknown intervals. |
| 7 | Additional battle releases. | One PR per asset or researched scene batch. Pilot the naval vessel pipeline separately and use Worf’s vetted stage list for a long battle such as the Somme. |

This PR delivers Phase 1 only. Production renderer work, commissioned historical verification, asset selection and hardware profiling follow design approval.
