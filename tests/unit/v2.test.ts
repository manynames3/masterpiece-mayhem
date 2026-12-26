import { describe, expect, it } from 'vitest';
import { CHOO, GAGS, SPRAY, features, pose, row, type Gag } from '../../src/v2/alive';
import { H, W, box } from '../../src/v2/paint';
import { PAINTINGS } from '../../src/v2/paintings';
import { ALL_LINES, TEXT, WORDS, seconds, verdict } from '../../src/v2/text';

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
  const all = [...[TEXT, WORDS.pearl, WORDS.mona].flatMap((w) => Object.values(w)).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v).filter((x): x is string => typeof x === 'string'))), ...ALL_LINES.flatMap((l) => [l.headline, l.critic])];
  it('keeps every sentence short', () => {
    for (const t of all) for (const s of t.split(/(?<=[.!?])\s+/)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(10);
  });
  it('fits headlines on a front page', () => { for (const l of ALL_LINES) expect(l.headline.length, l.headline).toBeLessThanOrEqual(24); });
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
