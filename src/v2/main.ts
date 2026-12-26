import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource/gochi-hand';
import '@fontsource-variable/hanken-grotesk/wght.css';
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import './v2.css';
import { drawHero, type HeroId, type WorkerState } from '../art/crew';
import { audio, haptic } from '../core/audio';
import { clear, h } from '../ui/dom';
import { ICONS } from '../ui/icons';
import { canSpeak, speak, stopSpeaking } from '../ui/speak';
import { COLORS, H, W, drawBlank, drawStroke, thicken, type ColorId, type Pt, type Stroke } from './paint';
import { wake, type Gag } from './alive';
import { compose, frontPage } from './paper';
import { PAINTINGS, type Painting } from './paintings';
import { PIP_VERDICT, TEXT, seconds, verdict } from './text';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const load = async (n: string) => { const i = new Image(); i.src = `./art/v2/${n}.jpg`; await i.decode(); return i; };
const pictures = new Map<string, Record<'dirty' | 'clean' | 'secret', Promise<HTMLImageElement>>>();
const artOf = ({ id }: Painting) => { let a = pictures.get(id); if (!a) { a = { dirty: load(`${id}/dirty`), clean: load(`${id}/clean`), secret: load(`${id}/secret`) }; Object.values(a).forEach((p) => p.catch(() => {})); pictures.set(id, a); } return a; };
const SITE = 'masterpiece-mayhem.pages.dev/v2'; // the shared picture outlives any preview address
const linkTo = (p: Painting) => `https://${SITE}${p === PAINTINGS[0] ? '' : `?p=${p.id}`}`;

// ---------------------------------------------------------------- the room
const under = h('img', { alt: '', draggable: 'false' });
const top = h('canvas', { width: W, height: H, class: 'top' });
const paint = h('canvas', { width: W, height: H });
const sheet = h('div', { class: 'sheet', hidden: true }, paint, ...['a', 'b', 'c', 'd'].map((t) => h('i', { class: `tape ${t}` })));
const tool = h('i', { class: 'tool swab' });
const stage = h('div', { class: 'stage' }, under, top, sheet, tool);
const hint = h('p', { class: 'hint' });
const yell = h('p', { class: 'yell', 'aria-hidden': 'true' });
const card = h('div', { class: 'card', 'aria-live': 'polite' });
const bubble = h('p', { class: 'bubble', hidden: true });
const crew = h('canvas', { class: 'crew', 'aria-hidden': 'true' });
const bar = h('div', { class: 'bar' });
const mute = h('button', { class: 'mute', type: 'button', 'aria-label': 'Mute sound', 'aria-pressed': 'false', html: ICONS.sound, onclick: () => {
  const off = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(off)); audio.setSound(!off);
} });
/** For players who can't read yet: every new label and speech bubble is read out loud. */
const read = canSpeak() && h('button', { class: 'mute read', type: 'button', 'aria-label': 'Read to me', 'aria-pressed': 'false', html: ICONS.ear, onclick: () => {
  const on = read && read.getAttribute('aria-pressed') !== 'true';
  if (read) read.setAttribute('aria-pressed', String(on)); if (on) tell(); else stopSpeaking();
} });
const tell = () => { if (read && read.getAttribute('aria-pressed') === 'true') speak([...(bubble.hidden ? [] : [bubble]), ...card.querySelectorAll('small, b, span, em')].map((e) => e.textContent!.replace(/[.]?$/, '.')).join(' ')); };
const room = h('main', { class: 'room' }, h('i', { class: 'side l' }), h('i', { class: 'side r' }), mute, read, h('div', { class: 'frame' }, stage, yell, hint), card, h('div', { class: 'floor' }, bubble, crew), bar);
document.getElementById('v2')!.append(room);
for (const el of [card, bubble]) new MutationObserver(() => el.textContent && tell()).observe(el, { childList: true });
audio.setMusic(false); // a quiet gallery: the rubbing is the soundtrack
addEventListener('pointerdown', () => audio.unlock());

const go = (label: string, onclick: () => void, cls = 'go') => h('button', { type: 'button', class: cls, onclick: () => { audio.play('tap'); onclick(); } }, label);
const say = (lines: readonly string[]) => { clear(card); card.append(h('b', null, lines[0]), h('span', null, lines[1])); };
const show = (...els: Node[]) => { clear(bar); bar.append(...els); };
const step = (name: string) => { room.dataset.step = name; };

