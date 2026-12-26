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
  lost: ['Oh no! No picture.', 'Check the internet. Then try again.'],
  paperSub: 'Painter needs just',
  paperBody: 'The real one is safe.',
  paperCall: 'Can you do better?',
} as const;

export interface PaintStats { seconds: number; strokes: number; colors: number }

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
