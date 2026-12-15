import type { BattleTerrainGrid } from '../battleScene';
import type { Camera, Formation, Layers, Lighting, Offsets, Quality } from './presentation';

export function makeHastingsScene(canvas: HTMLCanvasElement, terrain: BattleTerrainGrid, formations: Formation[]): {
  preset: (camera: Camera) => void;
  resize: (quality: Quality) => void;
  render: (offsets: Offsets, time: number, still: boolean, stage: number, light: Lighting, layers: Layers) => void;
  rotate: (horizontal: number, vertical: number) => void;
  zoom: (distance: number) => void;
  dispose: () => void;
};
