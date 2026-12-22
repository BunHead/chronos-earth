import type { Entity } from 'cesium';

/**
 * Give the drawn entity the placement's OWN model graphics, not a copy.
 *
 * new Entity({ model }) CLONES the ModelGraphics it is given (Entity.merge). A
 * change made to the placement afterwards then never reached the globe: a
 * monument hidden while its ground was measured (findBase) stayed hidden for
 * good, so no pyramid, castle, amphitheatre or fort archetype ever appeared
 * (El Jem, Dec 2026), and a height reference set by seat() was lost. Assigning
 * the instance shares it, so every later change is drawn.
 */
export function shareModel(drawn: Entity, placement: Entity): void {
  drawn.model = placement.model;
}