// ---------------------------------------------------------------- the crew
const CREW: { id: HeroId; x: number; s: number }[] = [{ id: 'pip', x: 0.2, s: 1 }, { id: 'bristle', x: 0.5, s: 1 }, { id: 'mo', x: 0.8, s: 0.86 }];
let mood: Record<string, WorkerState> = {};
let skip = false;
function drawCrew(ms: number) {
  requestAnimationFrame(drawCrew);
  if ((skip = !skip)) return; // every other frame: they are the slowest thing to draw on old phones
  const w = crew.clientWidth, ht = crew.clientHeight;
  if (!w || !ht) return;
  const k = Math.min(2, devicePixelRatio);
  if (crew.width !== Math.round(w * k) || crew.height !== Math.round(ht * k)) { crew.width = Math.round(w * k); crew.height = Math.round(ht * k); }
  const g = crew.getContext('2d')!;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, ht);
  const size = Math.min((ht - 54) / 3, w / 7.4);
  CREW.forEach((c, i) => drawHero(g, w * c.x, ht - 10, c.s * size, { t: ms / 1000 + i, hero: c.id, state: mood[c.id] ?? 'idle', facing: i === 2 ? -1 : 1, lookX: (0.5 - c.x) * 1.4, lookY: -0.8 }));
}
requestAnimationFrame(drawCrew);

// ---------------------------------------------------------------- rubbing
const at = (e: PointerEvent): Pt => { const r = stage.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
const moveTool = (p: Pt) => { tool.style.left = `${(p[0] / W) * 100}%`; tool.style.top = `${(p[1] / H) * 100}%`; };

/** One finger on the painting at a time; returns a function that stops listening. */
function follow(on: { down?: (p: Pt) => void; move: (p: Pt) => void; up?: () => void }) {
  let id: number | null = null;
  const down = (e: PointerEvent) => { if (id !== null || e.button) return; id = e.pointerId; try { stage.setPointerCapture(id); } catch { /* already released */ } on.down?.(at(e)); };
  const move = (e: PointerEvent) => { if (e.pointerId !== id) return; const all = e.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [e]) on.move(at(c)); };
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; on.up?.(); };
  const off = new AbortController(), o = { signal: off.signal };
  stage.addEventListener('pointerdown', down, o); stage.addEventListener('pointermove', move, o);
  stage.addEventListener('pointerup', up, o); stage.addEventListener('pointercancel', up, o);
  return () => off.abort();
}

/** A soft, ragged fingertip. */
function makeStamp(soft: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 120;
  const g = c.getContext('2d')!;
  if (soft) { const r = g.createRadialGradient(60, 60, 6, 60, 60, 60); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 120, 120); return c; }
  let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 50; g.fillStyle = `rgba(0,0,0,${0.05 + 0.09 * (1 - r / 50)})`; g.beginPath(); g.arc(60 + Math.cos(a) * r, 60 + Math.sin(a) * r, 4 + rnd() * 9, 0, 7); g.fill(); }
  return c;
}

