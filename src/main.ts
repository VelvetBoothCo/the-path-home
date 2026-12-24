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
import { levelUp, toast } from './ui/feedback';
import { drawScene } from './ui/scene';
import { drawToday, flushText, newDay, today } from './ui/today';
import home from 'pixelarticons/svg/sun.svg?raw';
import board from 'pixelarticons/svg/layout.svg?raw';
import back from 'pixelarticons/svg/chart.svg?raw';
import map from 'pixelarticons/svg/map.svg?raw';
import soundOn from 'pixelarticons/svg/volume-2.svg?raw';
import soundOff from 'pixelarticons/svg/volume-x.svg?raw';

$('nav').append(...([['Today', home], ['Board', board], ['Look back', back], ['My path', map]] as const).map(([name, svg], i) => {
  const b = el('button'); b.append(icon(svg), el('span', '', name));
  if (!i) b.setAttribute('aria-current', 'page');
  b.onclick = () => (i ? toast(`${name} gets built after you OK Today.`) : scrollTo({ top: 0 }));
  return b;
}));

function draw() {
  const { me } = app.state, t = total(app.state), si = stageIndex(t, me.target), l = level(app.state);
  $('total').textContent = t.toLocaleString('en-US');
  $('ofTarget').textContent = `of ${me.target.toLocaleString('en-US')} points`;
  $('stage').textContent = STAGES[si][1];
  $('lvN').textContent = String(l.n);
  $('lvLeft').textContent = `${l.left} ${l.left === 1 ? 'point' : 'points'} to level ${l.n + 1}`;
  $('lvBar').setAttribute('aria-valuenow', String(l.into));
  $('lvBar').querySelector('i')!.style.width = l.pct + '%';
  $('sound').replaceChildren(icon(me.sound ? soundOn : soundOff)); $('sound').setAttribute('aria-pressed', String(me.sound));
  drawScene(Math.min(1, t / me.target), si);
  drawToday();
}
app.onChange = draw;
app.onLevel = levelUp;
app.onSaveProblem = failed => {
  $('warn').hidden = !failed;
  $('warn').textContent = "Your last change isn't saved yet. Keep this open; it tries again with your next change.";
};
$('sound').onclick = () => { const me = { ...app.state.me, sound: !app.state.me.sound }; change({ ...app.state, me }); play('coin', me.sound); };

let day = today();
const tick = () => {
  if (document.hidden) return flushText();
  if (today() !== day && !document.querySelector('dialog[open]')) { day = today(); newDay(); }
};
document.addEventListener('visibilitychange', () => { tick(); if (!document.hidden) void reload(); });
addEventListener('pagehide', flushText);
setInterval(tick, 60_000);

const hello = $<HTMLDialogElement>('hello');
hello.oncancel = e => e.preventDefault();
hello.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const n = Math.max(0, Math.round(Number($<HTMLInputElement>('heN').value) || 0));
  change({ ...app.state, me: { ...app.state.me, start: n, sound: app.state.me.sound } });
  hello.close();
  void navigator.storage?.persist?.();
};
start(await openStorage().catch(() => { throw new Error('storage'); }))
  .then(first => { draw(); if (first) hello.showModal(); })
  .catch(() => { $('warn').hidden = false; $('warn').textContent = "This browser won't let the app save. If you're in a private tab, open it in a normal one."; });
