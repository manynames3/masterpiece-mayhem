import { describe, expect, it } from 'vitest';
import { CHOO, GAGS, SPRAY, features, pose, row, type Gag } from '../../src/v2/alive';
import { H, W, box } from '../../src/v2/paint';
import { PAINTINGS } from '../../src/v2/paintings';
import { GX, GY, judge, mixPaints, toGrid } from '../../src/v2/judge';
import { LEVELS, ready, starsFor } from '../../src/v2/levels';
import { MAX_DROPS, TUBES, mix, recipe } from '../../src/v2/mix';
import { ALL_LINES, LEVEL_WORDS, TEXT, WORDS, advice, looks, memoryHeadline, seconds, verdict } from '../../src/v2/text';

describe('v2: the review reacts to the painting', () => {
  const normal = { seconds: 40, strokes: 20, colors: 4 };
  it('notices the odd ones', () => {
    expect(verdict({ ...normal, strokes: 1, colors: 1, seconds: 2 }).headline).toBe('Less is more');
    expect(verdict({ ...normal, colors: 1 }).headline).toBe('One color, no fear');
    expect(verdict({ ...normal, seconds: 5 }).headline).toBe('Fastest face ever');
    expect(verdict({ ...normal, strokes: 90 }).headline).toBe('So much face');
  });
  it('always has a line for everyone else', () => {
    for (const pick of [0, 0.5, 0.999]) expect(verdict(normal, PAINTINGS[1].words.lines, pick).critic).toBeTruthy();
  });
  it('counts one second properly', () => { expect([seconds(1), seconds(2)]).toEqual(['1 second', '2 seconds']); });
});

describe('v2: words', () => {
  const reviews = [90, 70, 55, 20].flatMap((percent) => [0.2, 0.9].flatMap((shape) => [0.3, 0.95].flatMap((color) => [0.3, 1].flatMap((covered) => ([[1, 1, 1], [20, 0, 0], [-20, 0, 0], [0, 20, 0], [0, -20, 0], [0, 0, 20], [0, 0, -20]] as [number, number, number][]).map((bias) => advice({ percent, shape, color, covered, bias }))))));
  const all = [...reviews, ...[0, 1, 3].map((p) => looks(8, p)), ...[TEXT, WORDS.pearl, WORDS.mona, ...Object.values(LEVEL_WORDS)].flatMap((w) => Object.values(w)).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v).filter((x): x is string => typeof x === 'string'))), ...ALL_LINES.flatMap((l) => [l.headline, l.critic])];
  it('keeps every sentence short', () => {
    for (const t of all) for (const s of t.split(/(?<=[.!?])\s+/)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(10);
  });
  it('fits headlines on a front page', () => { for (const l of ALL_LINES) expect(l.headline.length, l.headline).toBeLessThanOrEqual(24); for (const p of [0, 50, 65, 80]) expect(memoryHeadline(p).length).toBeLessThanOrEqual(24); });
  it('never calls the silly face a restoration', () => {
    for (const l of ALL_LINES) expect(`${l.headline} ${l.critic}`).not.toMatch(/restor|conserv/i);
  });
});

it('v2: Pip paints on the canvas, not off it', () => {
  for (const s of PAINTINGS.flatMap((p) => p.pip)) for (const [x, y] of s.pts) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(W); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(H); }
});

describe('v2: the face comes alive', () => {
  const dot = (y: number) => ({ color: 'black' as const, size: 20, pts: [[450, y]] as [number, number][] });
  for (const p of PAINTINGS) {
    const { y0, y1 } = box(p.face), mid = (p.eyes + p.mouth) / 2;
    it(`${p.id}: finds eyes above the mouth, even in odd drawings`, () => {
      for (const strokes of [p.pip, [], [dot(y0 + 20)], [dot(y1 - 20)], [dot(mid - 5), dot(mid + 5)], [dot(20), dot(1100)]]) {
        const f = features(strokes, p); expect(f.mouth - f.eyes).toBeGreaterThanOrEqual(110); expect(f.eyes).toBeGreaterThan(y0); expect(f.mouth).toBeLessThan(y1);
      }
    });
    it(`${p.id}: never folds the paint over or shrinks the face`, () => {
      const f = features([dot(mid - 5), dot(mid + 5)], p);
      for (const gag of Object.keys(GAGS) as Gag[]) for (let t = 0; t < GAGS[gag]; t += 0.02) {
        const q = pose(gag, t); expect(q.big).toBeGreaterThanOrEqual(0);
        for (let y = 0; y < H; y += 8) expect(row(y + 8, f, q)).toBeGreaterThan(row(y, f, q));
      }
    });
  }
  it('never sneezes red', () => { for (const c of SPRAY) expect(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(3, 5), 16), c).toBeLessThan(80); });
  it('shuts its eyes to sneeze, and ends every joke at rest', () => {
    expect(pose('sneeze', CHOO + 0.01).lid).toBeGreaterThan(0.9);
    for (const gag of Object.keys(GAGS) as Gag[]) for (const v of Object.values(pose(gag, GAGS[gag]))) expect(Math.abs(v)).toBeLessThan(0.02);
  });
});

