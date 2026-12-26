import { AREAS, areaOf, cardsIn, dailyCount, dayOf, dayPercent, daySum, FULL_DAY, editDay, editEntry, importance, level, removeEntry, shiftDay, signed, toDate, todosForToday, uid, type Area, type AreaId, type Tap } from '../core/model';
import { log as logTo, move, reward, today } from './actions';
import { app, change } from './app';
import { $, areaPicker, el, icon, pointPicker } from './dom';
import { changeButton, editCard, newCard } from './board';
import { openEdit } from './edit';
import { toast } from './feedback';
import { autosave, flushText, setText } from './typing';
import left from 'pixelarticons/svg/chevron-left.svg?raw';
import right from 'pixelarticons/svg/chevron-right.svg?raw';
import check from 'pixelarticons/svg/check.svg?raw';
import plus from 'pixelarticons/svg/plus.svg?raw';
import coins from 'pixelarticons/svg/coins.svg?raw';
import pencil from 'pixelarticons/svg/pencil.svg?raw';
import briefcase from 'pixelarticons/svg/briefcase.svg?raw';
import heart from 'pixelarticons/svg/heart.svg?raw';
import book from 'pixelarticons/svg/book-open.svg?raw';
import moon from 'pixelarticons/svg/moon.svg?raw';

const AREA_ICON: Record<AreaId, string> = { fin: coins, biz: briefcase, health: heart, edu: book, self: moon };
let view: string | null = null, pickId: string | null = null;
const current = () => view ?? today();
const log = (t: string, p: number, a: Area) => logTo(current(), t, p, a);
const input = (id: string) => $<HTMLInputElement>(id);

export const newTap = (a: Area) => openEdit('New button', { t: '', p: 3, a }, (t, p, area) =>
  change({ ...app.state, me: { ...app.state.me, taps: [...app.state.me.taps, { id: uid(), t, p, a: area }] } }));

for (const f of ['goal', 'highlight', 'lesson'] as const)
  autosave(f, () => { const k = current(); return v => change(editDay(app.state, k, { [f]: v })); });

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
export function go(k: string) { flushText(); view = k >= today() ? null : k; drawToday(true); }
$('prev').append(icon(left)); $('next').append(icon(right));
$('prev').onclick = () => go(shiftDay(current(), -1));
$('next').onclick = () => go(shiftDay(current(), 1));
export function newDay() { pickId = null; flushText(); drawToday(true); }

$('newTodo').onclick = () => newCard();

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
  if (x) app.state.cards[x.id] ? move(x.id, 'done') : log(x.t, x.p, areaOf(x));
};

/* ---- drawing ---- */
export function areaBar(a: AreaId) {
  const l = level(app.state, a), w = el('div', 'mini'), row = el('div'), bar = el('div', 'bar'), fill = el('i');
  fill.style.width = l.pct + '%'; bar.append(fill);
  row.append(el('span', '', `LV ${l.n}`), el('span', '', `${l.left} to go`)); w.append(row, bar);
  bar.setAttribute('aria-hidden', 'true');
  return w;
}
const setTaps = (taps: Tap[]) => change({ ...app.state, me: { ...app.state.me, taps } });
export function editTap(x: Tap) {
  openEdit('Change button', { ...x, a: areaOf(x) }, (t, p, a) => setTaps(app.state.me.taps.map(y => (y.id === x.id ? { ...y, t, p, a } : y))), { del: () => {
    const at = app.state.me.taps.findIndex(y => y.id === x.id);
    setTaps(app.state.me.taps.filter(y => y.id !== x.id));
    toast('Button deleted.', () => setTaps(app.state.me.taps.toSpliced(at, 0, x)));
  } });
}
/** While this is on, tapping a button on Today changes it instead of giving points. */
let editing = false;
export const stopEditing = () => { editing = false; };
const toggles = [$('editGood'), $('editBad')];
toggles.forEach(b => (b.onclick = () => { editing = !editing; drawToday(); }));
function tapButton(x: Tap) {
  const b = el('button', 'nes-btn tap'); b.append(el('span', '', x.t), el('b', x.p < 0 ? 'minus' : 'plus', signed(x.p)));
  b.onclick = () => (editing ? editTap(x) : log(x.t, x.p, areaOf(x)));
  if (editing) { b.classList.add('editing'); b.lastElementChild!.replaceWith(icon(pencil)); b.setAttribute('aria-label', 'Change button: ' + x.t); }
  return b;
}
export function drawToday(force = false) {
  const s = app.state, k = current(), d = dayOf(s, k), now = !view, n = daySum(d);
  $('dayName').textContent = now ? 'Today' : k === shiftDay(today(), -1) ? 'Yesterday' : toDate(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  $('next').style.visibility = now ? 'hidden' : '';
  $('net').textContent = d.entries.length || d.goalDone ? `${signed(n)} points ${now ? 'so far' : 'that day'}` : now ? 'A fresh start. Log one small thing.' : 'Nothing logged this day';
  const pct = dayPercent(d);
  $('dayFill').style.width = Math.min(100, pct) + '%'; $('dayBar').classList.toggle('full', pct >= 100);
  $('dayBar').setAttribute('aria-valuenow', String(Math.min(100, pct))); $('dayBar').setAttribute('aria-valuetext', `${pct}% of a full day`);
  $('dayPct').textContent = `${Math.max(0, n)} of ${FULL_DAY} points, ${pct}%${pct >= 100 ? '. A full day!' : ''}`;
  for (const f of ['goal', 'highlight', 'lesson'] as const) setText(f, d[f], force);
  $('goalTick').setAttribute('aria-pressed', String(d.goalDone));

  $('todos').hidden = !now;
  if (now) {
    const { show, more } = todosForToday(s, today()), every = dailyCount(s, today());
    $('todoNote').textContent = every.all ? `Every-day to-dos done: ${every.done} of ${every.all}` : show.length ? '' : 'Nothing here yet. Add one small thing.';
    $('doing').replaceChildren(...show.map(([id, c]) => {
      const w = el('div', `nes-container pick ${c.a}`), p = el('p', '', c.t + ' '), b = el('button', 'nes-btn is-success', 'Done');
      const tags = [c.p > 5 && importance(c.p), c.col === 'doing' && 'Doing', c.daily && 'Every day'].filter(Boolean).join(', ');
      p.append(el('b', 'plus', signed(c.p))); if (tags) p.append(el('small', '', tags));
      b.setAttribute('aria-label', 'Done: ' + c.t); b.onclick = () => move(id, 'done'); w.append(p, b, changeButton(id, c.t)); return w;
    }));
    $('seeAll').hidden = !more; $('seeAll').textContent = `See ${more} more on my Board`;
  }

  toggles.forEach(b => { b.textContent = editing ? 'Done changing' : 'Change my buttons'; b.setAttribute('aria-pressed', String(editing)); });
  $('editHint').hidden = !editing;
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
    const c = e.id[0] === 'k' ? app.state.cards[e.id.slice(1)] : undefined, card = c?.col === 'done' && c.day === k; // a finished to-do and its card change together
    b.onclick = () => openEdit('Change this', { ...e, a: areaOf(e) }, (t, p, a) => (card ? editCard(e.id.slice(1), { t, p, a }) : change(editEntry(app.state, k, e.id, { t, p, a }))), { card: card || e.p > 5, del: () => change(removeEntry(app.state, k, e.id)) });
    li.append(b); return li;
  }).reverse());
  $('listHint').textContent = d.entries.length ? 'Tap anything to change or delete it.' : 'Everything you log shows up here.';
}
