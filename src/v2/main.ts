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
import { COLORS, H, SH, SW, W, box, drawBlank, drawStroke, outline, pixels, thicken, type Pt, type Stroke, type Touch } from './paint';
import { wake, type Gag } from './alive';
import { cellsInside, judge, mixPaints, toGrid } from './judge';
import { BARE, LEVELS, STARS, ready, starsFor } from './levels';
import { MAX_DROPS, TUBES, mix, recipe } from './mix';
import { compose, frontPage, sideBySide } from './paper';
import { PAINTINGS, type Painting } from './paintings';
import { LEVEL_WORDS, PIP_VERDICT, TEXT, advice, looks, memoryHeadline, seconds, verdict } from './text';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const load = async (n: string) => { const i = new Image(); i.src = `./art/v2/${n}.jpg`; await i.decode(); return i; };
const pictures = new Map<string, Record<'dirty' | 'clean' | 'secret', Promise<HTMLImageElement>>>();
const artOf = ({ id }: Painting) => { let a = pictures.get(id); if (!a) { a = { dirty: load(`${id}/dirty`), clean: load(`${id}/clean`), secret: load(`${id}/secret`) }; Object.values(a).forEach((p) => p.catch(() => {})); pictures.set(id, a); } return a; };
const SITE = 'masterpiece-mayhem.pages.dev/v2'; // the shared picture outlives any preview address
const linkTo = (query: string) => `https://${SITE}?${query}`;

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
/** a round button with a picture on it, for the less important choices */
const icon = (label: string, html: string, onclick: () => void) => { const b = go('', onclick, 'plain round'); b.innerHTML = html; b.setAttribute('aria-label', label); b.title = label; return b; };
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

