import { hasSeenWelcome } from './lib/welcomeSeen';
import { createOpeningFilm } from './openingFilm';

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
  if (!dialog || !canvas || !skip || !pause || !caption) return Promise.resolve(false);

  const lite = openingLite();
  const duration = 13_500;
  const film = createOpeningFilm(canvas, lite);
  const poster = dialog.querySelector<HTMLDivElement>('.opening-poster');
  const showPoster = () => {
    canvas.hidden = true;
    if (poster) poster.hidden = false;
  };
  if (!film) showPoster();
  canvas.addEventListener('webglcontextlost', showPoster, { once: true });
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
      canvas.removeEventListener('webglcontextlost', showPoster);
      film?.dispose();
      dialog.remove();
      try { localStorage.setItem(seenKey, '1'); } catch { /* storage blocked */ }
      resolve(true);
    };
    const watch = () => {
      clearTimeout(timer);
      timer = window.setTimeout(finish, duration + 1800 - elapsed);
    };
    const draw = (now: number) => {
      const interval = motion.matches || lite ? 52 : 30;
      if (now - lastFrame >= interval) {
        if (lastFrame) elapsed += now - lastFrame;
        lastFrame = now;
        const t = Math.min(1, elapsed / duration);
        if (t >= 1) { finish(); return; }
        const ratio = Math.min(1, (lite ? 640 : 1120) / Math.max(innerWidth, innerHeight));
        const w = Math.max(1, Math.round(innerWidth * ratio));
        const h = Math.max(1, Math.round(innerHeight * ratio));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        if (!canvas.hidden) film?.draw(w, h, elapsed / 1000, motion.matches);
        const reveal = Math.max(0, Math.min(1, (t - .83) / .16));
        if (document.querySelector('.globe canvas')) {
          canvas.style.opacity = String(1 - reveal);
          if (poster) poster.style.opacity = String(1 - reveal);
          dialog.style.backgroundColor = 'transparent';
        }
        const message = t < .25 ? 'Dust and gas orbit the young Sun.' :
          t < .55 ? 'Rocky bodies collide and build the young Earth.' :
          t < .80 ? 'Dark crust breaks around glowing lava on the molten Earth.' :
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