/** Rub the top picture away to show the one under it. Resolves when enough is gone. */
function rub(o: { over: HTMLImageElement; radius: number; need: number; lamp?: boolean; demo?: Pt[]; spot?: Painting['spot'] }) {
  return new Promise<void>((resolve) => {
    const g = top.getContext('2d')!, stamp = makeStamp(!!o.lamp);
    top.style.opacity = '1'; g.globalCompositeOperation = 'source-over'; g.drawImage(o.over, 0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    const GX = 25, GY = 30, seen = new Uint8Array(GX * GY);
    const inSpot = (x: number, y: number) => !o.spot || Math.hypot(x - o.spot[0], y - o.spot[1]) < o.spot[2];
    let total = 0; for (let cy = 0; cy < GY; cy++) for (let cx = 0; cx < GX; cx++) if (inSpot(((cx + 0.5) / GX) * W, ((cy + 0.5) / GY) * H)) total++;
    let last: Pt | null = null, count = 0, ticks = 0, over = false, quiet = 0;
    const mark = (p: Pt) => {
      const a = last ?? p, n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (o.radius * 0.14)));
      for (let i = 1; i <= n; i++) {
        const x = a[0] + ((p[0] - a[0]) * i) / n, y = a[1] + ((p[1] - a[1]) * i) / n;
        g.drawImage(stamp, x - o.radius, y - o.radius, o.radius * 2, o.radius * 2);
        const r = o.radius * 0.72;
        for (let cy = 0; cy < GY; cy++) for (let cx = 0; cx < GX; cx++) if (!seen[cy * GX + cx] && Math.hypot(((cx + 0.5) / GX) * W - x, ((cy + 0.5) / GY) * H - y) < r) { seen[cy * GX + cx] = 1; if (inSpot(((cx + 0.5) / GX) * W, ((cy + 0.5) / GY) * H)) count++; }
      }
      last = p; moveTool(p);
      tool.style.setProperty('--dirt', String(Math.min(1, count / total + 0.15)));
      if (Math.floor((count / total) * 12) > ticks) { ticks++; haptic(8); if (o.lamp) audio.play('sparkle', { vol: 0.35, pitch: 1 + ticks * 0.05 }); }
    };
    const finish = async () => {
      if (over) return; over = true; stop(); clearInterval(hush); audio.stopLoops();
      top.style.opacity = '0'; hint.textContent = ''; tool.hidden = true; haptic(25); audio.play(o.lamp ? 'chime' : 'success');
      await wait(700); resolve();
    };
    const stop = follow({
      down: (p) => { hint.textContent = ''; last = null; mark(p); },
      move: (p) => { const d = last ? Math.hypot(p[0] - last[0], p[1] - last[1]) : 0; mark(p); if (!o.lamp) audio.setLoop('scrub', Math.min(1, 0.35 + d / 60)); quiet = 0; if (count / total >= o.need) void finish(); },
      up: () => { last = null; audio.stopLoops(); if (count / total >= o.need) void finish(); },
    });
    const hush = setInterval(() => { if (++quiet > 1) audio.setLoop('scrub', 0); }, 90); // finger held still
    tool.className = `tool ${o.lamp ? 'lamp' : 'swab'}`; tool.hidden = false;
    show(go(o.lamp ? 'Show me' : 'Clean it for me', () => void finish(), 'plain'));
    // show how it works by doing a little of it
    void (async () => { for (const p of o.demo ?? []) { if (over) return; mark(p); await wait(16); } if (o.demo) last = null; })();
  });
}
const sweep = (pts: Pt[], n: number): Pt[] => Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; });

// ---------------------------------------------------------------- painting
function paintFace(on: Painting) {
  return new Promise<{ strokes: Stroke[]; seconds: number; byPip: boolean }>((resolve) => {
    const g = paint.getContext('2d')!;
    let strokes: Stroke[] = [], color: ColorId = 'black', width = 46, began = 0, byPip = false;
    const redraw = () => { g.clearRect(0, 0, W, H); drawBlank(g, on.face, on.skin); strokes.forEach((s) => drawStroke(g, s)); sync(); };
    const sync = () => { done.disabled = undo.disabled = !strokes.length; };
    const swatches = (Object.keys(COLORS) as ColorId[]).map((c) => h('button', { type: 'button', class: 'dot', style: `--c:${COLORS[c]}`, 'aria-label': c, 'aria-pressed': String(c === color), onclick: () => {
      color = c; swatches.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('aria-label') === c))); audio.play('squish', { vol: 0.5 });
    } }));
    const sizes = ([['Big brush', 46], ['Small brush', 15]] as const).map(([name, n]) => h('button', { type: 'button', class: 'size', style: `--n:${n / 2}px`, 'aria-label': name, 'aria-pressed': String(n === width), onclick: () => {
      width = n; sizes.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('aria-label') === name))); audio.play('tap');
    } }));
    const undo = go('Undo', () => { strokes.pop(); redraw(); }, 'plain');
    const end = () => { stop(); audio.stopLoops(); resolve({ strokes, byPip, seconds: Math.max(1, Math.round((performance.now() - began) / 1000)) }); };
    const done = go('Done', end);
    const pip = go('Let Pip paint it', async () => {
      stop(); byPip = true; began ||= performance.now(); strokes = []; redraw(); [pip, undo, done, ...sizes, ...swatches].forEach((b) => (b.disabled = true));
      for (const s of on.pip) { strokes.push(s); drawStroke(g, s); audio.play('squish', { vol: 0.35 }); await wait(130); }
      await wait(500); end();
    }, 'plain');
    const stop = follow({
      down: (p) => { began ||= performance.now(); strokes.push({ color, size: width, pts: [p] }); drawStroke(g, strokes[strokes.length - 1]); sync(); },
      move: (p) => { const s = strokes[strokes.length - 1], l = s.pts[s.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 5) return; s.pts.push(p); drawStroke(g, s, s.pts.length - 1); audio.setLoop('scrub', 0.18); },
      up: () => audio.stopLoops(),
    });
    show(h('div', { class: 'dots' }, ...swatches), h('div', { class: 'row' }, ...sizes, undo, pip, done));
    redraw();
  });
}