/** Makes the whole painting a button, for fingers and keyboards; returns a function that undoes it. */
function tapStage(label: string, tap: () => void) {
  const still = follow({ down: tap, move: () => {} });
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
  stage.tabIndex = 0; stage.setAttribute('role', 'button'); stage.setAttribute('aria-label', label); stage.addEventListener('keydown', key);
  return () => { still(); stage.removeAttribute('tabindex'); stage.removeAttribute('role'); stage.removeAttribute('aria-label'); stage.removeEventListener('keydown', key); };
}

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
const TOUCHES: Touch[] = ['solid', 'dry', 'blend'];
interface Job {
  area: Pt[]; skin: [string, string]; paints: [name: string, color: Stroke['color']][];
  /** pots the player fills by mixing, after the ready paints: the drops in each. Changed in place, so a second try keeps them */
  pots?: number[][];
  /** a few fixed sizes; without them the player gets a size slider, a dry brush and a blender */
  brushes?: [name: string, size: number][];
  /** start with this paint */
  first: number;
  /** let Pip do it */
  pip?: Stroke[];
  /** memory levels: paint stays inside the area, after a first look and a few peeks */
  look?: number; peeks?: number;
}
function paintOn(job: Job) {
  return new Promise<{ strokes: Stroke[]; seconds: number; byPip: boolean }>((resolve) => {
    const g = paint.getContext('2d')!;
    let strokes: Stroke[] = [], color: Stroke['color'] | null = null, width = job.brushes?.[0][1] ?? 60, touch: Touch = 'solid', began = 0, byPip = false, locked = false, peeks = job.peeks ?? 0;
    const redraw = () => {
      g.clearRect(0, 0, W, H); drawBlank(g, job.area, job.skin); g.save();
      if (job.look) { outline(g, job.area); g.clip(); }
      strokes.forEach((s) => drawStroke(g, s)); sync();
    };
    const sync = () => { done.disabled = undo.disabled = locked || !strokes.length; if (peek) { peek.disabled = locked || !peeks; peek.textContent = `Peek (${peeks})`; }
      const mine = pots[chosen - given]; tubes.forEach((b) => (b.disabled = locked || !mine || mine.length >= MAX_DROPS)); unmix.disabled = locked || !mine?.length;
    };
    const pressed = (list: HTMLButtonElement[], on: number) => list.forEach((b, i) => b.setAttribute('aria-pressed', String(i === on)));
    const pots = job.pots ?? [], given = job.paints.length;
    const swatches = [...job.paints.map(([name, c]) => h('button', { type: 'button', class: 'dot', style: `--c:${COLORS[c as keyof typeof COLORS] ?? c}`, 'aria-label': name })), ...pots.map(() => h('button', { type: 'button', class: 'dot' }))];
    let chosen = job.first;
    const choose = (i: number, mixing: boolean) => { chosen = i; pressed(swatches, i); if (touch === 'blend') hold(0); mixer.hidden = !mixing; tools.hidden = mixing; refill(); };
    /** shows what is in the chosen pot, and picks up its color */
    const refill = () => {
      pots.forEach((drops, k) => { const b = swatches[given + k]; b.classList.toggle('empty', !drops.length); b.style.setProperty('--c', drops.length ? mix(drops) : 'transparent'); b.setAttribute('aria-label', `Pot ${given + k + 1}: ${recipe(drops) || 'empty'}`); });
      const mine = pots[chosen - given]; color = mine ? (mine.length ? mix(mine) : null) : job.paints[chosen][1];
      tubes.forEach((b, t) => { const n = mine?.filter((d) => d === t).length ?? 0; b.textContent = n ? String(n) : ''; }); sync();
    };
    swatches.forEach((b, i) => b.addEventListener('click', () => { const mine = pots[i - given]; choose(i, !!mine && (!mine.length || (i === chosen && !!mixer.hidden))); hint.textContent = mixer.hidden ? '' : TEXT.mix; audio.play('squish', { vol: 0.5 }); }));
    const tubes = TUBES.map(([name, c], t) => h('button', { type: 'button', class: 'dot tube', style: `--c:${c}`, 'aria-label': `Add ${name}`, onclick: () => { pots[chosen - given].push(t); hint.textContent = ''; refill(); audio.play('pop', { vol: 0.5, pitch: 0.8 + pots[chosen - given].length * 0.05 }); } }));
    const unmix = icon(TEXT.unmix, ICONS.undo, () => { pots[chosen - given].pop(); refill(); });
    const mixer = h('div', { class: 'dots', hidden: true }, ...tubes, unmix);
    const hold = (i: number) => { touch = TOUCHES[i]; pressed(sizes, i); hint.textContent = TEXT.touch[touch]; };
    const slider = job.brushes ? null : h('input', { type: 'range', class: 'thick', min: 8, max: 120, value: width, 'aria-label': TEXT.size, oninput: () => resize() });
    /** the dots on the tools show the true size of the mark */
    const resize = () => { width = Number(slider!.value); bar.style.setProperty('--n', `${Math.max(1.5, Math.min(22, (width / W) * stage.clientWidth * 0.5))}px`); };
    const sizes = !job.brushes ? TOUCHES.map((t, i) => h('button', { type: 'button', class: `size ${t}`, title: TEXT.touch[t], 'aria-label': TEXT.touch[t], 'aria-pressed': String(!i), onclick: () => { hold(i); audio.play('tap'); } })) : job.brushes.map(([name, n], i) => h('button', { type: 'button', class: 'size', style: `--n:${Math.min(22, n / 2.6)}px`, 'aria-label': name, 'aria-pressed': String(!i), onclick: () => { width = n; pressed(sizes, i); audio.play('tap'); } }));
    const tools = h('div', { class: 'row tools' }, ...(slider ? [...sizes, slider] : []));
    const undo = go('Undo', () => { strokes.pop(); g.restore(); redraw(); }, 'plain');
    const end = () => { stop(); g.restore(); audio.stopLoops(); resolve({ strokes, byPip, seconds: Math.max(1, Math.round((performance.now() - began) / 1000)) }); };
    const done = go('Done', end);
    /** the real painting shows for a few seconds, with a countdown; no painting meanwhile */
    const glance = async (secs: number) => {
      locked = true; sync(); audio.stopLoops(); sheet.classList.add('away'); audio.play('sparkle', { vol: 0.4 });
      for (let t = secs; t > 0; t--) { hint.textContent = String(t); if (t <= 3) audio.play('tap', { vol: 0.5 }); await new Promise((r) => setTimeout(r, 1000)); } // not wait(): reduced motion must not shorten the look
      hint.textContent = ''; sheet.classList.remove('away'); audio.play('whoosh', { vol: 0.5 }); locked = false; sync();
    };
    const peek = job.look ? go('', () => { peeks--; void glance(2); }, 'plain') : null;
    const pip = job.pip ? go('Let Pip paint it', async () => {
      stop(); byPip = true; began ||= performance.now(); strokes = []; g.restore(); redraw(); [pip!, undo, done, ...sizes, ...swatches].forEach((b) => (b.disabled = true));
      for (const s of job.pip!) { strokes.push(s); drawStroke(g, s); audio.play('squish', { vol: 0.35 }); await wait(130); }
      await wait(500); end();
    }, 'plain') : null;
    let drawing = false;
    const stop = follow({
      down: (p) => { drawing = !locked && !!color; if (!color && !locked) hint.textContent = TEXT.mix; if (!drawing || !color) return; if (!mixer.hidden) choose(chosen, false); began ||= performance.now(); hint.textContent = ''; strokes.push({ color, size: width, pts: [p], touch }); drawStroke(g, strokes[strokes.length - 1]); sync(); },
      move: (p) => { if (!drawing || locked) return; const s = strokes[strokes.length - 1], l = s.pts[s.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 5) return; s.pts.push(p); drawStroke(g, s, s.pts.length - 1); audio.setLoop('scrub', 0.18); },
      up: () => { drawing = false; audio.stopLoops(); },
    });
    const row = h('div', { class: 'row' }, ...(slider ? [tools] : sizes), undo); if (peek) row.append(peek); if (pip) row.append(pip); row.append(done);
    show(h('div', { class: 'dots' }, ...swatches), mixer, row);
    choose(job.first, !!pots.length && job.first >= given && !pots[job.first - given].length);
    if (slider) resize();
    redraw();
    if (job.look) void glance(job.look);
  });
}

