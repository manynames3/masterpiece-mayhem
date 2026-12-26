import { H, W } from './paint';
import { TEXT } from './text';

const PW = 1080, PH = 1350, HEAD = "'Sofia Sans Extra Condensed Variable', Impact, sans-serif", BODY = "'Hanken Grotesk Variable', system-ui, sans-serif";

/** The painting with the player's sheet on top. */
export function compose(painting: CanvasImageSource, sheet: HTMLCanvasElement | null, flat = false) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.drawImage(painting, 0, 0, W, H);
  if (!sheet) return c;
  if (!flat) { g.shadowColor = 'rgba(20,8,0,.5)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.shadowOffsetX = 2; }
  g.drawImage(sheet, 0, 0);
  return c;
}

/** Two pictures side by side, cut around the piece that matters. */
export async function sideBySide(left: HTMLCanvasElement, right: HTMLCanvasElement, x: number, y: number, names: [string, string]) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  await document.fonts.load(`800 50px ${HEAD}`);
  const g = c.getContext('2d')!, w = 640, h = (w * 640) / 494;
  const sx = Math.max(0, Math.min(W - w, x - w / 2)), sy = Math.max(0, Math.min(H - h, y - h / 2));
  [left, right].forEach((im, i) => {
    g.drawImage(im, sx, sy, w, h, i * 506, 0, 494, 640);
    g.font = `800 50px ${HEAD}`; const t = g.measureText(names[i]).width;
    g.fillStyle = i ? '#d9211c' : '#161416'; g.fillRect(i * 506, 576, t + 36, 64); g.fillStyle = '#fff'; g.fillText(names[i], i * 506 + 18, 625);
  });
  return c;
}

export interface Story { headline: string; critic: string; sub: string; site: string }

/** Draws the front page: big headline, big picture, because most people will see it as a small picture in a chat. */
export async function frontPage(art: HTMLCanvasElement, photo: number, s: Story) {
  await Promise.all([document.fonts.load(`900 100px ${HEAD}`), document.fonts.load(`700 30px ${BODY}`), document.fonts.load(`400 30px ${BODY}`)]);
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efeadc'; g.fillRect(0, 0, PW, PH);
  g.fillStyle = '#d9211c'; g.fillRect(0, 0, PW, 158);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `900 148px ${HEAD}`; g.fillText('The Daily Daub', PW / 2, 128);

  // headline: as big as fits, on one or two lines
  const words = s.headline.toUpperCase().split(' ');
  const wide = (t: string) => g.measureText(t).width;
  const fit = (lines: string[], max: number) => { g.font = `900 100px ${HEAD}`; return Math.min(max, (100 * (PW - 88)) / Math.max(...lines.map(wide))); };
  let lines = [words.join(' ')], size = fit(lines, 250);
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], z = fit(two, 172);
    if (z * 1.75 > size * 1.2 && z * 2 > size * lines.length) { lines = two; size = z; }
  }
  g.fillStyle = '#161416'; g.font = `900 ${size}px ${HEAD}`;
  const lh = size * 0.84, top = 158 + (298 - lh * lines.length) / 2 + size * 0.74;
  lines.forEach((t, i) => g.fillText(t, PW / 2, top + i * lh));

  g.drawImage(art, 0, photo, W, 640, 44, 456, PW - 88, (PW - 88) * 0.64);
  const y = 456 + (PW - 88) * 0.64;

  g.textAlign = 'left'; g.fillStyle = '#161416';
  const block = (t: string, x: number, y0: number, w: number, font: string, step: number) => {
    g.font = font; let line = '', yy = y0;
    for (const word of t.split(' ')) { if (line && wide(`${line} ${word}`) > w) { g.fillText(line, x, yy); yy += step; line = word; } else line = line ? `${line} ${word}` : word; }
    g.fillText(line, x, yy);
  };
  block(s.sub, 44, y + 58, 440, `800 58px ${HEAD}`, 52);
  block(`“${s.critic}” says a professor. ${TEXT.paperBody}`, 520, y + 50, 516, `400 34px ${BODY}`, 41);

  g.fillStyle = '#161416'; g.fillRect(0, PH - 104, PW, 104);
  g.fillStyle = '#fff'; g.font = `900 58px ${HEAD}`; g.fillText(TEXT.paperCall, 44, PH - 34);
  g.textAlign = 'right'; g.font = `700 29px ${BODY}`; g.fillText(s.site, PW - 44, PH - 40);
  return c;
}
