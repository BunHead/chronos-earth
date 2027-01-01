/**
 * eraSound.ts — quiet, imagined background sound for each era, made live by
 * the browser's Web Audio. No recordings and no downloads: every scene is a
 * bed of filtered noise (wind, waves) plus one simple repeating voice.
 *
 * These are ARTISTIC IMPRESSIONS, not evidence. Nobody knows how a Jurassic
 * forest sounded, so the panel always says "imagined" beside the switch.
 */

export interface SoundScene {
  /** What you hear, in words, for anyone who cannot hear it. */
  description: string;
  bed: { filter: BiquadFilterType; frequency: number; gain: number; swayHz: number };
  voice: {
    wave: OscillatorType;
    notes: number[];
    /** Pitch at the end of a note, as a multiple of its start. */
    glide: number;
    attack: number;
    length: number;
    gain: number;
    /** Shortest and longest wait between notes, in seconds. */
    wait: [number, number];
  };
}

const SCENES = {
  sea: {
    description: 'slow waves and rising bubbles',
    bed: { filter: 'lowpass', frequency: 420, gain: 0.5, swayHz: 0.1 },
    voice: { wave: 'sine', notes: [320, 410, 520], glide: 1.7, attack: 0.02, length: 0.22, gain: 0.12, wait: [0.8, 3] },
  },
  swamp: {
    description: 'still, damp air and chirping insects',
    bed: { filter: 'lowpass', frequency: 300, gain: 0.35, swayHz: 0.05 },
    voice: { wave: 'triangle', notes: [2100, 2300, 2550], glide: 1.02, attack: 0.02, length: 0.14, gain: 0.05, wait: [0.3, 1.4] },
  },
  forest: {
    description: 'a warm breeze and deep, far-off animal calls',
    bed: { filter: 'lowpass', frequency: 520, gain: 0.35, swayHz: 0.07 },
    voice: { wave: 'triangle', notes: [98, 110, 131], glide: 0.75, attack: 0.5, length: 2.4, gain: 0.3, wait: [4, 9] },
  },
  grassland: {
    description: 'wind in the grass and small bird calls',
    bed: { filter: 'bandpass', frequency: 700, gain: 0.45, swayHz: 0.08 },
    voice: { wave: 'sine', notes: [1500, 1750, 1980], glide: 1.25, attack: 0.03, length: 0.2, gain: 0.07, wait: [1, 4] },
  },
  ice: {
    description: 'a cold wind and glassy notes, like ringing ice',
    bed: { filter: 'bandpass', frequency: 480, gain: 0.7, swayHz: 0.12 },
    voice: { wave: 'sine', notes: [880, 1175, 1319], glide: 1, attack: 0.02, length: 2, gain: 0.06, wait: [4, 9] },
  },
  flute: {
    description: 'a light breeze and a simple flute',
    bed: { filter: 'lowpass', frequency: 400, gain: 0.3, swayHz: 0.06 },
    voice: { wave: 'sine', notes: [440, 523, 587, 659, 784], glide: 1, attack: 0.15, length: 1.3, gain: 0.12, wait: [1.4, 3.5] },
  },
  drum: {
    description: 'a dry wind and a slow hand drum',
    bed: { filter: 'bandpass', frequency: 420, gain: 0.35, swayHz: 0.06 },
    voice: { wave: 'sine', notes: [150, 150, 190], glide: 0.55, attack: 0.01, length: 0.45, gain: 0.45, wait: [0.7, 1.5] },
  },
  anvil: {
    description: 'a low fire and a distant hammer on metal',
    bed: { filter: 'lowpass', frequency: 260, gain: 0.5, swayHz: 0.2 },
    voice: { wave: 'triangle', notes: [1245, 1245, 1397], glide: 0.99, attack: 0.005, length: 0.7, gain: 0.08, wait: [1.1, 2.6] },
  },
  lyre: {
    description: 'a sea breeze and a plucked lyre',
    bed: { filter: 'lowpass', frequency: 450, gain: 0.3, swayHz: 0.09 },
    voice: { wave: 'triangle', notes: [294, 330, 392, 440, 523], glide: 1, attack: 0.01, length: 1.4, gain: 0.16, wait: [0.6, 1.8] },
  },
  bell: {
    description: 'a quiet breeze and a distant bell',
    bed: { filter: 'lowpass', frequency: 380, gain: 0.3, swayHz: 0.05 },
    voice: { wave: 'sine', notes: [392, 330], glide: 1, attack: 0.01, length: 3.5, gain: 0.2, wait: [3, 6] },
  },
  ship: {
    description: 'waves on a hull and creaking timber',
    bed: { filter: 'lowpass', frequency: 600, gain: 0.55, swayHz: 0.14 },
    voice: { wave: 'triangle', notes: [170, 185, 210], glide: 1.3, attack: 0.12, length: 0.5, gain: 0.12, wait: [2, 5] },
  },
  city: {
    description: 'a low city hum and soft electric notes',
    bed: { filter: 'lowpass', frequency: 180, gain: 0.8, swayHz: 0.04 },
    voice: { wave: 'sine', notes: [262, 330, 392, 494], glide: 1, attack: 0.08, length: 1.8, gain: 0.12, wait: [1.2, 3] },
  },
} satisfies Record<string, SoundScene>;

