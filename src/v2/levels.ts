/** The memory levels, easy to hard. Close-ups are cut by scripts/make-v2-art.py. Coordinates are canvas pixels (W x H). */
import { H, W, type Pt } from './paint';
import { LEVEL_WORDS } from './text';

export interface Level {
  id: keyof typeof LEVEL_WORDS;
  /** the piece that goes missing */
  hole: Pt[];
  /** seconds to look before it goes, and how many 2-second peeks come after */
  look: number; peeks: number;
  /** how many of the seven pots come ready filled; the player mixes the rest */
  given: number;
}

/** A patch with a slightly broken edge, like flaked-off paint. */
const patch = (x: number, y: number, rx: number, ry: number): Pt[] => Array.from({ length: 14 }, (_, i): Pt => { const a = (i / 14) * Math.PI * 2, k = 1.03 + 0.07 * Math.sin(i * 2.4); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
const girl: Pt[] = [[190, 170], [300, 130], [460, 190], [600, 280], [660, 420], [640, 600], [560, 760], [470, 850], [360, 850], [270, 760], [220, 620], [185, 460], [175, 300]];

export const LEVELS: Level[] = [
  { id: 'moon', look: 8, peeks: 3, given: 4, hole: patch(675, 555, 270, 280) },
  { id: 'fuji', look: 8, peeks: 3, given: 4, hole: patch(530, 520, 260, 170) },
  { id: 'pearl', look: 7, peeks: 3, given: 3, hole: patch(500, 470, 180, 190) },
  { id: 'parasol', look: 7, peeks: 3, given: 3, hole: patch(500, 330, 330, 250) },
  { id: 'lips', look: 6, peeks: 2, given: 2, hole: patch(330, 420, 230, 150) },
  { id: 'hands', look: 6, peeks: 2, given: 2, hole: patch(500, 545, 330, 200) },
  { id: 'eye', look: 6, peeks: 2, given: 2, hole: patch(640, 530, 210, 170) },
  { id: 'claw', look: 6, peeks: 2, given: 1, hole: patch(400, 420, 300, 290) },
  { id: 'smile', look: 6, peeks: 1, given: 1, hole: patch(445, 790, 250, 210) },
  { id: 'face', look: 8, peeks: 2, given: 1, hole: girl },
  { id: 'flip', look: 8, peeks: 1, given: 0, hole: girl.map(([x, y]): Pt => [W - x, H - y]) },
  { id: 'mona', look: 6, peeks: 0, given: 0, hole: [[330, 210], [460, 180], [600, 200], [690, 300], [720, 460], [690, 640], [620, 800], [500, 900], [390, 880], [290, 770], [245, 610], [240, 420], [270, 280]] },
];

/** Which of the painting's seven colors come ready filled: spread from dark to light. */
export const ready = (given: number) => Array.from({ length: given }, (_, i) => Math.round(((i + 0.5) * 7) / given - 0.5));

/** What is under the lost paint. One flat color, so a bare sheet can't look like anything. */
export const BARE: [string, string] = ['#e4d9c4', '#e4d9c4'];

/** Percent needed for one, two and three stars. */
export const STARS = [50, 65, 80] as const;
export const starsFor = (percent: number) => STARS.filter((s) => percent >= s).length;
