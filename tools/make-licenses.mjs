// Collects the full license of everything that ships inside the app.
import { readFileSync, readdirSync, writeFileSync } from 'fs';
const out = ['nes.css', '@fontsource/press-start-2p', '@fontsource/pixelify-sans', 'pixelarticons', 'jsfxr', 'sortablejs', 'workbox-core'].map(p => {
  const f = readdirSync('node_modules/' + p).find(n => /licen[sc]e/i.test(n));
  return `${'='.repeat(60)}\n${p}\n${'='.repeat(60)}\n\n${readFileSync(`node_modules/${p}/${f}`, 'utf8').trim()}\n`;
});
for (const s of ['town', 'farm']) out.push(`${'='.repeat(60)}\nKenney Tiny ${s}\n${'='.repeat(60)}\n\n${readFileSync(`src/assets/kenney/tiny-${s}-license.txt`, 'utf8').trim()}\n`);
writeFileSync('public/licenses.txt', out.join('\n\n'));
