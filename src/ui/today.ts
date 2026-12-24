import { AREA_STEP, AREAS, addEntry, areaOf, cardsIn, dateKey, dayOf, daySum, editDay, editEntry, feel, level, moveCard, removeEntry, shiftDay, signed, toDate, uid, type Area, type AreaId, type Tap } from '../core/model';
import { play } from '../core/sound';
import { app, change } from './app';
import { $, areaPicker, el, icon, pointPicker } from './dom';
import { burst, toast } from './feedback';
import { hop } from './scene';
import left from 'pixelarticons/svg/chevron-left.svg?raw';
import right from 'pixelarticons/svg/chevron-right.svg?raw';
import check from 'pixelarticons/svg/check.svg?raw';
import plus from 'pixelarticons/svg/plus.svg?raw';
import coins from 'pixelarticons/svg/coins.svg?raw';
import heart from 'pixelarticons/svg/heart.svg?raw';
import book from 'pixelarticons/svg/book-open.svg?raw';
import moon from 'pixelarticons/svg/moon.svg?raw';

const AREA_ICON: Record<AreaId, string> = { fin: coins, health: heart, edu: book, self: moon };
export const today = () => dateKey(new Date());
let view: string | null = null, pickId: string | null = null;
const current = () => view ?? today();
const input = (id: string) => $<HTMLInputElement>(id);

function reward(p: number) {
  if (p > 0) { play('coin', app.state.me.sound); burst(6 + p * 4); }
  hop(p);
}
function log(t: string, p: number, a: Area) {
  if (!app.ready) return;
  const k = current(), id = uid();
  change(addEntry(app.state, k, { id, t, p, a, at: Date.now() }));
  reward(p);
  toast(p > 0 ? `${signed(p)} ${feel(p)}` : `${signed(p)} Logged. You're still on the path.`, () => change(removeEntry(app.state, k, id)));
}
function finish(id: string) {
  const from = app.state.cards[id].col, next = moveCard(app.state, id, 'done', today(), Date.now())!;
  const p = next.cards[id].p;
  change(next); reward(p);
  toast(`${signed(p)} ${feel(p)}`, () => {
    const back = moveCard(app.state, id, from, today(), Date.now());
    if (back) change(back); else toast('Doing is full. Finish or move one back first.');
  });
}

/* ---- window for changing an item ---- */
const edArea = areaPicker($('edArea')), edPts = pointPicker($('edPts')), edit = $<HTMLDialogElement>('edit');
let onSave = (_t: string, _p: number, _a: Area) => {};
function openEdit(title: string, x: { t: string; p: number; a: Area }, save: typeof onSave, del?: () => void) {
  $('edT').textContent = title; input('edText').value = x.t; edArea.set(x.a); edPts.set(x.p); onSave = save;
  $('edDel').hidden = !del; $('edDel').onclick = () => { edit.close(); del?.(); };
  edit.showModal();
}
edit.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const t = input('edText').value.trim();
  if (t) { edit.close(); onSave(t, edPts.get(), edArea.get()); }
};
$('edCancel').onclick = () => edit.close();
const newTap = (a: Area) => openEdit('New button', { t: '', p: 3, a }, (t, p, area) =>
  change({ ...app.state, me: { ...app.state.me, taps: [...app.state.me.taps, { id: uid(), t, p, a: area }] } }));

/* ---- typing saves shortly after you stop, to the day it was typed on ---- */
const waiting = new Map<string, () => void>();
for (const f of ['goal', 'highlight', 'lesson'] as const) {
  let timer = 0;
  input(f).oninput = () => {
    const k = current(), v = input(f).value;
    clearTimeout(timer);
    const save = () => { clearTimeout(timer); waiting.delete(f); change(editDay(app.state, k, { [f]: v })); };
    waiting.set(f, save); timer = window.setTimeout(save, 700);
  };
  input(f).onblur = () => waiting.get(f)?.();
}
export const flushText = () => [...waiting.values()].forEach(f => f());

/* ---- buttons ---- */
const addArea = areaPicker($('addArea')), addPts = pointPicker($('addPts'));
$<HTMLFormElement>('add').onsubmit = e => {
  e.preventDefault();
  const t = input('what').value.trim();
  if (!t) return input('what').focus();
  log(t, addPts.get(), addArea.get()); input('what').value = ''; addPts.set(3);
};
$('goalTick').append(icon(check));
$('goalTick').onclick = () => {
  const k = current(), was = dayOf(app.state, k).goalDone, goal = input('goal').value;
  if (!was && !goal.trim()) return input('goal').focus();
  change(editDay(app.state, k, { goal, goalDone: !was }));
  if (!was) { reward(5); toast('+5 Goal done', () => change(editDay(app.state, k, { goalDone: false }))); }
};
function go(k: string) { flushText(); view = k >= today() ? null : k; drawToday(true); }
$('prev').append(icon(left)); $('next').append(icon(right));
$('prev').onclick = () => go(shiftDay(current(), -1));
$('next').onclick = () => go(shiftDay(current(), 1));
export function newDay() { pickId = null; flushText(); drawToday(true); }

