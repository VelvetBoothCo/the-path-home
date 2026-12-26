import Sortable from 'sortablejs';
import { AREAS, cardsIn, DOING_LIMIT, editEntry, importance, signed, uid, type Area, type Card, type Column, type State } from '../core/model';
import { move, today } from './actions';
import { app, change } from './app';
import { $, areaPicker, dailyToggle, el, icon, importancePicker } from './dom';
import { openEdit } from './edit';
import { toast } from './feedback';
import pencil from 'pixelarticons/svg/pencil.svg?raw';
import { areaBar } from './today';

const NAMES: [Column, string][] = [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']];
const NEXT: Partial<Record<Column, [string, Column]>> = { todo: ['Start', 'doing'], doing: ['Done', 'done'] };
const area = areaPicker($('cardArea')), pts = importancePicker($('cardPts')), every = dailyToggle($('cardDaily'));
let view = localStorage.getItem('pathBoard') === 'flow' ? 'flow' : 'area', dragging = false, sorts: Sortable[] = [];

$<HTMLFormElement>('addCard').onsubmit = e => {
  e.preventDefault();
  const i = $<HTMLInputElement>('cardT'), t = i.value.trim();
  if (!t) return i.focus();
  i.value = '';
  if (matchMedia('(pointer:fine)').matches) i.focus(); // ready for the next one, without popping up a phone's keyboard
  addCard(t, pts.get(), area.get(), every.get());
  every.set(false);
};
function addCard(t: string, p: number, a: Area, daily: boolean) {
  change({ ...app.state, cards: { ...app.state.cards, ['c' + uid()]: { t, p, a, col: 'todo', at: Date.now(), ...(daily && { daily }) } } });
  toast(daily ? 'Added. It comes back every day.' : 'Added to your to-dos.');
}
export const newCard = () => openEdit('New to-do', { t: '', p: 3, a: 'health' }, addCard, { card: true, daily: true });
const modes = [...$('seg').children] as HTMLButtonElement[];
modes.forEach(b => (b.onclick = () => { view = b.dataset.v!; localStorage.setItem('pathBoard', view); drawBoard(); }));

/** A finished card and its line on the path always match. */
export function editCard(id: string, ch: Partial<Pick<Card, 't' | 'p' | 'a'>>, daily?: boolean) {
  const c = app.state.cards[id];
  if (!c) return;
  let s: State = app.state;
  if (c.col === 'done' && c.day && s.days[c.day]) s = editEntry(s, c.day, 'k' + id, ch);
  const card: Card = { ...c, ...ch };
  if (daily) card.daily = true; else if (daily === false) delete card.daily;
  change({ ...s, cards: { ...s.cards, [id]: card } });
}
function removeCard(id: string) {
  const { [id]: gone, ...cards } = app.state.cards;
  if (!gone) return;
  change({ ...app.state, cards });
  toast('Card deleted.', () => change({ ...app.state, cards: { ...app.state.cards, [id]: gone } }));
}
function openCard(id: string) {
  const c = app.state.cards[id];
  if (c) openEdit('Change this card', c, (t, p, a, daily) => editCard(id, { t, p, a }, daily), { card: true, daily: true, del: () => removeCard(id),
    back: c.col === 'todo' ? undefined : () => move(id, c.col === 'done' ? 'doing' : 'todo') });
}
export function changeButton(id: string, name: string) {
  const b = el('button', 'chg'); b.append(icon(pencil), 'Change'); b.setAttribute('aria-label', 'Change: ' + name); b.onclick = () => openCard(id);
  return b;
}

function cardView([id, c]: [string, Card]) {
  const w = el('div', `card is-${c.col} ${c.a}`), b = el('button', 'txt'), next = NEXT[c.col];
  w.dataset.id = id; b.lang = 'en';
  if (c.col === 'doing' && view === 'area') b.append(el('em', '', 'Doing'));
  if (c.col === 'done' && view === 'area') b.append(el('em', '', '✓ Done'));
  if (c.daily) b.append(el('em', 'every', 'Every day'));
  b.append(el('span', '', c.t), el('b', 'plus', c.p > 5 ? `${signed(c.p)} ${importance(c.p)}` : signed(c.p)));
  b.onclick = () => openCard(id);
  w.append(b);
  if (next) { const n = el('button', 'nes-btn' + (c.col === 'doing' ? ' is-success' : ''), next[0]); n.setAttribute('aria-label', `${next[0]}: ${c.t}`); n.onclick = () => move(id, next[1]); w.append(n); }
  w.append(changeButton(id, c.t));
  return w;
}
export function drawBoard() {
  if (dragging) return;
  modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === view)));
  const byArea = view === 'area', all = (['doing', 'todo', 'done'] as Column[]).flatMap(c => cardsIn(app.state, c, today()));
  const groups: [string, string][] = byArea ? [...AREAS] : NAMES;
  if (byArea && all.some(([, c]) => !c.a)) groups.push(['', 'Not sorted yet']);
  sorts.forEach(s => s.destroy());
  $('board').className = byArea ? 'cols' : 'flow';
  $('board').replaceChildren(...groups.map(([k, name]) => {
    const cards = byArea ? all.filter(([, c]) => c.a === k) : cardsIn(app.state, k as Column, today());
    const w = el('div', `nes-container col ${byArea ? k : ''}`), h = el('h3', '', name), drop = el('div', 'drop');
    h.append(el('small', '', k === 'doing' ? `${cards.length}/${DOING_LIMIT}` : String(byArea ? cards.filter(([, c]) => c.col !== 'done').length : cards.length)));
    drop.dataset.k = k; drop.append(...cards.map(cardView));
    w.append(h, ...(byArea && k ? [areaBar(k as Exclude<Area, ''>)] : []), drop);
    return w;
  }));
  sorts = [...document.querySelectorAll<HTMLElement>('.drop')].map(z => Sortable.create(z, {
    group: 'path', sort: false, draggable: '.card', animation: 150, delay: 200, delayOnTouchOnly: true, touchStartThreshold: 5, forceFallback: true, fallbackTolerance: 5,
    onStart: () => { dragging = true; },
    onEnd: e => {
      const id = e.item.dataset.id!, k = e.to.dataset.k!, moved = e.to !== e.from;
      setTimeout(() => { dragging = false; if (moved) byArea ? editCard(id, { a: k as Area }) : move(id, k as Column); drawBoard(); });
    },
  }));
}