describe('v2 memory: the score is fair', () => {
  const inside = new Uint8Array(GX * GY); for (let y = 10; y < 50; y++) for (let x = 8; x < 42; x++) inside[y * GX + x] = 1;
  type Rgb = [number, number, number];
  /** one pixel per cell */
  const paint = (color: (x: number, y: number) => Rgb) => { const px = new Uint8ClampedArray(GX * GY * 4); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) px.set([...color(x, y), 255], (y * GX + x) * 4); return px; };
  const grid = (color: (x: number, y: number) => Rgb) => toGrid(paint(color), GX, GY, inside);
  /** a face: two eyes and a mouth on skin */
  const face = (dx = 0, skin: Rgb = [230, 190, 160]) => (x: number, y: number): Rgb => (Math.hypot(x - 17 - dx, y - 23) < 3 || Math.hypot(x - 32 - dx, y - 23) < 3 ? [40, 30, 30] : Math.abs(y - 39) < 2 && Math.abs(x - 25 - dx) < 7 ? [180, 60, 60] : skin);
  const real = grid(face()), pct = (g: ReturnType<typeof grid>, covered = 1) => Math.round(judge(real, g, covered).total * 100);
  it('gives full marks to a perfect copy and none to a bare or one-color sheet', () => {
    expect(pct(grid(face()))).toBeGreaterThanOrEqual(99);
    expect(pct(grid(() => [228, 217, 196]))).toBe(0); expect(pct(grid(() => [230, 190, 160]))).toBe(0);
  });
  it('drops step by step as things slip out of place', () => {
    const slips = [0, 1, 3, 5].map((d) => pct(grid(face(d))));
    expect(slips[1]).toBeGreaterThan(80); // a fingertip off is fine
    for (let i = 1; i < slips.length; i++) expect(slips[i]).toBeLessThan(slips[i - 1]);
  });
  it('charges for wrong colors and bare spots', () => {
    expect(pct(grid(face(0, [120, 160, 220])))).toBeLessThan(90); expect(pct(grid(face()), 0.4)).toBeLessThan(70);
  });
  it('picks seven different paints that are all real colors in the missing piece', () => {
    const px = paint((x, y) => [x * 5, y * 4, 255 - x * 5]), paints = mixPaints(px, (i) => inside[i] === 1);
    const there = new Set(Array.from(inside).flatMap((on, i) => (on ? [`#${[0, 1, 2].map((k) => px[i * 4 + k].toString(16).padStart(2, '0')).join('')}`] : [])));
    for (const p of paints) expect(there).toContain(p);
    expect(new Set(paints).size).toBe(7); for (const p of paints) expect(p).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('gives stars at 50, 65 and 80', () => { expect([49, 50, 64, 65, 80].map(starsFor)).toEqual([0, 1, 1, 2, 3]); });
  it('has twelve levels whose missing piece is on the canvas', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(Object.keys(LEVEL_WORDS));
    for (const l of LEVELS) { const b = box(l.hole); expect(b.x0).toBeGreaterThan(0); expect(b.y0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(W); expect(b.y1).toBeLessThan(H); expect(l.look).toBeGreaterThanOrEqual(5); }
  });
});

describe('v2 memory: mixing paint', () => {
  const [white, yellow, red, blue, brown, black] = TUBES.map((_, i) => i);
  const rgb = (drops: number[]) => [1, 3, 5].map((i) => parseInt(mix(drops).slice(i, i + 2), 16));
  it('mixes like real paint', () => {
    for (let t = 0; t < TUBES.length; t++) expect(mix([t, t])).toBe(TUBES[t][1]);
    const [r, g, b] = rgb([yellow, blue]); expect(g).toBeGreaterThan(r); expect(g).toBeGreaterThan(b); // green
    const orange = rgb([yellow, red]); expect(orange[0]).toBeGreaterThan(orange[1]); expect(orange[1]).toBeGreaterThan(orange[2]);
    expect(rgb([red, white])[1]).toBeGreaterThan(rgb([red])[1]); expect(rgb([red, black])[0]).toBeLessThan(rgb([red])[0]);
    expect(mix([white, brown, red])).toBe(mix([red, white, brown]));
    expect(recipe([red, white, white])).toBe('2 white, 1 red'); expect(MAX_DROPS).toBeGreaterThanOrEqual(8);
  });
  it('gives fewer ready paints as levels rise', () => {
    LEVELS.forEach((l, i) => { if (i) expect(l.given).toBeLessThanOrEqual(LEVELS[i - 1].given); const r = ready(l.given); expect(new Set(r).size).toBe(l.given); for (const k of r) { expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThan(7); } });
  });
  it('names the color fix', () => {
    const say = (bias: [number, number, number]) => advice({ percent: 55, shape: 0.9, color: 0.6, covered: 1, bias });
    expect(say([-20, 3, 3])).toContain('Add some white'); expect(say([2, 3, 18])).toContain('Add a little blue');
  });
  it('knows when the colors are too dark', () => {
    const inside = new Uint8Array(GX * GY).fill(1), px = (v: number) => new Uint8ClampedArray(GX * GY * 4).map((_, i) => (i % 4 === 3 ? 255 : v + (i % 40)));
    expect(judge(toGrid(px(150), GX, GY, inside), toGrid(px(80), GX, GY, inside), 1).bias[0]).toBeLessThan(-10);
  });
});
