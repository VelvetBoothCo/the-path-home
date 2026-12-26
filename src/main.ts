import 'nes.css/css/nes-core.min.css';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './style.css';
import { level, stageIndex, STAGES, total } from './core/model';
import { play } from './core/sound';
import { openStorage } from './core/storage';
import { app, change, reload, start } from './ui/app';
import { $, el, icon } from './ui/dom';
import { levelUp } from './ui/feedback';
import { drawScene } from './ui/scene';
import { loadArt } from './ui/tiles';
import { rollOver, today } from './ui/actions';
import { drawBoard } from './ui/board';
import { back as lookBack, drawBack } from './ui/lookback';
import { drawGoals } from './ui/goals';
import { chooseBackup, drawPath } from './ui/mypath';
import { drawToday, go, newDay, stopEditing } from './ui/today';
import { flushText } from './ui/typing';
import { keepUpToDate } from './ui/update';
import home from 'pixelarticons/svg/sun.svg?raw';
import board from 'pixelarticons/svg/layout.svg?raw';
import flag from 'pixelarticons/svg/flag.svg?raw';
import chart from 'pixelarticons/svg/chart.svg?raw';
import map from 'pixelarticons/svg/map.svg?raw';
import soundOn from 'pixelarticons/svg/volume-2.svg?raw';
import soundOff from 'pixelarticons/svg/volume-x.svg?raw';

const TABS = [['today', 'Today', home, drawToday], ['board', 'Board', board, drawBoard], ['goals', 'Goals', flag, drawGoals], ['back', 'Look back', chart, drawBack], ['path', 'My path', map, drawPath]] as const;
let tab: (typeof TABS)[number][0] = 'today';
const drawTab = () => TABS.find(t => t[0] === tab)![3]();
const tabButtons = TABS.map(([id, name, svg]) => { const b = el('button'); b.append(icon(svg), el('span', '', name)); b.onclick = () => show(id); return b; });
$('nav').append(...tabButtons);
function show(id: typeof tab) {
  flushText(); tab = id; stopEditing();
  TABS.forEach(([t], i) => { $('v-' + t).hidden = t !== id; if (t === id) tabButtons[i].setAttribute('aria-current', 'page'); else tabButtons[i].removeAttribute('aria-current'); });
  drawTab();
  /* Today opens with the picture; the other screens open right at their own content */
  if (id === 'today') scrollTo(0, 0); else $('v-' + id).scrollIntoView({ block: 'start' });
}
$('seeAll').onclick = () => { show('board'); $('board').scrollIntoView({ block: 'start' }); };
lookBack.open = k => { show('today'); go(k); $('v-today').scrollIntoView({ block: 'start' }); };

function draw() {
  const before = app.state; rollOver();
  if (app.state !== before) return; // that change has drawn everything already
  const { me } = app.state, t = total(app.state), si = stageIndex(t, me.target), l = level(app.state);
  $('total').textContent = t.toLocaleString('en-US');
  $('ofTarget').textContent = `of ${me.target.toLocaleString('en-US')}`;
  $('stage').textContent = STAGES[si][1];
  $('lvN').textContent = String(l.n);
  $('lvLeft').textContent = `${l.left} ${l.left === 1 ? 'point' : 'points'} to level ${l.n + 1}`;
  $('lvBar').setAttribute('aria-valuenow', String(l.into));
  $('lvBar').querySelector('i')!.style.width = l.pct + '%';
  $('sound').replaceChildren(icon(me.sound ? soundOn : soundOff)); $('sound').setAttribute('aria-pressed', String(me.sound));
  drawScene(Math.min(1, t / me.target), si);
  drawTab();
}
app.onChange = draw;
app.onLevel = levelUp;
app.onSaveProblem = failed => {
  $('warn').hidden = !failed;
  $('warn').textContent = "Your last change isn't saved yet. Keep this open; it tries again with your next change.";
};
$('sound').onclick = () => { const me = { ...app.state.me, sound: !app.state.me.sound }; change({ ...app.state, me }); play('coin', me.sound); };

keepUpToDate();
let day = today();
const tick = () => {
  if (document.hidden) return flushText();
  if (today() !== day && !document.querySelector('dialog[open]')) { day = today(); rollOver(); newDay(); drawTab(); }
};
document.addEventListener('visibilitychange', () => { tick(); if (!document.hidden) void reload(); });
addEventListener('pagehide', flushText);
setInterval(tick, 60_000);

const hello = $<HTMLDialogElement>('hello');
$('heRestore').onclick = chooseBackup;
hello.oncancel = e => e.preventDefault();
hello.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const n = Math.max(0, Math.round(Number($<HTMLInputElement>('heN').value) || 0));
  change({ ...app.state, me: { ...app.state.me, start: n } });
  hello.close();
  void navigator.storage?.persist?.();
};
await loadArt().catch(() => {}); // the app still works if the pictures don't load
start(await openStorage().catch(() => { throw new Error('storage'); }))
  .then(first => { show('today'); draw(); if (first) hello.showModal(); })
  .catch(() => { $('warn').hidden = false; $('warn').textContent = "This browser won't let the app save. If you're in a private tab, open it in a normal one."; });
