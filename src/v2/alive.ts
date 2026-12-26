/** Brings the player's own drawing to life: it blinks, and giggles, burps or sneezes when poked. */
import { COLORS, H, W, box, drawBlank, drawStroke, thicken, type Stroke } from './paint';
import type { Painting } from './paintings';

export type Gag = 'giggle' | 'burp' | 'sneeze';
export const GAGS: Record<Gag, number> = { giggle: 1.1, burp: 1.3, sneeze: 1.8 }; // seconds
export const CHOO = 0.8; // when the sneeze goes off

/** Never the player's own colors: red flecks would look like blood. */
export const SPRAY = [COLORS.yellow, COLORS.blue, COLORS.white, '#6fae7d'];

/** lid 1 = eyes shut, below 0 = wide open; jaw 1 = mouth wide; big = how far the face swells; wob = jelly. */
export interface Pose { lid: number; jaw: number; big: number; wob: number }
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

export function pose(gag: Gag | null, t: number): Pose {
  if (gag === 'giggle') { const k = bump(t, 0, GAGS.giggle); return { lid: 0.75 * k, jaw: k * (0.35 + 0.35 * Math.sin(t * 34)), big: 0.03 * k * (1 + Math.sin(t * 34)), wob: 14 * k }; }
  if (gag === 'burp') { const up = bump(t, 0, 0.6), out = bump(t, 0.3, GAGS.burp); return { lid: -0.35 * out + 0.4 * up, jaw: Math.max(0, out - up * 0.8), big: 0.07 * up + 0.04 * out, wob: 9 * out }; }
  if (gag === 'sneeze') {
    if (t < CHOO) { const k = t / CHOO; return { lid: 0.6 * k + 0.12 * Math.sin(t * 40) * k, jaw: 0.3 * k * k, big: 0.05 * k, wob: 0 }; }
    const k = Math.max(0, 1 - (t - CHOO) / (GAGS.sneeze - CHOO)); return { lid: k > 0.35 ? 0.95 : 0.95 * (k / 0.35), jaw: k * k, big: 0.13 * k * k, wob: 24 * k };
  }
  return { lid: 0, jaw: 0, big: 0, wob: 0 };
}

const GAP = 110;
type Spots = Pick<Painting, 'eyes' | 'mouth' | 'face'>;
/** Guess where the eyes and mouth are: paint in the top half of the face and paint in the bottom half. */
export function features(strokes: Stroke[], on: Spots) {
  const { y0, y1 } = box(on.face), half = (on.eyes + on.mouth) / 2;
  const top: number[] = [], low: number[] = [];
  for (const s of strokes) if (s.color !== 'skin') for (const [, y] of s.pts) if (y > y0 && y < y1) (y < half ? top : low).push(y);
  const mid = (a: number[], or: number) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : or);
  const mouth = mid(low, on.mouth);
  return { eyes: Math.min(mid(top, on.eyes), mouth - GAP), mouth }; // kept apart so the two moves never fold the paint over
}

const near = (d: number, r: number) => { const k = Math.max(0, 1 - Math.abs(d) / r); return k * k * (3 - 2 * k); };
/** Where a row of paint moves to: rows by the eyes squeeze together, rows by the mouth spread apart. */
export const row = (y: number, f: { eyes: number; mouth: number }, p: Pose) =>
  y - (y - f.eyes) * 0.86 * p.lid * near(y - f.eyes, 84) + (y - f.mouth) * 0.95 * p.jaw * near(y - f.mouth, 88);

const copy = (from?: HTMLCanvasElement) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; if (from) g.drawImage(from, 0, 0); return [c, g] as const; };

export function wake(canvas: HTMLCanvasElement, strokes: Stroke[], on: Painting, onGag: (g: Gag, part: 'start' | 'choo') => void) {
  const { x0, y0, x1, y1 } = box(on.face), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const f = features(strokes, on), g = canvas.getContext('2d')!;
  const [flat, fg] = copy(); drawBlank(fg, on.face, on.skin); thicken(fg);
  // its shadow is drawn once here: a live CSS shadow is too slow on old phones
  const [skin, sg] = copy(); sg.shadowColor = 'rgba(20,8,0,.5)'; sg.shadowBlur = 8; sg.shadowOffsetX = 3; sg.shadowOffsetY = 6; sg.drawImage(flat, 0, 0);
  canvas.classList.add('alive');
  // the paint without the face under it, so features can move over the skin
  const [mask, mg] = copy(); strokes.forEach((s) => drawStroke(mg, s));
  const [ink, ig] = copy(canvas); ig.globalCompositeOperation = 'destination-in'; ig.drawImage(mask, 0, 0);
  const edge = (k: 0 | 1, max: number) => { const v = strokes.flatMap((s) => s.pts.flatMap((p) => [p[k] - s.size, p[k] + s.size])); return [Math.max(0, Math.floor(Math.min(...v))), Math.min(max, Math.ceil(Math.max(...v)))]; };
  const [left, right] = edge(0, W), [first, last] = edge(1, H);
  let gag: Gag | null = null, began = 0, blew = false, still = false, raf = 0, before = performance.now(), blink = before + 700;
  let drops: { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number }[] = [];

  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - before) / 1000); before = now;
    const t = (now - began) / 1000;
    if (gag === 'sneeze' && !blew && t >= CHOO) {
      blew = true; onGag('sneeze', 'choo');
      for (let i = 0; i < 26; i++) { const a = 1.9 + Math.random() * 1.7, v = 500 + Math.random() * 1100; drops.push({ x: cx - 30, y: f.mouth, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 160, r: 4 + Math.random() ** 2 * 17, c: SPRAY[i % SPRAY.length], life: 0.25 + Math.random() * 0.4 }); }
      drops = drops.slice(-90);
    }
    if (gag && t > GAGS[gag]) { gag = null; blink = now + 1200; }
    const p = pose(gag, t);
    if (!gag) { p.lid = bump(now, blink, blink + 190); if (now > blink + 190) blink = now + 1400 + Math.random() * 2200; }
    const rest = !gag && !p.lid && drops.every((d) => d.life <= 0);
    if (rest && still) return;
    still = rest;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    // grow only: shrinking would let the real face peek out
    const z = 1 + p.big; g.setTransform(z, 0, 0, z, cx * (1 - z), cy * (1 - z));
    { const x = x0 - 20, y = y0 - 20, w = x1 - x0 + 40, h = y1 - y0 + 40; g.drawImage(skin, x, y, w, h, x, y, w, h); }
    const STEP = 4;
    for (let y = first; y < last; y += STEP) { const a = row(y, f, p), b = row(y + STEP, f, p); g.drawImage(ink, left, y, right - left, STEP, left + Math.sin(now / 90 + y / 38) * p.wob, a, right - left, b - a + 0.8); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const d of drops) {
      if (d.life > 0) { d.life -= dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.life > 0 ? d.r * 0.7 : d.r * 1.15, 0, 0, 7); g.fill();
    }
  };
  raf = requestAnimationFrame(draw);
  return {
    /** Returns false while she is still busy with the last one. */
    poke(kind: Gag) { if (gag) return false; gag = kind; began = performance.now(); blew = false; onGag(kind, 'start'); return true; },
    stop() { cancelAnimationFrame(raf); },
  };
}
