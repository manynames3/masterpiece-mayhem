import { describe, expect, it } from 'vitest';
import { H, PIP_FACE, W } from '../../src/v2/paint';
import { ALL_LINES, TEXT, seconds, verdict } from '../../src/v2/text';

describe('v2: the review reacts to the painting', () => {
  const normal = { seconds: 40, strokes: 20, colors: 4 };
  it('notices the odd ones', () => {
    expect(verdict({ ...normal, strokes: 1, colors: 1, seconds: 2 }).headline).toBe('Less is more');
    expect(verdict({ ...normal, colors: 1 }).headline).toBe('One color, no fear');
    expect(verdict({ ...normal, seconds: 5 }).headline).toBe('Fastest face ever');
    expect(verdict({ ...normal, strokes: 90 }).headline).toBe('So much face');
  });
  it('always has a line for everyone else', () => {
    for (const pick of [0, 0.5, 0.999]) expect(verdict(normal, pick).critic).toBeTruthy();
  });
  it('counts one second properly', () => { expect([seconds(1), seconds(2)]).toEqual(['1 second', '2 seconds']); });
});

describe('v2: words', () => {
  const all = [...Object.values(TEXT).flatMap((v) => (typeof v === 'string' ? [v] : [...Object.values(v)])), ...ALL_LINES.flatMap((l) => [l.headline, l.critic])];
  it('keeps every sentence short', () => {
    for (const t of all) for (const s of t.split(/(?<=[.!?])\s+/)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(10);
  });
  it('fits headlines on a front page', () => { for (const l of ALL_LINES) expect(l.headline.length, l.headline).toBeLessThanOrEqual(24); });
  it('never calls the silly face a restoration', () => {
    for (const l of ALL_LINES) expect(`${l.headline} ${l.critic}`).not.toMatch(/restor|conserv/i);
  });
});

it('v2: Pip paints on the canvas, not off it', () => {
  for (const s of PIP_FACE) for (const [x, y] of s.pts) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(W); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(H); }
});
