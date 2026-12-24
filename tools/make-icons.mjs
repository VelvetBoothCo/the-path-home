// Draws the app icon from the same pixel art as the scene. Run "npm run dev" first, then: node tools/make-icons.mjs
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch(), p = await b.newPage();
await p.goto('http://localhost:5173/');
const files = []; // written at the end, because saving into public/ reloads the page
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  const url = await p.evaluate(async size => {
    const t = await import('/src/ui/tiles.ts'), c = document.createElement('canvas'); await t.loadArt(); c.width = c.height = 80;
    const x = c.getContext('2d');
    for (let i = 0; i < 25; i++) t.grass(x, (i % 5) * 16, Math.floor(i / 5) * 16, 0.5);
    t.dirt(x, 32, 48, dx => dx === 0); t.dirt(x, 32, 64, dx => dx === 0);
    t.house(x, 16, 17);
    const o = document.createElement('canvas'); o.width = o.height = size; const y = o.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, size, size);
    return o.toDataURL();
  }, size);
  files.push([`public/${name}.png`, Buffer.from(url.split(',')[1], 'base64')]);
}
files.forEach(f => writeFileSync(...f));
await b.close();
