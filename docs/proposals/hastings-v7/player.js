(() => {
  // Clock samples from the review dossier's solar table for Battle, Sussex,
  // 20 October 1066 proleptic Gregorian. Interior stage times are editorial.
  const stages = [
    {name:'The armies form up', part:'Morning', time:'08:00', altitude:11.9, bearing:123, mist:.86, clouds:.26, pose:0,
      report:'The English line forms on the ridge as Norman missile troops, foot soldiers and cavalry deploy below.',
      caption:'Formations assembling. Low mist in the valley.', sound:70},
    {name:'The opening volleys', part:'Morning', time:'09:00', altitude:19.1, bearing:137, mist:.53, clouds:.4, pose:1,
      report:'Norman archery opens the battle around the third hour. The exact sequence and shooting distances are uncertain.',
      caption:'Arrow volleys arc uphill. The English shields hold.', sound:410},
    {name:'The uphill charge', part:'Late morning', time:'10:30', altitude:26.6, bearing:159, mist:.18, clouds:.32, pose:1,
      report:'Norman foot and mounted troops advance toward the ridge. This route and the separation of formations are schematic.',
      caption:'Hooves and an uphill cavalry advance. Dust rises behind the horses.', sound:64},
    {name:'Retreat and pursuit', part:'Midday', time:'12:00', altitude:28.6, bearing:184, mist:.1, clouds:.64, pose:2,
      report:'Accounts describe retreat and pursuit. Whether the retreats were deliberate feints is disputed. This preview illustrates the feint interpretation.',
      caption:'The cavalry wheels downhill. Dust marks the withdrawal.', sound:56},
    {name:'The attack is renewed', part:'Afternoon', time:'14:30', altitude:19.1, bearing:223, mist:.25, clouds:.77, pose:3,
      report:'Fighting resumes. The placement and combination of renewed charges and archery are illustrative.',
      caption:'A renewed charge and volleys toward the ridge.', sound:90},
    {name:'The English line breaks', part:'Late afternoon', time:'16:30', altitude:3.6, bearing:249, mist:.43, clouds:.58, pose:4,
      report:'Harold is killed and the English line breaks. How he died is uncertain. Fighting continued toward dusk.',
      caption:'The English line withdraws. The sun is low in the west.', sound:47},
  ];
  const $ = id => document.getElementById(id);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const select = $('stages'), camera = $('camera'), quality = $('quality');
  const play = $('play'), sound = $('sound');
  for (const [index, stage] of stages.entries()) {
    select.add(new Option(`${index+1}. ${stage.name}`, String(index)));
    const line=document.createElement('li');
    line.textContent=`${stage.name}. ${stage.part}, 14 October 1066 (Julian). ${stage.report} ${stage.caption}`;
    $('account').append(line);
  }
  let card=0, view, frame, playing=false, start, lastDraw, lastBeat=-1, audio, volume;
  let unavailable=false, poseFraction=.52;
  const currentStage=()=>Number(select.value);
  const still=()=>motion.matches || quality.value!=='full';
  const cameraButtons=$('orbit');
  const settings=()=>({arrows:$('arrows').checked,dust:$('dust').checked});
  const recordLight=stage=>`Illustration · ${stage.time} local mean time · sun ${stage.altitude}° high · mist and cloud unrecorded`;

  function cardContent() {
    const stage=stages[card];
    $('card-image').src=`img/hastings-v7/stage-${card+1}.jpg`;
    $('card-index').textContent=`Stage ${card+1} of ${stages.length}`;
    $('card-title').textContent=`${card+1}. ${stage.name}`;
    $('card-date').textContent=`${stage.part}, 14 October 1066 (Julian)`;
    $('card-caption').textContent=stage.report;
    $('prev-card').disabled=card===0;
    $('next-card').textContent=card===stages.length-1?'Open battlefield':'Continue';
    $('card-status').textContent=`Stage ${card+1}. ${stage.name}. ${stage.part}, 14 October 1066.`;
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame=undefined;
    playing=false;
    play.setAttribute('aria-pressed','false');
    if (volume) volume.gain.value=0;
  }

  function render(seconds=0, fraction=poseFraction) {
    if ($('battle').hidden) return;
    const index=currentStage(), stage=stages[index];
    const staticPose = index < 2 ? 0 : fraction;
    const offsets=window.HastingsFormations.offsetsAt(stage.pose,staticPose);
    if (quality.value==='map') {
      for (const lane of ['english','missile','foot','horse']) {
        $(`map-${lane}`).setAttribute('transform',`translate(0 ${Math.round(offsets[lane]*2.1)})`);
      }
    } else if(view) {
      view.render(offsets, seconds, still() || !playing, index, stage, settings());
    }
  }

  function setRendering() {
    if (quality.value!=='map' && !view && !unavailable) {
      try { view=window.makeHastingsV7Scene($('field')); }
      catch { unavailable=true; }
    }
    if (unavailable) quality.value='map';
    const map=quality.value==='map';
    $('field').hidden=map;
    $('map').toggleAttribute('hidden',!map);
    camera.disabled=map;
    cameraButtons.hidden=map || camera.value!=='orbit';
    $('field-label').hidden=map||!$('labels').checked;
    $('map').classList.toggle('no-labels',!$('labels').checked);
    $('arrows').disabled=still();
    $('dust').disabled=still();
    if (still()) stop();
    play.disabled=still();
    $('play-help').textContent=motion.matches?'Reduced motion is on. Captions and still views remain available.':
      map?'The schematic map is a still view.':still()?'Lite uses still views and retains the captions.':
      'A short loop of the selected stage. Toggle off to pause.';
    if (!map && view) {
      view.preset(camera.value);
      view.resize(quality.value);
    }
    if (unavailable) $('battle-status').textContent='WebGL unavailable. Showing the schematic map.';
    render();
  }

  function stageContent() {
    const index=currentStage(), stage=stages[index];
    $('scene-number').textContent=`Stage ${index+1} of ${stages.length}`;
    $('scene-title').textContent=stage.name;
    $('scene-report').textContent=stage.report;
    $('scene-light').textContent=recordLight(stage);
    $('caption').textContent=`Captions · ${stage.caption}`;
    $('battle-status').textContent=`${stage.name}. ${stage.caption}`;
    $('field-label').textContent={
      general:'Battle Abbey ridge',shield:'E · English shield wall',knight:'N · Norman cavalry',
      archers:'N · Norman archers',follow:'N · Cavalry approach',orbit:'Battle Abbey ridge',
    }[camera.value];
    if (playing) start=performance.now();
    else {poseFraction=.52;render();}
  }

  async function enableSound() {
    if (!sound.checked || audio?.state==='running') return;
    try {
      if (!audio) {
        audio=new AudioContext();
        volume=audio.createGain();
        volume.gain.value=sound.checked&&playing?1:0;
        volume.connect(audio.destination);
      }
      await audio.resume();
    } catch {
      sound.checked=false;
      $('battle-status').textContent='Sound is unavailable. The captions remain visible.';
    }
  }

  function tick(now) {
    if (!playing) return;
    if (lastDraw===undefined || now-lastDraw>=1000/22) {
      const seconds=(now-start)/1000;
      poseFraction=seconds%5/5;
      render(seconds);
      const beat=Math.floor(seconds*2);
      if (sound.checked && audio?.state==='running' && beat!==lastBeat) {
        const oscillator=audio.createOscillator(), gain=audio.createGain();
        oscillator.type='sine';
        oscillator.frequency.value=stages[currentStage()].sound;
        oscillator.connect(gain).connect(volume);
        gain.gain.setValueAtTime(.035,audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);
        oscillator.start();
        oscillator.stop(audio.currentTime+.16);
      }
      lastBeat=beat;
      lastDraw=now;
    }
    frame=requestAnimationFrame(tick);
  }

  function openBattle() {
    $('intro').hidden=true;
    $('battle').hidden=false;
    $('battle-title').focus();
    setRendering();
    stageContent();
  }

  $('next-card').addEventListener('click',()=>{if(card===stages.length-1)openBattle();else{card++;cardContent();}});
  $('prev-card').addEventListener('click',()=>{card--;cardContent();if(card===0)$('next-card').focus();});
  $('skip-cards').addEventListener('click',openBattle);
  $('replay-cards').addEventListener('click',()=>{
    stop();card=0;cardContent();
    $('battle').hidden=true;$('intro').hidden=false;$('intro-heading').focus();
  });
  select.addEventListener('change',stageContent);
  camera.addEventListener('change',()=>{
    view?.preset(camera.value);
    cameraButtons.hidden=camera.value!=='orbit';
    stageContent();
  });
  quality.addEventListener('change',setRendering);
  motion.addEventListener('change',setRendering);
  sound.addEventListener('change',()=>{
    if (volume) volume.gain.value=sound.checked&&playing?1:0;
    void enableSound();
  });
  for (const id of ['arrows','dust']) $(id).addEventListener('change',()=>render());
  $('labels').addEventListener('change',()=>{
    $('field-label').hidden=quality.value==='map'||!$('labels').checked;
    $('map').classList.toggle('no-labels',!$('labels').checked);
  });
  play.addEventListener('click',()=>{
    if(still()) return;
    if(playing){stop();render();return;}
    void enableSound();
    playing=true;start=performance.now();lastDraw=undefined;lastBeat=-1;
    if (volume) volume.gain.value=sound.checked?1:0;
    play.setAttribute('aria-pressed','true');
    frame=requestAnimationFrame(tick);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing){stop();render();}});
  $('field').addEventListener('webglcontextlost',event=>{event.preventDefault();unavailable=true;setRendering();});
  const moves={left:[-.24,0],right:[.24,0],up:[0,.16],down:[0,-.16]};
  for(const button of cameraButtons.querySelectorAll('button')) button.addEventListener('click',()=>{
    const mode=button.dataset.orbit;
    if (mode==='in'||mode==='out') view.zoom(mode==='in'?-6:6);
    else view.rotate(...moves[mode]);
    render();
  });
  new ResizeObserver(()=>{
    if (!$('battle').hidden && quality.value!=='map' && view) {
      view.resize(quality.value);
      render();
    }
  }).observe($('field'));
})();
