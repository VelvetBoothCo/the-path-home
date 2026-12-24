// Walks through the finished app in a phone-size browser. Needs "npm run preview" running.
import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
const { chromium } = createRequire('/')('playwright');
const out = process.argv[2], b = await chromium.launch(), errs = [], fails = [];
const eq = (what, a, e) => { if (String(a) !== String(e)) fails.push(`${what}: got ${a}, wanted ${e}`); else console.log('ok', what); };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true }), p = await c.newPage();
p.setDefaultTimeout(6000);
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const total = () => p.textContent('#total'), tab = n => p.click(`#nav button:has-text("${n}")`);
const shot = async (n, full) => { await p.evaluate(() => { document.getElementById('toast').hidden = true; }); await p.screenshot({ path: `${out}/${n}.png`, fullPage: !!full }); };
const drag = async (from, to) => { const box = async s => { const h = p.locator(s).first(); await h.scrollIntoViewIfNeeded(); return h.boundingBox(); }; await box(to); const a = await box(from), z = await p.locator(to).first().boundingBox();
  await p.mouse.move(a.x + a.width / 2, a.y + 14); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2 + 12, a.y + 24, { steps: 4 }); await p.mouse.move(z.x + z.width / 2, z.y + 40, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(350); };
try {
  await p.goto('http://localhost:4173/'); await p.fill('#heN', '100'); await p.click('#hello .is-success');
  await tab('Board');
  for (const [t, a] of [['Book the dentist', 'health'], ['Send the invoice', 'fin'], ['Read chapter two', 'edu'], ['Wash my hair', 'self'], ['Water the plants', 'self']]) { await p.fill('#cardT', t); await p.click(`#cardArea .${a}`); await p.click('#addCard .is-success'); }
  const cd = t => `.card:has-text("${t}")`;
  for (const t of ['dentist', 'invoice', 'chapter']) await p.click(cd(t) + ' .nes-btn');
  await p.click(cd('hair') + ' .nes-btn'); eq('fourth card is told Doing is full', await p.textContent('#toast span'), 'Doing is full. Finish or move one back first.');
  await p.click(cd('dentist') + ' .nes-btn'); eq('finishing a card pays', await total(), 103);
  await p.click('#toast button'); eq('undo takes it back', await total(), 100);
  await p.click(cd('dentist') + ' .nes-btn'); eq('pays again', await total(), 103);
  await p.click(cd('dentist') + ' .txt'); await p.click('#edPts .five button:nth-child(5)'); await p.click('#edit .is-success'); eq('changing a done card changes its points', await total(), 105);
  await drag(cd('plants'), '.drop[data-k=fin]'); eq('drag to another life area', await p.locator('.drop[data-k=fin] ' + cd('plants')).count(), 1);
  await p.evaluate(() => scrollTo(0, 0)); await p.locator('#seg').scrollIntoViewIfNeeded(); await shot('board-area', true);
  await p.click('#seg button:nth-child(2)');
  await drag(cd('invoice'), '.drop[data-k=done]'); eq('drag to Done pays', await total(), 108);
  await drag(cd('invoice'), '.drop[data-k=todo]'); eq('drag back takes points off', await total(), 105);
  await p.waitForTimeout(300); await shot('board-flow', true);
  await p.click(cd('dentist') + ' .txt'); eq('Move back is offered', await p.isVisible('#edBack'), true); await p.click('#edBack'); eq('Move back takes points off', await total(), 100);
  await p.click(cd('dentist') + ' .nes-btn'); eq('done once more', await total(), 105);
  await tab('Today'); eq('Doing cards show on Today', await p.locator('#doing .pick').count(), 1);
  await p.click('#pickBtn'); await p.click('#pickDone'); eq('Pick one for me finishes a card', await total(), 108);
  await p.click('.tap:has-text("Skipped an")'); await p.click('.tap:has-text("Stayed up")');
  await p.fill('#highlight', 'Tea in the sun'); await p.fill('#lesson', 'Start small');
  await p.click('#prev'); await p.click('.tap:has-text("Went for")'); await p.click('#next'); eq('typing and past day kept', await p.inputValue('#highlight') + (await total()), 'Tea in the sun113');
  await tab('Look back'); eq('two days listed', await p.locator('.past').count(), 2); await shot('lookback', true);
  await p.click('.past:nth-child(2)'); eq('opens the past day', await p.textContent('#dayName'), 'Yesterday');
  await tab('My path'); await p.click('#targets button:nth-child(1)'); eq('path length', await p.textContent('#ofTarget'), 'of 500 points'); await p.fill('#future', 'Rested and kind');
  await shot('mypath', true);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#backup')]); await d.saveAs(`${out}/backup.json`); eq('back up includes text just typed', JSON.parse(readFileSync(`${out}/backup.json`)).me.future, 'Rested and kind');
  await tab('Today'); await p.click('#next').catch(() => {}); await p.click('.tap:has-text("Paid a bill")'); eq('moved on', await total(), 116);
  await tab('My path'); writeFileSync(`${out}/bad.json`, '{"oops":1}');
  await p.setInputFiles('#restoreFile', `${out}/bad.json`); await p.waitForFunction(() => document.querySelector('#toast span').textContent.includes('Nothing was changed')); eq('bad file changes nothing', await total(), 116);
  await p.setInputFiles('#restoreFile', `${out}/backup.json`); await p.waitForSelector('#confirm[open]'); eq('asks first', await total(), 116); await p.click('#confirmYes'); eq('restore', await total(), 113);
  await p.click('#toast button'); eq('restore can be undone', await total(), 116);
  await p.click('#showCredits'); await p.waitForTimeout(100); await shot('credits'); eq('credits', await p.locator('#credits li').count(), 7); await p.click('#hideCredits');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800); await c.setOffline(true); await p.reload(); await p.waitForFunction(() => document.getElementById('total').textContent !== '0'); eq('opens offline with everything saved', await total(), 116); await p.evaluate(() => document.fonts.ready); await c.setOffline(false);
  const q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await q.goto('http://localhost:4173/'); await q.setInputFiles('#restoreFile', `${out}/backup.json`); await q.waitForFunction(() => document.getElementById('total').textContent === '113'); eq('new phone restores from the welcome window', await q.isVisible('#hello'), false);
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) { await p.setViewportSize({ width: w, height: h }); for (const t of ['Today', 'Board', 'Look back', 'My path']) { await tab(t); const r = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (r > 0) fails.push(`${t} is ${r}px too wide at ${w}`); } }
  const small = await p.evaluate(() => [...document.querySelectorAll('main button')].filter(x => x.offsetParent && x.offsetHeight < 44).map(x => x.textContent)); eq('buttons at least 44px', small.join(), '');
} catch (e) { fails.push(String(e).slice(0, 400)); await p.screenshot({ path: `${out}/fail.png` }); }
console.log('FAILS', fails, 'ERRORS', errs); await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
