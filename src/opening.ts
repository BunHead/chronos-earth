import { hasSeenWelcome } from './lib/welcomeSeen';

const motionQuery = '(prefers-reduced-motion: reduce)';
const seenKey = 'ce_seen_opening';

function openingLite(): boolean {
  const perf = new URLSearchParams(location.search).get('perf');
  let saved: string | null = null;
  try { saved = localStorage.getItem('chronos.perf'); } catch { /* storage blocked */ }
  const lite = perf === 'low' || (perf !== 'high' && (
    (perf !== 'auto' && saved === 'low') ||
    (saved !== 'high' || perf === 'auto') &&
      (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4)
  ));
  return lite;
}

function makeScene(ctx: CanvasRenderingContext2D, lite: boolean) {
  // Deterministic samples give the dust a stable structure between frames.
  let seed = 27;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stars = Array.from({ length: lite ? 70 : 155 }, () => [random(), random(), random()]);
  const dust = Array.from({ length: lite ? 130 : 340 }, () => [random(), random(), random()]);
  const granules = Array.from({ length: lite ? 100 : 350 }, () => [random(), random(), random()]);
  const cracks = Array.from({ length: lite ? 17 : 38 }, () => [random(), random(), random()]);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const ease = (t: number) => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  };

  function sphere(x: number, y: number, r: number, stops: [number, string][], offset = .28) {
    const g = ctx.createRadialGradient(x - r * offset, y - r * offset, 0, x, y, r);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  return (w: number, h: number, t: number, calm: boolean) => {
    const spin = calm ? 0 : t;
    const unit = Math.min(w, h);
    const formation = ease((t - .16) / .52);
    const cooling = ease((t - .64) / .31);
    const sunX = w * mix(.43, .21, formation);
    const sunY = h * mix(.48, .38, formation);
    const orbit = unit * mix(.53, .35, formation);
    const solar = unit * mix(.145, .092, formation);
    const px = w * .64;
    const py = h * .49;
    const planet = unit * mix(.014, .315, formation);

    ctx.fillStyle = '#070913';
    ctx.fillRect(0, 0, w, h);
    sphere(sunX, sunY, unit * .82, [[0, '#59304b'], [.28, '#36233b'], [.68, '#11152b'], [1, '#07091300']], 0);
    for (const [x, y, light] of stars) {
      ctx.fillStyle = light > .92 ? '#fff3db' : '#5b668c';
      ctx.fillRect(x * w, y * h, light > .92 ? 2 : 1, light > .92 ? 2 : 1);
    }

    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(-.27);
    ctx.scale(1, .29);
    for (let lane = 0; lane < (lite ? 16 : 28); lane++) {
      const r = orbit * (.36 + lane * (lite ? .049 : .027));
      ctx.strokeStyle = lane % 6 < 2 ? '#220e2a' : lane < 9 ? '#ffb2683d' : '#b06a8f32';
      ctx.lineWidth = unit * .057;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    sphere(sunX, sunY, solar * 2.65, [[0, '#fff6c8'], [.24, '#ffc054e6'], [.45, '#ff823c60'], [1, '#ff642000']], 0);
    sphere(sunX, sunY, solar, [[0, '#fffef1'], [.45, '#fff4b7'], [.77, '#ffd164'], [.97, '#f29238'], [1, '#ea743800']]);

    for (const [a, d, light] of granules) {
      const angle = a * Math.PI * 2 + spin * .16;
      const distance = solar * Math.sqrt(d) * .96;
      const size = solar * (.012 + light * .027);
      ctx.fillStyle = light > .46 ? '#ffffe319' : '#b64c2416';
      ctx.beginPath();
      ctx.arc(sunX + Math.cos(angle) * distance, sunY + Math.sin(angle) * distance, size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const [a, d, light] of dust) {
      const angle = a * Math.PI * 2 + spin * (1.3 + light);
      const r = orbit * (.28 + .94 * d);
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r * .29;
      const dx = sunX + x * .964 + y * .267;
      const dy = sunY - x * .267 + y * .964;
      const pull = formation * (.1 + .65 * light);
      const tx = mix(dx, px, pull);
      const ty = mix(dy, py, pull);
      if ((tx - sunX) ** 2 + (ty - sunY) ** 2 < solar ** 2) continue;
      ctx.fillStyle = light > .55 ? '#ffc078ab' : '#cf87b164';
      const size = unit * (.001 + light * .002);
      ctx.fillRect(tx, ty, size * 2, size);
    }

    if (formation > .03) {
      ctx.globalAlpha = ease(formation * 4);
      sphere(px, py, planet * 1.45, [[0, '#ff7d2f'], [.63, '#ea592884'], [1, '#fe4a2300']]);
      sphere(px, py, planet, [[0, '#ffdd95'], [.39, '#d97843'], [.72, '#87362d'], [.97, '#31172d'], [1, '#31172d00']]);
      ctx.globalAlpha *= cooling;
      sphere(px, py, planet * 1.08, [[0, '#346f99'], [.72, '#286482'], [.92, '#559fd398'], [1, '#559fd300']]);
      sphere(px, py, planet, [[0, '#a7c6b8'], [.34, '#577f7f'], [.7, '#244554'], [.98, '#162238'], [1, '#16223800']]);
      ctx.globalAlpha = ease(formation * 4);
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, planet * .98, 0, Math.PI * 2);
      ctx.clip();
      for (const [x, y, shape] of cracks) {
        const sx = px + ((x + spin * .22) % 1 - .5) * planet * 1.9;
        const sy = py + (y - .5) * planet * 1.9;
        const length = planet * (.09 + shape * .24);
        ctx.strokeStyle = cooling > .55 ? '#b9d3cc58' : '#ffd485a9';
        ctx.lineWidth = Math.max(.65, planet * (.006 + shape * .012));
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + length * .4, sy - length * .09);
        ctx.lineTo(sx + length * .63, sy + length * .16);
        ctx.lineTo(sx + length, sy + length * .07);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  };
}

export const forceOpening = new URLSearchParams(location.search).get('intro') === '1';

function startOpening(): Promise<boolean> {
  const motion = matchMedia(motionQuery);
  const query = new URLSearchParams(location.search);
  let seen = false;
  try { seen = localStorage.getItem(seenKey) === '1'; } catch { /* storage blocked */ }
  if (!forceOpening && (seen || hasSeenWelcome() || location.hash ||
      ['text', 'time', 'zoom', 'layers', 'cam', 'show'].some((key) => query.has(key)))) return Promise.resolve(false);

  const dialog = document.querySelector<HTMLDialogElement>('#opening');
  const canvas = dialog?.querySelector('canvas');
  const skip = dialog?.querySelector<HTMLButtonElement>('#opening-skip');
  const pause = dialog?.querySelector<HTMLButtonElement>('#opening-pause');
  const caption = dialog?.querySelector('p');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!dialog || !canvas || !skip || !pause || !caption || !ctx) return Promise.resolve(false);

  const lite = openingLite();
  const paint = makeScene(ctx, lite);
  return new Promise((resolve) => {
    let frame = 0;
    let timer = 0;
    let elapsed = 0;
    let lastFrame = 0;
    let paused = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      dialog.remove();
      try { localStorage.setItem(seenKey, '1'); } catch { /* storage blocked */ }
      resolve(true);
    };
    const watch = () => {
      clearTimeout(timer);
      timer = window.setTimeout(finish, 13_000 - elapsed);
    };
    const draw = (now: number) => {
      const interval = motion.matches || lite ? 52 : 30;
      if (now - lastFrame >= interval) {
        if (lastFrame) elapsed += now - lastFrame;
        lastFrame = now;
        const t = Math.min(1, elapsed / 11_200);
        if (t >= 1) { finish(); return; }
        const ratio = Math.min(1, (lite ? 680 : 1440) / Math.max(innerWidth, innerHeight));
        const w = Math.max(1, Math.round(innerWidth * ratio));
        const h = Math.max(1, Math.round(innerHeight * ratio));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        paint(w, h, t, motion.matches);
        const reveal = Math.max(0, Math.min(1, (t - .79) / .20));
        if (document.querySelector('.globe canvas')) {
          canvas.style.opacity = String(1 - reveal);
          dialog.style.backgroundColor = 'transparent';
        }
        const message = t < .27 ? 'Dust and gas orbit the young Sun.' :
          t < .65 ? 'Material comes together to form a molten Earth.' :
          t < .82 ? 'The young Earth begins to cool.' :
          query.has('time') ? 'The globe is ready to explore.' :
          'Now travel forward to the Cambrian, about 539 million years ago.';
        if (caption.textContent !== message) caption.textContent = message;
      }
      frame = requestAnimationFrame(draw);
    };

    dialog.addEventListener('cancel', (event) => { event.preventDefault(); finish(); });
    skip.addEventListener('click', finish);
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.textContent = paused ? 'Resume' : 'Pause';
      if (paused) {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
      } else {
        lastFrame = 0;
        watch();
        draw(performance.now());
      }
    });
    dialog.showModal();
    skip.focus();
    watch();
    draw(performance.now());
  });
}

export const openingFinished = startOpening();
