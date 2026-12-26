/** Scores a memory painting against the real one. Pure numbers in, numbers out, so it can be tested without a screen. */
export const GX = 50, GY = 59; // the painting is judged on a grid of cells 20 px wide: details smaller than a fingertip don't count
type Rgb = [number, number, number];
export interface Grid { lab: Float32Array; inside: Uint8Array }
/** `bias`: how the average color is off, as Lab: + lighter, + redder, + yellower */
export interface Score { total: number; shape: number; color: number; bias: Rgb }

const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** Lab: distances between colors roughly match what eyes see. */
export function toLab([r, g, b]: Rgb): Rgb {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Which cells lie wholly inside the missing piece: a cell on the edge would show some of the real painting. */
export function cellsInside(mask: Uint8ClampedArray, w: number, h: number) {
  const inside = new Uint8Array(GX * GY).fill(1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[(y * w + x) * 4 + 3] < 250) inside[Math.floor((y * GY) / h) * GX + Math.floor((x * GX) / w)] = 0;
  return inside;
}

/** Averages RGBA pixels (w x h) into the grid. */
export function toGrid(px: Uint8ClampedArray, w: number, h: number, inside: Uint8Array): Grid {
  const sum = new Float64Array(GX * GY * 4), lab = new Float32Array(GX * GY * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = (Math.floor((y * GY) / h) * GX + Math.floor((x * GX) / w)) * 4, i = (y * w + x) * 4;
    sum[c] += px[i]; sum[c + 1] += px[i + 1]; sum[c + 2] += px[i + 2]; sum[c + 3]++;
  }
  for (let c = 0; c < GX * GY; c++) { const n = sum[c * 4 + 3] || 1; lab.set(toLab([sum[c * 4] / n, sum[c * 4 + 1] / n, sum[c * 4 + 2] / n]), c * 3); }
  return { lab, inside };
}

/** Blurs inside the hole only, so the untouched painting around it can't help the score. */
function soften({ lab, inside }: Grid, r: number) {
  const out = new Float32Array(lab.length), R = Math.ceil(r * 2);
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
    if (!inside[y * GX + x]) continue;
    const s = [0, 0, 0]; let n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= GX || Y >= GY || !inside[Y * GX + X]) continue;
      const k = Math.exp(-(dx * dx + dy * dy) / (2 * r * r)); n += k;
      for (let c = 0; c < 3; c++) s[c] += k * lab[(Y * GX + X) * 3 + c];
    }
    for (let c = 0; c < 3; c++) out[(y * GX + x) * 3 + c] = s[c] / n;
  }
  return out;
}

/** Do light, dark and color go up and down in the same places? 1 = the same picture, 0 = nothing alike. Forgives a slip of `slip` cells. */
function alike(a: Float32Array, b: Float32Array, inside: Uint8Array, slip: number) {
  let best = 0;
  for (let sy = -slip; sy <= slip; sy++) for (let sx = -slip; sx <= slip; sx++) {
    const pairs: [number, number][] = [];
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
      const X = x + sx, Y = y + sy;
      if (inside[y * GX + x] && X >= 0 && Y >= 0 && X < GX && Y < GY && inside[Y * GX + X]) pairs.push([(y * GX + x) * 3, (Y * GX + X) * 3]);
    }
    let ab = 0, aa = 0, bb = 0;
    for (let c = 0; c < 3; c++) {
      let ma = 0, mb = 0;
      for (const [i, j] of pairs) { ma += a[i + c]; mb += b[j + c]; }
      ma /= pairs.length; mb /= pairs.length;
      for (const [i, j] of pairs) { const p = a[i + c] - ma, q = b[j + c] - mb; ab += p * q; aa += p * p; bb += q * q; }
    }
    // the 4 keeps an almost flat painting from scoring on specks
    best = Math.max(best, ab / Math.sqrt(aa * bb + (4 * pairs.length) ** 2));
  }
  return best;
}

/** `covered`: how much of the piece has paint on it, 0 to 1. Bare spots cost points, so guessing one corner is not enough. */
export function judge(real: Grid, mine: Grid, covered: number): Score {
  const { inside } = real, ra = soften(real, 1), ma = soften(mine, 1), rb = soften(real, 2.4), mb = soften(mine, 2.4);
  // small marks on their own (eyes, lips, edges), whatever the shading around them does
  const marks = (g: Grid, fine: Float32Array) => { const wide = soften(g, 4); return fine.map((v, i) => v - wide[i]); };
  const shape = 0.3 * alike(ra, ma, inside, 1) + 0.35 * alike(rb, mb, inside, 1) + 0.35 * alike(marks(real, ra), marks(mine, ma), inside, 2);
  const bias: Rgb = [0, 0, 0];
  let off = 0, n = 0;
  for (let i = 0; i < inside.length; i++) if (inside[i]) { off += Math.hypot(rb[i * 3] - mb[i * 3], rb[i * 3 + 1] - mb[i * 3 + 1], rb[i * 3 + 2] - mb[i * 3 + 2]); for (let c = 0; c < 3; c++) bias[c] += mb[i * 3 + c] - rb[i * 3 + c]; n++; }
  const color = Math.max(0, 1 - off / n / 45);
  return { shape, color, bias: bias.map((v) => v / n) as Rgb, total: shape * (0.55 + 0.45 * color) * (0.4 + 0.6 * Math.min(1, covered / 0.92)) };
}

/** Seven paints picked from the missing piece itself: the darkest, the lightest, and five that cover the rest. Each one is the color of a real pixel, never an average. */
export function mixPaints(px: Uint8ClampedArray, inside: (i: number) => boolean): string[] {
  const all: { rgb: Rgb; lab: Rgb }[] = [];
  for (let i = 0; i < px.length / 4; i += 3) if (inside(i)) { const rgb: Rgb = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; all.push({ rgb, lab: toLab(rgb) }); }
  const gap = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mean = (list: typeof all) => { const m: Rgb = [0, 0, 0]; for (const p of list) for (let c = 0; c < 3; c++) m[c] += p.rgb[c] / list.length; return m; };
  all.sort((a, b) => a.lab[0] - b.lab[0]);
  const few = Math.max(4, Math.floor(all.length * 0.012));
  const ends = [mean(all.slice(0, few)), mean(all.slice(-few))];
  // start from colors as far apart as possible, then settle
  let mid: Rgb[] = [toLab(mean(all))];
  while (mid.length < 5) mid.push(all.reduce((far, p) => { const d = Math.min(...mid.map((m) => gap(m, p.lab))); return d > far.d ? { d, p } : far; }, { d: -1, p: all[0] }).p.lab);
  let groups: (typeof all)[] = [];
  for (let k = 0; k < 8; k++) {
    groups = mid.map(() => []);
    for (const p of all) groups[mid.reduce((b, m, i) => (gap(m, p.lab) < gap(mid[b], p.lab) ? i : b), 0)].push(p);
    mid = mid.map((m, i) => (groups[i].length ? toLab(mean(groups[i])) : m));
  }
  const closest = (m: Rgb) => { const l = toLab(m); return all.reduce((a, b) => (gap(b.lab, l) < gap(a.lab, l) ? b : a)).rgb; };
  const paints = [...ends, ...groups.filter((g) => g.length).map(mean)].map(closest).sort((a, b) => toLab(a)[0] - toLab(b)[0]);
  return paints.map((c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
}
