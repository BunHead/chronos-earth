(() => {
  const byId = id => document.getElementById(id);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = byId('cosmos');
  const slider = byId('time');
  const controls = byId('show-toggle');
  const app = byId('app');
  const lite = byId('lite');
  const oldestMap = 538.8;
  const oldestIllustration = 4540;
  const boundary = 700;
  const formationEdge = 4031;
  const seenKey = 'chronos-intro-v2-seen';
  const stages = [
    {name:'Starfield', caption:'The Solar System began in a cloud of gas and dust.', length:1.8, scene:0},
    {name:'Protoplanetary disc', caption:'About 4.57 billion years ago, a disc of gas and dust circled the newborn Sun.', length:3.6, scene:1, from:0, to:3.6},
    {name:'Accretion', caption:'Over tens of millions of years, rocky bodies collided and built the Earth.', length:3.2, scene:2, from:0, to:2.6},
    {name:'Molten Earth', caption:'Heat from collisions melted much of the young planet.', length:2.5, scene:2, from:2.6, to:4.5},
    {name:'Cooling', caption:'The surface cooled and hardened. The oldest known crystals are about 4.4 billion years old.', length:3.5, scene:2, from:4.5, to:6.4},
  ];
  const introLength = stages.reduce((sum, stage) => sum + stage.length, 0);
  let mode;
  let renderSolar;
  let noWebGL = false;
  let frame;
  let elapsed = 0;
  let lastFrame;
  let introStage;
  let paused = false;
  let pinned = false;
  let revealed = false;
  let hideTimer;
  let earlierThanMaps = false;
  let forming = false;

  lite.checked = new URLSearchParams(location.search).get('lite') === '1' ||
    navigator.hardwareConcurrency <= 4 || Boolean(navigator.deviceMemory && navigator.deviceMemory <= 4);

  function remember() {
    try { localStorage.setItem(seenKey, '1'); } catch { /* The preview also works without storage. */ }
  }

  function returning() {
    const visit = new URLSearchParams(location.search).get('visit');
    if (visit) return visit === 'returning';
    try { return localStorage.getItem(seenKey) === '1'; } catch { return false; }
  }

  for (let i = 0; i < 120; i++) {
    const star = document.createElement('i');
    star.className = 'star';
    star.style.cssText = `left:${((i * 83 + 19) % 251) / 2.51}%;top:${((i * i * 19 + 23) % 239) / 2.39}%;opacity:${.23 + (i % 6) / 10}`;
    byId('stage').prepend(star);
  }
  for (const [index, stage] of stages.entries()) {
    const step = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = stage.name + '. ';
    const glyph = document.createElement('span');
    glyph.className = 'story-glyph';
    glyph.dataset.scene = index;
    glyph.setAttribute('aria-hidden', 'true');
    step.append(glyph, title, stage.caption);
    byId('story-steps').append(step);
  }

  function ensureRenderer() {
    if (noWebGL || motion.matches) return false;
    if (!renderSolar) {
      try { renderSolar = window.makeSolarScene(canvas); }
      catch { noWebGL = true; }
    }
    return !noWebGL;
  }

  function cosmicFrame(scene, seconds, duration) {
    canvas.hidden = scene === 0 || !ensureRenderer();
    byId('static-earth').hidden = !canvas.hidden || scene < 2;
    if (!canvas.hidden) renderSolar(scene, seconds, duration, lite.checked);
  }

  function drawIntro() {
    let remaining = elapsed;
    let stage = stages[0];
    for (const item of stages) {
      stage = item;
      if (remaining < stage.length) break;
      remaining -= stage.length;
    }
    if (introStage !== stage) {
      introStage = stage;
      byId('scene-title').textContent = stage.name;
      byId('scene-caption').textContent = stage.caption;
    }
    const time = stage.scene === 0 ? 0 : stage.from + (stage.to - stage.from) * (remaining / stage.length);
    cosmicFrame(stage.scene, time, stage.scene === 1 ? 3.6 : 6.4);
  }

  function tick(now) {
    if (mode !== 'intro' || paused) return;
    // A background tab or a slow graphics frame shouldn't skip a scene or caption.
    if (lastFrame !== undefined) elapsed += Math.min(now - lastFrame, 250) / 1000;
    lastFrame = now;
    if (elapsed >= introLength) {
      finishIntro();
      return;
    }
    drawIntro();
    frame = requestAnimationFrame(tick);
  }

  function display(next) {
    mode = next;
    byId('intro-controls').hidden = mode !== 'intro';
    byId('intro-space').hidden = mode !== 'intro';
    byId('narration').hidden = mode !== 'intro';
    byId('intro-title').hidden = mode !== 'intro';
    byId('cards').hidden = mode !== 'welcome' && mode !== 'stills';
    byId('welcome').hidden = mode !== 'welcome';
    byId('storyboard').hidden = mode !== 'stills';
    byId('bottom').hidden = mode !== 'map';
    byId('chrome').hidden = mode !== 'map';
    byId('map').hidden = mode !== 'map' && mode !== 'welcome';
    app.classList.remove('quiet');
    if (mode !== 'intro') {
      canvas.hidden = true;
      byId('static-earth').hidden = true;
    }
  }

  function startIntro(focus = false) {
    cancelAnimationFrame(frame);
    clearTimeout(hideTimer);
    elapsed = 0;
    lastFrame = undefined;
    introStage = undefined;
    paused = false;
    byId('pause').textContent = 'Pause intro';
    if (!ensureRenderer()) {
      display('stills');
      if (focus) byId('continue').focus();
      return;
    }
    display('intro');
    drawIntro();
    if (focus) byId('skip').focus();
    frame = requestAnimationFrame(tick);
  }

  function finishIntro() {
    remember();
    cancelAnimationFrame(frame);
    display('welcome');
    byId('explore').focus();
  }

  function yearsAt(value) {
    if (value <= boundary) return oldestIllustration - value / boundary * (oldestIllustration - oldestMap);
    if (value === Number(slider.max)) return 0;
    // Map-age preview stretches logarithmically near the present.
    return Math.expm1(Math.log1p(oldestMap * 1_000_000) * (1 - (value - boundary) / (1000 - boundary))) / 1_000_000;
  }

  function ageAt(ma) {
    if (ma === 0) return 'Present';
    if (ma >= 1000) return `${(ma / 1000).toFixed(2)} Ga`;
    if (ma >= 1) return `${ma.toFixed(1)} Ma`;
    return `${Math.round(ma * 1_000_000).toLocaleString('en-GB')} years ago`;
  }

  function showChrome() {
    const quiet = mode === 'map' && forming && !revealed && !pinned;
    const hidingFocus = quiet && (
      byId('chrome').contains(document.activeElement) ||
      document.activeElement.closest('.timeline-details, .seek-buttons')
    );
    if (hidingFocus) slider.focus();
    app.classList.toggle('quiet', quiet);
    controls.hidden = !forming;
    controls.textContent = quiet ? 'Show controls' : 'Hide controls';
    controls.setAttribute('aria-expanded', String(!quiet));
  }

  function drawTime() {
    const value = Number(slider.value);
    const ma = yearsAt(value);
    const age = ageAt(ma);
    const prevForming = forming;
    earlierThanMaps = value < boundary;
    forming = earlierThanMaps && ma > formationEdge;
    if (prevForming !== forming) {
      revealed = false;
      pinned = false;
      clearTimeout(hideTimer);
      if (!forming && controls === document.activeElement) slider.focus();
    }

    let era = 'Mapped timeline';
    let note = 'The map is the Cambrian reference for this design preview.';
    if (earlierThanMaps) {
      era = ma > formationEdge ? 'Hadean' : ma > 2500 ? 'Archean' : 'Proterozoic';
      if (forming) {
        const cooling = (oldestIllustration - ma) / (oldestIllustration - formationEdge);
        cosmicFrame(2, 2.1 + 4.3 * cooling, 6.4);
        byId('static-earth').dataset.epoch = cooling > .65 ? 'cooled' : 'molten';
        note = cooling < .35 ? stages[2].caption : cooling < .62 ? stages[3].caption : stages[4].caption;
      } else {
        canvas.hidden = true;
        byId('static-earth').hidden = false;
        byId('static-earth').dataset.epoch = 'cooled';
        note = 'The deep-time illustration is schematic. Geological evidence records changes in the Earth without providing a reliable global map here.';
      }
    } else {
      canvas.hidden = true;
      byId('static-earth').hidden = true;
    }
    byId('map').hidden = earlierThanMaps;
    byId('credit').hidden = earlierThanMaps;
    byId('era').textContent = era;
    byId('age').textContent = age;
    const evidence = earlierThanMaps ? 'Illustration, no reliable map.' : '';
    byId('time-note').textContent = evidence ? `${evidence} ${note}` : note;
    slider.setAttribute('aria-valuetext', [age, era, evidence].filter(Boolean).join('. '));
    showChrome();
  }

  function openTimeline(focus = false) {
    cancelAnimationFrame(frame);
    slider.value = String(boundary);
    display('map');
    drawTime();
    if (focus) slider.focus();
  }

  function revealControls() {
    if (mode !== 'map' || !forming || pinned) return;
    revealed = true;
    showChrome();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (document.activeElement.closest('#chrome, .timeline-actions, .seek-buttons, .timeline-details')) return;
      revealed = false;
      showChrome();
    }, 4500);
  }

  controls.addEventListener('click', () => {
    const wasQuiet = app.classList.contains('quiet');
    pinned = wasQuiet;
    revealed = wasQuiet;
    clearTimeout(hideTimer);
    showChrome();
  });
  document.addEventListener('keydown', event => {
    if (event.target !== controls && (event.target !== slider || event.key !== 'Tab')) revealControls();
  });
  document.addEventListener('pointermove', event => {
    if (!controls.contains(event.target)) revealControls();
  });

  byId('skip').addEventListener('click', finishIntro);
  byId('skip-stills').addEventListener('click', finishIntro);
  byId('continue').addEventListener('click', finishIntro);
  byId('explore').addEventListener('click', () => openTimeline(true));
  byId('replay').addEventListener('click', () => startIntro(true));
  byId('read-intro').addEventListener('click', () => {
    display('stills');
    byId('continue').focus();
  });
  byId('pause').addEventListener('click', () => {
    paused = !paused;
    byId('pause').textContent = paused ? 'Resume intro' : 'Pause intro';
    if (paused) cancelAnimationFrame(frame);
    else {
      lastFrame = undefined;
      frame = requestAnimationFrame(tick);
    }
  });
  slider.addEventListener('input', drawTime);
  document.querySelectorAll('[data-time]').forEach(button => button.addEventListener('click', () => {
    slider.value = button.dataset.time;
    drawTime();
  }));
  lite.addEventListener('change', drawTime);
  function graphicsChanged() {
    if (mode === 'intro' && (motion.matches || noWebGL)) {
      cancelAnimationFrame(frame);
      display('stills');
      byId('continue').focus();
    } else if (mode === 'map') drawTime();
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    noWebGL = true;
    graphicsChanged();
  });
  motion.addEventListener('change', graphicsChanged);
  new ResizeObserver(() => {
    if (mode === 'intro' && paused) drawIntro();
    else if (mode === 'map' && forming) drawTime();
  }).observe(byId('stage'));

  if (returning()) openTimeline();
  else startIntro();
})();