// ---------------------------------------------------------------- the newspaper
async function openPaper(page: HTMLCanvasElement, headline: string, brag: string, link: string) {
  const blob = await new Promise<Blob>((r) => page.toBlob((b) => r(b!), 'image/jpeg', 0.9));
  const file = new File([blob], 'the-daily-daub.jpg', { type: 'image/jpeg' });
  const words = `${brag} ${link}`;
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
let left = 0;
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
  const { strokes, seconds: s, byPip } = await paintOn({ area: p.face, skin: p.skin, pip: p.pip, first: 2, paints: Object.keys(COLORS).map((c) => [c, c as keyof typeof COLORS]), brushes: [['Big brush', 46], ['Small brush', 15]] });
  thicken(paint.getContext('2d')!);
  const v = byPip ? PIP_VERDICT : verdict({ seconds: s, strokes: strokes.length, colors: new Set(strokes.map((x) => x.color)).size }, p.words.lines);
  const page = frontPage(compose(clean, paint), p.photo, { ...v, sub: `${TEXT.paperSub} ${seconds(s)}`, site: SITE });

  clear(bar); clear(card); step('hang'); audio.play('whoosh');
  card.append(h('div', { class: 'note' }, h('b', null, p.words.newTitle), h('em', null, byPip ? TEXT.note.pip : TEXT.note.me), h('span', null, `${byPip ? 'Sponge' : 'Finger'} on plastic, ${seconds(s)}`)));
  await wait(750);
  audio.play('thud'); haptic(30); mood = { pip: 'scared', bristle: 'scared', mo: 'scared' };
  await wait(900);
  bubble.textContent = v.critic; bubble.hidden = false; audio.play('boing', { vol: 0.6 });
  let seenNews = false;
  const news = () => go('Read the news', async () => { seenNews = true; await openPaper(await page, v.headline, `“${v.headline}” I painted her a new face. Your turn:`, linkTo(`p=${p.id}`)); });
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
  const still = tapStage(TEXT.poke, poke);
  const sleep = () => { face?.stop(); still(); hint.textContent = ''; };

  show(news(), go('Peel it off', async () => {
    sleep(); clear(bar); bubble.hidden = true; audio.play('peel'); sheet.classList.add('off'); card.firstElementChild?.classList.add('off');
    await wait(950);
    sheet.hidden = true; mood = { pip: 'cheer', bristle: 'cheer', mo: 'cheer' }; step('safe'); say(TEXT.safe); audio.play('success');
    const onward = following ? go(TEXT.next, () => { history.replaceState(null, '', `?p=${following.id}`); start(following); }) : go(TEXT.memory, () => open(home));
    show(onward, seenNews ? go(TEXT.again, () => void repaint(p, clean), 'plain') : Object.assign(news(), { className: 'plain' }));
  }, 'plain'));
  await wait(1600);
  while (document.querySelector('dialog')) await wait(400); // let them finish the news
  if (room.dataset.step !== 'hang' || next) return;
  poke(); hint.textContent = TEXT.poke; // the first one is free
}

