import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const out = process.argv[2], b = await chromium.launch(), errs = [];
const url = 'http://localhost:4173/';
async function run(name, opt) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opt }), p = await c.newPage();
  p.on('pageerror', e => errs.push(name + ' ' + e)); p.on('console', m => m.type() === 'error' && errs.push(name + ' ' + m.text()));
  await p.goto(url); await p.waitForSelector('#hello[open]');
  if (name === 'light') await p.screenshot({ path: `${out}/hello.png` });
  await p.fill('#heN', '260'); await p.click('#hello button');
  const T = () => p.textContent('#total');
  const log = [await T()];
  await p.click('.tap:has-text("Got up on time")'); log.push(await T());
  await p.click('#toast button'); log.push(await T());
  await p.click('.tap:has-text("Got up on time")'); await p.click('.tap:has-text("Read for 10")'); await p.click('.tap:has-text("Lost time")'); log.push(await T());
  await p.fill('#goal', 'Call the dentist'); await p.click('#goalTick'); log.push(await T());
  await p.click('#goalTick'); log.push(await T()); await p.click('#goalTick');
  await p.waitForTimeout(1600); await p.reload(); await p.waitForFunction(() => document.getElementById('total').textContent !== '0'); log.push('reload ' + await T() + ' ' + await p.inputValue('#goal'));
  await p.waitForTimeout(500);
  const overflow = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('main button')].filter(x => x.offsetParent && x.offsetHeight < 44).length, [...document.querySelectorAll('.tap span,.opt,.col h3 span')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent)]);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}.png` }); await p.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  if (name === 'light') { await p.evaluate(() => scrollTo(0, 560)); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/light-2.png` }); for (let i = 0; i < 8; i++) await p.click('.tap:has-text("Started something")'); await p.waitForSelector('#up[open]'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/levelup.png` }); }
  console.log(name, log.join(' | '), JSON.stringify(overflow)); await c.close();
}
await Promise.all([run('light', {}), run('dark', { colorScheme: 'dark' }), run('small', { viewport: { width: 320, height: 640 } }), run('wide', { viewport: { width: 1280, height: 800 } })]);
console.log('errors', errs); await b.close();
