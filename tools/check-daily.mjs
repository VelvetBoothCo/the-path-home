// Checks every-day to-dos across midnight with a pretend clock. Needs "npm run preview" running.
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const out = process.argv[2], b = await chromium.launch(), fails = [], errs = [];
const eq = (what, a, e) => { if (String(a) !== String(e)) fails.push(`${what}: got ${a}, wanted ${e}`); };
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(String(e)));
const total = () => p.textContent('#total'), add = async (t, level, daily) => { await p.click('#newTodo'); await p.fill('#edText', t); await p.click(`#edImp button:has-text("${level}")`); if (daily) await p.click('#edDaily button'); await p.click('#edit .is-success'); };
const names = () => p.locator('#doing .pick p').allInnerTexts().then(a => a.map(x => x.split(' +')[0]).join());
try {
  await p.clock.install({ time: new Date(2027, 0, 5, 22, 0) }); await p.goto('http://localhost:4173/'); await p.fill('#heN', '100'); await p.click('#hello .is-success');
  await add('Drink water', 'Small', true); await add('Stretch', 'Normal', true); await add('Renew passport', 'Must do', false);
  eq('sorted on Today', await names(), 'Renew passport,Stretch,Drink water'); await p.clock.fastForward(7000); await p.locator('#todos').scrollIntoViewIfNeeded(); await p.evaluate(() => { document.getElementById('todos').scrollIntoView(); }); if (out) await p.screenshot({ path: `${out}/daily.png` });
  await p.click('#doing .pick:has-text("Stretch") .is-success'); await p.click('#doing .pick:has-text("passport") .is-success'); eq('paid', await total(), 113); eq('count', await p.textContent('#todoNote'), 'Every-day to-dos done: 1 of 2');
  await p.clock.fastForward(3 * 3600_000); eq('after midnight, still open', await names(), 'Stretch,Drink water'); eq('points kept', await total(), 113); eq('new count', await p.textContent('#todoNote'), 'Every-day to-dos done: 0 of 2');
  await p.click('#doing .pick:has-text("Stretch") .is-success'); eq('pays again', await total(), 116); await p.click('#toast button'); eq('undo only today', await total(), 113); await p.click('#doing .pick:has-text("Stretch") .is-success');
  await p.click('#prev'); eq('no to-dos on past days', await p.isVisible('#todos'), false); await p.click('#list button:has-text("Stretch")'); await p.fill('#edText', 'Stretched well'); await p.click('#edit .is-success'); await p.click('#next'); eq('editing yesterday leaves today alone', await p.locator('#list button:has-text("Stretched well")').count(), 0);
  await p.clock.fastForward(1000); await p.clock.setSystemTime(new Date(2027, 0, 9, 8, 0)); await p.reload(); await p.waitForFunction(() => document.getElementById('total').textContent === '116'); eq('opened days later', await names(), 'Stretch,Drink water');
  await p.click('#doing .pick:has-text("Drink") .chg'); await p.click('#edDaily button'); await p.click('#edit .is-success'); eq('daily can be turned off', await p.textContent('#todoNote'), 'Every-day to-dos done: 0 of 1');
} catch (e) { fails.push(String(e).slice(0, 400)); if (out) await p.screenshot({ path: `${out}/daily-fail.png` }); }
console.log('DAILY FAILS', fails, errs); await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