// ---------------------------------------------------------------- the memory game
const SAVE = 'mm-paint-it-back';
/** best percent for each level, and how many levels are open */
const saved: { best: number[]; open: number } = (() => {
  try { const d = JSON.parse(localStorage.getItem(SAVE)!); return { best: LEVELS.map((_, i) => Math.min(100, Math.max(0, Number(d.best[i]) || 0))), open: Math.min(LEVELS.length, Math.max(1, Number(d.open) || 1)) }; } catch { return { best: LEVELS.map(() => 0), open: 1 }; }
})();
const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch { /* private window: play on without saving */ } };
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
const close = new Map<string, Promise<HTMLImageElement>>();
const closeUp = (n: number) => { const { id } = LEVELS[n]; let p = close.get(id); if (!p) { p = load(`memory/${id}`); p.catch(() => close.delete(id)); close.set(id, p); } return p; };
/** what the current screen must stop before another one opens */
let leave = () => {};

async function home() {
  const face = LEVELS.findIndex((l) => l.id === 'face'), im = await closeUp(face);
  under.src = im.src; under.alt = 'Girl with a Pearl Earring, by Johannes Vermeer, with her face missing';
  const g = paint.getContext('2d')!; g.clearRect(0, 0, W, H); drawBlank(g, LEVELS[face].hole, BARE);
  paint.className = 'alive'; sheet.className = 'sheet bare'; sheet.hidden = false; step('home'); say(TEXT.home);
  const next = saved.best.findIndex((b, i) => i < saved.open && b < STARS[0]), n = next < 0 ? saved.open - 1 : next;
  void closeUp(n).catch(() => {});
  new Image().src = './art/v2/memory/levels.webp'; // so the level list opens with its pictures
  show(go(saved.best[0] ? `Level ${n + 1}` : 'Play', () => open(() => memory(n))), go(TEXT.levels, levels, 'plain'), go(TEXT.silly, silly, 'plain'));
}

