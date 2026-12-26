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
  await p.mouse.move(a.x + a.width / 2, a.y + 14); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2 + 12, a.y + 24, { steps: 4 }); await p.mouse.move(z.x + z.width / 2, z.y + 40, { steps: 12 }); await p.waitForTimeout(150); await p.mouse.move(z.x + z.width / 2 + 3, z.y + 43); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(350); };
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
  await p.click(cd('dentist') + ' .txt'); await p.fill('#edImp input', '5'); await p.click('#edit .is-success'); eq('changing a done card changes its points', await total(), 105);
  /* further than one screen: hold the card at the top edge and the board scrolls along */
  await p.locator(cd('plants')).evaluate(e => e.scrollIntoView({ block: 'center' })); const from = await p.locator(cd('plants')).boundingBox(), top = () => p.locator('.drop[data-k=fin]').boundingBox();
  await p.mouse.move(from.x + 60, from.y + 14); await p.mouse.down(); await p.mouse.move(from.x + 70, from.y - 10, { steps: 4 }); await p.mouse.move(150, 12, { steps: 10 });
  for (let i = 0; i < 40 && (await top()).y < 60; i++) { await p.mouse.move(150 + i % 2, 12); await p.waitForTimeout(80); }
  const fin = await top(); await p.mouse.move(fin.x + fin.width / 2, fin.y + 40, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(350); eq('drag to another life area', await p.locator('.drop[data-k=fin] ' + cd('plants')).count(), 1);
  await p.evaluate(() => scrollTo(0, 0)); await p.locator('#seg').scrollIntoViewIfNeeded(); await shot('board-area', true);
  await p.click('#seg button:nth-child(2)');
  await drag(cd('invoice'), '.drop[data-k=done]'); eq('drag to Done pays', await total(), 108);
  await drag(cd('invoice'), '.drop[data-k=todo]'); eq('drag back takes points off', await total(), 105); eq('and lands in To do', await p.locator('.drop[data-k=todo] ' + cd('invoice')).count(), 1);
  await p.waitForTimeout(300); await shot('board-flow', true);
  await p.click(cd('dentist') + ' .txt'); eq('Move back is offered', await p.isVisible('#edBack'), true); await p.click('#edBack'); eq('Move back takes points off', await total(), 100);
  await p.click(cd('dentist') + ' .nes-btn'); eq('done once more', await total(), 105);
  await tab('Today'); eq('Doing cards show on Today', await p.locator('#doing .pick:has-text("Doing")').count(), 1);
  await p.evaluate(r => { window.rnd = Math.random; Math.random = () => r; }, Number(process.argv[3] ?? 0.99)); await p.click('#pickBtn'); await p.evaluate(() => { Math.random = window.rnd; }); await p.click('#pickDone'); eq('Pick one for me finishes a card', await total(), 108);
  await p.click('.tap:has-text("Skipped an")'); await p.click('.tap:has-text("Stayed up")');
  await p.fill('#highlight', 'Tea in the sun'); await p.fill('#lesson', 'Start small');
  await p.click('#prev'); await p.click('.tap:has-text("Went for")'); await p.click('#next'); eq('typing and past day kept', await p.inputValue('#highlight') + (await total()), 'Tea in the sun113');
  await p.click('#editGood'); await p.click('.tap:has-text("Read for 10")'); await p.fill('#edText', 'Read for 20 minutes'); await p.click('#edit .is-success'); eq('a button can be reworded on Today', await p.locator('.tap:has-text("Read for 20")').count(), 1);
  await p.click('#bad .tap:has-text("Lost time")'); await p.click('#edDel'); eq('and deleted', await p.locator('#bad .tap').count(), 3); await p.click('#toast button'); eq('and brought back', await p.locator('#bad .tap').first().innerText().then(t => t.includes('Lost time')), true);
  eq('changing gives no points', await total(), 113); await shot('editing', true); await p.click('#editBad'); eq('done changing', await p.isVisible('#editHint'), false);
  await p.click('#doing .pick:has-text("chapter") .chg'); await p.fill('#edText', 'Read chapter three'); await p.click('#edit .is-success'); eq('Doing card reworded on Today', await p.locator('#doing :text("chapter three")').count() > 0, true);
  await tab('Board'); await p.click(cd('hair') + ' .chg'); await p.fill('#edText', 'Wash my car'); await p.click('#edit .is-success'); await p.click(cd('my car') + ' .chg'); await p.click('#edDel'); eq('card deleted', await p.locator(cd('my car')).count(), 0); await p.click('#toast button'); eq('card brought back', await p.locator(cd('my car')).count(), 1); await shot('board-change', true); await tab('Today');
  eq('daily bar', await p.textContent('#dayPct'), '10 of 20 points, 50%');
  await tab('My path'); await p.click('#goalTaps'); eq('goal buttons added', await p.textContent('#toast span'), '17 buttons added to Today.'); await p.click('#toast button'); eq('adding them can be undone', await p.locator('#taps li').count(), 17);
  await p.click('#goalTaps'); eq('added once only', await p.isVisible('#goalTaps'), false); eq('all buttons there', await p.locator('#taps li').count(), 34);
  await tab('Today'); eq('slip-ups listed', await p.locator('#bad .tap').count(), 12); await p.click('.tap:has-text("Left a client")'); eq('a slip-up takes points', await total(), 110); await p.click('#toast button'); eq('and undoes too', await total(), 113); eq('Business has its buttons', await p.locator('.col.biz .tap').count(), 4); await p.click('.tap:has-text("Sent a quote")'); eq('a goal button pays', await total(), 118); await shot('today-goals', true); await p.click('.tap:has-text("Sent a quote")'); await p.click('#toast button'); eq('and undoes', await total(), 118);
  await tab('Board'); await p.click('#seg button:nth-child(2)'); const before = Number(await total());
  for (const [t, i] of [['Tiny thing', 'Small'], ['File my taxes', 'Must do'], ['Plan the week', 'Should do']]) { await p.fill('#cardT', t); await p.click(`#cardPts button:has-text("${i}")`); await p.click('#addCard .is-success'); }
  const order = await p.locator('.drop[data-k=todo] .txt span').allInnerTexts(); eq('most important first', order.filter(t => /taxes|week|Tiny/.test(t)).join() + ' / ' + order[0], 'File my taxes,Plan the week,Tiny thing / File my taxes'); await p.waitForTimeout(1200); await shot('important', true);
  await p.click(cd('taxes') + ' .nes-btn'); await p.click(cd('taxes') + ' .nes-btn'); eq('must do pays 10', await total(), before + 10);
  await tab('Today'); await p.click('#list button:has-text("taxes")'); eq('finished to-do opens with importance', await p.isVisible('#edImp'), true); await p.fill('#edImp input', '12'); await p.click('#edit .is-success'); eq('my own number', await total(), before + 12); await tab('Board'); eq('card changed too', await p.locator(cd('taxes')).innerText().then(t => t.includes('12')), true);
  await p.click(cd('taxes') + ' .txt'); await p.click('#edBack'); eq('moving back takes all of it off', await total(), before);
  await tab('Look back'); eq('summary waits for three days', await p.locator('#sum h3').allInnerTexts(), 'Not enough to go on yet'); eq('two days listed', await p.locator('.past').count(), 2); await shot('lookback', true);
  await p.click('.past:nth-child(2)'); eq('opens the past day', await p.textContent('#dayName'), 'Yesterday');
  await tab('Goals'); const add = async (kind, name, now, target, by) => { await p.click('#newGoal'); await p.click(`#goalKinds button:has-text("${kind}")`); await p.fill('#gName', name); await p.fill('#gNow', now); if (target) await p.fill('#gTarget', target); await p.fill('#gBy', by); await p.click('#goalBox .is-success'); };
  const Y = new Date().getFullYear() + 2;
  await add('Save money', 'Trip fund', '$1,000', '5000', `${Y}-06-01`); await add('Pay off debt', 'Laptop loan', '900', '', `${Y}-06-01`); await add('Weight', 'My weight', '180', '165', `${Y}-01-01`);
  eq('three goals', await p.locator('.goalcard').count(), 3); eq('adds up savings and debt', await p.isVisible('#goalSum'), true);
  await p.click('#newGoal'); await p.click('#goalBox .is-success'); eq('says what is missing', await p.isVisible('#gErr'), true); await p.click('#gCancel');
  await p.click('.goalcard:first-child .is-success'); await p.fill('#nowN', '2,100'); await p.click('#nowBox .is-success'); eq('update celebrates a quarter', await p.textContent('#toast span'), '25% of the way there!'); eq('goals give no points', await total(), 118);
  await p.waitForTimeout(1400); await shot('goals', true);
  await tab('My path'); await p.click('#targets button:nth-child(1)'); eq('path length', await p.textContent('#ofTarget'), 'of 4,800'); await p.fill('#future', 'Rested and kind');
  await shot('mypath', true);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#backup')]); await d.saveAs(`${out}/backup.json`); eq('back up includes text just typed', JSON.parse(readFileSync(`${out}/backup.json`)).me.future, 'Rested and kind');
  await tab('Today'); await p.click('#next').catch(() => {}); await p.click('.tap:has-text("Paid a bill")'); eq('moved on', await total(), 121);
  await tab('My path'); writeFileSync(`${out}/bad.json`, '{"oops":1}');
  await p.setInputFiles('#restoreFile', `${out}/bad.json`); await p.waitForFunction(() => document.querySelector('#toast span').textContent.includes('Nothing was changed')); eq('bad file changes nothing', await total(), 121);
  await p.setInputFiles('#restoreFile', `${out}/backup.json`); await p.waitForSelector('#confirm[open]'); eq('asks first', await total(), 121); await p.click('#confirmYes'); eq('restore', await total(), 118);
  await p.click('#toast button'); eq('restore can be undone', await total(), 121);
  await p.click('#showCredits'); await p.waitForTimeout(100); await shot('credits'); eq('credits', await p.locator('#credits li').count(), 9); await p.click('#hideCredits');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800); await c.setOffline(true); await p.reload(); await p.waitForFunction(() => document.getElementById('total').textContent !== '0'); eq('opens offline with everything saved', await total(), 121); await p.evaluate(() => document.fonts.ready); await c.setOffline(false);
  const q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await q.goto('http://localhost:4173/'); await q.setInputFiles('#restoreFile', `${out}/backup.json`); await q.waitForFunction(() => document.getElementById('total').textContent === '118'); eq('new phone restores from the welcome window', await q.isVisible('#hello'), false);
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) { await p.setViewportSize({ width: w, height: h }); for (const t of ['Today', 'Board', 'Goals', 'Look back', 'My path']) { await tab(t); const r = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (r > 0) fails.push(`${t} is ${r}px too wide at ${w}`); } }
  const small = await p.evaluate(() => [...document.querySelectorAll('main button')].filter(x => x.offsetParent && x.offsetHeight < 44).map(x => x.textContent)); eq('buttons at least 44px', small.join(), '');
} catch (e) { fails.push(String(e).slice(0, 400)); await p.screenshot({ path: `${out}/fail.png` }); }
console.log('FAILS', fails, 'ERRORS', errs); await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
