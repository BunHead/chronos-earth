(() => {
  const stages = [
    {name: 'Deployment', text: 'The English shield wall holds the ridge. Norman formations gather below.', seconds: 12, move: 0, sounds: ['shouts']},
    {name: 'Opening approach', text: 'Norman archers and mounted formations begin the approach. Exact starting positions are unknown.', seconds: 18, move: 8, sounds: ['arrows', 'hooves']},
    {name: 'Assault on the ridge', text: 'William’s forces attack uphill. The English line holds during this portion of the reconstruction.', seconds: 17, move: 38, sounds: ['swords', 'shouts']},
    {name: 'Retreat and pursuit', text: 'Accounts describe retreat and pursuit. The intent and sequence remain uncertain.', seconds: 13, move: 10, sounds: ['shouts', 'hooves']},
    {name: 'Renewed fighting', text: 'Fighting continues around the ridge. The positions illustrated here are schematic.', seconds: 19, move: 42, sounds: ['swords', 'arrows']},
    {name: 'English defeat', text: 'Harold is killed and William wins. The manner of Harold’s death is disputed.', seconds: 14, move: 47, sounds: ['shouts']},
  ];
  const names = {swords: 'clashing blades', shouts: 'distant shouts', hooves: 'galloping hooves', arrows: 'arrows in flight'};
  const $ = id => document.getElementById(id);
  const canvas = $('field'), motion = matchMedia('(prefers-reduced-motion: reduce)');
  let total = 0;
  for (const part of stages) {
    part.start = total;
    total += part.seconds;
  }
  $('scrub').max = total;
  $('still').checked = motion.matches;
  const still = () => motion.matches || $('still').checked;
  const format = time => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
  const cameraNames = {
    general: 'General’s view · overlooking both armies',
    front: 'Front-line POV · at eye height beside the English shield wall',
    dawn: 'Morning light · looking east across the ridge',
    follow: 'Follow camera · Norman mounted formation',
    orbit: 'Free orbit · rotate, pan and zoom',
  };
  let view, mode = 'general', playing = false, time = 0, frame = 0, start = 0, elapsed = 0, speed = 1, selected = -1;
  let lastDraw = -Infinity, drag, audio, output, sampleTimer;
  let noise, ambience, audioBeat = -1;

  const announce = message => { $('status').textContent = message; };
  function showMap(reason) {
    const restore = $('cameras').contains(document.activeElement) || $('orbit').contains(document.activeElement);
    $('quality').value = 'map';
    canvas.hidden = $('field-label').hidden = $('cameras').hidden = $('orbit').hidden = true;
    $('map').removeAttribute('hidden');
    $('view').textContent = reason || '2D map · north at top · schematic locations';
    if (restore) $('quality').focus();
  }
  function render(now = performance.now()) {
    const stage = stages[selected];
    if (!stage) return;
    const prior = stages[selected - 1]?.move ?? 0;
    const offset = still() ? stage.move : interpolate(prior, stage.move, (time - stage.start) / stage.seconds);
    if ($('quality').value === 'map') {
      const mapOffset = Math.round(stage.move * -2.1);
      $('map-normans').setAttribute('transform', `translate(0 ${mapOffset})`);
    } else {
      view.render(offset, time, still(), selected);
    }
    lastDraw = now;
  }
  function interpolate(from, to, fraction) {
    return from + (to - from) * fraction * fraction * (3 - 2 * fraction);
  }
  function quality() {
    const setting = $('quality').value;
    if (setting === 'map') {
      showMap();
    } else {
      canvas.hidden = $('field-label').hidden = $('cameras').hidden = false;
      $('orbit').hidden = mode !== 'orbit';
      $('map').setAttribute('hidden', '');
      try {
        view ??= window.makeHastingsScene(canvas);
        view.resize(setting);
        $('view').textContent = cameraNames[mode];
      } catch {
        showMap('WebGL unavailable · showing the 2D map and full text account');
      }
    }
    render();
  }

  function syncVolume() {
    if (output) output.gain.value = isMuted() ? 0 : Number($('volume').value) / 100 * .43;
  }
  const isMuted = () => $('mute').getAttribute('aria-pressed') === 'true';
  async function openAudio() {
    if (!audio) {
      audio = new AudioContext();
      output = audio.createGain(); output.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const buffer = noise.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) buffer[i] = Math.random() * 2 - 1;
    }
    syncVolume();
    await audio.resume();
  }
  function wind(on) {
    if (!on) { if (ambience) { ambience.stop(); ambience = null; } return; }
    if (ambience || !audio || isMuted() || audio.state !== 'running') return;
    ambience = audio.createBufferSource(); ambience.buffer = noise; ambience.loop = true;
    const filter = audio.createBiquadFilter(), gain = audio.createGain();
    filter.type = 'lowpass'; filter.frequency.value = 430; gain.gain.value = .093;
    ambience.connect(filter).connect(gain).connect(output); ambience.start();
  }
  function tone(at, duration, shape, from, to, volume) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = shape; osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .021);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain).connect(output); osc.start(at); osc.stop(at + duration);
  }
  function burst(at, duration, band, from, to, volume) {
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = noise; filter.type = band;
    filter.frequency.setValueAtTime(from, at); filter.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(volume, at + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter).connect(gain).connect(output); source.start(at, 0, duration);
  }
  function sound(name) {
    if (isMuted() || !audio || audio.state !== 'running') return;
    const at = audio.currentTime + .02;
    if (name === 'swords') {
      burst(at, .14, 'highpass', 4200, 1300, .7);
      tone(at, .32, 'triangle', 932, 805, .22);
      tone(at, .43, 'sine', 1556, 1458, .19);
    } else if (name === 'shouts') {
      burst(at, .47, 'bandpass', 970, 610, .46);
      tone(at, .46, 'sawtooth', 226, 115, .12);
      tone(at + .13, .33, 'triangle', 165, 123, .13);
    } else if (name === 'hooves') {
      for (const beat of [0, .11, .25, .38]) {
        burst(at + beat, .12, 'lowpass', 790, 160, .62);
        tone(at + beat, .09, 'sine', 104, 37, .36);
      }
    } else {
      burst(at, .27, 'bandpass', 5600, 770, .73);
      burst(at + .29, .12, 'lowpass', 680, 170, .43);
    }
  }
  function cues(sounds, play) {
    const text = (playing ? 'wind · ' : '') + sounds.map(name => names[name]).join(' · ');
    $('cue').textContent = `Sound caption: ${text} (illustrative)`;
    if (play) sound(sounds[0]);
  }

  function update() {
    let next = stages.length - 1;
    while (next > 0 && stages[next].start > time) next--;
    $('scrub').value = time;
    const display = format(time);
    const clock = `${display} / ${format(total)}`;
    if ($('clock').value !== clock) $('clock').value = clock;
    const label = `${display}, ${stages[next].name}`;
    if ($('scrub').getAttribute('aria-valuetext') !== label) $('scrub').setAttribute('aria-valuetext', label);
    if (next === selected) return;
    selected = next;
    const current = stages[next];
    $('phase-index').textContent = `Stage ${next + 1} of ${stages.length}`;
    $('phase-name').textContent = current.name;
    $('phase-note').textContent = current.text;
    [...$('stages').children].forEach((button, i) => {
      if (i === next) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    cues(current.sounds, playing);
    if (playing) announce(`${current.name}. ${current.text} Sound: ${names[current.sounds[0]]}.`);
  }
  function pause(message) {
    playing = false;
    wind(false);
    cancelAnimationFrame(frame);
    $('play').disabled = false; $('pause').disabled = true;
    if (selected >= 0) cues(stages[selected].sounds, false);
    if (message) announce(message);
  }
  function tick(now) {
    if (!playing) return;
    time = Math.min(total, elapsed + (now - start) / 1000 * speed);
    const previous = selected;
    update();
    if (previous !== selected) audioBeat = -1;
    const beat = Math.floor((time - stages[selected].start) / 2);
    if (beat !== audioBeat) {
      audioBeat = beat;
      const sounds = stages[selected].sounds;
      if (beat > 0) sound(sounds[beat % sounds.length]);
      if ([2,4,5].includes(selected) && beat % 2 === 1) sound('swords');
    }
    if (previous !== selected || (!still() && $('quality').value !== 'map' && now - lastDraw >= ($('quality').value === 'lite' ? 30 : 15))) render(now);
    if (time >= total) {
      const restore = document.activeElement === $('pause');
      pause('Reconstruction excerpt complete.');
      if (restore) $('play').focus();
    } else {
      frame = requestAnimationFrame(tick);
    }
  }
  $('play').addEventListener('click', () => {
    if (time >= total) time = 0;
    elapsed = time; start = performance.now(); speed = Number($('speed').value); playing = true;
    $('play').disabled = true; $('pause').disabled = false; $('pause').focus();
    announce('Playing the reconstruction clock.');
    audioBeat = -1; wind(true);
    cues(stages[selected].sounds, true);
    frame = requestAnimationFrame(tick);
  });
  $('pause').addEventListener('click', () => { pause('Paused.'); $('play').focus(); });
  $('pause').disabled = true;
  $('speed').addEventListener('change', () => {
    if (playing) {
      elapsed = time; start = performance.now();
    }
    speed = Number($('speed').value);
  });
  function seek(value) {
    pause();
    time = value; update(); render();
    announce(`${stages[selected].name}. ${stages[selected].text}`);
  }
  $('scrub').addEventListener('input', () => seek(Number($('scrub').value)));
  $('quality').addEventListener('change', quality);
  const theatre = $('battle-theatre');
  function toggleTheatre() {
    const expanded = theatre.classList.toggle('expanded');
    $('expand').setAttribute('aria-pressed', String(expanded));
    announce(expanded ? 'Battlefield expanded on the page.' : 'Battlefield returned to standard size.');
  }
  $('expand').addEventListener('click', toggleTheatre);
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await theatre.requestFullscreen();
    } catch {
      announce('Fullscreen is unavailable. Use Expand battlefield to enlarge the view.');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  });
  $('still').addEventListener('change', () => render());
  motion.addEventListener('change', () => { $('still').checked = motion.matches; render(); });
  $('mute').addEventListener('click', async () => {
    $('mute').setAttribute('aria-pressed', String(!isMuted()));
    syncVolume();
    wind(false);
    if (!isMuted()) {
      try { await openAudio(); wind(playing); }
      catch {
        $('mute').setAttribute('aria-pressed', 'true');
        announce('Audio unavailable. Text captions are still shown.');
      }
    }
  });
  $('volume').addEventListener('input', syncVolume);
  $('sample').addEventListener('click', () => {
    clearTimeout(sampleTimer);
    if (isMuted()) {
      cues(Object.keys(names), false);
      announce('Sound sample is muted. Unmute to hear it, or read the captions.');
      return;
    }
    const order = Object.keys(names);
    function next(i) {
      cues([order[i]], true);
      announce(`Sound sample: ${names[order[i]]}.`);
      if (i + 1 < order.length) sampleTimer = setTimeout(() => next(i + 1), 810);
    }
    next(0);
  });
  for (const [i, stage] of stages.entries()) {
    const button = document.createElement('button'), line = document.createElement('li');
    button.type = 'button'; button.textContent = `${i + 1} · ${stage.name}`;
    button.addEventListener('click', () => seek(stage.start));
    line.textContent = `${stage.name}. ${stage.text} Sound captions: ${stage.sounds.map(name => names[name]).join(', ')}.`;
    $('stages').append(button); $('summary').append(line);
  }
  document.querySelectorAll('[data-camera]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.camera;
    view.preset(mode);
    document.querySelectorAll('[data-camera]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    $('orbit').hidden = mode !== 'orbit'; $('view').textContent = cameraNames[mode];
    announce(cameraNames[mode]); render();
  }));
  for (const [selector, method] of [['pan', 'rotate'], ['shift', 'pan'], ['zoom', 'zoom']]) {
    document.querySelectorAll(`[data-${selector}]`).forEach(button => button.addEventListener('click', () => {
      view[method](...button.dataset[selector].split(',').map(Number)); render();
    }));
  }
  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'orbit' || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = [event.clientX, event.clientY];
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    const x = event.clientX - drag[0], y = event.clientY - drag[1];
    if (event.shiftKey) view.pan(-x * .16, y * .16);
    else view.rotate(-x * .012, y * .012);
    drag = [event.clientX, event.clientY]; render();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, () => { drag = null; });
  }
  canvas.addEventListener('wheel', event => {
    if (mode !== 'orbit' || !event.shiftKey) return;
    event.preventDefault(); view.zoom(Math.sign(event.deltaY) * 7); render();
  }, {passive: false});
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); showMap('WebGL paused · showing the 2D map');
    render();
  });
  new ResizeObserver(() => {
    if (view && $('quality').value !== 'map') {
      view.resize($('quality').value); render();
    }
  }).observe(canvas);
  if (navigator.hardwareConcurrency <= 4 || navigator.deviceMemory && navigator.deviceMemory <= 4) $('quality').value = 'lite';
  update(); quality();
})();
