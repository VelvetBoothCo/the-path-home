/** The countryside at the top: the meadow is painted once, then the traveler, lanterns, smoke and night are drawn over it. */
import { signed, STAGES } from '../core/model';
import { $, el } from './dom';
import { chance, dirt, farmTile, fence, field, grass, hero, house, lantern, PINE, T, TALL, townTile, tree, windowsLit } from './tiles';

const COLS = 12, ROWS = 12;
/* corners of the path, in tiles, from the start to the front door */
const ROAD: [number, number][] = [[-1, 11], [10, 11], [10, 9], [1, 9], [1, 7], [8, 7], [8, 6]];
const HOUSE = { x: 7, y: 3 };
/* column, row, kind: farther trees first so nearer ones stand in front */
const TREES: [number, number, number][] = [[10, 3, TALL], [2, 4, PINE], [6, 4, 28], [11, 5, 28], [0, 5, TALL], [3, 5, 27], [10, 6, 28], [0, 7, 28], [11, 8, PINE]];
const CROPS = [6, 18, 42, 18, 6];
const canvas = $<HTMLCanvasElement>('world'), ctx = canvas.getContext('2d')!;
const meadow = document.createElement('canvas');
let scale = 2, off = 0, pos = 0, goal = 0, stage = 0, started = false, raf = 0, flip = false;
const still = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)');

const lengths = ROAD.slice(1).map(([x, y], i) => Math.abs(x - ROAD[i][0]) + Math.abs(y - ROAD[i][1]));
const LONG = lengths.reduce((a, b) => a + b, 0) - 1.5;
function at(f: number) {
  let d = 1.5 + f * LONG;
  for (let i = 0; i < lengths.length; i++) {
    const [ax, ay] = ROAD[i], [bx, by] = ROAD[i + 1];
    if (d <= lengths[i] || i === lengths.length - 1) {
      const u = Math.min(1, d / lengths[i]);
      return { x: off + Math.round((ax + (bx - ax) * u + 0.5) * T), y: Math.round((ay + (by - ay) * u + 0.72) * T), dir: Math.sign(bx - ax), level: ay === by };
    }
    d -= lengths[i];
  }
  throw new Error('off the path');
}
const road = new Set<string>();
ROAD.slice(1).forEach(([x, y], i) => { let [a, b] = ROAD[i]; road.add(`${a},${b}`); while (a !== x || b !== y) { a += Math.sign(x - a); b += Math.sign(y - b); road.add(`${a},${b}`); } });

road.add('8,5'); // runs under the house, so the path meets the door

