# Enlarged timeline redesign options

[Open the offline mock-up](./timeline-mockups.html). The comparison uses the same sample dates and events in all three layouts. Choose a light or dark skin, switch on Lite to hide photos, or turn on larger text. The range and year controls use native sliders. The grip is a button with an expanded state. With reduced motion, playback becomes a manual next-year control.

## Current enlarged timeline

| Capture | What to improve |
| --- | --- |
| [Default](./timeline/current-default.png) | The photo mural competes with the small date and zoom controls. Tight event spacing makes related and unrelated records look too similar. |
| [Tall, with lanes](./timeline/current-lanes.png) | Regional labels help scanning, but the placement of pictures and span ribbons can draw the eye away from their lane headings. The texture adds visual noise behind thin type. |
| [Busy modern window](./timeline/current-modern.png) | Overlapping circles and battle pins make nearby events harder to distinguish. A stronger selected-date marker would clarify where to resume reading. |

## Options

| Option | Proposed implementation | Risk and size |
| --- | --- | --- |
| [A · Refined mural](./timeline/option-a.png) | Keep the existing mural positioning in `Timeline.tsx`, add clearer lane headings and selected-event labels, and style the date, large circles and background in `styles.css`. | Smallest layout change. Dense windows would still need collision checks at keyboard zoom and larger text. Reuse the existing conditional photo loading and omit the plaster texture in Lite. |
| [B · Ribbon with lanes](./timeline/option-b.png) | Keep the minimap and current time-range state. Render the detail view as labelled rows with aligned ticks and explicit current-date and range controls. Use flatter CSS tokens and cap thumbnail counts. | Requires reworking detail layout and focus retention during zoom. Test narrow, dense windows first. The flat background and lower image count keep the first-load budget flat. |
| [C · Cinematic](./timeline/option-c.png) | Keep lane semantics and build a darker, image-led treatment through tokens and CSS gradients. Preserve the same date controls and names. | Highest visual complexity. Check contrast across every skin and keep the Lite path texture-free. Use local CSS and already-loaded imagery to avoid adding first-load assets. |

### Recommendation

Use B as the starting point. Its dated marker, labels and range controls are legible at a glance, and its layout depends least on photos loading. Test it with a dense modern window and larger text before settling lane heights. A is the lower-risk choice if preserving the mural is more important.

The PNGs are design-review files. This PR adds no production imports, styles or runtime assets. Implementation waits for Spencer to choose an option.

## Image credits

The mock-up reuses public-domain paintings already included in the app's portrait collection. The local files are listed in the [portrait manifest](../../public/data/portraits/manifest.json).

- Horatio Nelson, painted by Lemuel Francis Abbott. [Collection record](https://commons.wikimedia.org/wiki/File:HoratioNelson1.jpg)
- Arthur Wellesley, painted by Thomas Lawrence. [Collection record](https://en.wikipedia.org/wiki/Arthur_Wellesley,_1st_Duke_of_Wellington)
- Napoleon in his study, painted by Jacques-Louis David. [Collection record](https://www.nga.gov/artworks/46114-emperor-napoleon-his-study-tuileries)
