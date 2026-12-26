/** Every word the player reads. Rules: 2nd-grade English, one idea at a time, tease the paint and never the player. */
export const TEXT = {
  clean: { who: 'Johannes Vermeer', title: 'Girl with a Pearl Earring', made: 'About 1665. Oil paint and a lot of dirt.' },
  cleanHint: 'Rub the dirt off',
  cleanDone: ['So clean!', 'Real restorers sometimes clean with spit. Really.'],
  cleanNext: 'Eww. What next?',
  lookHint: 'Something is hiding. Shine the lamp.',
  lookDone: ['A green curtain!', 'It faded long ago. Museum scans found it. We drew our best guess.'],
  lookNext: 'Now let me paint',
  paint: ['Paint her a new face', 'It goes on a clear sheet, so she is safe.'],
  poke: 'Poke her!',
  yell: { giggle: 'Hee hee!', burp: 'BURP!', sneeze: 'ACHOO!' },
  gasp: { giggle: 'It giggled. Make it stop.', burp: 'That was not me.', sneeze: 'Bless you. Wait. What?' },
  safe: ['Phew. It comes off!', 'Real repairs should come off too. That keeps the art safe.'],
  note: { title: 'Girl with a New Face', me: 'by ME!', pip: 'by Pip (a sponge)' },
  paperSub: 'Painter needs just',
  paperBody: 'The real one is safe.',
  paperCall: 'Can you do better?',
} as const;

export interface PaintStats { seconds: number; strokes: number; colors: number }

const LINES = [
  { headline: 'Pearl fine. Face new.', critic: 'It has eyes. I counted.' },
  { headline: 'Girl gets new face', critic: 'I need to sit down.' },
  { headline: 'Who is she now?', critic: 'The pearl looks great.' },
  { headline: 'Museum speechless', critic: 'I have no words. I am out of words.' },
];

/** The headline and the professor's review react to how the face was painted. */
export function verdict(s: PaintStats, pick = Math.random()) {
  if (s.strokes <= 3) return { headline: 'Less is more', critic: 'Is it done? I think it is done.' };
  if (s.colors === 1) return { headline: 'One color, no fear', critic: 'Just one color. Brave.' };
  if (s.seconds < 12) return { headline: 'Fastest face ever', critic: 'That was fast. Was it too fast?' };
  if (s.strokes > 60) return { headline: 'So much face', critic: 'I can see it from across the street.' };
  return LINES[Math.floor(pick * LINES.length)];
}

export const PIP_VERDICT = { headline: 'Sponge paints face', critic: 'A sponge did this. A sponge!' };
export const ALL_LINES = [...LINES, PIP_VERDICT];
export const seconds = (n: number) => `${n} second${n === 1 ? '' : 's'}`;
