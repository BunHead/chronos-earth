/**
 * WeatherOverlay — the dial's weather made visible at ground level.
 *
 * When you are down low over a site or battlefield with the Weather & Sky
 * frame open, the dial's cloud and temperature paint the air itself:
 * heavy cloud brings rain, freezing turns it to drifting snow, furnace
 * heat rains fire, and a storm-dark sky cracks with lightning. Pure
 * screen-space canvas — zero cost to the globe, gone when you zoom out.
 */
import { useEffect, useRef } from 'react';

interface WeatherOverlayProps {
  temperature: number;
  cloud: number;
  active: boolean;
  reduceMotion: boolean;
  /** Hold one picture: the rain hangs where it is and no lightning flashes. */
  still?: boolean;
  /** Draw forked bolts with the flashes (the Atlantis storm). */
  bolts?: boolean;
}

interface Drop {
  x: number;
  y: number;
  v: number; // fall speed px/s
  drift: number; // sideways px/s
  len: number; // streak length (rain/fire) or flake radius (snow)
}

/**
 * True when a frame has nothing to change: no drops, no lightning flash
 * still fading, and the canvas already blank. Then the draw is skipped.
 */
export function canSkipFrame(dropCount: number, now: number, flashUntil: number, blank: boolean): boolean {
  return dropCount === 0 && now >= flashUntil && blank;
}

/** A forked bolt from the top of the screen: a jagged trunk and a few branches. */
function drawBolt(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  let x = w * (0.12 + Math.random() * 0.76), y = 0;
  const foot = h * (0.35 + Math.random() * 0.25);
  const walk = (x0: number, y0: number, dx: number, dy: number, n: number) => {
    let px = x0, py = y0;
    ctx.moveTo(px, py);
    for (let i = 0; i < n; i++) {
      px += dx * (0.4 + Math.random()) + (Math.random() - 0.5) * 34;
      py += dy * (0.6 + Math.random() * 0.8);
      ctx.lineTo(px, py);
    }
  };
  ctx.strokeStyle = 'rgba(255, 248, 214, 0.95)';
  ctx.shadowColor = 'rgba(200, 215, 255, 0.9)';
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  const joints: Array<[number, number]> = [];
  while (y < foot) {
    x += (Math.random() - 0.5) * 70;
    y += 22 + Math.random() * 34;
    ctx.lineTo(x, y);
    joints.push([x, y]);
  }
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const [i, [jx, jy]] of joints.entries()) if (i % 3 === 1) walk(jx, jy, i % 2 ? 26 : -26, 22, 4);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

export default function WeatherOverlay({ temperature, cloud, active, reduceMotion, still = false, bolts = false }: WeatherOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ temperature, cloud });
  stateRef.current = { temperature, cloud };

  const on = active && !reduceMotion && cloud >= 0.55;
  const heldRef = useRef({ still, bolts });
  heldRef.current = { still, bolts };

  useEffect(() => {
    if (!on) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let flashUntil = 0;
    let nextFlash = last + 2500 + Math.random() * 5000;
    const drops: Drop[] = [];
    let blank = false;

    const fit = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      blank = true; // resizing a canvas wipes it
    };
    fit();
    window.addEventListener('resize', fit);

    let spread = still; // a held picture starts with its rain already falling
    let bolt = false;
    let drawn = '';
    const spawn = (kind: 'rain' | 'snow' | 'fire'): Drop => ({
      x: Math.random() * (canvas.width + 200) - 100,
      y: (spread ? 0 : -20) + (spread ? 1 : -1) * Math.random() * canvas.height,
      v: kind === 'snow' ? 40 + Math.random() * 50 : 550 + Math.random() * 350,
      drift: kind === 'snow' ? (Math.random() - 0.5) * 60 : 40 + Math.random() * 50,
      len: kind === 'snow' ? 1.5 + Math.random() * 2.2 : 9 + Math.random() * 14,
    });

    const step = (now: number) => {
      const held = heldRef.current.still;
      const dt = held ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const { temperature: t, cloud: c } = stateRef.current;
      // Held: draw one picture, and again only when the weather or window changes.
      const picture = held ? `${t}|${c}|${canvas.width}|${canvas.height}` : '';
      if (held && picture === drawn && !blank) {
        raf = requestAnimationFrame(step);
        return;
      }
      drawn = picture;
      spread = held;
      const kind: 'rain' | 'snow' | 'fire' = t <= 0 ? 'snow' : t >= 38 ? 'fire' : 'rain';
      const strength = Math.min(1, (c - 0.55) / 0.45);
      const want = Math.round(strength * (kind === 'snow' ? 260 : 180));

      while (drops.length < want) drops.push(spawn(kind));
      drops.length = Math.min(drops.length, want);

      // Clear sky: nothing to draw, and the canvas is already blank, so skip
      // the full-screen clear (a real cost on phones at 60 frames a second).
      if (canSkipFrame(drops.length, now, flashUntil, blank)) {
        raf = requestAnimationFrame(step);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      blank = drops.length === 0;
      ctx.strokeStyle =
        kind === 'fire' ? 'rgba(255,140,50,0.75)' : 'rgba(190,215,245,0.55)';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = kind === 'fire' ? 2.2 : 1.3;
      ctx.beginPath();
      for (const d of drops) {
        d.y += d.v * dt;
        d.x += d.drift * dt + (kind === 'snow' ? Math.sin(now / 900 + d.len * 7) * 0.6 : 0);
        if (d.y > canvas.height + 20) {
          d.y = -20;
          d.x = Math.random() * (canvas.width + 200) - 100;
        }
        if (kind === 'snow') {
          ctx.moveTo(d.x + d.len, d.y);
          ctx.arc(d.x, d.y, d.len, 0, Math.PI * 2);
        } else {
          const slant = d.drift / d.v;
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * slant * 6, d.y - d.len);
        }
      }
      if (kind === 'snow') ctx.fill();
      else ctx.stroke();

      // A storm-dark sky cracks with light now and then.
      if (c > 0.8 && kind !== 'fire' && !held) {
        if (now > nextFlash) {
          bolt = heldRef.current.bolts;
          flashUntil = now + 130;
          nextFlash = now + 3000 + Math.random() * 6000;
        }
        if (now < flashUntil) {
          ctx.fillStyle = `rgba(255,255,255,${0.35 * ((flashUntil - now) / 130)})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (bolt) drawBolt(ctx, canvas.width, canvas.height);
          blank = false;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
    };
  }, [on]);

  if (!on) return null;
  return <canvas ref={canvasRef} className="weather-overlay" aria-hidden="true" />;
}
