/** The countryside: Kenney's Tiny Town and Tiny Farm (CC0), 16 pixels to a tile. The traveler, lanterns and chimney are original. */
import townUrl from '../assets/kenney/tiny-town.png';
import farmUrl from '../assets/kenney/tiny-farm.png';

export const T = 16;
type C = CanvasRenderingContext2D;
const sheet = (src: string) => Object.assign(new Image(), { src });
const town = sheet(townUrl), farm = sheet(farmUrl);
export const loadArt = () => Promise.all([town.decode(), farm.decode()]);

const r = (c: C, col: string, x: number, y: number, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function art(c: C, rows: string[], pal: Record<string, string>, x: number, y: number) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => pal[ch] && r(c, pal[ch], x + i, y + j)));
}
/** Tiles are numbered left to right, top to bottom, 12 to a row. sx, sy, w and h pick out part of one. */
const put = (img: HTMLImageElement) => (c: C, n: number, x: number, y: number, sx = 0, sy = 0, w = T, h = T) =>
  c.drawImage(img, (n % 12) * T + sx, Math.floor(n / 12) * T + sy, w, h, x + sx, y + sy, w, h);
export const townTile = put(town), farmTile = put(farm);

/** Same "random" choice for the same tile every time, so the meadow never flickers. */
export const chance = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

export const grass = (c: C, x: number, y: number, seed: number) => townTile(c, seed > 0.93 ? 2 : seed > 0.6 ? 1 : 0, x, y);
/** The pack's dirt is made for wide patches, so a narrow path is put together from quarter tiles. */
export function dirt(c: C, x: number, y: number, has: (dx: number, dy: number) => boolean) {
  const quarters = [[-1, -1, 12, 39], [1, -1, 14, 40], [-1, 1, 36, 42], [1, 1, 38, 41]];
  for (const [dx, dy, outer, inner] of quarters) {
    const side = has(dx, 0), end = has(0, dy);
    const n = !side && !end ? outer : !end ? (dy < 0 ? 13 : 37) : !side ? (dx < 0 ? 24 : 26) : has(dx, dy) ? 25 : inner;
    townTile(c, n, x, y, dx < 0 ? 0 : 8, dy < 0 ? 0 : 8, 8, 8);
  }
}
export const TALL = -1, PINE = -2;
/** x and y are the tile the trunk stands on. Tall trees reach one tile higher. */
export function tree(c: C, x: number, y: number, kind = 28) {
  if (kind === TALL) { townTile(c, 4, x, y - T); townTile(c, 16, x, y); }
  else if (kind === PINE) { farmTile(c, 3, x, y - T); farmTile(c, 15, x, y); }
  else townTile(c, kind, x, y);
}
/** One row of soil with a crop on every tile. */
export function field(c: C, x: number, y: number, crops: number[]) {
  crops.forEach((n, i) => { farmTile(c, i === 0 ? 48 : i === crops.length - 1 ? 50 : 49, x + i * T, y); farmTile(c, n, x + i * T, y - 2); });
}
export function fence(c: C, x: number, y: number, tiles: number) {
  for (let i = 0; i < tiles; i++) townTile(c, i === 0 ? 80 : i === tiles - 1 ? 82 : i % 2 ? 81 : 45, x + i * T, y);
}
/** Three tiles wide and three tall, with the door in the middle. */
export function house(c: C, x: number, y: number) {
  r(c, '#3f2631', x + 35, y - 7, 9, 10); r(c, '#bf6f4a', x + 37, y - 5, 5, 8); r(c, '#e69c69', x + 37, y - 5, 2, 8);
  [[52, 53, 54], [64, 67, 66], [84, 85, 84]].forEach((row, j) => row.forEach((n, i) => townTile(c, n, x + i * T, y + j * T)));
  townTile(c, 72, x, y + 2 * T, 0, 0, 3, T); townTile(c, 75, x + 2 * T, y + 2 * T, 13, 0, 3, T);
}
export const windowsLit = (c: C, x: number, y: number) => { for (const w of [0, 2]) for (const p of [5, 9]) { r(c, '#ffd873', x + w * T + p, y + 2 * T + 5, 2, 6); r(c, '#fff0b8', x + w * T + p, y + 2 * T + 5, 2, 2); } };
export function lantern(c: C, x: number, y: number, on: boolean) {
  r(c, '#3f2631', x - 1, y - 12, 3, 13); r(c, '#3f2631', x - 4, y - 21, 9, 10); r(c, '#3f2631', x - 2, y - 23, 5, 2);
  r(c, on ? '#ffc94a' : '#8b9bb4', x - 2, y - 19, 5, 6); r(c, on ? '#fff3c4' : '#c0cbdc', x - 1, y - 18, 2, 3);
}
const HERO = ['.....hhhhhh...', '.kk.hhhhhhhh..', 'kKkkhhHHHhhhh.', '.kkhhhhhhhhhh.', '.hhhhhhfffffh.', '.hhhhhffeffef.', '.hhhhhfpfffpf.', '.hhh.hhfffff..', '.hhh..rrrrrr..', '..hh.yrrrrrry.', '..h..yyyyyyyy.', '....fyyyyyyyyf', '....byyyyyyyyb', '...OOOOOOOOOOO'];
const PAL = { h: '#5a3527', H: '#8a5638', k: '#f06292', K: '#ffc1d6', f: '#ffd9b8', e: '#2b2230', p: '#f7a08e', r: '#d8566f', y: '#f0b429', b: '#c98d17', O: '#b97d10' };
/** x and y are where the feet stand. */
export function hero(c: C, x: number, y: number, frame: number, flip: boolean) {
  r(c, 'rgba(30,50,30,.3)', x - 5, y - 1, 10, 3);
  c.save(); c.translate(x, y - 16 - (frame ? 1 : 0)); if (flip) c.scale(-1, 1);
  art(c, HERO, PAL, -9, 0);
  for (const [i, x] of [-3, 2].entries()) { r(c, PAL.f, x, 14, 2, 1); r(c, '#a13a5c', x, 15, 3, frame === i + 1 ? 1 : 2); }
  c.restore();
}
