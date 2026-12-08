# Chronos Earth battle presentation proposal

**8 December 2026 · Design for Spencer’s approval · Reviewed main at `a880559b` · Codex (GPT-6)**

**Build first:** a Hastings battle briefing in the existing public 2D battle view. Give it readable formation blocks, four selectable phases with full text, and a source card that explains what the map can support. Ship that as one pilot before adding camera sweeps, a second viewport or more figures.

[Open the static Hastings mock-up](./battles-hastings-mockup.html). Download the HTML and open it in a browser to review the rendered layout. It uses local HTML and CSS and depicts phase 2 without animation. Page layout and historical presentation are for design review. Headless Chromium checks at 1,280, 390 and 320 CSS px confirmed no horizontal overflow, keyboard access to the evidence disclosure and its links, and no network requests during rendering. Direct verification of the linked third-party references was blocked by the audit environment. The historical wording remains subject to Worf’s source review.

## What exists today

| Surface | Current behaviour at the reviewed revision | Opportunity |
| --- | --- | --- |
| Public 2D map | `BattleMapSvg` draws terrain, units and arrows for the selected phase. It can follow globe heading, show as an inset or pop out. The HUD provides step buttons, narration and optional timed playback. | Make map interpretation self-contained: orient the field, name each formation, show the phase sequence, and distinguish evidence from illustration in the same view. |
| Public staged battlefield | `visitBattle` selects a curated view or synthesises one, flies to the site and stages it in Cesium. `globeBattles` ground-clamps billboards and animates phase movement; the public dressing includes arrows and effects. | Start overhead so ridge, facing and spacing are clear. Use fewer, stronger visual cues. Keep the phase deck and source cards available while the viewer changes angle. |
| Separate staged 3D scene | `Battle3D` already provides Three.js instancing, authored-feature heightfields, orbit controls, banners and effects. Its current entry point is Workshop. It lowers pixel ratio and disables shadows in Lite, and still schedules animation frames continuously while mounted. | Prototype close inspection there. Bring only the parts that add explanatory value to the public experience after measuring. Default to one live renderer. |
| Synth fallbacks | Missing curated views get deterministic generic terrains, force categories and positions inspired by the battle record, its era and its outcome. Casualty text can influence visual scale or depletion. | Keep universal coverage with a plainly labelled schematic and structured text. Curated or synthesised status alone says nothing about the quality of individual historical claims. |
| Campaign overlays | Cesium draws fronts and shaded areas using the nearest dated keyframe from each campaign. The imagery cache retains built layers until controller disposal. | Show the exact snapshot date, explain gaps, and link to a battle briefing. Keep campaign scale and tactical scale distinct. Add cache limits before expanding the animated campaign catalogue. |

The committed files contain 190 named battle records, 77 authored battle-view entries and 10 campaigns. Those counts describe the dedicated files. Imported battle records and generated fallbacks expand what visitors can open. [Battle records](../../public/data/battles.json) · [Battle views](../../public/data/battle-views.json) · [Campaign data](../../public/data/campaigns.json) · [Map SVG](../../src/components/BattleMapSvg.tsx) · [HUD](../../src/components/BattleHud.tsx) · [Public globe staging](../../src/lib/globeBattles.ts) · [Workshop](../../src/workshop.ts) · [Three.js scene](../../src/components/Battle3D.tsx) · [Synth](../../src/lib/synthBattle.ts) · [Campaign controller](../../src/components/campaign.ts)

## The experience

The useful Total War references are battlefield readability, the sense of formations moving over ground, and the shift from an overview to a close view. Use Chronos Earth’s own visual identity, artwork, layouts and wording. The visitor is following a historical reconstruction. Keep the story authored and inspectable, with no need for a combat simulator, opponent AI, tactical input or copied game assets.

- **Battle briefing.** Lead with a named battlefield, participants, date, outcome and evidence summary. Show an oblique terrain overview with a north arrow and scale when the source supports them. In schematic views, show relative orientation and label the lack of a measured scale. Map patterns, emblems and labels make the sides recognisable. Use compact blocks and a pennant per formation at overview scale, then low-poly figures only when close enough to benefit.
- **Phase deck.** Make numbered, named phases the main navigation. A scrubber follows the same phase state as Previous, Next, Play and Pause. Crossing a step updates the text, terrain labels, formation positions and visible movement paths together. Between-phase movement illustrates the transition. It carries no clock time, path precision or casualty claim unless the source supports it. Scrubbing backwards restores the earlier snapshot deterministically. Start paused.
- **Inspection.** Selecting a formation reveals the side, role, commander if attested, sourced strength or range, date/phase, location precision and reference. Use the same controls in a text list. Keep cards useful with a simple terrain profile and a selection outline if 3D is unavailable. Where casualty estimates exist, use a sourced note for their scope. Representative figures and block sizes should not imply counts without evidence.
- **Terrain and camera.** Start with height contours or a terrain inset on 2D. In 3D, ground the formations on a cropped terrain mesh and reserve local landmarks for sources that can support them. Modern survey data can show the broad shape of a ridge when clearly dated and qualified. Give visitors an overhead view, side profiles and reset. Offer an opt-in establishing sweep and one shorter phase transition, with immediate cancellation and instant camera presets in Reduce Motion.
- **Minimap and campaigns.** Reuse the existing SVG battlefield map as the minimap with a simple camera footprint, north arrow and selection. Keep it as a diagram, with no second 3D viewport. A campaign card shows a dated snapshot and the status of the front or area, then opens a relevant battle. Returning to the campaign restores the previous date and view.

