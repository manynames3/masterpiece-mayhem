/** Mixing paint by the drop. Pure, so it can be tested without a screen. */
export const TUBES = [['white', '#fdf8ec'], ['yellow', '#e6b422'], ['red', '#b5281f'], ['blue', '#1d4f93'], ['brown', '#6a3f1f'], ['black', '#17120f']] as const;
export const MAX_DROPS = 12;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Mixes like paint, not like light: each paint soaks up its share, so yellow and blue make green. `drops` are places in TUBES. */
export function mix(drops: number[]): `#${string}` {
  const sum = [0, 0, 0];
  for (const d of drops) channels(TUBES[d][1]).forEach((v, c) => { sum[c] += Math.log(v) / drops.length; });
  return `#${sum.map((v) => Math.round(Math.exp(v)).toString(16).padStart(2, '0')).join('')}`;
}
/** "2 white, 1 red" */
export const recipe = (drops: number[]) => TUBES.map(([name], i) => [drops.filter((d) => d === i).length, name] as const).filter(([n]) => n).map(([n, name]) => `${n} ${name}`).join(', ');
