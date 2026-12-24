/**
 * What the Sydney Opera House model shows and how sure it is, in words, for
 * the info panel (WCAG 2.2, 1.1.1), with the credit its plan needs.
 * Measurements: operaHouseDims.ts.
 */
import type { PeverilNote } from './peverilNote';

const NOTE: PeverilNote = {
  text:
    '3D Sydney Opera House: a representation, not a survey. White tiled, ribbed shells stand in three groups on a ' +
    'pink granite podium: the Concert Hall (west), the Joan Sutherland Theatre (east) and the small Bennelong ' +
    'Restaurant (south-west). Every main shell is cut from one 75.2 m sphere, as Utzon’s were, and the tallest ' +
    'rises 67 m above the sea. Dark glass walls are set back under the shells; the largest look north over the ' +
    'harbour. The Monumental Steps climb from the forecourt on the south side. The other shells’ heights, the ' +
    'podium’s levels and the slope of the glass are judged. Figures: Wikipedia.',
  credits: [{ text: 'Plan © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' }],
};

export function operaHouseNote(monument: { model: string } | null | undefined): PeverilNote | null {
  return monument?.model === 'opera-house-site' ? NOTE : null;
}