function levels() {
  const total = saved.best.reduce((a, b) => a + starsFor(b), 0);
  const box_ = h('dialog', { class: 'levels', 'aria-label': TEXT.levels, onclose: () => box_.remove() },
    h('h2', null, `${total} of ${LEVELS.length * 3} stars`),
    h('div', { class: 'grid' }, ...LEVELS.map((l, i) => {
      const shut = i >= saved.open, stars = starsFor(saved.best[i]);
      return h('button', { type: 'button', class: 'lv', style: `--i:${i}`, disabled: shut, 'aria-label': `Level ${i + 1}: ${LEVEL_WORDS[l.id].title}. ${shut ? 'Locked' : `${stars} of 3 stars, best ${saved.best[i]}%`}`, onclick: () => { box_.close(); audio.play('tap'); open(() => memory(i)); } },
        h('b', null, String(i + 1)), h('span', shut ? { html: ICONS.lock } : null, shut ? null : starText(stars)));
    })),
    h('div', { class: 'row' }, go(TEXT.silly, () => { box_.close(); silly(); }, 'plain'), h('a', { class: 'plain', href: './' }, TEXT.big), go('Close', () => box_.close(), 'plain')));
  document.body.append(box_); box_.showModal();
}

const tries = LEVELS.map(() => 0), pots = LEVELS.map((l) => Array.from({ length: 7 - l.given }, (): number[] => []));
async function memory(n: number) {
  const level = LEVELS[n], words = LEVEL_WORDS[level.id];
  const im = await closeUp(n);
  if (n + 1 < LEVELS.length) void closeUp(n + 1).catch(() => {}); // have it ready
  under.src = im.src; under.alt = words.title; step('ready');
  card.append(h('small', null, `Level ${n + 1} of ${LEVELS.length}`), h('b', null, words.title), h('span', null, looks(level.look, level.peeks)));
  await new Promise<void>((r) => show(go(TEXT.start, r), go(TEXT.levels, levels, 'plain')));

  const mask = pixels((g) => drawBlank(g, level.hole, ['#fff', '#fff'])), real = pixels((g) => g.drawImage(im, 0, 0, W, H)), inside = cellsInside(mask, SW, SH);
  const paints = mixPaints(pixels((g) => { g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, W, H); }), (i) => mask[i * 4 + 3] > 200);
  ['1', '0%', '0%'].forEach((v, i) => stage.style.setProperty(['--zoom', '--zx', '--zy'][i], v));
  paint.className = 'alive'; sheet.className = 'sheet bare away'; sheet.hidden = false; step('paint'); say(TEXT.back);
  const { strokes } = await paintOn({ area: level.hole, skin: BARE, look: level.look, peeks: level.peeks, first: Math.floor(level.given / 2), paints: ready(level.given).map((k, i) => [`Pot ${i + 1}: ready`, paints[k] as Stroke['color']]), pots: pots[n] });

  // the marks
  const mine = compose(im, paint, true), wet = pixels((g) => strokes.forEach((s) => drawStroke(g, s)));
  let area = 0, painted = 0;
  for (let i = 3; i < mask.length; i += 4) if (mask[i] > 200) { area++; if (wet[i] > 128) painted++; }
  const score = judge(toGrid(real, SW, SH, inside), toGrid(pixels((g) => g.drawImage(mine, 0, 0)), SW, SH, inside), painted / area);
  const percent = Math.round(score.total * 100), stars = starsFor(percent), marks = { ...score, percent, covered: painted / area }, best = percent > saved.best[n];
  tries[n]++; if (best) saved.best[n] = percent;
  if (stars) saved.open = Math.max(saved.open, Math.min(LEVELS.length, n + 2));
  keep();
  const page = frontPage(await sideBySide(compose(im, null), mine, ...middle(level.hole), [TEXT.real, TEXT.mine]), 0, { headline: memoryHeadline(percent), critic: advice(marks), sub: `${percent}% ${TEXT.memorySub}`, site: SITE });

  clear(bar); clear(card); step('hang'); audio.play('whoosh');
  const big = h('b', null, '0% right'), row = h('em', { 'aria-label': `${stars} of 3 stars` }, starText(0));
  card.append(h('div', { class: 'note marks' }, big, row, h('span', null, `Shape ${Math.round(score.shape * 100)}, color ${Math.round(score.color * 100)}${best && tries[n] > 1 ? '. New best!' : ''}`)));
  await wait(800);
  for (let k = 1; k <= 10; k++) { big.textContent = `${Math.round((percent * k) / 10)}% right`; audio.play('tap', { vol: 0.3, pitch: 1 + k * 0.06 }); await wait(70); }
  for (let k = 1; k <= stars; k++) { row.textContent = starText(k); audio.play('chime', { pitch: 1 + k * 0.12 }); haptic(20); await wait(260); }
  if (!stars) audio.play('boing', { vol: 0.6 });
  mood = stars === 3 ? { pip: 'cheer', bristle: 'scared', mo: 'cheer' } : stars ? { pip: 'cheer', mo: 'cheer' } : { pip: 'scared', bristle: 'scared' };
  bubble.textContent = advice(marks); bubble.hidden = false;

  // swap the two, so the player sees for themselves what was off
  let turn = 0;
  const swap = () => { const away = sheet.classList.toggle('away'); hint.textContent = away ? TEXT.real : TEXT.mine; };
  const auto = setInterval(() => { swap(); if (++turn === 6) { clearInterval(auto); hint.textContent = TEXT.compare; } }, 1300);
  const still = tapStage(TEXT.compare, () => { clearInterval(auto); swap(); });
  const last = n + 1 === LEVELS.length;
  const fact = setTimeout(() => { if (stars) bubble.textContent = saved.best.every((b) => b >= STARS[0]) ? TEXT.won : words.fact; }, 5200);
  leave = () => { clearInterval(auto); clearTimeout(fact); still(); };

  const again = () => {
    leave(); leave = () => {}; clear(bar); hint.textContent = ''; bubble.hidden = true; sheet.classList.remove('away');
    if (calm) return open(() => memory(n));
    // she sneezes it off the wall
    yell.style.top = '5%'; yell.textContent = TEXT.yell.sneeze; yell.classList.remove('on'); room.classList.remove('jolt'); void yell.offsetWidth; yell.classList.add('on'); room.classList.add('jolt');
    audio.play('choo'); haptic(60); sheet.classList.add('off'); card.firstElementChild?.classList.add('off'); mood = { pip: 'scared', bristle: 'scared', mo: 'scared' };
    void wait(950).then(() => open(() => memory(n)));
  };
  const onward = go(TEXT.nextLevel, () => open(() => memory(n + 1)));
  const brag = icon(TEXT.share, ICONS.share, async () => openPaper(await page, memoryHeadline(percent), `I painted this from memory and got ${percent}%. Beat me:`, linkTo(`l=${n + 1}`)));
  const list = icon(TEXT.levels, ICONS.map, levels);
  if (stars) show(...(last ? [go(TEXT.levels, levels)] : [onward]), icon(TEXT.retry, ICONS.replay, again), brag, ...(last ? [] : [list]));
  // stuck? three honest tries and the next level opens anyway
  else show(go(TEXT.retry, again), ...(tries[n] >= 3 && !last ? [go(TEXT.skip, () => { saved.open = Math.max(saved.open, n + 2); keep(); open(() => memory(n + 1)); }, 'plain')] : []), brag, list);
}
const middle = (pts: Pt[]): [number, number] => { const b = box(pts); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };

// ---------------------------------------------------------------- getting around
/** Clears the room and opens the next screen. */
function open(screen: () => Promise<void>) {
  leave(); leave = () => {}; mood = {}; bubble.hidden = true; sheet.hidden = true; hint.textContent = ''; tool.hidden = true; top.style.opacity = '0'; clear(card); clear(bar);
  screen().catch(() => { hint.textContent = ''; tool.hidden = true; say(TEXT.lost); show(go('Try again', () => location.reload())); });
}
const start = (p: Painting) => open(() => play(p));
const silly = () => { left = PAINTINGS.length; start(PAINTINGS[0]); };
const asked = new URLSearchParams(location.search), dare = Number(asked.get('l')), face = PAINTINGS.find((p) => p.id === asked.get('p'));
if (face) { left = PAINTINGS.length; start(face); } else if (LEVELS[dare - 1]) open(() => memory(dare - 1)); else open(home);
