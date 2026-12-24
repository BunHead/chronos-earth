import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { ERA_SCENES, playEraSound } from './eraSound';
import { ERAS } from './timeScale';

/** Just enough Web Audio to count what is started, stopped and closed. */
function fakeContext() {
  const param = () => ({
    value: 0, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
  });
  const node = () => ({ connect: vi.fn(), gain: param(), frequency: param(), type: '', start: vi.fn(), stop: vi.fn() });
  const sources: ReturnType<typeof node>[] = [];
  const tones: ReturnType<typeof node>[] = [];
  const track = (list: typeof sources) => () => { const n = node(); list.push(n); return n; };
  return {
    sources, tones, currentTime: 0, sampleRate: 10, destination: {}, close: vi.fn(async () => {}),
    createGain: node, createBiquadFilter: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(30) }),
    createBufferSource: track(sources), createOscillator: track(tones),
  };
}

describe('era soundscapes', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const play = (era: string) => {
    const context = fakeContext();
    return { context, sound: playEraSound(context as unknown as AudioContext, ERA_SCENES[era]) };
  };

  it('has a described scene for every era on the timeline', () => {
    expect(Object.keys(ERA_SCENES).sort()).toEqual(ERAS.map((e) => e.name).sort());
    for (const scene of Object.values(ERA_SCENES)) {
      expect(scene.description).toBeTruthy();
      expect(scene.voice.attack).toBeLessThan(scene.voice.length);
    }
  });

  it('is made by the browser, with no file or network request', () => {
    const code = readFileSync('src/lib/eraSound.ts', 'utf8');
    expect(code).not.toMatch(/fetch\(|new Audio\(|decodeAudioData|https?:|\.(mp3|ogg|wav|m4a)\b/);
  });

  it('keeps playing notes, then falls silent and frees the audio device', () => {
    const { context, sound } = play('Jurassic');
    vi.advanceTimersByTime(30_000);
    const played = context.tones.length;
    expect(played).toBeGreaterThan(3); // the sway, then at least one call every 9 s
    sound.stop();
    vi.advanceTimersByTime(30_000);
    expect(context.tones).toHaveLength(played);
    expect(context.sources[0].stop).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
  });

  it('fades to a new scene, but carries on when two eras share one', () => {
    const { context, sound } = play('Jurassic');
    sound.change(ERA_SCENES.Cretaceous);
    expect(context.sources).toHaveLength(1);
    sound.change(ERA_SCENES.Medieval);
    expect(context.sources).toHaveLength(2);
    expect(context.sources[0].stop).toHaveBeenCalledOnce();
    expect(context.sources[1].stop).not.toHaveBeenCalled();
    sound.stop();
  });
});
