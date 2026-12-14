import { useEffect, useRef } from 'react';
import type { BattleTerrainGrid } from '../lib/battleScene';
import { type Camera, type Formation, type Layers, type Lighting, type Offsets, type Quality, offsetsAt } from '../lib/hastings/presentation';
import { makeHastingsScene } from '../lib/hastings/scene';

type View = ReturnType<typeof makeHastingsScene>;
export type CameraMove = { yaw: number; pitch: number; zoom: number };
interface Props {
  terrain: BattleTerrainGrid;
  formations: Formation[];
  poses: Offsets[];
  camera: Camera;
  quality: Quality;
  playing: boolean;
  stage: number;
  lighting: Lighting;
  layers: Layers;
  move: CameraMove | null;
  onFailure: () => void;
}

export default function HastingsField({ terrain, formations, poses, camera, quality, playing, stage, lighting, layers, move, onFailure }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<View | null>(null);
  const redraw = useRef<(() => void) | null>(null);
  const timing = useRef({ stage, time: 0, progress: 1 });

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let view: View;
    try { view = makeHastingsScene(node, terrain, formations); }
    catch { onFailure(); return; }
    field.current = view;
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    node.addEventListener('webglcontextlost', lost);
    return () => {
      node.removeEventListener('webglcontextlost', lost);
      field.current = null;
      view.dispose();
    };
  }, [terrain, formations, onFailure]);

  useEffect(() => { field.current?.preset(camera); }, [camera]);

  useEffect(() => {
    if (!move) return;
    field.current?.rotate(move.yaw, move.pitch);
    field.current?.zoom(move.zoom);
    redraw.current?.();
  }, [move]);

  useEffect(() => {
    const view = field.current;
    const node = canvas.current;
    if (!view || !node) return;
    let frame = 0;
    let lastDraw = -Infinity;
    if (timing.current.stage !== stage) timing.current = { stage, time: 0, progress: 1 };
    const start = performance.now() - timing.current.time * 1000;
    const draw = (now: number) => {
      if (playing) {
        timing.current.time = (now - start) / 1000;
        timing.current.progress = timing.current.time % 5 / 5;
      }
      const { time, progress } = timing.current;
      try { view.render(offsetsAt(poses, stage, progress), time, !playing, stage, lighting, layers); }
      catch { onFailure(); }
    };
    const resize = () => {
      view.resize(quality);
      draw(performance.now());
    };
    const tick = (now: number) => {
      if (now - lastDraw >= 45) {
        draw(now);
        lastDraw = now;
      }
      frame = requestAnimationFrame(tick);
    };
    redraw.current = () => draw(performance.now());
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    if (playing) frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); redraw.current = null; };
  }, [canvas, camera, quality, playing, stage, lighting, layers, poses, onFailure]);

  return <canvas ref={canvas} className="hastings-canvas" aria-hidden="true" />;
}