## Showcase · Hastings, 14 October 1066

Choose Hastings. The current app already has four authored phases and recognisable high ground. A ridge, two sides and a small number of formations provide a legible test of 2D, text and 3D parity. The result is documented, while exact positions, strengths, timing and interpretations are good tests of uncertainty design.

| Phase in the pilot | What the viewer sees and reads | Evidence boundary |
| --- | --- | --- |
| 1 · Deployment | An English line holds the ridge. The Norman approach begins below. Formation cards show the sides and troop types. | Broad topography and ordering are an interpretation. Individual blocks and spacing are schematic. |
| 2 · Attacks on the ridge | In the mock-up, the direction of the Norman attacks is labelled uphill. The English wall holds during this phase. In a future optional 3D view, a short flank-to-overhead camera move exposes the slope. | Movement paths and exact positions are schematic. No implied minute-by-minute chronology. |
| 3 · Retreat and pursuit | Text describes a retreat and pursuit, with a diagram of the change in lines. | Mark intent, sequence and timing as uncertain. Avoid showing repeated deliberate feints as established fact. |
| 4 · English defeat | Read the documented outcome and Harold’s death. End on a calm overview with the source drawer available. | The manner of Harold’s death is disputed. Omit a definitive arrow-to-eye scene. |

Keep the formation cards’ strengths **unknown** in the demo. The curated battle record currently contains approximate casualties by side. Casualties do not establish the original strengths of individual units. Before publishing numeric figures, attach a named modern source, quoted range where applicable, and what is being counted. English Heritage’s battlefield guide is a starting point for the site and narrative. The Bayeux Tapestry is a historical source with its own perspective, not a measured plan. These links are starting points for the editorial review, with individual phase claims subject to that review. [English Heritage](https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/) · [Bayeux Museum](https://www.bayeuxmuseum.com/en/the-bayeux-tapestry/) · [Current Hastings record](../../public/data/battles.json) · [Static showcase](./battles-hastings-mockup.html)

## Evidence and coordination with Worf

Attach provenance to individual claims and spatial features, so one reliable date does not confer authority on an entire diagram.

| Label | Meaning and display |
| --- | --- |
| **Sourced** | The cited source supports the particular statement, figure/range or position at the displayed precision. Show the reference, precision, and whether historians disagree. For mapped locations record the coordinate basis, uncertainty or area and source date. |
| **Schematic** | A simplified placement, route, elevation model or grouping for explanation. Show an approximate area or relative direction and say so beside the feature. |
| **Hypothetical** | An explicitly interpretive possibility, separate from the default evidential account, with its assumptions and alternative readings. Use this only when the editorial treatment can explain why it is included. |
| **Unknown** | Leave strength, position or timing unfilled. Display that status. Use equal-size representative blocks when relative strengths are unsupported. |

Every battle gets a text phase-by-phase summary. For thin records, use what is actually known under headings such as **Context**, **Recorded action** and **Outcome**, marking gaps as unknown. A generated schematic may illustrate that briefing, carrying a persistent schematic label on the map and a text explanation. It should never fill gaps in dates, strengths, routes or results with authoritative-looking placeholders. Clearly flag where today’s terrain or waterways differ from the period.

Worf’s sweep owns battle facts, dates and corrections in the canonical records. The presentation pilot can use a small overlay keyed by the existing battle and phase IDs for visual choices and evidence references. It can read canonical facts without editing the battle corpus. Agree the claim fields and review sources with Worf before wiring new sourced claims. When a fact changes upstream, verify dependent captions, phases and cards without copying the old fact into another data table. Use neutral unknowns until Worf has reviewed conflicts.

## Browser and Lite mode

**2D and text are the default baseline.** Reuse the existing SVG and phase state, animate at group level when requested, and keep a working path without WebGL. Lite uses formation blocks and text by default, with the same phases, map cues and citations as full graphics. No separate abbreviated history. Reduced motion shows the next static composition immediately.

**3D is a measured enhancement.** Prefer the existing Cesium viewer for public terrain and staged approaches. Prototype close-up figures in the existing Three.js Workshop, then compare it with Cesium on the showcase. If a standalone 3D mode earns a place, pause or unload the other live view. Load scene assets on demand, keep one shared mesh/material per repeated unit shape where practical, and stop rendering when idle. Start with tens of formation groups, a few hundred instanced silhouettes in full mode and a modest cropped heightfield as experimental ceilings. Use Lite blocks with static flags, no shadow map or post-processing, and no particle or weather requirement. Counts and caps are budgets to refine with a profile.

**OmniBook acceptance.** Radeon 840M alone does not trigger Auto Lite. Inspect the app’s recorded reason, then test Auto, forced Lite and forced full at the same viewport, browser, power state and graphics driver. Measure cold open, input-to-phase update, active frame times, GPU/JS memory where exposed, and idle after pause. Aim for 30 FPS or better during movement in the chosen tier and on-demand rendering at rest. Treat these as targets to verify on the actual laptop. A software-browser result supports behaviour checks only. Keep an explicit return to 2D without losing the selected phase. [Lite policy](../../src/lib/liteMode.ts) · [GPU budget](../../src/lib/gpuBudget.ts) · [Master audit](../audit/master-plan-2026-12.md)

Everything remains free to use. Prefer existing code, original simple artwork, and vetted public-domain, CC0 or freely licensed sources whose terms fit the distribution. Record attribution and adaptations, particularly for maps, survey data and historical imagery. Serve the pilot from the existing static site with no paid services, packages, accounts or hidden quota dependence. Use free local tooling such as Blender, QGIS and standard browser profilers if needed.

## Accessibility · WCAG 2.2 AA

- **The same account in text.** Keep the phase sequence and source notes in semantic HTML. Describe formations, landmarks, relative positions, movements and uncertainty. Any information in an animation, minimap, banner or terrain colour also appears in text or a static equivalent. Use clear names, different shapes or patterns, and sufficient contrast.
- **Operate by keyboard and touch.** Use native buttons and labelled phase controls, support arrow keys and Home/End on the scrubber where appropriate, and supply click/tap controls for actions otherwise requiring dragging. Show focus and keep it unobscured. Return focus to the opener when a view closes. Give the 3D mode named movement/orientation presets without requiring pointer gestures.
- **Motion is opt-in.** Default paused. Provide Pause/Stop during playback and a cancel control for camera motion. Honor both the system preference and Chronos Earth Reduce Motion. Avoid flicker and skip interpolation, camera sweeps and ambient looping in reduced mode. Announce phase changes succinctly without moving focus or announcing each rendered frame.
- **Release checks.** Review keyboard-only and screen-reader flows, reduced motion, reflow at 320 CSS px, contrast, target sizing and the no-WebGL route. Relevant criteria include 1.1.1, 1.3.1, 1.4.1, 1.4.3, 1.4.10, 1.4.11, 2.1.1, 2.2.2, 2.4.3, 2.4.7, 2.4.11, 2.5.7, 2.5.8 and 4.1.3. Use free automated checks as well as manual review. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [W3C slider example](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · [W3Schools accessibility examples](https://www.w3schools.com/accessibility/)

## Small implementation PRs after approval

Estimates are focused working days for one contributor, excluding historical review and laptop test availability. Review each visual milestone with Spencer.

| Order | Deliverable | Rough effort | Acceptance |
| --- | --- | --- | --- |
| **1 · Build first** | **Hastings 2D briefing pilot.** Reuse the current HUD/SVG and add named formation blocks, selectable phases, evidence labels and text/cards. | 2–3 days | One public battle works with keyboard, touch, Reduce Motion and no WebGL. Spencer can compare it directly with this mock-up. Worf reviews narrative and provenance. |
| 2 | Text phase fallback for thin records and a shared phase-state test. | 1–2 days | Curated and generated battles both have complete text routes. Failed or unknown claims stay legible and absent geometry leaves the view usable. |
| 3 | Optional staged 3D Hastings overview, one cropped terrain view and camera presets. | 3–5 days | One active renderer, bounded resources, instant reduced-motion views and the same phase/card state. Compare on the reference laptop before release. |
| 4 | Optional move interpolation and one establishing camera sweep behind an explicit control. | 2–3 days | Pause, backward seeking, motion preferences and interruption work. Every manoeuvre is legible without animation. |
| 5 | SVG minimap with a selected formation and camera footprint. | 1–2 days | Reuses battle coordinates, has a labelled equivalent, adds no live rendering context and hides cleanly on narrow layouts. |
| 6 | Campaign snapshot details and battle links, with bounded imagery caching. | 2–3 days | Dated fronts and areas read as snapshots, selection returns to the previous view, and repeated travel stays within the cache budget. |

Stop after PR 1 for design feedback. Treat 3D polish, minimap and campaign improvements as separate decisions after the pilot proves the value of legible formations, phase navigation and visible evidence.