function paintMeadow(w: number, h: number) {
  meadow.width = w; meadow.height = h;
  const c = meadow.getContext('2d')!, from = -Math.ceil(off / T), to = Math.ceil((w - off) / T);
  for (let x = from; x < to; x++) road.add(`${Math.min(x, -1)},11`);
  const has = (x: number, y: number) => road.has(`${x},${y}`);
  for (let y = 0; y < ROWS; y++) for (let x = from; x < to; x++) {
    const px = off + x * T, py = y * T;
    if (has(x, y)) dirt(c, px, py, (dx, dy) => has(x + dx, y + dy)); else grass(c, px, py, chance(x, y));
  }
  const px = (x: number) => off + x * T;
  /* the woods behind the house */
  for (let x = from; x < to; x++) { townTile(c, 19, px(x), 0); townTile(c, 19, px(x), T); townTile(c, 31, px(x), 2 * T); }
  for (let x = from; x < to; x++) if (x < -1 || x > COLS) for (let y = 4; y < 10; y += 2) if (chance(x, y) > 0.5) tree(c, px(x), y * T, [TALL, PINE, 28, 27][Math.floor(chance(y, x) * 4)]);
  field(c, px(3), 8 * T, CROPS); fence(c, px(2), 10 * T, 7);
  TREES.forEach(([x, y, kind]) => tree(c, px(x), y * T, kind));
  farmTile(c, 122, px(5), 5 * T + 6); farmTile(c, 120, px(2), 6 * T - 4); farmTile(c, 83, px(6), 6 * T - 3); farmTile(c, 78, px(9) + 6, 6 * T - 2);
  townTile(c, 83, px(0), 10 * T - 2);
  house(c, off + HOUSE.x * T, HOUSE.y * T);
}
function resize() {
  const box = $('scene').getBoundingClientRect(), dpr = devicePixelRatio || 1, tall = box.height > 500, wide = box.width / (COLS * T);
  /* beside the page, only the treetops may be cut off: the path along the bottom always shows */
  scale = Math.max(1, Math.floor((tall ? Math.max(Math.min(wide, box.height / (9.5 * T)), box.height / (ROWS * T)) : wide) * dpr)) / dpr;
  const w = Math.ceil(box.width / scale), h = ROWS * T;
  if (canvas.width === w && meadow.width === w) return;
  canvas.width = w; canvas.height = h; off = Math.floor((w - COLS * T) / 2);
  canvas.style.width = w * scale + 'px'; canvas.style.height = h * scale + 'px';
  paintMeadow(w, h);
}
function paint(ms: number) {
  const me = at(pos), walking = Math.abs(goal - pos) > 0.0005, night = dark.matches;
  ctx.drawImage(meadow, 0, 0);
  const hx = off + HOUSE.x * T, hy = HOUSE.y * T;
  const stops = STAGES.slice(1, 5).map(([f], i) => { const p = at(f); return { x: p.x + (p.level ? 0 : 12), y: p.level ? p.y - 11 : p.y, on: i < stage }; });
  if (!still.matches) for (let i = 0; i < 3; i++) { const u = (ms / 3600 + i / 3) % 1, s = 2 + Math.floor(u * 4); ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - u)})`; ctx.fillRect(Math.round(hx + 38 + Math.sin(u * 5 + i) * 3), Math.round(hy - 10 - u * 18), s, s); }
  stops.forEach(s => lantern(ctx, s.x, s.y, s.on));
  if (night) { ctx.fillStyle = 'rgba(18,24,74,.55)'; ctx.fillRect(0, 0, canvas.width, canvas.height); windowsLit(ctx, hx, hy); }
  const glow = (x: number, y: number, r: number) => { ctx.fillStyle = `rgba(255,216,96,${night ? 0.16 : 0.13})`; for (const k of [1, 0.7, 0.42]) { const q = Math.round(r * k); ctx.fillRect(x - q, y - Math.round(q * 0.6), q * 2, Math.round(q * 1.2)); ctx.fillRect(x - Math.round(q * 0.6), y - q, Math.round(q * 1.2), q * 2); } };
  stops.forEach(s => { if (s.on) { if (night) lantern(ctx, s.x, s.y, true); glow(s.x, s.y - 15, 12); } });
  if (stage >= 4 || night) glow(hx + 24, hy + 40, 18);
  hero(ctx, me.x, me.y, still.matches ? 0 : walking ? 1 + (Math.floor(ms / 140) % 2) : 0, flip);
}
let lastPaint = 0;
function loop(ms: number) {
  raf = requestAnimationFrame(loop);
  if (ms - lastPaint < 66 || scrollY > innerHeight) return;
  const dt = Math.min(200, ms - lastPaint); lastPaint = ms;
  if (goal !== pos) { const gap = goal - pos, step = Math.sign(gap) * Math.max(Math.abs(gap) * dt / 350, dt / 60000); flip = at(pos).dir * Math.sign(gap) < 0; pos = Math.abs(step) >= Math.abs(gap) ? goal : pos + step; }
  if (goal === pos) flip = at(pos).dir < 0;
  paint(ms);
}
/** Walks the traveler to a point on the path, from 0 (start) to 1 (home). */
export function drawScene(f: number, stageNow: number) {
  goal = f; stage = stageNow;
  if (!started) {
    started = true; pos = f; resize();
    new ResizeObserver(() => { resize(); paint(performance.now()); }).observe($('scene'));
    dark.onchange = () => paint(0);
    still.onchange = animate;
    animate();
  } else if (still.matches) { pos = f; paint(0); }
}
function animate() { cancelAnimationFrame(raf); if (still.matches) { pos = goal; flip = at(pos).dir < 0; paint(0); } else raf = requestAnimationFrame(loop); }
/** The points floating up from the traveler. */
export function hop(p: number) {
  const m = at(pos), e = el('span', 'pop', signed(p));
  e.style.left = m.x * scale + 'px'; e.style.top = canvas.offsetTop + (m.y - 26) * scale + 'px';
  $('scene').append(e); setTimeout(() => e.remove(), 1300);
}
