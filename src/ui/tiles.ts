/** Original stand-in pixel art, 16 pixels to a tile. Kenney's Tiny Town and Tiny Farm replace these once uploaded. */
export const T = 16;
type C = CanvasRenderingContext2D;
const r = (c: C, col: string, x: number, y: number, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function art(c: C, rows: string[], pal: Record<string, string>, x: number, y: number) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => pal[ch] && r(c, pal[ch], x + i, y + j)));
}
/** Same "random" choice for the same tile every time, so the meadow never flickers. */
export const chance = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

export function grass(c: C, x: number, y: number, seed: number) {
  r(c, '#8fcf6a', x, y, T, T);
  if (seed < 0.35) { r(c, '#74b858', x + 4, y + 6, 1, 2); r(c, '#74b858', x + 6, y + 5, 1, 3); r(c, '#74b858', x + 8, y + 6, 1, 2); }
  if (seed > 0.7) { r(c, '#a6dd7d', x + 10, y + 11, 3, 1); r(c, '#a6dd7d', x + 3, y + 3, 2, 1); }
  if (seed > 0.86) flower(c, x + 5, y + 7, ['#fff7e6', '#f7a8be', '#ffd84d'][Math.floor(seed * 1000) % 3]);
}
export function flower(c: C, x: number, y: number, col: string) {
  r(c, col, x + 1, y, 1, 3); r(c, col, x, y + 1, 3, 1); r(c, '#e0a21f', x + 1, y + 1); r(c, '#4f9145', x + 1, y + 3, 1, 2);
}
export function dirt(c: C, x: number, y: number, has: (dx: number, dy: number) => boolean) {
  r(c, '#e8c98c', x, y, T, T);
  r(c, '#d9b575', x + 4, y + 5, 2, 1); r(c, '#d9b575', x + 10, y + 10, 3, 1); r(c, '#f4dcaa', x + 9, y + 4, 2, 1);
  const edge = '#b98d52', g = '#8fcf6a';
  if (!has(0, -1)) { r(c, g, x, y, T, 1); r(c, edge, x, y + 1, T, 1); }
  if (!has(0, 1)) { r(c, g, x, y + 15, T, 1); r(c, edge, x, y + 14, T, 1); }
  if (!has(-1, 0)) { r(c, g, x, y, 1, T); r(c, edge, x + 1, y + 1, 1, 14); }
  if (!has(1, 0)) { r(c, g, x + 15, y, 1, T); r(c, edge, x + 14, y + 1, 1, 14); }
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!has(dx, 0) && !has(0, dy)) r(c, g, x + (dx < 0 ? 0 : 13), y + (dy < 0 ? 0 : 13), 3, 3);
}
const TREE = ['.....dddddd.....', '...ddmmmmmmdd...', '..dmmllmmmmmmd..', '.dmmllllmmmmmmd.', '.dmlllmmmmmmmmd.', 'dmmllmmmmmmmmssd', 'dmmmmmmmllmmmssd', 'dmmmmmmllllmmssd', 'dmmmmmmmllmmsssd', 'dsmmmmmmmmmmsssd', '.dsmmmmmmmmsssd.', '.dssmmmmmssssd..', '..ddsssssssdd...', '....ddddddd.....', '......tTT.......', '......tTT.......', '......tTT.......', '.....ttTTT......'];
export const tree = (c: C, x: number, y: number, blossom = false) => {
  r(c, 'rgba(40,70,40,.25)', x + 2, y + 16, 12, 3);
  art(c, TREE, blossom ? { d: '#a34f72', m: '#f09ab8', l: '#ffc9da', s: '#d9779b', t: '#6b4630', T: '#8a5e40' } : { d: '#2f6b46', m: '#4f9f55', l: '#86cc67', s: '#3c8250', t: '#6b4630', T: '#8a5e40' }, x, y);
};
export function crops(c: C, x: number, y: number, ripe: string) {
  r(c, '#a87647', x, y, T, T);
  for (let i = 0; i < 2; i++) { r(c, '#8b5d36', x, y + 6 + i * 8, T, 2); for (let j = 0; j < 2; j++) { const px = x + 3 + j * 8, py = y + 1 + i * 8; r(c, '#4f9f55', px, py + 1, 4, 4); r(c, '#86cc67', px, py + 1, 2, 1); r(c, ripe, px + 1, py + 2, 2, 2); } }
}
export function fence(c: C, x: number, y: number) {
  r(c, '#7a4d33', x, y + 6, T, 2); r(c, '#b07a4c', x, y + 5, T, 1); r(c, '#7a4d33', x, y + 11, T, 2); r(c, '#b07a4c', x, y + 10, T, 1);
  for (const i of [2, 10]) { r(c, '#7a4d33', x + i, y + 2, 4, 13); r(c, '#c99260', x + i, y + 2, 3, 11); }
}
/** 48 wide, 50 tall, with the door in the middle. */
export function house(c: C, x: number, y: number) {
  r(c, 'rgba(40,70,40,.25)', x + 2, y + 46, 44, 5);
  r(c, '#7d4a35', x + 33, y + 1, 8, 14); r(c, '#b56e50', x + 34, y + 2, 6, 12); r(c, '#7d4a35', x + 32, y, 10, 3);
  r(c, '#6b4630', x + 4, y + 24, 40, 25); r(c, '#fbe8c3', x + 5, y + 24, 38, 24); r(c, '#e5c992', x + 5, y + 24, 38, 3);
  r(c, '#c9a878', x + 5, y + 44, 38, 4);
  for (let i = 0; i < 20; i++) { const inset = Math.max(0, 7 - Math.floor(i / 2)); r(c, '#7c2f2a', x + inset, y + 6 + i, 48 - inset * 2, 1); r(c, i % 5 === 4 ? '#a94438' : '#d9634c', x + inset + 1, y + 6 + i, 46 - inset * 2, 1); if (i % 5 < 2) for (let k = inset + 3 + (Math.floor(i / 5) % 2) * 4; k < 46 - inset; k += 8) r(c, '#ee8464', x + k, y + 6 + i, 3, 1); }
  r(c, '#7c2f2a', x, y + 26, 48, 1);
  r(c, '#5b3826', x + 18, y + 31, 12, 18); r(c, '#96603f', x + 19, y + 32, 10, 17); r(c, '#7d4a35', x + 23, y + 32, 1, 17); r(c, '#ffd84d', x + 27, y + 40);
  for (const w of WINDOWS) { r(c, '#5b3826', x + w - 1, y + 31, 9, 9); r(c, '#a8dcec', x + w, y + 32, 7, 7); r(c, '#5b3826', x + w + 3, y + 32, 1, 7); r(c, '#5b3826', x + w, y + 35, 7, 1); r(c, '#4f9f55', x + w - 1, y + 41, 9, 2); r(c, '#f7a8be', x + w + 1, y + 40, 2, 2); r(c, '#ffd84d', x + w + 5, y + 40, 2, 2); }
}
const WINDOWS = [8, 33];
export const windowsLit = (c: C, x: number, y: number) => { for (const w of WINDOWS) { r(c, '#ffd873', x + w, y + 32, 3, 3); r(c, '#ffd873', x + w + 4, y + 32, 3, 3); r(c, '#ffe9a8', x + w, y + 36, 3, 3); r(c, '#ffe9a8', x + w + 4, y + 36, 3, 3); } };
export function lantern(c: C, x: number, y: number, on: boolean) {
  r(c, '#4a3328', x - 1, y - 12, 2, 13); r(c, '#4a3328', x - 4, y - 20, 8, 9); r(c, '#4a3328', x - 2, y - 22, 4, 2);
  r(c, on ? '#ffd84d' : '#9fb0b5', x - 3, y - 19, 6, 7); if (on) r(c, '#fff6c9', x - 1, y - 18, 2, 4);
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
