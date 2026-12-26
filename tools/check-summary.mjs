// Fills in made-up days through a back up file and looks at the summary. Needs "npm run preview" running.
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const { chromium } = createRequire('/')('playwright');
const out = process.argv[2], url = process.argv[3] ?? 'http://localhost:4173/', fails = [], errs = [], b = await chromium.launch();
const key = d => { const x = new Date(); x.setDate(x.getDate() - d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
let id = 0; const e = (t, p, a) => ({ id: 'x' + id++, t, p, a, at: Date.now() }), days = {};
for (let d = 0; d < 24; d++) if (d % 4 !== 2) days[key(d)] = { goal: 'x', goalDone: d % 3 === 0, highlight: '', lesson: '', entries: [e('Went for a walk', 3, 'self'), e('Ate something healthy', 3, 'health'), ...(d % 2 ? [e('Sent a quote or proposal', 5, 'biz'), e('Lost time scrolling', -2, 'self')] : [])] };
const file = { app: 'the-path-home', version: 1, savedAt: '', days, cards: { c1: { t: 'Fix my website', p: 10, a: 'biz', col: 'todo', at: Date.now() - 12 * 864e5 } }, me: { future: '', target: 19800, taps: [], start: 0, sound: true, goals: [{ id: 'g', kind: 'save', t: 'Trip fund', start: 0, now: 100, target: 900, by: key(-400), updated: key(0) }] } };
writeFileSync(`${out}/made-up.json`, JSON.stringify(file));
await Promise.all([['light', 390, 844], ['dark', 390, 844], ['small', 320, 640]].map(async ([n, width, height]) => {
  const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: n === 'dark' ? 'dark' : 'light' })).newPage();
  p.setDefaultTimeout(6000); p.on('pageerror', x => errs.push(String(x)));
  try {
    await p.goto(url); await p.setInputFiles('#restoreFile', `${out}/made-up.json`); await p.waitForFunction(() => document.getElementById('total').textContent !== '0');
    await p.click('#nav button:has-text("Look back")'); const heads = (await p.locator('#sum h3').allInnerTexts()).length; if (heads !== 5) fails.push(`${n}: ${heads} boxes`);
    const y = await p.evaluate(() => document.getElementById('v-back').getBoundingClientRect().top); if (y < 0 || y > 40) fails.push(`${n}: Look back opens at ${y}`);
    if (n === 'dark') { await p.waitForTimeout(6500); await p.screenshot({ path: `${out}/open-back.png` }); await p.click('#nav button:has-text("Board")'); await p.screenshot({ path: `${out}/open-board.png` }); await p.click('.card .chg'); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/open-change.png` }); await p.click('#edCancel'); await p.click('#nav button:has-text("Look back")'); }
    const week = await p.innerText('#sum'); await p.click('#spans button:nth-child(2)'); const month = await p.innerText('#sum'); if (week === month) fails.push('30 days shows the same'); if (n === 'light') console.log(month);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fails.push(n + ' too wide');
    await p.click('#spans button:nth-child(1)'); await p.waitForTimeout(200); await p.evaluate(() => { document.getElementById('toast').hidden = true; document.getElementById('nav').style.display = 'none'; }); await p.locator('#v-back').screenshot({ path: `${out}/sum-${n}.png` });
  } catch (x) { fails.push(n + String(x).slice(0, 300)); }
}));
console.log('SUMMARY FAILS', fails, errs); await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
