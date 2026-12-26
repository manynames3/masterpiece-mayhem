/** Finger paint on the clear sheet. Coordinates are canvas pixels (the painting is W x H). */
export const W = 1000, H = 1184;
export const COLORS = { skin: '#eab093', white: '#fbf6ea', black: '#1a120d', red: '#c2333a', blue: '#4f7fb5', yellow: '#e3ab4b', brown: '#6b4024' } as const;
export type ColorId = keyof typeof COLORS;
export type Pt = [number, number];
/** How the brush touches: solid paint, a dry brush that lets the paint below show through, or a finger that drags wet paint around. */
export type Touch = 'solid' | 'dry' | 'blend';
/** a color name, or any #rrggbb */
export interface Stroke { color: ColorId | `#${string}`; size: number; pts: Pt[]; touch?: Touch }

export const box = (pts: Pt[]) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };

/** A smooth closed shape through the points. */
export function outline(g: CanvasRenderingContext2D, face: Pt[]) {
  g.beginPath();
  face.forEach((p, i) => {
    const n = face[(i + 1) % face.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2;
    if (i === 0) { const l = face[face.length - 1]; g.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); }
    g.quadraticCurveTo(p[0], p[1], mx, my);
  });
}

/** An empty shape to paint on. */
export function drawBlank(g: CanvasRenderingContext2D, face: Pt[], skin: [string, string]) {
  outline(g, face);
  const { x0, y0, x1, y1 } = box(face), f = g.createLinearGradient(x0, y0, x1, y1);
  f.addColorStop(0, skin[0]); f.addColorStop(1, skin[1]);
  g.fillStyle = f; g.fill();
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Fixed bristle pattern, so undo can redraw every stroke exactly. */
const BRISTLES = Array.from({ length: 13 }, (_, i) => ({ at: i / 12 - 0.5, light: ((i * 7) % 5) * 14 - 28, w: 1.5 + ((i * 3) % 4) }));

let finger: HTMLCanvasElement | undefined;
/** Drags the paint at `a` along to `b`, softest at the rim. */
function smear(g: CanvasRenderingContext2D, a: Pt, b: Pt, size: number) {
  const k = g.getTransform().a, d = Math.max(2, Math.round(size * k)), r = size / 2, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (size * 0.12));
  finger ??= document.createElement('canvas'); finger.width = finger.height = d;
  const f = finger.getContext('2d')!, rim = f.createRadialGradient(d / 2, d / 2, d * 0.2, d / 2, d / 2, d / 2);
  rim.addColorStop(0, '#000'); rim.addColorStop(1, 'transparent'); f.fillStyle = rim;
  const on = (i: number): Pt => [a[0] + ((b[0] - a[0]) * i) / n - r, a[1] + ((b[1] - a[1]) * i) / n - r];
  g.globalAlpha = 0.72;
  for (let i = 1; i <= n; i++) {
    const p = on(i - 1), q = on(i);
    f.globalCompositeOperation = 'copy'; f.drawImage(g.canvas, p[0] * k, p[1] * k, d, d, 0, 0, d, d);
    f.globalCompositeOperation = 'destination-in'; f.fillRect(0, 0, d, d);
    g.drawImage(finger, q[0], q[1], size, size);
  }
  g.globalAlpha = 1;
}

/** Draws the part of a stroke that starts at point `from`; call with 1, 2, 3... as the finger moves. */
export function drawStroke(g: CanvasRenderingContext2D, s: Stroke, from = 0) {
  const hex = COLORS[s.color as ColorId] ?? s.color, c = rgb(hex);
  g.lineCap = g.lineJoin = 'round';
  for (let i = from; i < s.pts.length; i++) {
    const b = s.pts[i], a = s.pts[i - 1] ?? b, z = s.pts[i - 2] ?? a;
    if (s.touch === 'blend') { if (a !== b) smear(g, a, b, s.size); continue; }
    const dry = s.touch === 'dry' && a !== b;
    if (!dry) { g.strokeStyle = hex; g.lineWidth = s.size; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + (a === b ? 0.1 : 0), b[1]); g.stroke(); }
    const side = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    if (a === b) continue;
    const n1 = side(a, b), n0 = z === a ? n1 : side(z, a);
    for (const h of BRISTLES) {
      const o = h.at * s.size * 0.86;
      g.strokeStyle = `rgba(${c.map((v) => Math.max(0, Math.min(255, v + h.light * (dry ? 0.6 : 1)))).join(',')},${dry ? 0.9 : 0.55})`;
      g.lineWidth = dry ? (h.w * s.size) / 46 : Math.min(h.w, s.size / 8);
      g.beginPath(); g.moveTo(a[0] + n0[0] * o, a[1] + n0[1] * o); g.lineTo(b[0] + n1[0] * o, b[1] + n1[1] * o); g.stroke();
    }
  }
}

/** Lights the ridges from the top left, so flat strokes look like thick paint. */
export function thicken(g: CanvasRenderingContext2D) {
  const d = g.getImageData(0, 0, W, H), s = new Uint8ClampedArray(d.data);
  const lum = (i: number) => s[i] * 0.3 + s[i + 1] * 0.59 + s[i + 2] * 0.11;
  for (let y = 3; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = (y * W + x) * 4;
    if (!s[i + 3]) continue;
    const slope = lum(((y + 2) * W + x + 2) * 4) - lum(((y - 2) * W + x - 2) * 4);
    const rim = s[((y - 3) * W + x) * 4 + 3] < 40 ? 34 : 0;
    const e = Math.max(-34, Math.min(34, slope * 0.5)) + rim;
    for (let k = 0; k < 3; k++) d.data[i + k] = s[i + k] + e;
  }
  g.putImageData(d, 0, 0);
}

export const dab = (color: ColorId, x: number, y: number, r: number): Stroke => ({
  color, size: r, pts: Array.from({ length: 34 }, (_, k): Pt => { const q = Math.min(1, k / 14) * r * 0.5; return [x + Math.cos(k * 0.36) * q, y + Math.sin(k * 0.36) * q]; }),
});

/** A quarter-size copy of whatever `draw` paints, as pixels: plenty for judging and mixing paints. */
export const SW = 250, SH = 296;
export function pixels(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high'; g.scale(SW / W, SH / H); draw(g);
  return g.getImageData(0, 0, SW, SH).data;
}