// ---------------------------------------------------------------- the newspaper
async function openPaper(page: HTMLCanvasElement, headline: string, link: string) {
  const blob = await new Promise<Blob>((r) => page.toBlob((b) => r(b!), 'image/jpeg', 0.9));
  const file = new File([blob], 'the-daily-daub.jpg', { type: 'image/jpeg' });
  const words = `“${headline}” I painted her a new face. Your turn: ${link}`;
  const nav = navigator as Navigator & { canShare?(d: ShareData): boolean };
  const url = URL.createObjectURL(blob);
  const canSend = !!nav.share && !!nav.canShare?.({ files: [file] });
  const copy = go('Copy link', async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied!'; } catch { copy.textContent = link; } }, canSend ? 'plain' : 'go');
  const save = h('a', { class: 'plain', href: url, download: 'the-daily-daub.jpg' }, 'Save picture');
  const send = canSend && go('Send to a friend', () => { nav.share({ files: [file], text: words }).catch(() => { /* closed the share sheet */ }); });
  const box = h('dialog', { class: 'paper', 'aria-label': 'The Daily Daub', onclose: () => { URL.revokeObjectURL(url); box.remove(); } },
    h('img', { src: url, alt: `Front page: ${headline}` }), h('div', { class: 'row' }, send, copy, save, go('Close', () => box.close(), 'plain')));
  document.body.append(box); box.showModal(); audio.play('whoosh'); setTimeout(() => audio.play('thud'), calm ? 0 : 620);
}

// ---------------------------------------------------------------- one minute, start to finish
let left = PAINTINGS.length;
async function play(p: Painting) {
  left--; mood = {}; sheet.hidden = true;
  clear(card); clear(bar);
  const c = p.words, art = artOf(p);
  under.alt = `${c.title}, by ${c.who}`;
  p.zoom.forEach((z, i) => stage.style.setProperty(['--zoom', '--zx', '--zy'][i], i ? `${z}%` : String(z)));
  yell.style.top = `${p.yell}%`;
  card.append(h('small', null, c.who), h('b', null, h('i', null, c.title)), h('span', null, c.made));
  const dirty = await art.dirty;
  top.getContext('2d')!.drawImage(dirty, 0, 0, W, H);
  const clean = await art.clean;
  under.src = clean.src; step('clean'); hint.textContent = TEXT.cleanHint;
  await rub({ over: dirty, radius: 84, need: 0.86, demo: sweep(p.demo, 34) });
  mood = { pip: 'cheer' }; say(c.cleanDone);
  await new Promise<void>((r) => show(go(c.cleanNext, r)));

  mood = {}; step('look'); under.src = (await art.secret).src; hint.textContent = TEXT.lookHint; say(c.look);
  await rub({ over: clean, radius: 190, need: p.spot ? 0.65 : 0.5, spot: p.spot, lamp: true });
  mood = { bristle: 'cheer', pip: 'cheer' }; say(c.lookDone);
  await new Promise<void>((r) => show(go(TEXT.lookNext, r)));
  await repaint(p, clean);
}

async function repaint(p: Painting, clean: HTMLImageElement) {
  under.src = clean.src; top.style.opacity = '0'; bubble.hidden = true; mood = {};
  sheet.className = 'sheet'; paint.className = ''; sheet.hidden = false; step('paint'); say(TEXT.paint);
  const { strokes, seconds: s, byPip } = await paintFace(p);
  thicken(paint.getContext('2d')!);
  const v = byPip ? PIP_VERDICT : verdict({ seconds: s, strokes: strokes.length, colors: new Set(strokes.map((x) => x.color)).size }, p.words.lines);
  const page = frontPage(compose(clean, paint), p.photo, { ...v, seconds: s, site: SITE });

  clear(bar); clear(card); step('hang'); audio.play('whoosh');
  card.append(h('div', { class: 'note' }, h('b', null, p.words.newTitle), h('em', null, byPip ? TEXT.note.pip : TEXT.note.me), h('span', null, `${byPip ? 'Sponge' : 'Finger'} on plastic, ${seconds(s)}`)));
  await wait(750);
  audio.play('thud'); haptic(30); mood = { pip: 'scared', bristle: 'scared', mo: 'scared' };
  await wait(900);
  bubble.textContent = v.critic; bubble.hidden = false; audio.play('boing', { vol: 0.6 });
  let seenNews = false;
  const news = () => go('Read the news', async () => { seenNews = true; await openPaper(await page, v.headline, linkTo(p)); });
  const following = left > 0 ? PAINTINGS[(PAINTINGS.indexOf(p) + 1) % PAINTINGS.length] : null;
  if (following) artOf(following); // have it ready
  // surprise: she is alive
  const shout = (kind: Gag) => {
    yell.textContent = TEXT.yell[kind]; yell.classList.remove('on'); void yell.offsetWidth; yell.classList.add('on');
    bubble.textContent = TEXT.gasp[kind]; bubble.hidden = false; haptic(kind === 'sneeze' ? 60 : 20);
    mood = kind === 'giggle' ? { pip: 'cheer', bristle: 'scared', mo: 'cheer' } : { pip: 'scared', bristle: 'scared', mo: kind === 'burp' ? 'cheer' : 'scared' };
  };
  const face = calm ? null : wake(paint, strokes, p, (kind, part) => {
    if (kind === 'sneeze' && part === 'start') { audio.play('inhale'); mood = {}; return; }
    audio.play(kind === 'sneeze' ? 'choo' : kind); shout(kind);
    if (part === 'choo') { room.classList.remove('jolt'); void room.offsetWidth; room.classList.add('jolt'); }
  });
  const order: Gag[] = ['sneeze', 'giggle', 'burp']; let next = 0;
  const poke = () => { hint.textContent = ''; const kind = order[next % 3]; if (face ? face.poke(kind) : (audio.play(kind === 'sneeze' ? 'choo' : kind), shout(kind), true)) next++; };
  const still = follow({ down: poke, move: () => {} });
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } };
  stage.tabIndex = 0; stage.setAttribute('role', 'button'); stage.setAttribute('aria-label', TEXT.poke); stage.addEventListener('keydown', key);
  const sleep = () => { face?.stop(); still(); hint.textContent = ''; stage.removeAttribute('tabindex'); stage.removeAttribute('role'); stage.removeAttribute('aria-label'); stage.removeEventListener('keydown', key); };

  show(news(), go('Peel it off', async () => {
    sleep(); clear(bar); bubble.hidden = true; audio.play('peel'); sheet.classList.add('off'); card.firstElementChild?.classList.add('off');
    await wait(950);
    sheet.hidden = true; mood = { pip: 'cheer', bristle: 'cheer', mo: 'cheer' }; step('safe'); say(TEXT.safe); audio.play('success');
    const onward = following ? go(TEXT.next, () => { history.replaceState(null, '', `?p=${following.id}`); start(following); }) : h('a', { class: 'go', href: './' }, TEXT.big);
    show(onward, seenNews ? go(TEXT.again, () => void repaint(p, clean), 'plain') : Object.assign(news(), { className: 'plain' }));
  }, 'plain'));
  await wait(1600);
  while (document.querySelector('dialog')) await wait(400); // let them finish the news
  if (room.dataset.step !== 'hang' || next) return;
  poke(); hint.textContent = TEXT.poke; // the first one is free
}
const start = (p: Painting) => {
  play(p).catch(() => { hint.textContent = ''; tool.hidden = true; say(TEXT.lost); show(go('Try again', () => location.reload())); });
};
start(PAINTINGS.find((p) => p.id === new URLSearchParams(location.search).get('p')) ?? PAINTINGS[0]);
