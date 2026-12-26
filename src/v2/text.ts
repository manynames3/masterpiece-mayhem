/** Every word the player reads. Rules: 2nd-grade English, one idea at a time, tease the paint and never the player. */
export const TEXT = {
  cleanHint: 'Rub the dirt off',
  lookHint: 'Something is hiding. Shine the lamp.',
  lookNext: 'Now let me paint',
  paint: ['Paint her a new face', 'It goes on a clear sheet, so she is safe.'],
  poke: 'Poke her!',
  yell: { giggle: 'Hee hee!', burp: 'BURP!', sneeze: 'ACHOO!' },
  gasp: { giggle: 'It giggled. Make it stop.', burp: 'That was not me.', sneeze: 'Bless you. Wait. What?' },
  safe: ['Phew. It comes off!', 'Real repairs should come off too. That keeps the art safe.'],
  note: { me: 'by ME!', pip: 'by Pip (a sponge)' },
  next: 'Next painting',
  again: 'Paint again',
  big: 'Play the big game',
  home: ['Paint it back', 'A piece will vanish. Can you paint it from memory?'],
  silly: 'Silly face',
  memory: 'Memory game',
  levels: 'Levels',
  start: 'I am ready',
  back: ['Paint it back', 'Tap a + to mix a new color.'],
  mix: 'Tap paints to mix.',
  unmix: 'Take back a drop',
  real: 'The real one',
  mine: 'Yours',
  compare: 'Tap to compare',
  touch: { solid: 'Brush', dry: 'Dry brush', blend: 'Blend' },
  size: 'Brush size',
  retry: 'Try again',
  nextLevel: 'Next level',
  skip: 'Skip it',
  share: 'Show a friend',
  won: 'You did all 12!',
  memorySub: 'right, all from memory',
  lost: ['Oh no! No picture.', 'Check the internet. Then try again.'],
  paperSub: 'Painter needs just',
  paperBody: 'The real one is safe.',
  paperCall: 'Can you do better?',
} as const;

export interface PaintStats { seconds: number; strokes: number; colors: number }

export interface Marks { percent: number; shape: number; color: number; covered: number; bias: [number, number, number] }
/** The biggest thing wrong with the colors, and the paint that fixes it. */
function tint([light, red, yellow]: Marks['bias']) {
  const most = Math.max(Math.abs(light), Math.abs(red), Math.abs(yellow));
  if (most < 5) return 'Now look hard at the colors.';
  if (most === Math.abs(light)) return light > 0 ? 'Your colors are too pale. Mix them darker.' : 'Your colors are too dark. Add some white.';
  if (most === Math.abs(red)) return red > 0 ? 'Your colors are too red.' : 'Your colors need a little red.';
  return yellow > 0 ? 'Your colors are too yellow. Add a little blue.' : 'Your colors are too blue. Add a little yellow.';
}
/** What the professor says about a memory painting: always the one thing that would help most. */
export function advice(m: Marks) {
  if (m.percent >= 80) return 'Wait. Which one is real?';
  if (m.covered < 0.85) return 'I see bare spots. Fill it all in.';
  if (m.shape < 0.45 && m.color < 0.6) return 'Paint the big shapes first. Small bits come last.';
  const close = m.percent >= 65 && 'So close!';
  return m.shape < m.color ? `${close || 'Good colors.'} Now check where things go.` : `${close || 'Good shapes.'} ${tint(m.bias)}`;
}
export const memoryHeadline = (percent: number) => (percent >= 80 ? 'Which one is real?' : percent >= 65 ? 'Almost fooled us' : percent >= 50 ? 'Not bad at all' : 'Something looks off');
export const looks = (seconds_: number, peeks: number) => `Look for ${seconds_} seconds. ${peeks === 0 ? 'No peeking!' : peeks === 1 ? 'You get 1 peek.' : `You get ${peeks} peeks.`}`;

/** What each painting says for itself. */
export const WORDS = {
  pearl: {
    who: 'Johannes Vermeer', title: 'Girl with a Pearl Earring', made: 'About 1665. Oil paint and a lot of dirt.',
    cleanDone: ['So clean!', 'Real restorers sometimes clean with spit. Really.'], cleanNext: 'Eww. What next?',
    look: ['Look closer', 'The dark wall has a secret.'],
    lookDone: ['A green curtain!', 'It faded long ago. Museum scans found it. We drew our best guess.'],
    newTitle: 'Girl with a New Face',
    lines: [{ headline: 'Pearl fine. Face new.', critic: 'The pearl looks great.' }],
  },
  mona: {
    who: 'Leonardo da Vinci', title: 'Mona Lisa', made: 'About 1503. Oil paint and a lot of dirt.',
    cleanDone: ['There she is!', 'A thief took her in 1911. She came back.'], cleanNext: 'Wow. What next?',
    look: ['Look closer', 'Her face has a secret.'],
    lookDone: ['She has eyebrows!', 'One expert thinks they faded away. We drew our best guess.'],
    newTitle: 'Mona Sneeza',
    lines: [{ headline: 'Mona who?', critic: 'Where did the smile go?' }],
  },
} as const;

/** The memory levels: what went missing, and one true thing to know about it. */
export const LEVEL_WORDS = {
  moon: { title: 'The moon', fact: 'Van Gogh painted this night in the daytime.' },
  fuji: { title: 'The tiny mountain', fact: 'It is Mount Fuji. It only looks small next to the wave.' },
  pearl: { title: 'The pearl', fact: 'It is just a few dabs of paint. There is no hook.' },
  parasol: { title: 'The red umbrella', fact: 'Look close. It has lots of tiny dots of color.' },
  lips: { title: 'The lips', fact: 'Little white spots make them look wet.' },
  hands: { title: 'The two hands', fact: 'The fingers never touch. That is the best part.' },
  eye: { title: 'The eye', fact: 'The white spot makes it look alive.' },
  claw: { title: 'The big wave', fact: 'It is a print. Wood blocks were used like stamps.' },
  smile: { title: 'The smile', fact: 'It has no hard lines. It is all soft shadow.' },
  face: { title: 'The whole face', fact: 'Nobody knows who she was.' },
  flip: { title: 'Upside down', fact: 'Artists flip pictures to see the shapes better.' },
  mona: { title: 'Mona Lisa', fact: 'Da Vinci worked on her for years.' },
} as const;

interface Line { headline: string; critic: string }
const LINES: Line[] = [
  { headline: 'New face in town', critic: 'It has eyes. I counted.' },
  { headline: 'She gets a new face', critic: 'I need to sit down.' },
  { headline: 'Museum speechless', critic: 'I have no words. I am out of words.' },
];

/** The headline and the professor's review react to how the face was painted. */
export function verdict(s: PaintStats, own: readonly Line[] = [], pick = Math.random()) {
  if (s.strokes <= 3) return { headline: 'Less is more', critic: 'Is it done? I think it is done.' };
  if (s.colors === 1) return { headline: 'One color, no fear', critic: 'Just one color. Brave.' };
  if (s.seconds < 12) return { headline: 'Fastest face ever', critic: 'That was fast. Was it too fast?' };
  if (s.strokes > 60) return { headline: 'So much face', critic: 'I can see it from across the street.' };
  const all = [...own, ...LINES];
  return all[Math.floor(pick * all.length)];
}

export const PIP_VERDICT = { headline: 'Sponge paints face', critic: 'A sponge did this. A sponge!' };
export const ALL_LINES: Line[] = [...LINES, PIP_VERDICT, ...Object.values(WORDS).flatMap<Line>((w) => w.lines)];
export const seconds = (n: number) => `${n} second${n === 1 ? '' : 's'}`;
