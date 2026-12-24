// Draws the app icon from the same pixel art as the scene. Run "npm run dev" first, then: node tools/make-icons.mjs
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch(), p = await b.newPage();
await p.goto('http://localhost:5173/');
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  const url = await p.evaluate(async size => {
    const t = await import('/src/ui/tiles.ts'), c = document.createElement('canvas'); c.width = c.height = 80;
    const x = c.getContext('2d');
    for (let i = 0; i < 25; i++) t.grass(x, (i % 5) * 16, Math.floor(i / 5) * 16, 0.5);
    for (let y = 62; y < 80; y++) { x.fillStyle = '#e8c98c'; x.fillRect(33, y, 14, 1); x.fillStyle = '#b98d52'; x.fillRect(32, y, 1, 1); x.fillRect(47, y, 1, 1); }
    t.house(x, 16, 13);
    const o = document.createElement('canvas'); o.width = o.height = size; const y = o.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, size, size);
    return o.toDataURL();
  }, size);
  writeFileSync(`public/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
