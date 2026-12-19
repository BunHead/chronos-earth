/**
 * scanCredits.ts — the six third-party 3D models on the globe, all CC BY 4.0
 * (Monument Model Audit, finding 7.3: credited in each info panel, but not in
 * NOTICE or the About panel). One list, so About and the NOTICE test agree.
 * The info panel keeps its own per-site credit lines (InfoPanel.tsx).
 */
export interface ScanCredit {
  /** The model's title as its author published it. */
  title: string;
  author: string;
  href: string;
  /** What the globe uses it for, and what was done to it. */
  use: string;
}

export const SCAN_CREDITS: readonly ScanCredit[] = [
  { title: 'Gobekli Tepe', author: 'rmark', href: 'https://sketchfab.com/3d-models/gobekli-tepe-5a4d25c355ff48d59ab76c36812b9cf3', use: 'Göbekli Tepe; simplified, re-textured' },
  { title: 'Karahan Tepe', author: '333DDD-oficial', href: 'https://sketchfab.com/3d-models/karahan-tepe-116f3fe9b4834f3c928ab3d258b0ca61', use: 'Karahan Tepe; simplified' },
  { title: 'pumaPunku Bolivia', author: 'NeoTec', href: 'https://sketchfab.com/3d-models/pumapunku-bolivia-855ef2eb94f94587aa4177502ae2949f', use: 'Pumapunku; simplified' },
  { title: 'Nazca Lines BIRD | PERU', author: 'juanbrualla', href: 'https://sketchfab.com/3d-models/nazca-lines-bird-peru-c86e38a7d45a461ab0aca7cac10623dc', use: 'the Nazca Hummingbird; cropped, re-textured, simplified' },
  { title: 'Pyramid of Menkaure', author: 'PolarNick239', href: 'https://sketchfab.com/3d-models/pyramid-of-menkaure-giza-pyramid-complex-egypt-b03835b1723c4395a50d0a8c54861c6b', use: 'the Pyramid of Menkaure as it stands today; cropped, simplified' },
  { title: 'The Great Sphinx of Giza - Egypt', author: 'Chenzoss', href: 'https://sketchfab.com/3d-models/f169dbe7974648babe327179091e0ee3', use: 'the Great Sphinx; a 3D model, its provenance (scan or artist model) not confirmed' },
];