/** Every era name in timeScale.ts has a scene (eraSound.test.ts). */
export const ERA_SCENES: Record<string, SoundScene> = {
  Cambrian: SCENES.sea,
  Ordovician: SCENES.sea,
  Silurian: SCENES.sea,
  Devonian: SCENES.swamp,
  Carboniferous: SCENES.swamp,
  Permian: SCENES.swamp,
  Triassic: SCENES.forest,
  Jurassic: SCENES.forest,
  Cretaceous: SCENES.forest,
  Paleogene: SCENES.grassland,
  Neogene: SCENES.grassland,
  Quaternary: SCENES.ice,
  'Stone Age': SCENES.flute,
  'Bronze Age': SCENES.drum,
  'Iron Age': SCENES.anvil,
  'Classical Antiquity': SCENES.lyre,
  Medieval: SCENES.bell,
  'Early Modern': SCENES.ship,
  Modern: SCENES.city,
};

const VOLUME = 0.16;
/** Seconds for one scene to fade into the next. */
const FADE = 0.8;

export interface EraSound {
  change(scene: SoundScene): void;
  stop(): void;
}

export function playEraSound(context: AudioContext, first: SoundScene): EraSound {
  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  /** Start one scene; returns the function that fades it out. */
  function layer({ bed, voice }: SoundScene): (fade: number) => void {
    const out = context.createGain();
    out.gain.value = 0;
    out.connect(context.destination);
    out.gain.setTargetAtTime(VOLUME, context.currentTime, FADE / 3);

    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = bed.filter;
    filter.frequency.value = bed.frequency;
    const level = context.createGain();
    level.gain.value = bed.gain;
    // The bed swells and falls by 40%, like waves or gusts.
    const sway = context.createOscillator();
    sway.frequency.value = bed.swayHz;
    const depth = context.createGain();
    depth.gain.value = bed.gain * 0.4;
    sway.connect(depth);
    depth.connect(level.gain);
    source.connect(filter);
    filter.connect(level);
    level.connect(out);
    source.start();
    sway.start();

    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      const [min, max] = voice.wait;
      timer = setTimeout(note, 1000 * (min + Math.random() * (max - min)));
    };
    function note() {
      const now = context.currentTime;
      const end = now + voice.length;
      const pitch = voice.notes[Math.floor(Math.random() * voice.notes.length)];
      const tone = context.createOscillator();
      tone.type = voice.wave;
      tone.frequency.setValueAtTime(pitch, now);
      tone.frequency.linearRampToValueAtTime(pitch * voice.glide, end);
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(voice.gain, now + voice.attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(envelope);
      envelope.connect(out);
      tone.start(now);
      tone.stop(end);
      wait();
    }
    wait();

    return (fade) => {
      clearTimeout(timer);
      out.gain.setTargetAtTime(0, context.currentTime, fade / 3);
      source.stop(context.currentTime + fade * 2);
      sway.stop(context.currentTime + fade * 2);
    };
  }

  let scene = first;
  let fadeOut = layer(first);
  return {
    change(next) {
      if (next === scene) return;
      scene = next;
      fadeOut(FADE);
      fadeOut = layer(next);
    },
    stop() {
      fadeOut(0.06);
      setTimeout(() => void context.close(), 150);
    },
  };
}
