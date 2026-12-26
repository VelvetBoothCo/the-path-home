import { AREAS, areaOf, dayOf, daySum, shiftDay, signed, toDate } from '../core/model';
import { NEEDED, summarize } from '../core/summary';
import { today } from './actions';
import { app } from './app';
import { $, el } from './dom';

const nice = (k: string, o: Intl.DateTimeFormatOptions) => toDate(k).toLocaleDateString('en-US', o);
let shown = 20;
$('more').onclick = () => { shown += 30; drawBack(); };
export const back = { open: (_day: string) => {} };

let span = 7;
const spans = [7, 30].map(n => { const b = el('button', 'opt', `Last ${n} days`); b.onclick = () => { span = n; drawSummary(); }; return b; });
$('spans').append(...spans);
function drawSummary() {
  const r = summarize(app.state, today(), span), boxes: HTMLElement[] = [];
  spans.forEach((b, i) => b.setAttribute('aria-pressed', String([7, 30][i] === span)));
  const box = (cls: string, title: string, lines: string[], empty = '') => {
    const w = el('div', 'nes-container sum ' + cls); w.append(el('h3', '', title));
    if (lines.length > 1) { const u = el('ul'); u.append(...lines.map(t => el('li', '', t))); w.append(u); } else w.append(el('p', '', lines[0] ?? empty));
    boxes.push(w);
  };
  if (!r.ready) box('', 'Not enough to go on yet', [`Log something on ${NEEDED} days and your summary appears here. ${r.active ? `You have ${r.active} so far.` : 'Today can be the first.'}`]);
  else {
    boxes.push(el('p', 'sumhead', r.head));
    box('biz', 'What I did great', r.great, 'Nothing stood out yet, and that\'s okay.');
    box('health', 'What pulled me off the path', r.off, 'No slip-ups logged. Nice.');
    box('fin', "What's slowing my growth", r.blocks.map(b => b.text), "Nothing big is holding you back right now.");
    box('edu', 'Where this pace takes me', r.pace);
    box('self', 'One thing to try next', [r.tip]);
    boxes.push(el('p', 'hint', "This only knows what you log. It counts taps, not minutes, and it's worked out on this device."));
  }
  $('sum').replaceChildren(...boxes);
}
export function drawBack() {
  drawSummary();
  const s = app.state, days = Array.from({ length: 14 }, (_, i) => shiftDay(today(), i - 13)), v = days.map(k => daySum(dayOf(s, k)));
  const hi = Math.max(10, ...v), lo = Math.min(0, ...v), H = 140, zero = (H * hi) / (hi - lo);
  $('bars').replaceChildren(...days.map((k, i) => {
    const b = el('button'), h = v[i] ? Math.max(4, (Math.abs(v[i]) / (hi - lo)) * H) : 2, bar = el('i', v[i] < 0 ? 'neg' : '');
    bar.style.cssText = `height:${h}px;top:${v[i] < 0 ? zero : zero - h}px`;
    b.append(bar, el('em', '', String(toDate(k).getDate())));
    b.setAttribute('aria-label', `${nice(k, { month: 'long', day: 'numeric' })}, ${signed(v[i])} points`);
    b.onclick = () => back.open(k);
    return b;
  }));
  const sums = AREAS.map(([a]) => days.reduce((n, k) => n + dayOf(s, k).entries.filter(e => areaOf(e) === a).reduce((m, e) => m + e.p, 0), 0)), top = Math.max(1, ...sums);
  $('srcs').replaceChildren(...AREAS.map(([a, name], i) => {
    const w = el('div', 'src ' + a), bar = el('div', 'bar'), fill = el('i');
    fill.style.width = Math.max(0, (sums[i] / top) * 100) + '%'; bar.append(fill);
    w.append(el('span', '', name), el('span', '', signed(sums[i])), bar);
    return w;
  }));
  const past = Object.keys(s.days).filter(k => { const d = dayOf(s, k); return d.entries.length || d.goalDone || d.highlight || d.lesson; }).sort().reverse();
  $('past').replaceChildren(...past.slice(0, shown).map(k => {
    const d = dayOf(s, k), n = daySum(d), b = el('button', 'nes-btn past'), h = el('strong');
    h.append(el('span', '', nice(k, { weekday: 'long', month: 'long', day: 'numeric' })), el('b', n < 0 ? 'minus' : 'plus', signed(n))); b.append(h);
    if (d.highlight) b.append(el('p', '', d.highlight));
    if (d.lesson) b.append(el('p', 'hint', 'Learned: ' + d.lesson));
    if (d.goalDone) b.append(el('p', 'hint', 'Goal done: ' + d.goal));
    b.onclick = () => back.open(k);
    return b;
  }));
  if (!past.length) $('past').append(el('p', 'hint', 'Your days, highlights and lessons collect here once you log something.'));
  $('more').hidden = past.length <= shown;
}
