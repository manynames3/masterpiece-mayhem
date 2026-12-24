/** Finger paint on the clear sheet. Coordinates are canvas pixels (the painting is W x H). */
export const W = 1000, H = 1184;
export const COLORS = { skin: '#eab093', white: '#fbf6ea', black: '#1a120d', red: '#c2333a', blue: '#4f7fb5', yellow: '#e3ab4b', brown: '#6b4024' } as const;
export type ColorId = keyof typeof COLORS;
export type Pt = [number, number];
export interface Stroke { color: ColorId; size: number; pts: Pt[] }

const FACE: Pt[] = [[329, 348], [315, 415], [309, 503], [326, 592], [355, 670], [415, 711], [474, 700], [548, 659], [614, 600], [646, 548], [562, 452], [511, 400], [444, 355], [385, 336]];

/** An empty face to paint on. */
export function drawBlank(g: CanvasRenderingContext2D) {
  g.beginPath();
  FACE.forEach((p, i) => {
    const n = FACE[(i + 1) % FACE.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2;
    if (i === 0) { const l = FACE[FACE.length - 1]; g.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); }
    g.quadraticCurveTo(p[0], p[1], mx, my);
  });
  const f = g.createLinearGradient(310, 340, 640, 700);
  f.addColorStop(0, '#f3d9c2'); f.addColorStop(1, '#dcb698');
  g.fillStyle = f; g.fill();
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Fixed bristle pattern, so undo can redraw every stroke exactly. */
const BRISTLES = Array.from({ length: 13 }, (_, i) => ({ at: i / 12 - 0.5, light: ((i * 7) % 5) * 14 - 28, w: 1.5 + ((i * 3) % 4) }));

/** Draws the part of a stroke that starts at point `from`; call with 1, 2, 3... as the finger moves. */
export function drawStroke(g: CanvasRenderingContext2D, s: Stroke, from = 0) {
  const c = rgb(COLORS[s.color]);
  g.lineCap = g.lineJoin = 'round';
  for (let i = Math.max(from, s.pts.length > 1 ? 1 : 0); i < s.pts.length; i++) {
    const b = s.pts[i], a = s.pts[i - 1] ?? b, z = s.pts[i - 2] ?? a;
    g.strokeStyle = COLORS[s.color]; g.lineWidth = s.size;
    g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + (a === b ? 0.1 : 0), b[1]); g.stroke();
    const side = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    if (a === b) continue;
    const n1 = side(a, b), n0 = z === a ? n1 : side(z, a);
    for (const h of BRISTLES) {
      const o = h.at * s.size * 0.86;
      g.strokeStyle = `rgba(${c.map((v) => Math.max(0, Math.min(255, v + h.light))).join(',')},.55)`;
      g.lineWidth = Math.min(h.w, s.size / 8);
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

const dab = (color: ColorId, x: number, y: number, r: number): Stroke => ({
  color, size: r, pts: Array.from({ length: 34 }, (_, k): Pt => { const q = Math.min(1, k / 14) * r * 0.5; return [x + Math.cos(k * 0.36) * q, y + Math.sin(k * 0.36) * q]; }),
});
/** Pip's own attempt: for players who can't or don't want to draw. */
export const PIP_FACE: Stroke[] = [
  { color: 'skin', size: 96, pts: [[362, 400], [366, 500], [390, 610], [430, 660]] },
  { color: 'skin', size: 96, pts: [[430, 400], [450, 520], [480, 650]] },
  { color: 'skin', size: 96, pts: [[500, 450], [540, 540], [545, 610]] },
  { color: 'skin', size: 80, pts: [[560, 500], [600, 550], [580, 590]] },
  dab('red', 552, 560, 52), dab('white', 378, 452, 74), dab('white', 508, 476, 56), dab('brown', 392, 444, 32), dab('blue', 498, 486, 26), dab('black', 394, 442, 15), dab('black', 497, 487, 12),
  { color: 'black', size: 11, pts: [[328, 448], [344, 406], [382, 394], [420, 412], [430, 442]] },
  { color: 'black', size: 10, pts: [[470, 470], [492, 438], [526, 436], [552, 464]] },
  { color: 'brown', size: 22, pts: [[334, 384], [372, 354], [416, 368]] },
  { color: 'brown', size: 17, pts: [[474, 414], [512, 420], [552, 410]] },
  { color: 'brown', size: 13, pts: [[446, 470], [450, 520], [452, 556], [424, 568], [402, 560]] },
  { color: 'red', size: 44, pts: [[368, 604], [398, 640], [446, 652], [496, 632], [522, 602]] },
  { color: 'white', size: 19, pts: [[382, 608], [408, 630], [446, 638], [488, 622], [508, 604]] },
  { color: 'red', size: 5, pts: [[414, 622], [416, 642]] }, { color: 'red', size: 5, pts: [[446, 626], [447, 650]] }, { color: 'red', size: 5, pts: [[476, 616], [480, 638]] },
];
