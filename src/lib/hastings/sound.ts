// Relative intensity in narrative order. Keep a little wind even at assembly.
export const intensity = [0, .35, .85, .45, 1, .55];

export function soundscape(context: AudioContext, phase: number) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function filteredNoise(type: BiquadFilterType, frequency: number) {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter);
    return { source, filter };
  }
  const wind = filteredNoise('lowpass', 360);
  wind.filter.connect(master);
  wind.source.start();
  let strength = 0;
  function stage(index: number) {
    strength = intensity[index] ?? 0;
    wind.filter.frequency.setTargetAtTime(360 + 240 * strength, context.currentTime, .8);
  }
  stage(phase);
  master.gain.setTargetAtTime(.075, context.currentTime, .6);

  let beat = 0;
  const timer = window.setInterval(() => {
    const horn = beat++ % 7 === 0;
    if (!horn && Math.random() >= strength) return;
    const now = context.currentTime;
    const envelope = context.createGain();
    envelope.connect(master);
    const attack = horn ? .45 : .045;
    const duration = horn ? 2.6 : .55;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(.055 + .09 * strength, now + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    if (horn) {
      const tone = context.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = beat % 2 ? 147 : 196;
      tone.frequency.linearRampToValueAtTime(tone.frequency.value * .98, now + duration);
      tone.connect(envelope);
      tone.start();
      tone.stop(now + duration);
    } else {
      const clash = filteredNoise('bandpass', 1300 + Math.random() * 900);
      clash.filter.connect(envelope);
      clash.source.start();
      clash.source.stop(now + duration);
    }
  }, 1450);

  return {
    stage,
    stop() {
      window.clearInterval(timer);
      master.gain.setTargetAtTime(0, context.currentTime, .02);
      window.setTimeout(() => void context.close(), 150);
    },
  };
}
