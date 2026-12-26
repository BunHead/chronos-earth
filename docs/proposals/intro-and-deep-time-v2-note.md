# Opening sequence and deep-time timeline v2

[Open the v2 mock-up](./opening-intro-mockup-v2.html) from a local checkout. Add `?visit=first` or `?visit=returning` to preview either route directly. `&lite=1` forces the lower-resolution renderer. The page uses the repository’s bundled Three.js, procedural solar scene and Cambrian relief image.

## What changes from the approved proposal

- The first visit begins with the opening across the viewport. Skip and Pause are available immediately, and the scene captions stay readable. The reduced-motion and WebGL-unavailable routes show the same sequence as a still storyboard.
- Both entry routes land at 538.8 Ma, the existing Cambrian start. The timeline has a marked scale break there. Its 4.54 Ga–538.8 Ma section gets 70% of the scrubber in this preview, with Hadean, Archean and Proterozoic bands. The oldest endpoint is Earth’s approximate formation age. The formal Hadean starts earlier, at 4,567.3 Ma. The mapped section uses a logarithmic scale.
- Scrubbing through the illustrative Hadean formation range changes the scene with the slider and hides the surrounding chrome. The thinner timeline remains operable. Pointer movement and keyboard input reveal the controls. The visible Show controls button can keep them open. Earlier dates carry “Illustration, no reliable map.” The mapped preview uses the existing 540 Ma PALEOMAP relief as its Cambrian reference.

## Decisions for review

- **Landing time:** Use the existing 538.8 Ma start on both routes. The v1 concept landed at a 4.54 Ga overview.
- **Welcome:** Show it after the opening or Skip on a first visit. Returning visitors start directly at the timeline.
- **Replay:** Replay from the timeline, then show Welcome and return to 538.8 Ma. Completion stays remembered.
- **Scale and formation range:** The older 70% allocation and the illustrative 4.54–4.031 Ga scrub window are review choices. The displays compress the sequence and do not date individual visible events.

A build would touch `src/lib/timeScale.ts`, `src/lib/sceneState.ts`, `src/components/Timeline.tsx` and `src/App.tsx`. A lazy `FormationScene` component would reuse the solar-scene renderer so the existing first-load bundle stays flat.

**What Worf supplies.** Worf’s item 5 supplied the [deep-time milestones dossier](../research/deep-time-milestones.md). The preview adapts its narration and uses its 4,031 Ma Hadean–Archean boundary. The full production narration remains subject to review.

Production jobs 7 and 9 wait for Spencer’s approval, relayed by Number One.