const goodTaps = () => app.state.me.taps.filter(x => x.p > 0);
const picked = () => {
  const c = pickId ? app.state.cards[pickId] : undefined;
  return c && c.col !== 'done' ? { ...c, id: pickId! } : app.state.me.taps.find(x => x.id === pickId);
};
$('pickBtn').onclick = () => {
  const open = [...cardsIn(app.state, 'doing', today()), ...cardsIn(app.state, 'todo', today())].map(([id]) => id);
  let ids = (open.length ? open : goodTaps().map(x => x.id)).filter(id => id !== pickId);
  if (!ids.length) ids = goodTaps().map(x => x.id).filter(id => id !== pickId);
  if (ids.length) { pickId = ids[Math.floor(Math.random() * ids.length)]; drawToday(); }
};
$('pickDone').onclick = () => {
  const x = picked(); pickId = null;
  if (x) app.state.cards[x.id] ? finish(x.id) : log(x.t, x.p, areaOf(x));
};

/* ---- drawing ---- */
export function areaBar(a: AreaId) {
  const l = level(app.state, a), w = el('div', 'mini'), row = el('div'), bar = el('div', 'bar'), fill = el('i');
  fill.style.width = l.pct + '%'; bar.append(fill);
  row.append(el('span', '', `LV ${l.n}`), el('span', '', `${l.left} to go`)); w.append(row, bar);
  bar.setAttribute('aria-hidden', 'true'); bar.style.setProperty('--n', String(AREA_STEP / 5));
  return w;
}
function tapButton(x: Tap) {
  const b = el('button', 'nes-btn tap'); b.append(el('span', '', x.t), el('b', x.p < 0 ? 'minus' : 'plus', signed(x.p)));
  b.onclick = () => log(x.t, x.p, areaOf(x));
  return b;
}
export function drawToday(force = false) {
  const s = app.state, k = current(), d = dayOf(s, k), now = !view, n = daySum(d);
  $('dayName').textContent = now ? 'Today' : k === shiftDay(today(), -1) ? 'Yesterday' : toDate(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  $('next').style.visibility = now ? 'hidden' : '';
  $('net').textContent = d.entries.length || d.goalDone ? `${signed(n)} points ${now ? 'so far' : 'that day'}` : now ? 'A fresh start. Log one small thing.' : 'Nothing logged this day';
  for (const f of ['goal', 'highlight', 'lesson'] as const) {
    const i = input(f);
    if ((force || document.activeElement !== i) && !waiting.has(f) && i.value !== d[f]) i.value = d[f];
  }
  $('goalTick').setAttribute('aria-pressed', String(d.goalDone));

  const doing = now ? cardsIn(s, 'doing', today()) : [];
  $('doing').replaceChildren(...(doing.length ? [el('h2', '', 'Doing now')] : []), ...doing.map(([id, c]) => {
    const w = el('div', `nes-container pick ${c.a}`), p = el('p', '', c.t + ' '), b = el('button', 'nes-btn is-success', 'Done');
    p.append(el('b', 'plus', signed(c.p))); b.setAttribute('aria-label', 'Done: ' + c.t); b.onclick = () => finish(id); w.append(p, b); return w;
  }));

  const taps = goodTaps(), groups: [Area, string][] = [...AREAS];
  if (taps.some(x => !areaOf(x))) groups.push(['', 'Everything else']);
  $('good').replaceChildren(...groups.map(([a, name]) => {
    const w = el('div', `nes-container col ${a}`), h = el('h3'), add = el('button', 'addtap');
    if (a) h.append(icon(AREA_ICON[a]));
    h.append(el('span', '', name)); add.append(icon(plus), 'Add a button'); add.onclick = () => newTap(a || 'health');
    w.append(h, ...(a ? [areaBar(a)] : []), ...taps.filter(x => areaOf(x) === a).map(tapButton), add);
    return w;
  }));
  $('bad').replaceChildren(...s.me.taps.filter(x => x.p < 0).map(tapButton));

  const pk = picked();
  $('pickText').textContent = pk ? `Try this: ${pk.t}` : "Can't get started?";
  $('pickDone').hidden = !pk; $('pickBtn').textContent = pk ? 'Another' : 'Pick one for me';

  $('listTitle').textContent = now ? 'On the path today' : 'On the path that day';
  $('list').replaceChildren(...d.entries.map(e => {
    const li = el('li'), b = el('button'); b.append(el('span', '', e.t), el('b', e.p < 0 ? 'minus' : 'plus', signed(e.p)));
    b.onclick = () => openEdit('Change this', { ...e, a: areaOf(e) }, (t, p, a) => change(editEntry(app.state, k, e.id, { t, p, a })), () => change(removeEntry(app.state, k, e.id)));
    li.append(b); return li;
  }).reverse());
  $('listHint').textContent = d.entries.length ? 'Tap anything to change or delete it.' : 'Everything you log shows up here.';
}
