import { readFileSync } from 'node:fs';
import { ConstantProperty, Entity, HeightReference } from 'cesium';
import { describe, expect, it } from 'vitest';
import { shareModel } from './shareModel';

// El Jem showed only flat satellite under its pin (Dec 2026): the drawn entity
// held a COPY of the model graphics, taken while the model was hidden.
describe('shareModel', () => {
  const placed = () => new Entity({ id: 'pin', model: { uri: './models/amphitheatre-great.glb', show: false } });

  it('a model shown again on the placement is shown on the globe', () => {
    const placement = placed();
    const drawn = new Entity({ id: 'pin:0' });
    shareModel(drawn, placement);
    placement.model!.show = new ConstantProperty(true);
    placement.model!.heightReference = new ConstantProperty(HeightReference.NONE);
    expect(drawn.model!.show!.getValue()).toBe(true);
    expect(drawn.model!.heightReference!.getValue()).toBe(HeightReference.NONE);
  });

  it('is needed because Cesium copies a model passed to the constructor', () => {
    const placement = placed();
    const drawn = new Entity({ id: 'pin:0', model: placement.model });
    placement.model!.show = new ConstantProperty(true);
    expect(drawn.model!.show!.getValue()).toBe(false);
  });

  it('the globe draws its models through it', () => {
    const src = readFileSync('src/lib/globeModels.ts', 'utf8');
    expect(src).toContain('shareModel(next, entity)');
    expect(src).not.toMatch(/model: entity\.model\b/);
  });
});
